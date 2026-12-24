// Paper is W x H pixels. Strokes are kept as data (ops) as well as pixels, so they can be replayed and taught.
let W=1700,H=2200;const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
// willReadFrequently keeps artwork in normal memory: graphics memory can be wiped when Windows runs low, which blanked layers
const mk=(w=W,h=H)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d',{willReadFrequently:true});return c};
// pm: how thin a light touch gets (1 = pressure ignored). tip: soft or textured stamp. al: ink per stamp.
const TOOLS={
  pen:{n:'Pen',size:8,op:1,pm:.18,step:.1},
  gpen:{n:'G Pen',size:14,op:1,pm:.02,step:.08},
  round:{n:'Pen (Even Line)',size:6,op:1,pm:1,step:.1},
  brush:{n:'Ink Brush',size:36,op:1,pm:.06,step:.05},
  pencil:{n:'Pencil',size:7,op:.85,pm:.55,tip:'grain',al:[.25,.6],step:.22},
  charcoal:{n:'Charcoal',size:44,op:.8,pm:.5,tip:'grain',al:[.1,.45],step:.16},
  marker:{n:'Marker',size:36,op:.85,pm:.8,blend:'multiply',step:.08},
  highlighter:{n:'Highlighter',size:50,op:.85,blend:'multiply'},
  water:{n:'Watercolor',size:80,op:.5,pm:.5,tip:'wet',al:[.12,.3],blend:'multiply',step:.07},
  airbrush:{n:'Airbrush',size:130,op:.8,pm:1,tip:'soft',al:[.06,.14],step:.09},
  eraser:{n:'Eraser',size:50,op:1,pm:1,step:.08,erase:1},
  softeraser:{n:'Eraser (Soft)',size:120,op:1,pm:1,tip:'soft',al:[.06,.14],step:.09,erase:1},
  shape:{n:'Fill Shape',size:4,op:1}
};
const BRUSHES=Object.keys(TOOLS).filter(k=>k!=='shape'),SMIN=1,SMAX=500;
for(const k in TOOLS)Object.assign(TOOLS[k],{min:SMIN,max:SMAX});
const buf=mk(),bx=buf.getContext('2d'),tmp=mk(),tx=tmp.getContext('2d');
const D={layers:[],cur:0,paper:'#ffffff',ops:[],past:[],next:[],live:null,dirty:true,onchange(){}};
let nid=1;
const layer=(name)=>{const c=mk();return{id:nid++,name,c,x:c.getContext('2d'),show:true,op:1,blend:'source-over'}};
const active=()=>D.layers[D.cur];

// grainy pencil tip, tinted per colour
const grain=(()=>{const c=mk(64,64),x=c.getContext('2d'),d=x.createImageData(64,64);let s=9;for(let i=0;i<4096;i++){s=(s*16807)%2147483647;const px=i%64-31.5,py=(i>>6)-31.5,r=Math.hypot(px,py)/32;d.data[i*4+3]=r<1?(s/2147483647>.42?255:60)*Math.min(1,(1-r)*2.6):0}x.putImageData(d,0,0);return c})();
const tips={};
function tip(t,col){const k=t+col;if(tips[k])return tips[k];const c=mk(64,64),x=c.getContext('2d');
  if(t==='grain')x.drawImage(grain,0,0);else if(t==='wet'){const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(.7,'rgba(0,0,0,.6)');g.addColorStop(.88,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}else{const g=x.createRadialGradient(32,32,0,32,32,32);for(let i=0;i<=8;i++)g.addColorStop(i/8,`rgba(0,0,0,${Math.pow(1-i/8,2)})`);x.fillStyle=g;x.fillRect(0,0,64,64)}
  x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,64,64);if(Object.keys(tips).length>60)for(const q in tips)delete tips[q];return tips[k]=c}

class Stroke{
  constructor(o){this.o=o;this.T=TOOLS[o.t]||TOOLS.pen;this.pts=[];this.left=0;this.box=[W,H,0,0];this.seed=1;bx.clearRect(0,0,W,H)}
  grow(x,y,r){const b=this.box;b[0]=Math.min(b[0],x-r);b[1]=Math.min(b[1],y-r);b[2]=Math.max(b[2],x+r);b[3]=Math.max(b[3],y+r)}
  add(x,y,p=1){
    const P=this.pts,n=P.length;if(n&&Math.hypot(x-P[n-1][0],y-P[n-1][1])<.6)return;P.push([x,y,p]);
    if(this.o.t==='shape'){this.lasso();return}
    if(!n){this.seg([x,y,p],[x,y,p],[x+.01,y,p]);return}
    const a=P[n-1],m=[(a[0]+x)/2,(a[1]+y)/2,(a[2]+p)/2],q=n>1?P[n-2]:a,k=n>1?[(q[0]+a[0])/2,(q[1]+a[1])/2,(q[2]+a[2])/2]:a;this.seg(k,a,m)}
  end(){const n=this.pts.length;if(this.o.t!=='shape'&&n>1){const a=this.pts[n-2],b=this.pts[n-1];this.seg([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],b,b)}}
  lasso(){bx.clearRect(0,0,W,H);for(const m of this.o.m?[0,1]:[0]){bx.beginPath();const P=this.pts,n=P.length,X=x=>m?W-x:x;
    if(n>2){bx.moveTo(X((P[n-1][0]+P[0][0])/2),(P[n-1][1]+P[0][1])/2);P.forEach((p,i)=>{const q=P[(i+1)%n];bx.quadraticCurveTo(X(p[0]),p[1],X((p[0]+q[0])/2),(p[1]+q[1])/2);this.grow(X(p[0]),p[1],4)})}
    bx.fillStyle=this.o.c;bx.fill()}}
  seg(a,c,b){ // quadratic from a to b around c
    const t=this.o.t,S=this.o.s,L=Math.hypot(c[0]-a[0],c[1]-a[1])+Math.hypot(b[0]-c[0],b[1]-c[1]),at=u=>{const v=1-u;return[v*v*a[0]+2*u*v*c[0]+u*u*b[0],v*v*a[1]+2*u*v*c[1]+u*u*b[1],v*v*a[2]+2*u*v*c[2]+u*u*b[2]]};
    if(t==='highlighter'){const n=Math.max(1,Math.ceil(L/6)),nx=S*.10,ny=S*.5;bx.fillStyle=this.o.c;let q=at(0);for(let i=1;i<=n;i++){const r=at(i/n);for(const m of this.o.m?[0,1]:[0]){const X=x=>m?W-x:x;
        // chisel nib: hull of the slanted nib at both ends
        const e=[[q[0]-nx-2,q[1]+ny],[q[0]+nx-2,q[1]-ny],[q[0]+nx+2,q[1]-ny],[q[0]-nx+2,q[1]+ny]],f=e.map(v=>[v[0]+r[0]-q[0],v[1]+r[1]-q[1]]);
        const pt=hull(e.concat(f));bx.beginPath();pt.forEach((v,j)=>j?bx.lineTo(X(v[0]),v[1]):bx.moveTo(X(v[0]),v[1]));bx.closePath();bx.fill();this.grow(X(r[0]),r[1],S)}q=r}this.grow(this.o.m?W-a[0]:a[0],a[1],S);this.grow(a[0],a[1],S);return}
    const T=this.T,soft=!!T.tip,press=p=>T.pm+(1-T.pm)*p;
    const gap=Math.max(soft?.9:.5,S*(this.T.step||.1)),im=soft&&tip(T.tip,this.o.c);bx.fillStyle=this.o.c;if(!soft)bx.beginPath();
    let d=this.left;for(;d<=L;d+=gap){const q=at(L?d/L:0),r=S/2*press(q[2]);for(const m of this.o.m?[0,1]:[0]){const x=m?W-q[0]:q[0];
        if(soft){bx.globalAlpha=clamp(T.al[0]+T.al[1]*q[2]);if(T.tip==='grain'){this.seed=(this.seed*16807)%2147483647;const g=this.seed/2147483647*TAU;bx.save();bx.translate(x,q[1]);bx.rotate(g);bx.drawImage(im,-r,-r,r*2,r*2);bx.restore()}else bx.drawImage(im,x-r,q[1]-r,r*2,r*2)}
        else{bx.moveTo(x+r,q[1]);bx.arc(x,q[1],r,0,TAU)}this.grow(x,q[1],r+2)}}
    this.left=d-L;bx.globalAlpha=1;if(!soft)bx.fill()}
  paint(x){x.save();const k=this.o.k;if(k){x.beginPath();x.rect(...k);x.clip()}x.globalAlpha=this.o.o;x.globalCompositeOperation=this.T.erase?'destination-out':(this.T.blend||'source-over');x.drawImage(buf,0,0);x.restore()}
}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const h=Q=>{const o=[];for(const p of Q){while(o.length>1&&(o[o.length-1][0]-o[o.length-2][0])*(p[1]-o[o.length-2][1])-(o[o.length-1][1]-o[o.length-2][1])*(p[0]-o[o.length-2][0])<=0)o.pop();o.push(p)}o.pop();return o};return h(P).concat(h(P.reverse()))}

/* history: each entry swaps a rectangle of one layer, or runs a pair of functions */
const crop=(l,b)=>{const c=mk(b[2],b[3]);c.getContext('2d').drawImage(l.c,-b[0],-b[1]);return c};
function change(box,fn,op){
  const l=active(),x0=clamp(Math.floor(box[0]),0,W-1),y0=clamp(Math.floor(box[1]),0,H-1),b=[x0,y0,Math.max(1,clamp(Math.ceil(box[2]),1,W)-x0),Math.max(1,clamp(Math.ceil(box[3]),1,H)-y0)];
  let img=crop(l,b);fn(l.x);
  const swap=()=>{const now=crop(l,b);l.x.clearRect(b[0],b[1],b[2],b[3]);l.x.drawImage(img,b[0],b[1]);img=now};
  if(op)op.l=l.name;
  push({undo:swap,redo:swap,op,box:b,cost:b[2]*b[3]});
}
function push(e){D.past.push(e);D.next=[];if(e.op)D.ops.push(e.op);let c=0;for(let i=D.past.length-1;i>=0;i--){c+=D.past[i].cost||0;if(c>8e7||D.past.length-i>150){D.past.splice(0,i+1);break}}touch(e)}
function touch(e,undone){D.dirty=true;REC.note(e,undone);D.onchange()}
function undo(){const e=D.past.pop();if(!e)return;e.undo();if(e.op){const i=D.ops.lastIndexOf(e.op);if(i>=0)D.ops.splice(i,1)}D.next.push(e);touch(e,true)}
function redo(){const e=D.next.pop();if(!e)return;e.redo();if(e.op)D.ops.push(e.op);D.past.push(e);touch(e)}
function commit(s){s.end();const r=v=>Math.round(v*10)/10;change(s.box,x=>s.paint(x),{...s.o,p:s.pts.flatMap(p=>[r(p[0]),r(p[1]),Math.round(p[2]*100)/100])});D.live=null}
function setLayers(ls,cur){const a=D.layers,b=D.cur;const f=(l,c)=>()=>{D.layers=l;D.cur=clamp(c,0,l.length-1)};f(ls,cur)();push({undo:f(a,b),redo:f(ls,cur),cost:0})}

function flatten(x,k=1,paper=true){x.save();x.setTransform(k,0,0,k,0,0);if(paper){x.fillStyle=D.paper;x.fillRect(0,0,W,H)}for(const l of D.layers)if(l.show){x.globalAlpha=l.op;x.globalCompositeOperation=l.blend;x.drawImage(l.c,0,0)}x.restore()}
function picture(w=W){const c=mk(w,Math.round(w*H/W));const x=c.getContext('2d');x.imageSmoothingQuality='high';flatten(x,w/W);return c}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function bucket(X,Y,col,clip){
  const[c0,c1,c2,c3]=clip?[clip[0],clip[1],clip[0]+clip[2]-1,clip[1]+clip[3]-1]:[0,0,W-1,H-1];
  X=Math.floor(X);Y=Math.floor(Y);if(X<c0||Y<c1||X>c2||Y>c3)return;
  const px=picture().getContext('2d').getImageData(0,0,W,H).data,s=(Y*W+X)*4,R=px[s],G=px[s+1],B=px[s+2],seen=new Uint8Array(W*H),st=[X,Y];let a=X,b=Y,c=X,d=Y;
  const ok=i=>!seen[i]&&Math.abs(px[i*4]-R)+Math.abs(px[i*4+1]-G)+Math.abs(px[i*4+2]-B)<110;
  while(st.length){const y=st.pop();let x=st.pop();if(!ok(y*W+x))continue;while(x>c0&&ok(y*W+x-1))x--;let u=0,v=0;
    for(;x<=c2&&ok(y*W+x);x++){seen[y*W+x]=1;if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y;
      if(y>c1){const q=ok((y-1)*W+x);if(q&&!u)st.push(x,y-1);u=q}if(y<c3){const q=ok((y+1)*W+x);if(q&&!v)st.push(x,y+1);v=q}}}
  a=Math.max(c0,a-2);b=Math.max(c1,b-2);c=Math.min(c2,c+2);d=Math.min(c3,d+2);const w=c-a+1,h=d-b+1,o=mk(w,h),ox=o.getContext('2d'),im=ox.createImageData(w,h),[r,g,q]=rgb(col);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(seen[(y+b)*W+x+a]){const i=(y*w+x)*4;im.data[i]=r;im.data[i+1]=g;im.data[i+2]=q;im.data[i+3]=255}
  ox.putImageData(im,0,0);
  change([a,b,c+1,d+1],z=>{z.save();z.beginPath();z.rect(a,b,w,h);z.clip();z.globalCompositeOperation='destination-over';for(const[i,j]of[[2,0],[-2,0],[0,2],[0,-2]])z.drawImage(o,a+i,b+j);z.globalCompositeOperation='source-over';z.drawImage(o,a,b);z.restore()},{t:'bucket',c:col,s:1,o:1,p:[X,Y,1],...(clip?{k:clip}:{})});
}

/* ---------- replay: draws a list of strokes one after another, like a hand ---------- */
let playing=0;
function dense(P){ // [[x,y,p]] sparse -> smooth
  const n=P.length;if(n<3)return P;const shut=Math.hypot(P[0][0]-P[n-1][0],P[0][1]-P[n-1][1])<3,g=i=>shut?P[((i%(n-1))+n-1)%(n-1)]:P[clamp(i,0,n-1)],o=[];
  for(let i=0;i<n-1;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),k=Math.max(2,Math.min(24,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/9)));
    for(let j=0;j<k;j++){const u=j/k;o.push([0,1,2].map(q=>.5*(2*b[q]+(c[q]-a[q])*u+(2*a[q]-5*b[q]+4*c[q]-d[q])*u*u+(3*b[q]-a[q]-3*c[q]+d[q])*u*u*u)))}}
  o.push(P[n-1]);return o}
async function play(list,{speed=1,smooth=true}={}){
  const me=++playing,wait=()=>new Promise(r=>speed===Infinity||document.hidden?setTimeout(r,0):requestAnimationFrame(r));
  for(const o of list){
    if(me!==playing)return false;
    if(o.t==='bucket'){bucket(o.p[0],o.p[1],o.c,o.k);if(speed!==Infinity)await wait();continue}
    let P=[];for(let i=0;i<o.p.length;i+=3)P.push([o.p[i],o.p[i+1],o.p[i+2]]);if(smooth&&!o.sharp)P=dense(P);else if(o.sharp)P=P.flatMap((a,i)=>{const b=P[i+1];return b?Array.from({length:12},(_,k)=>[0,1,2].map(q=>mix(a[q],b[q],k/12))):[a]});
    const{p,l,sharp,...spec}=o,s=D.live=new Stroke(spec),n=speed===Infinity?1e9:Math.max(1,Math.ceil(P.length/clamp(P.length/3,6,34)*speed));
    for(let i=0;i<P.length;i++){s.add(...P[i]);if(i%n===n-1){D.dirty=true;await wait();if(me!==playing)break}}
    commit(s)}
  return me===playing}
/* page size: art keeps its scale and stays centred; undo brings the old page back whole */
function sheet(w,h){W=w;H=h;for(const c of[buf,tmp]){c.width=w;c.height=h}}
function resizePage(w,h,blank){
  w=Math.round(clamp(w,100,4000));h=Math.round(clamp(h,100,4000));
  const a=D.layers,b=D.cur,w0=W,h0=H,dx=Math.round((w-W)/2),dy=Math.round((h-H)/2);sheet(w,h);
  const n=a.map(l=>{const q=layer(l.name);q.show=l.show;q.op=l.op;q.blend=l.blend;if(!blank)q.x.drawImage(l.c,dx,dy);return q});
  const go=(l,c,x,y)=>()=>{D.layers=l;D.cur=c;sheet(x,y)};go(n,b,w,h)();
  push({undo:go(a,b,w0,h0),redo:go(n,b,w,h),op:{t:'page',w,h,dx,dy,new:blank?1:0,p:[]},cost:w0*h0})}
