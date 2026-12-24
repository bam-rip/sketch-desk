using System.IO.Pipes;
using System.Reflection;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace SketchDesk;

static class Program
{
#if QUIET
    const string Pipe = "SketchDesk-test";
#else
    const string Pipe = "SketchDesk-open";
#endif

    [STAThread]
    static void Main(string[] args)
    {
        string? file = args.Length > 0 && File.Exists(args[0]) ? Path.GetFullPath(args[0]) : null;
        using var one = new Mutex(true, Pipe + "-window", out bool first);
        if (!first)
        {
            // Already running: hand the file to that window and leave.
            try { using var c = new NamedPipeClientStream(".", Pipe, PipeDirection.Out, PipeOptions.CurrentUserOnly); c.Connect(2000); using var w = new StreamWriter(c); w.WriteLine(file ?? ""); } catch { }
            return;
        }
        ApplicationConfiguration.Initialize();
        var win = new MainWindow(file);
        _ = Task.Run(async () =>
        {
            while (true)
            {
                try
                {
                    using var s = new NamedPipeServerStream(Pipe, PipeDirection.In, 1, PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                    await s.WaitForConnectionAsync(); using var r = new StreamReader(s); var line = await r.ReadLineAsync();
                    win.BeginInvoke(() => win.Bring(line));
                }
                catch { await Task.Delay(500); }
            }
        });
        Application.Run(win);
    }
}

sealed class MainWindow : Form
{
    const string Origin = "https://sketchdesk.local/";
    readonly WebView2 web = new() { Dock = DockStyle.Fill };
    string? path, pending;
    bool ready, closing;

    public MainWindow(string? open)
    {
        pending = open; Text = "Sketch desk"; BackColor = SystemColors.Control; MinimumSize = new Size(560, 480); ClientSize = new Size(1280, 820);
        StartPosition = FormStartPosition.CenterScreen; WindowState = FormWindowState.Maximized;
#if QUIET
        WindowState = FormWindowState.Normal; StartPosition = FormStartPosition.Manual; Location = new Point(-6000, 0); ShowInTaskbar = false;
#endif
        using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("icon.ico")) if (s != null) Icon = new Icon(s);
        Controls.Add(web); Load += async (_, _) => await Start(); FormClosing += OnClosingAsync;
    }

    public void Bring(string? file)
    {
        if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Maximized;
        Activate();
        if (!string.IsNullOrEmpty(file)) { pending = file; if (ready) Send(new { type = "openPending" }); }
    }

#if QUIET
    protected override bool ShowWithoutActivation => true;
#endif

    async Task Start()
    {
        try
        {
            var data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Sketch desk");
#if QUIET
            data = Environment.GetEnvironmentVariable("SKETCH_TEST") + "\\data";
#endif
            await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, data));
        }
        catch (Exception e)
        {
            MessageBox.Show(this, "Sketch desk could not start its drawing window.\n\n" + e.Message, "Sketch desk", MessageBoxButtons.OK, MessageBoxIcon.Error); closing = true; Close(); return;
        }
        var c = web.CoreWebView2; var o = c.Settings;
        o.AreDefaultContextMenusEnabled = o.IsStatusBarEnabled = o.IsZoomControlEnabled = o.IsPinchZoomEnabled = o.AreDevToolsEnabled = o.IsSwipeNavigationEnabled = o.AreBrowserAcceleratorKeysEnabled = false;
        c.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
        c.WebResourceRequested += Serve;
        c.NavigationStarting += (_, e) => { if (!e.Uri.StartsWith(Origin)) e.Cancel = true; };
        c.NewWindowRequested += (_, e) => e.Handled = true;
        c.PermissionRequested += (_, e) => { e.State = CoreWebView2PermissionState.Deny; e.Handled = true; }; // nothing here needs one, so no prompts
        c.DocumentTitleChanged += (_, _) => Text = c.DocumentTitle;
        c.WebMessageReceived += OnMessage;
        c.Navigate(Origin + "index.html");
        web.Focus();
    }

    // The page lives inside the program itself; nothing is loaded from the internet.
    void Serve(object? _, CoreWebView2WebResourceRequestedEventArgs e)
    {
        var c = web.CoreWebView2; var u = new Uri(e.Request.Uri);
        if (u.Scheme is "blob" or "data") return;
        var name = u.AbsolutePath.TrimStart('/'); var s = e.Request.Uri.StartsWith(Origin) ? Assembly.GetExecutingAssembly().GetManifestResourceStream("web/" + name) : null;
        if (s == null) { e.Response = c.Environment.CreateWebResourceResponse(null, 404, "Not found", ""); return; }
        var type = Path.GetExtension(name) switch { ".html" => "text/html", ".css" => "text/css", ".js" => "text/javascript", _ => "application/octet-stream" };
        e.Response = c.Environment.CreateWebResourceResponse(s, 200, "OK", "Content-Type: " + type + "; charset=utf-8\nCache-Control: no-store");
    }

    void Send(object o) => web.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(o));

    void OnMessage(object? _, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (!e.Source.StartsWith(Origin)) return;
        using var doc = JsonDocument.Parse(e.WebMessageAsJson); var m = doc.RootElement.Clone();
        // Leave the message handler before showing dialogs.
        BeginInvoke(() => Answer(m));
    }

    void Answer(JsonElement m)
    {
        int id = m.GetProperty("id").GetInt32();
        try { Send(new { id, result = Run(m) }); }
        catch (Exception e) { Send(new { id, error = Plain(e) }); }
    }

    static string Kind(string p) => Path.GetExtension(p).TrimStart('.').ToLowerInvariant();

    object? Run(JsonElement m)
    {
        switch (m.GetProperty("cmd").GetString())
        {
            case "ready": ready = true; return new { file = pending != null };
            case "flushed": closing = true; BeginInvoke(Close); return null;
            case "ask":
#if QUIET
                return "No";
#else
                return MessageBox.Show(this, "Do you want to save your drawing first?", "Sketch desk", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question).ToString();
#endif
            case "exit": BeginInvoke(Close); return null;
            case "forget": path = null; return null;
            case "target": // where to save; a dialog only when needed
                if (m.GetProperty("ask").GetBoolean() || path == null)
                {
                    bool pic = m.GetProperty("picture").GetBoolean(), vid = m.TryGetProperty("video", out var v) && v.GetBoolean(); var want = vid ? "mp4" : pic ? "png" : "sketch"; string p = "";
#if QUIET   // test build only: no windows are shown
                    p = Environment.GetEnvironmentVariable("SKETCH_TEST") + "\\My drawing." + want;
#endif
                    if (p == "")
                    {
                    using var d = new SaveFileDialog
                    {
                        Title = vid ? "Save Time-lapse Video" : pic ? "Save as Picture" : "Save Drawing", Filter = vid ? "MP4 video (*.mp4)|*.mp4" : pic ? "PNG picture (*.png)|*.png" : "Sketch desk drawing (*.sketch)|*.sketch", DefaultExt = want,
                        FileName = path != null ? Path.GetFileNameWithoutExtension(path) : "My drawing", InitialDirectory = path != null ? Path.GetDirectoryName(path) : Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), AddExtension = true, OverwritePrompt = true, ValidateNames = true
                    };
                    if (d.ShowDialog(this) != DialogResult.OK) return null;
                    p = d.FileName;
                    }
                    // Whatever ending was typed, the file always gets the one that matches what is inside it.
                    if (Kind(p) != want)
                    {
                        p += "." + want;
                        if (File.Exists(p) && MessageBox.Show(this, Path.GetFileName(p) + " already exists.\nDo you want to replace it?", "Sketch desk", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) != DialogResult.Yes) return null;
                    }
                    target = p;
                }
                else target = path;
                return new { kind = Kind(target) };
            case "write":
                {
                    var p = target ?? throw new InvalidOperationException("No file was chosen."); var bytes = Convert.FromBase64String(m.GetProperty("data").GetString()!);
                    var tmp = p + ".tmp"; // written beside the old file first, so a failed save never damages it
                    try { File.WriteAllBytes(tmp, bytes); File.Move(tmp, p, true); }
                    catch { try { File.Delete(tmp); } catch { } throw; }
                    if (Kind(p) == "sketch") path = p;
                    return new { name = Path.GetFileName(p) };
                }
            case "read":
                {
                    string p;
                    if (pending != null && m.GetProperty("pending").GetBoolean()) { p = pending; pending = null; }
                    else
                    {
                        using var d = new OpenFileDialog { Filter = "Drawings and pictures|*.sketch;*.png;*.jpg;*.jpeg;*.webp;*.bmp" };
                        if (d.ShowDialog(this) != DialogResult.OK) return null; p = d.FileName;
                    }
                    if (new FileInfo(p).Length > 200_000_000) throw new InvalidOperationException("That file is too big to open.");
                    opened = p; return new { name = Path.GetFileName(p), kind = Kind(p), data = Convert.ToBase64String(File.ReadAllBytes(p)) };
                }
            case "opened": path = opened != null && Kind(opened) == "sketch" ? opened : null; return null;
        }
        return null;
    }
    string? target, opened;

    static string Plain(Exception e) => e switch
    {
        UnauthorizedAccessException => "Windows did not allow saving or opening there. Try your Documents folder.",
        PathTooLongException or DirectoryNotFoundException => "That folder or name could not be used. Try a shorter name in your Documents folder.",
        FileNotFoundException => "That file is no longer there.",
        IOException x when (x.HResult & 0xFFFF) == 112 => "The disk is full, so the drawing was not saved.",
        IOException => "The file is being used by another program, or the drive is not available. Close it there and try again.",
        _ => e.Message
    };

    // Let the page finish its autosave before the window goes away.
    void OnClosingAsync(object? _, FormClosingEventArgs e)
    {
        if (closing || !ready) return;
        e.Cancel = true; Send(new { type = "closing" });
        var t = new System.Windows.Forms.Timer { Interval = 4000 }; t.Tick += (_, _) => { t.Stop(); closing = true; Close(); }; t.Start();
    }
}
