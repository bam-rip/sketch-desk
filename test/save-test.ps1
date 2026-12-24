# Runs a separate copy of the program off screen, with its own data folder, and checks saving and opening.
$ErrorActionPreference='Stop'
$root="$env:TEMP\sketchtest"; $env:SKETCH_TEST="$root\files"; $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port=9333'
if(Test-Path $env:SKETCH_TEST){Remove-Item $env:SKETCH_TEST -Recurse -Force}; New-Item -ItemType Directory $env:SKETCH_TEST | Out-Null
$exe="$root\app\Sketch desk.exe"; $f=$env:SKETCH_TEST
function Js($c){ node "$PSScriptRoot\cdp.mjs" eval $c }
function Title($p){ Js 'document.title' }
$ink='(()=>{let n=0;for(const l of D.layers){const d=l.x.getImageData(0,0,W,H).data;for(let i=3;i<d.length;i+=4)if(d[i])n++}return n})()'
$p=Start-Process $exe -PassThru
"start: "+(Js 'await booted;await new Promise(r=>setTimeout(r,800));[location.host,file.save?1:0,W,H,D.ops.length]')
Js 'for(const [t,y] of [[`pen`,400],[`water`,900],[`charcoal`,1400]]){const s=new Stroke({t,c:`#1d5fd6`,s:U.set[t].s,o:1});for(let i=0;i<50;i++)s.add(300+i*20,y+80*Math.sin(i/6),.7);commit(s)}run(`ladd`);active().blend=`multiply`;active().op=.5;lays();D.layers.length'
"ink: "+(Js $ink); "title after drawing: "+(Title $p)
Js 'run(`save`);await new Promise(r=>setTimeout(r,2500));$(`msg`).textContent'
"title after save: "+(Title $p); Get-ChildItem $f -File | ForEach-Object {"  file: $($_.Name) $($_.Length)"}
$t1=(Get-Item "$f\My drawing.sketch").LastWriteTime
Js 'const q=new Stroke({t:`gpen`,c:`#000000`,s:20,o:1});for(let i=0;i<50;i++)q.add(300+i*20,1900,.7);commit(q);1'
node "$PSScriptRoot\cdp.mjs" key s; Start-Sleep 3
"Ctrl+S rewrote the file: "+((Get-Item "$f\My drawing.sketch").LastWriteTime -gt $t1)+", title: "+(Title $p)
Js 'run(`pic`);await new Promise(r=>setTimeout(r,2500));$(`msg`).textContent'
"title after picture: "+(Title $p); Get-ChildItem $f -File | ForEach-Object {"  file: $($_.Name) $($_.Length)"}
"ink before: "+(Js $ink)
Js 'run(`new`);await new Promise(r=>setTimeout(r,500));$(`dw`).value=800;$(`dh`).value=600;$(`ok`).click();await new Promise(r=>setTimeout(r,900));[W,H,D.layers.length,D.ops.length]'
"title after new: "+(Title $p)
Start-Process $exe -ArgumentList "`"$f\My drawing.sketch`"" -Wait
Start-Sleep 3; "reopened: "+(Js "[W,H,D.layers.length,active().blend,active().op,$ink,`$('msg').textContent]"); "title: "+(Title $p)
attrib +R "$f\My drawing.sketch"; Js 'run(`save`);await new Promise(r=>setTimeout(r,2000));`read-only file says: `+$(`msg`).textContent'; attrib -R "$f\My drawing.sketch"
Set-Content "$f\broken.sketch" 'not a drawing'; Start-Process $exe -ArgumentList "`"$f\broken.sketch`"" -Wait; Start-Sleep 1
Js '`broken file says: `+$(`msg`).textContent+` / layers still here: `+D.layers.length'
node "$PSScriptRoot\cdp.mjs" shot "$root\app.png"
Js 'run(`exit`);1' | Out-Null; "closed: "+$p.WaitForExit(8000)
$p=Start-Process $exe -PassThru; "after restart: "+(Js "await booted;await new Promise(r=>setTimeout(r,800));[W,H,D.layers.length,$ink]"); Js 'run(`exit`);1' | Out-Null; "closed: "+$p.WaitForExit(8000)
"temp files left: "+@(Get-ChildItem $f -Filter *.tmp).Count

