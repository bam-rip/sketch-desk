// Run in the test copy of the program: draws with every kind of step, then checks the replay always ends on the drawing.
await booted;await new Promise(r=>setTimeout(r,500));
const out={},rest=(n=30)=>new Promise(r=>setTimeout(r,n));sheet(1700,2200);D.layers=[layer('Layer 1')];D.cur=0;D.past=[];D.next=[];D.ops=[];REC.load([]);
const st=async(t,c,s,o,p,m={})=>{const q=new Stroke({t,c,s,o,...m});for(const a of p)q.add(...a);const t0=performance.now();commit(q);(out.ms??=[]).push(performance.now()-t0);await rest()};
const wave=(y,h=80)=>Array.from({length:60},(_,i)=>[250+i*20,y+h*Math.sin(i/6),.3+.6*Math.abs(Math.sin(i/9))]);
const diff=(a,b)=>{const p=a.getContext('2d').getImageData(0,0,a.width,a.height).data,q=b.getContext('2d').getImageData(0,0,a.width,a.height).data;let s=0,m=0;for(let i=0;i<p.length;i++){const d=Math.abs(p[i]-q[i]);s+=d;if(d>40)m++}return[+(s/p.length).toFixed(3),m]};
const check=async()=>{const l=await REC.steps(),s=new Stage();for(const e of l)await s.put(e);const c=mk(...rsize(W,H)),x=c.getContext('2d');x.imageSmoothingQuality='low';x.scale(c.width/W,c.height/H);x.fillStyle='#fff';x.fillRect(0,0,W,H);for(const v of D.layers)if(v.show){x.globalAlpha=v.op;x.globalCompositeOperation=v.blend;x.drawImage(v.c,0,0)}return s.c.width===c.width&&s.c.height===c.height?diff(s.c,c):'size'};
let i=0;for(const t of BRUSHES.filter(t=>!TOOLS[t].erase))await st(t,PAL[(i*5+10)%24],TOOLS[t].size,TOOLS[t].op,wave(200+i++*180));
await st('eraser','#000000',60,1,Array.from({length:30},(_,i)=>[400+i*5,150+i*60,1]));out.strokes=[REC.count,await check()];
run('undo');run('undo');out.undo=[REC.count,await check()];run('redo');out.redo=[REC.count,await check()];
run('ladd');await st('shape','#1d5fd6',1,1,[[300,1500,1],[900,1300,1],[1200,1900,1],[500,2000,1]]);active().op=.5;active().blend='multiply';touch();out.blend=[REC.count,await check()];
bucket(50,50,'#ffe3d1');await st('gpen','#7b3fd1',30,1,wave(1000),{m:1});sel=[300,300,500,500];run('copy');run('paste');run('hflip');run('wipe');run('undo');sel=null;out.edits=[REC.count,await check()];
run('undo');run('lmrg');out.merge=[REC.count,await check()];active().show=false;touch();out.hidden=[REC.count,await check()];active().show=true;touch();
page(2000,1200);out.page=[REC.count,await check()];run('undo');out.pageUndo=[REC.count,await check()];run('redo');await st('pen','#d81e2c',20,1,wave(600,300));out.after=[REC.count,await check()];
const n0=REC.count,b0=REC.bytes;await REC.thin();out.thin=[n0,REC.count,b0,REC.bytes,await check()];
await st('brush','#2f9e44',60,1,wave(300,200));await store();out.end=[REC.count,await check(),D.layers.length];out.ms=out.ms.map(v=>Math.round(v)).join(' ');JSON.stringify(out)
