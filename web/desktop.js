// Only active inside the Windows program: File menu, open and save.
const host=window.chrome?.webview;
if(host&&location.hostname==='sketchdesk.local')(async()=>{
  const wait=new Map();let n=0,busy=false,name='',ver=0,saved=0;
  const call=(cmd,o={})=>new Promise((ok,no)=>{const id=++n;wait.set(id,[ok,no]);host.postMessage({id,cmd,...o})});
  const title=()=>document.title=(name||'New drawing')+(D.unsaved?' (not saved)':'')+' - Sketch desk';
  const once=f=>async(...a)=>{if(busy||drawing)return;busy=true;closeMenu();try{await f(...a)}catch(e){say(e?.message||'That did not work. Try again.')}busy=false};
  const b64=async b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=no;r.readAsDataURL(b)});
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const un64=f=>{try{return f()}catch{return null}};
  async function video(make){if(busy)throw new Error('Please wait a moment and try again.');busy=true;try{const t=await call('target',{ask:true,picture:false,video:true});if(!t)return null;const b=await make();if(!b)return null;return(await call('write',{data:await b64(b)})).name}finally{busy=false}}
  async function save(ask,pic=false){
    const t=await call('target',{ask,picture:pic});if(!t)return false;const v=ver;let data;
    if(t.kind==='png')data=await b64(await blob(picture()));
    else{const layers=[],steps=await REC.steps(),at=new Map(D.ops.map((o,i)=>[o,i]));for(const l of D.layers)layers.push({name:l.name,show:l.show,op:l.op,blend:l.blend,png:await b64(await blob(l.c))});data=await b64(new Blob([JSON.stringify({app:'sketch-desk',v:1,w:W,h:H,cur:D.cur,layers,ops:D.ops,rec:await Promise.all(steps.map(async e=>({w:e.w,h:e.h,b:e.b,o:e.op?at.get(e.op)??e.op:null,d:await b64(new Blob([e.d]))})))})]))}
    const r=await call('write',{data});if(t.kind!=='png'){name=r.name;if(v===ver)D.unsaved=false;title();store()}say('Saved '+r.name);return true}
  async function leave(){if(!D.unsaved)return true;const a=await call('ask');return a==='No'||a==='Yes'&&await save(false)}
  function put(w,h,ls,cur,ops,nm,dirty,rec=[]){sel=null;sheet(w,h);D.layers=ls;D.cur=clamp(cur|0,0,ls.length-1);D.ops=ops;D.past=[];D.next=[];name=nm;REC.load(rec);touch();D.unsaved=dirty;title();store();fit();ui()}
  async function open(pending=false){
    if(!await leave())return;const f=await call('read',{pending});if(!f)return;
    const bad=new Error('That file could not be opened as a drawing.');let w,h,src,cur=0,ops=[],rec=[];
    try{
      if(f.kind==='sketch'){const d=JSON.parse(new TextDecoder().decode(bytes(f.data)));if(d.app!=='sketch-desk'||!Array.isArray(d.layers)||!d.layers.length||!(d.w>=1&&d.w<=4000&&d.h>=1&&d.h<=4000))throw bad;w=Math.round(d.w);h=Math.round(d.h);cur=d.cur;ops=(Array.isArray(d.ops)?d.ops:[]);rec=(Array.isArray(d.rec)?d.rec:[]).map(e=>un64(()=>({w:e.w,h:e.h,b:e.b,op:typeof e.o==='number'?ops[e.o]:e.o,d:bytes(e.d)})));ops=ops.filter(o=>o&&Array.isArray(o.p));
        src=[];for(const q of d.layers.slice(0,20))src.push([String(q.name||'Layer').slice(0,60),q.show!==false,isFinite(q.op)?clamp(+q.op):1,await createImageBitmap(new Blob([bytes(q.png)])),BN[q.blend]?q.blend:'source-over'])}
      else{const im=await createImageBitmap(new Blob([bytes(f.data)])),k=Math.min(1,4000/Math.max(im.width,im.height));w=Math.max(1,Math.round(im.width*k));h=Math.max(1,Math.round(im.height*k));src=[['Picture',true,1,im,'source-over']]}
    }catch{throw bad}
    const ls=src.map(([nm,show,op,im,blend])=>{const c=mk(w,h),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,w,h);return Object.assign(layer(nm),{c,x,show,op,blend})});
    await call('opened');const s=f.kind==='sketch';put(w,h,ls,cur,ops,s?f.name:'',!s,rec)}
  const fresh=async()=>{if(!await leave())return;newDlg(async(w,h)=>{await call('forget');sheet(w,h);put(w,h,[layer('Layer 1')],0,[],'',false)})};
  const act={new:once(fresh),open:once(()=>open()),openPending:once(()=>open(true)),save:once(()=>save(false)),as:once(()=>save(true)),pic:once(()=>save(true,true))};
  host.addEventListener('message',e=>{const m=e.data;if(m.id){const w=wait.get(m.id);wait.delete(m.id);if(w)m.error?w[1](new Error(m.error)):w[0](m.result)}
    else if(m.type==='openPending')act.openPending();else if(m.type==='closing')store().finally(()=>call('flushed'))});
  Object.assign(file,{new:act.new,open:act.open,save:act.save,as:act.as,pic:act.pic,video,exit:()=>call('exit')});
  await booted;enable();const was=D.onchange;D.onchange=()=>{ver++;D.unsaved=true;title();was()};title();
  const r=await call('ready');if(r.file)act.openPending();
})();
