# Sketch desk

A simple drawing program for Windows, with the look of a classic desktop app.

![Sketch desk](docs/screenshot.png)

## Time-lapse

Sketch desk records your drawing as you work. Press **Ctrl+T** to watch it being made, then save it as an MP4 video.

![A time-lapse of a sunset being drawn](docs/time-lapse.gif)

Mistakes you undo right away are left out. The recording is kept inside your `.sketch` file, so anyone you send that file to can replay how you made it. Drawings from version 1.1 start recording when you open them in 1.2.

## Download

Get **Sketch-desk.exe** from the [latest release](../../releases/latest) and open it. There is nothing to install.

It needs 64-bit Windows 10 or 11 with Microsoft's WebView2, which most of these PCs already have.

The program is not signed, so Windows may say "Windows protected your PC" the first time. If you are happy to run it, click **More info**, then **Run anyway**.

## What it does

- 12 brushes and erasers, including pen, G pen, ink brush, pencil, charcoal, marker, watercolor and airbrush
- Pen pressure and line correction for steadier strokes
- Up to 20 layers, with opacity and blending
- Fill, lines, shapes, selection, symmetry drawing, grid and rulers
- Saves drawings with their layers (`.sketch`) or as a PNG picture
- Time-lapse replay, saved as an MP4 video of up to 1 minute
- Opens PNG, JPG, WebP and BMP pictures
- Keeps your last drawing between sessions
- Works offline: the program's pages are built in, and it blocks requests to the internet

Press **F1** in the program for the keyboard shortcuts.

## Build it yourself

You need the .NET 8 SDK or newer, on Windows:

```
dotnet publish -c Release -o dist
```

The drawing code is in `web/` and the Windows part is `Program.cs`. `test/save-test.ps1` checks saving and opening, and `test/timelapse-test.js` checks that replays match the drawing. They need Node 22 or newer and a test build, made with:

```
dotnet publish -c Release -p:Quiet=1 -o "$env:TEMP\sketchtest\app"
```

Parts made by others are listed in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
