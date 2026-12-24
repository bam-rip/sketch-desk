// Time-lapse. After every change the part of the picture that changed is kept as a small image, with the stroke that made it.
// Replaying puts those parts back in order, uncovering each along its stroke, so it always matches the drawing, whatever tool was used.
const RMAX=1440,RBYTES=6e7,rk=(w,h)=>Math.min(1,RMAX/Math.max(w,h)),rsize=(w,h)=>[Math.max(1,Math.round(w*rk(w,h))),Math.max(1,Math.round(h*rk(w,h)))];
const REC=(()=>{
  let list=[],now=null,nx=null,bytes=0,n=0,thinning=false,gen=0;const born=Date.now().toString(36);
  function fresh(){const[w,h]=rsize(W,H);if(!now||now.width!==w||now.height!==h){now=mk(w,h);nx=now.getContext('2d')}}
  function paint(x,b){const k=rk(W,H);x.save();x.beginPath();x.rect(...b);x.clip();x.imageSmoothingQuality=k<.5?'medium':'low';x.scale(now.width/W/k,now.height/H/k);x.fillStyle=D.paper;x.fillRect(0,0,W*k,H*k);x.scale(k,k);for(const l of D.layers)if(l.show){x.globalAlpha=l.op;x.globalCompositeOperation=l.blend;x.drawImage(l.c,0,0)}x.restore()}
  const all=()=>[0,0,now.width,now.height];
  function keep(b,op){const c=mk(b[2],b[3]);c.getContext('2d').drawImage(now,-b[0],-b[1]);return pack(c,{w:W,h:H,b,op:op||null})}
  function pack(c,e){e.id=born+'-'+(++n);e.d=null;e.ready=new Promise(r=>c.toBlob(async q=>{if(q){e.d=new Uint8Array(await q.arrayBuffer());if(!e.gone)bytes+=e.d.length}r()},'image/webp',.9));return e}
  const drop=e=>{e.gone=true;if(e.d)bytes-=e.d.length};
  function start(){gen++;list=[];bytes=0;fresh();paint(nx,all());list.push(keep(all()))}
  function note(e,undone){
    if(!list.length)return start();const same=now.width===rsize(W,H)[0]&&now.height===rsize(W,H)[1]&&list.at(-1).w===W&&list.at(-1).h===H;
    if(undone&&e.rec&&list.at(-1)===e.rec){drop(list.pop());e.rec=null;fresh();return paint(nx,all())}
    let b;
    if(!same){fresh();b=all();paint(nx,b)}
    else if(e?.box&&!undone){const k=now.width/W,j=now.height/H,x=Math.max(0,Math.floor(e.box[0]*k)-2),y=Math.max(0,Math.floor(e.box[1]*j)-2);b=[x,y,Math.min(now.width,Math.ceil((e.box[0]+e.box[2])*k)+2)-x,Math.min(now.height,Math.ceil((e.box[1]+e.box[3])*j)+2)-y];if(b[2]<1||b[3]<1)return;paint(nx,b)}
    else{ // anything else: find what looks different
      const w=now.width,h=now.height,A=new Uint32Array(nx.getImageData(0,0,w,h).data.buffer);paint(nx,all());const B=new Uint32Array(nx.getImageData(0,0,w,h).data.buffer);let x0=w,y0=h,x1=-1,y1=-1;
      for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)if(A[i]!==B[i]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y}
      if(x1<0)return;b=[x0,y0,x1-x0+1,y1-y0+1]}
    const r=keep(b,same&&e?.box&&!undone?e.op:null);list.push(r);if(e&&!undone)e.rec=r;if(bytes>RBYTES)thin()}
  // Very long drawings: join the oldest steps in pairs so the recording stays a sensible size.
  async function thin(){
    if(thinning)return;thinning=true;const g=gen,head=list.slice(0,Math.floor(list.length*.6)),out=[];
    try{const s=new Stage();for(let i=0;i<head.length;i++){const a=head[i],z=head[i+1];await s.put(a);if(!i||!z||z.w!==a.w||z.h!==a.h){out.push(a);continue}
        await s.put(z);i++;const x=Math.min(a.b[0],z.b[0]),y=Math.min(a.b[1],z.b[1]),b=[x,y,Math.max(a.b[0]+a.b[2],z.b[0]+z.b[2])-x,Math.max(a.b[1]+a.b[3],z.b[1]+z.b[3])-y],c=mk(b[2],b[3]);c.getContext('2d').drawImage(s.c,-x,-y);const m=pack(c,{w:a.w,h:a.h,b,op:null});m.gone=true;await m.ready;out.push(m)}
      if(g===gen&&head.every((e,i)=>list[i]===e)){head.forEach(drop);for(const e of out){e.gone=false;bytes+=e.d.length}list.splice(0,head.length,...out)}
    }catch{}thinning=false}
  const okBox=(b,w,h)=>Array.isArray(b)&&b.length===4&&b.every(Number.isInteger)&&b[0]>=0&&b[1]>=0&&b[2]>0&&b[3]>0&&b[0]+b[2]<=w&&b[1]+b[3]<=h;
  const okPage=v=>Number.isInteger(v)&&v>=1&&v<=4000;
  function load(src){ // a saved recording, or nothing: then it starts from the drawing as it is
    const good=(Array.isArray(src)?src:[]).filter(e=>e&&okPage(e.w)&&okPage(e.h)&&okBox(e.b,...rsize(e.w,e.h))&&e.d instanceof Uint8Array&&e.d.length);
    const f=good[0],z=good.at(-1);if(!f||good.length!==src.length||f.b[2]!==rsize(f.w,f.h)[0]||f.b[3]!==rsize(f.w,f.h)[1]||z.w!==W||z.h!==H)return start();
    gen++;list=good.map(e=>({id:e.id||born+'-'+(++n),w:e.w,h:e.h,b:e.b,op:e.op&&Array.isArray(e.op.p)?e.op:null,d:e.d,ready:Promise.resolve()}));bytes=list.reduce((a,e)=>a+e.d.length,0);fresh();paint(nx,all())}
  const steps=async()=>{const l=list.slice();await Promise.all(l.map(e=>e.ready));return l.filter(e=>e.d&&!e.gone)};
  return{note,load,steps,thin,get count(){return list.length-1},get bytes(){return bytes}}})();

class Stage{ // rebuilds the picture step by step
  constructor(){this.c=mk(1,1);this.x=this.c.getContext('2d')}
  async put(e,im){const[w,h]=rsize(e.w,e.h);if(this.c.width!==w||this.c.height!==h){this.c.width=w;this.c.height=h;this.x.fillStyle='#fff';this.x.fillRect(0,0,w,h)}const q=im||await decode(e);if(q){this.x.drawImage(q,e.b[0],e.b[1]);q.close()}}}
const decode=async e=>{try{return await createImageBitmap(new Blob([e.d],{type:'image/webp'}))}catch{return null}};

class Reel{ // the whole time-lapse: await to(seconds) draws that moment on .c; time only moves forward
  constructor(steps,secs){
    this.steps=steps.slice(1);this.first=steps[0];const len=e=>{const p=e.op?.p;if(!p||p.length<6||e.op.t==='bucket')return 0;let l=0;for(let i=3;i<p.length;i+=3)l+=Math.hypot(p[i]-p[i-3],p[i+1]-p[i-2]);return l/Math.hypot(e.w,e.h)};
    const cost=this.steps.map(e=>{const l=len(e);return l?.15+Math.min(1.2,l*1.3):.25}),sum=cost.reduce((a,b)=>a+b,0);
    this.draw=Math.min(secs,sum);this.length=this.draw+2;const f=sum?this.draw/sum:0;let t=0;this.ends=cost.map(c=>t+=c*f);this.i=0;this.stage=new Stage();this.im=null;
    const k=clamp(Math.max(W,H),720,RMAX)/Math.max(W,H),even=v=>Math.max(240,Math.round(v*k/2)*2);this.c=mk(even(W),even(H));this.x=this.c.getContext('2d');this.end=picture();this.mask=mk(1,1);this.mx=this.mask.getContext('2d')}
  fit(c){const o=this.c,k=Math.min(o.width/c.width,o.height/c.height),w=c.width*k,h=c.height*k,near=o.width-w<3&&o.height-h<3;this.x.fillStyle='#fff';this.x.fillRect(0,0,o.width,o.height);this.x.imageSmoothingQuality='high';near?this.x.drawImage(c,0,0,o.width,o.height):this.x.drawImage(c,(o.width-w)/2,(o.height-h)/2,w,h)}
  async to(t){
    if(this.first){await this.stage.put(this.first);this.first=null}
    while(this.i<this.steps.length&&this.ends[this.i]<=t+1e-6){await this.stage.put(this.steps[this.i],this.im);this.im=null;this.i++}
    if(this.i>=this.steps.length)return this.fit(this.end);
    const e=this.steps[this.i],a=this.i?this.ends[this.i-1]:0,u=clamp((t-a)/(this.ends[this.i]-a)),p=e.op?.p,s=this.stage.c;
    if(!p||p.length<6||e.op.t==='bucket')return this.fit(s);
    this.im||=await decode(e);if(!this.im)return this.fit(s);
    const m=this.mask,x=this.mx,k=s.width/e.w,n=Math.max(2,Math.ceil(p.length/3*u)),o=e.op,shape=o.t==='shape';if(m.width!==s.width||m.height!==s.height){m.width=s.width;m.height=s.height}
    x.globalCompositeOperation='copy';x.drawImage(s,0,0);x.globalCompositeOperation='source-over';x.save();x.beginPath();
    const path=new Path2D();for(const f of o.m?[1,0]:[0])for(let i=0;i<n;i++){const X=(f?e.w-p[i*3]:p[i*3])*k,Y=p[i*3+1]*k;i?path.lineTo(X,Y):path.moveTo(X,Y)}
    // the finished step shows only where the stroke has been so far
    x.fillStyle=x.strokeStyle=x.createPattern(this.placed(e,s),'no-repeat');x.lineCap=x.lineJoin='round';if(shape)x.fill(path);else{x.lineWidth=o.s*k*(o.t==='highlighter'?1.2:1.06)+3;x.stroke(path)}x.restore();this.fit(m)}
  placed(e,s){if(this.pe===e)return this.pc;this.pe=e;const c=this.pc=mk(s.width,s.height),x=c.getContext('2d');x.drawImage(s,0,0);x.drawImage(this.im,e.b[0],e.b[1]);return c}
}

/* ---------- MP4 video ---------- */
function mp4(chunks,cfg,w,h,fps){
  const te=new TextEncoder(),u8=(...a)=>a,u16=(...a)=>a.flatMap(v=>[v>>8&255,v&255]),u32=(...a)=>a.flatMap(v=>[v>>>24&255,v>>>16&255,v>>>8&255,v&255]),str=s=>[...te.encode(s)],zero=n=>Array(n).fill(0);
  const bx=(t,...p)=>{const b=p.flat();return u32(b.length+8).concat(str(t),b)},full=(t,v,f,...p)=>bx(t,u32(v<<24|f),...p),many=(a,f)=>{const o=[];for(const v of a)for(const q of f(v))o.push(q);return o};
  const N=chunks.length,ts=1000*fps,step=1000,dur=N*step,mat=u32(0x10000,0,0,0,0x10000,0,0,0,0x40000000),cs=cfg.colorSpace||{},P={bt709:1,bt470bg:5,smpte170m:6},T={bt709:1,smpte170m:6,'iec61966-2-1':13},M={rgb:0,bt709:1,bt470bg:5,smpte170m:6};
  const colr=bx('colr',str('nclx'),u16(P[cs.primaries]??1,T[cs.transfer]??1,M[cs.matrix]??1),u8(cs.fullRange?128:0));
  const moov=at=>bx('moov',full('mvhd',0,0,u32(0,0,ts,dur,0x10000),u16(0x100),zero(10),mat,zero(24),u32(2)),bx('trak',full('tkhd',0,3,u32(0,0,1,0,dur),zero(8),u16(0,0,0,0),mat,u32(w*65536,h*65536)),
    bx('mdia',full('mdhd',0,0,u32(0,0,ts,dur),u16(0x55c4,0)),full('hdlr',0,0,u32(0),str('vide'),zero(12),str('Sketch desk'),u8(0)),bx('minf',full('vmhd',0,1,zero(8)),bx('dinf',full('dref',0,0,u32(1),full('url ',0,1))),
      bx('stbl',full('stsd',0,0,u32(1),bx('avc1',zero(6),u16(1),zero(16),u16(w,h),u32(0x480000,0x480000,0),u16(1),zero(32),u16(24,0xffff),bx('avcC',[...new Uint8Array(cfg.description.buffer||cfg.description,cfg.description.byteOffset||0,cfg.description.byteLength)]),colr)),
        full('stts',0,0,u32(1,N,step)),full('stss',0,0,u32(chunks.filter(c=>c.key).length),many(chunks.map((c,i)=>c.key?i+1:0).filter(Boolean),v=>u32(v))),full('stsc',0,0,u32(1,1,N,1)),full('stsz',0,0,u32(0,N),many(chunks,c=>u32(c.d.length))),full('stco',0,0,u32(1,at)))))));
  const head=bx('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41')),size=chunks.reduce((a,c)=>a+c.d.length,0),at=head.length+moov(0).length+8;
  return new Blob([new Uint8Array([...head]),new Uint8Array(moov(at)),new Uint8Array(u32(size+8).concat(str('mdat'))),...chunks.map(c=>c.d)],{type:'video/mp4'})}
async function film(reel,onstep,stopped){ // null if stopped
  const fps=30,w=reel.c.width,h=reel.c.height,n=Math.max(1,Math.round(reel.length*fps)),out=[];let cfg=null,bad=null,use=null;
  const no=new Error('This PC could not make an MP4 video.');if(!window.VideoEncoder)throw no;
  for(const hardwareAcceleration of['no-preference','prefer-software'])for(const codec of['avc1.640028','avc1.4d0028','avc1.42e028']){const c={codec,width:w,height:h,framerate:fps,bitrate:8e6,hardwareAcceleration,avc:{format:'avc'}};if(!use&&(await VideoEncoder.isConfigSupported(c).catch(()=>0))?.supported)use=c}
  if(!use)throw no;
  const enc=new VideoEncoder({output:(c,m)=>{const d=new Uint8Array(c.byteLength);c.copyTo(d);out.push({d,key:c.type==='key'});if(m?.decoderConfig?.description)cfg=m.decoderConfig},error:e=>bad=e});
  try{enc.configure(use);
    for(let i=0;i<n;i++){if(stopped())return null;if(bad)throw no;await reel.to(i/fps);const f=new VideoFrame(reel.c,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});enc.encode(f,{keyFrame:i%60===0});f.close();onstep((i+1)/n);do await new Promise(r=>setTimeout(r,0));while(enc.encodeQueueSize>6&&!bad)}
    await enc.flush();if(bad||!cfg||out.length!==n)throw no;return mp4(out,cfg,w,h,fps)
  }catch(e){throw e===no?e:no}finally{if(enc.state!=='closed')enc.close()}}

/* ---------- the Time-lapse window ---------- */
const TL={on:false,stop(){TL.run=(TL.run||0)+1},async open(){
  if(drawing||mv)return;if(REC.count<1)return say('Draw something first. The time-lapse records as you draw.');
  const d=$('tl'),c=$('tlc'),go=$('tlgo'),bar=$('tlbar'),note=$('tlnote'),sv=$('tlsave'),len=$('tllen');let reel=null,t=0,going=false,saving=false;const steps=await REC.steps();
  const show=()=>{const x=c.getContext('2d');if(c.width!==reel.c.width||c.height!==reel.c.height){c.width=reel.c.width;c.height=reel.c.height}x.drawImage(reel.c,0,0)};
  const label=()=>{go.textContent=going?'Pause':t>=(reel?.length||1)?'Play Again':'Play';for(const q of[go,len])q.disabled=saving;sv.textContent=saving?'Stop':'Save Video…'};
  async function play(){const me=TL.run=(TL.run||0)+1;if(!reel||t>=reel.length){reel=new Reel(steps,+len.value);t=0}going=true;label();let last=performance.now();
    while(me===TL.run){await reel.to(t);if(me!==TL.run)return;show();bar.value=t/reel.length;if(t>=reel.length){going=false;label();return}await new Promise(r=>requestAnimationFrame(r));const n=performance.now();t=Math.min(reel.length,t+Math.min(.1,(n-last)/1000));last=n}}
  const pause=()=>{TL.stop();going=false;label()};
  const about=()=>{const r=new Reel(steps,+len.value);note.textContent=`${REC.count} step${REC.count===1?'':'s'}, ${Math.round(r.length)} seconds`};
  go.onclick=()=>going?pause():play();len.onchange=()=>{TL.stop();reel=null;t=0;about();play()};
  sv.hidden=!file.video;sv.onclick=async()=>{
    if(saving){saving=false;return}pause();saving=true;label();
    try{const r=await file.video(async()=>{reel=new Reel(steps,+len.value);t=0;return film(reel,p=>{bar.value=p;show();note.textContent=`Making the video… ${Math.round(p*100)}%`},()=>!saving||!d.open)});note.textContent=r?'Saved '+r:'The video was not saved.'}
    catch(e){note.textContent=e?.message||'The video could not be saved.'}
    saving=false;reel=null;t=0;label()};
  $('tlx').onclick=()=>d.close();d.onclose=()=>{TL.stop();saving=false;reel=null;view.focus?.()};
  about();d.showModal();play()}};
