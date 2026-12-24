import fs from 'fs';
let t;for(let i=0;i<40;i++){try{t=(await (await fetch('http://127.0.0.1:9333/json')).json()).find(x=>x.type==='page'&&x.url.includes('index'));if(t)break}catch{}await new Promise(r=>setTimeout(r,250))}
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let n=0;const w={};ws.onmessage=e=>{const m=JSON.parse(e.data);w[m.id]?.(m.result||m.error)};
const c=(method,params={})=>new Promise(r=>{w[++n]=r;ws.send(JSON.stringify({id:n,method,params}))});
const [,,cmd,arg]=process.argv;
for(let i=0;i<60;i++){const r=await c('Runtime.evaluate',{expression:'document.readyState==="complete"&&typeof booted!=="undefined"&&typeof file!=="undefined"&&!!file.save',returnByValue:true});if(r.result?.value)break;await new Promise(r=>setTimeout(r,250))}
if(cmd==='eval'){const r=await c('Runtime.evaluate',{expression:arg,awaitPromise:true,returnByValue:true,replMode:true});console.log(JSON.stringify(r.exceptionDetails?.exception?.description||r.result.value))}
if(cmd==='shot'){const r=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(arg,Buffer.from(r.data,'base64'))}
if(cmd==='draw'){const [x0,y0,x1,y1]=arg.split(',').map(Number),m=(type,x,y)=>c('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:1,clickCount:1});await m('mousePressed',x0,y0);for(let i=1;i<=30;i++)await m('mouseMoved',x0+(x1-x0)*i/30,y0+(y1-y0)*i/30+40*Math.sin(i/4));await m('mouseReleased',x1,y1)}
if(cmd==='key'){await c('Input.dispatchKeyEvent',{type:'keyDown',modifiers:2,key:arg,code:'Key'+arg.toUpperCase(),windowsVirtualKeyCode:arg.toUpperCase().charCodeAt(0)});await c('Input.dispatchKeyEvent',{type:'keyUp',key:arg})}
ws.close()
