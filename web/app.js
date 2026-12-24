const $=i=>document.getElementById(i),view=$('view'),vx=view.getContext('2d');
const el=(n,p={},...c)=>{const e=document.createElement(n);for(const[a,b]of Object.entries(p))a in e?e[a]=b:e.setAttribute(a,b);e.append(...c);return e};
const HEX=/^#[0-9a-f]{6}$/i,FILL={frect:1,foval:1};
const ST={brush:'Brush',eraser:'Eraser',bucket:'Fill',dropper:'Eyedropper',select:'Select area',move:'Move layer or selection',line:'Line',rect:'Rectangle',oval:'Ellipse',frect:'Filled rectangle',foval:'Filled ellipse',shape:'Fill shape (draw an outline)',hand:'Hand',zoom:'Zoom'};
const KEYS={brush:'B',eraser:'E',bucket:'G',dropper:'I',select:'M',move:'V',line:'L',rect:'U',oval:'O',shape:'F',hand:'H',zoom:'Z'};
const HINT={brush:'Hold Shift for a straight line. Hold Space to move the page. [ and ] change the size.',eraser:'Drag to erase. [ and ] change the size.',bucket:'Click a closed area to fill it.',dropper:'Click the drawing to pick up its color.',select:'Drag a box. Drawing then stays inside it. Ctrl+D removes it.',move:'Drag to move the layer, or just the selected area.',line:'Hold Shift to snap the angle.',rect:'Hold Shift for a square.',oval:'Hold Shift for a circle.',frect:'Hold Shift for a square.',foval:'Hold Shift for a circle.',shape:'Draw an outline and it is filled in.',hand:'Drag to move around the page.',zoom:'Click to zoom in. Hold Alt and click to zoom out.'};
const PAL=['#000000','#404040','#7f7f7f','#bfbfbf','#ffffff','#7a3b1e','#c98a5e','#f3cdb0','#ffe3d1','#7f0000','#d81e2c','#ff6a5e','#ff8a1f','#ffc21a','#fff04a','#2f9e44','#8be28b','#12a5a5','#1d5fd6','#6db8ff','#1f2a6b','#7b3fd1','#f0559b','#ffb8d2'];
const SIZES=[1,1.5,2,3,4,5,7,10,12,15,20,25,30,40,50,70,100,150];
const PAGES=[['Letter paper',1700,2200],['Letter paper, sideways',2200,1700],['A4 paper',1654,2339],['Square',2000,2000],['Wide screen',1920,1080],['Phone screen',1080,1920]];
const U={tool:'brush',brush:'pencil',er:'eraser',fg:'#000000',bg:'#ffffff',hi:'#fff04a',steady:4,press:true,rulers:true,grid:false,mirror:false,hide:[],set:Object.fromEntries(BRUSHES.map(b=>[b,{s:TOOLS[b].size,o:TOOLS[b].op}]))};
const cb=()=>U.tool==='eraser'?U.er:U.brush,bs=()=>U.set[cb()],col=()=>U.tool==='brush'&&U.brush==='highlighter'?U.hi:U.fg;
let msgT;const say=t=>{$('msg').textContent=t;clearTimeout(msgT);msgT=setTimeout(()=>$('msg').textContent='',2800)};
let z=1,ox=0,oy=0,vw=1,vh=1,dpr=1,cur=null,flip=false,sel=null,mv=null,clip=null,file={};
const RL=()=>U.rulers?18:0,ZMIN=.05,ZMAX=16;

/* ---------- commands: one table drives menus, toolbar and shortcuts ---------- */
const page=(w,h,blank)=>{sel=null;resizePage(w,h,blank);fit();ui()};
const C={
 new:['New…','Ctrl+N',()=>file.new?file.new():newDlg()],open:['Open…','Ctrl+O',()=>file.open(),()=>file.open],save:['Save','Ctrl+S',()=>file.save(),()=>file.save],saveas:['Save As…','Ctrl+Shift+S',()=>file.as(),()=>file.as],pic:['Save as Picture (PNG)…','',()=>file.pic(),()=>file.pic],lapse:['Time-lapse…','Ctrl+T',()=>TL.open()],exit:['Exit','Alt+F4',()=>file.exit(),()=>file.exit],
 undo:['Undo','Ctrl+Z',()=>hist(undo),()=>D.past.length],redo:['Redo','Ctrl+Y',()=>hist(redo),()=>D.next.length],
 cut:['Cut','Ctrl+X',()=>{copy();wipe()}],copy:['Copy','Ctrl+C',()=>copy()],paste:['Paste as New Layer','Ctrl+V',()=>paste(),()=>clip],wipe:['Clear','Delete',()=>wipe()],all:['Select All','Ctrl+A',()=>{sel=[0,0,W,H];D.dirty=true}],desel:['Deselect','Ctrl+D',()=>{sel=null;D.dirty=true},()=>sel],
 psize:['Canvas Size…','',()=>sizeDlg()],hflip:['Flip Layer Horizontally','',()=>flipL()],
 zin:['Zoom In','Ctrl++',()=>zoom(1.25)],zout:['Zoom Out','Ctrl+-',()=>zoom(.8)],fit:['Fit to Window','Ctrl+0',()=>fit()],full:['Actual Size','Ctrl+1',()=>zoom(1/z)],
 flip:['Mirror the View','',()=>{ox=vw-(ox+W*z);flip=!flip},null,()=>flip],grid:['Grid','',()=>U.grid=!U.grid,null,()=>U.grid],ruler:['Rulers','',()=>U.rulers=!U.rulers,null,()=>U.rulers],mirror:['Symmetry Drawing','',()=>U.mirror=!U.mirror,null,()=>U.mirror],press:['Pen Pressure','',()=>U.press=!U.press,null,()=>U.press],
 ladd:['New Layer','Ctrl+Shift+N',()=>addL(),()=>D.layers.length<20],ldup:['Duplicate Layer','Ctrl+J',()=>dupL(),()=>D.layers.length<20],lmrg:['Merge Down','Ctrl+E',()=>mergeL(),()=>D.cur>0],lup:['Move Layer Up','',()=>ordL(1),()=>D.cur<D.layers.length-1],ldn:['Move Layer Down','',()=>ordL(-1),()=>D.cur>0],ldel:['Delete Layer','',()=>{setLayers(D.layers.filter((_,i)=>i!==D.cur),Math.max(0,D.cur-1))},()=>D.layers.length>1],lren:['Rename Layer…','F2',()=>setTimeout(()=>renL(D.cur))],
 keys:['Keyboard Shortcuts','F1',()=>box('Keyboard Shortcuts',[el('p',{textContent:Object.entries(KEYS).map(([t,k])=>k+'  '+ST[t]).join('\n')+'\nX  Swap colors\n[  ]  Smaller or bigger brush\nShift  Straight line\nSpace  Move the page\nMouse wheel  Zoom',style:'white-space:pre-line'})])],about:['About Sketch desk','',()=>box('About Sketch desk',[el('p',{textContent:'Sketch desk 1.2\nA simple drawing program.',style:'white-space:pre-line'})])]
};
for(const[id,n]of[['color','Color'],['preview','Brush Preview'],['brushes','Brush'],['control','Brush Control'],['nav','Navigator'],['layers','Layer'],['sizes','Brush Size']])C['w-'+id]=[n,'',()=>{U.hide=U.hide.includes(id)?U.hide.filter(x=>x!==id):[...U.hide,id]},null,()=>!U.hide.includes(id)];
const run=c=>{const q=C[c];if(!q||drawing||mv||(q[3]&&!q[3]()))return;closeMenu();q[2]();D.dirty=true;ui()};
const MENUS={File:['new','open',0,'save','saveas','pic',0,'lapse',0,'exit'],Edit:['undo','redo',0,'cut','copy','paste','wipe',0,'all','desel'],Canvas:['psize','mirror'],Layer:['ladd','ldup','lmrg','ldel',0,'lup','ldn',0,'hflip','lren'],View:['zin','zout','fit','full',0,'flip','grid','ruler'],Pen:['press'],Window:['w-color','w-preview','w-brushes','w-control',0,'w-nav','w-layers','w-sizes'],Help:['keys','about']};
let openM=null;const closeMenu=()=>{document.querySelector('.menu')?.remove();openM=null;for(const b of $('menubar').children)b.setAttribute('aria-expanded','false')};
function showMenu(n,focus){closeMenu();openM=n;const b=$('mb-'+n),r=b.getBoundingClientRect();b.setAttribute('aria-expanded','true');
  const m=el('div',{className:'menu',role:'menu'},...MENUS[n].map(c=>{if(!c)return el('hr');const q=C[c],on=q[4]?.(),x=el('button',{type:'button',disabled:!!(q[3]&&!q[3]()),onclick:()=>run(c),role:'menuitem'});x.innerHTML=on!==undefined?`<span class="ck">${on?'✓':''}</span>`:`<span style="display:grid">${IC[c]?icon(c):''}</span>`;x.append(q[0],el('kbd',{textContent:q[1]}));return x}));
  m.style.left=r.left+'px';m.style.top=r.bottom+'px';document.body.append(m);if(focus)m.querySelector('button:enabled')?.focus()}
$('menubar').append(...Object.keys(MENUS).map(n=>{const b=el('button',{type:'button',id:'mb-'+n,role:'menuitem',onpointerdown:e=>{e.preventDefault();openM===n?closeMenu():showMenu(n)},onpointerenter:()=>{if(openM&&openM!==n)showMenu(n)}});b.innerHTML=`<u>${n[0]}</u>${n.slice(1)}`;b.setAttribute('aria-label',n);return b}));
addEventListener('pointerdown',e=>{if(!e.target.closest('.menu,#menubar'))closeMenu()},true);addEventListener('blur',closeMenu);
const ib=(c,tip)=>{const b=el('button',{type:'button',className:'ib',title:tip||C[c][0].replace('…','')+(C[c][1]?' ('+C[c][1]+')':''),onclick:()=>run(c)});b.innerHTML=icon(c);b.dataset.c=c;b.setAttribute('aria-label',C[c][0]);return b},sep=()=>el('div',{className:'sep'});
$('toolbar').append(...['new','open','save',0,'undo','redo',0,'cut','copy','paste',0,'zin','zout','fit','full',0,'flip','grid','ruler','mirror',0,'press',0,'lapse'].map(c=>c?ib(c):sep()),sep(),el('label',{},'Correction',el('select',{id:'steady',title:'Smooths out a shaky hand',onchange:e=>{U.steady=+e.target.value;remember()}},...Array.from({length:11},(_,i)=>el('option',{value:i,textContent:i})))));
document.querySelectorAll('#P-nav .ib').forEach(b=>{const n=ib(b.dataset.c);b.replaceWith(n)});$('lbar').append(...['ladd','ldup','lmrg','lup','ldn','ldel'].map(c=>ib(c)));
$('strip').append(...['brush','eraser','bucket','dropper',0,'select','move',0,'line','rect','oval','frect','foval','shape',0,'hand','zoom'].map(t=>{if(!t)return sep();const b=el('button',{type:'button',className:'ib',title:ST[t]+(KEYS[t]?' ('+KEYS[t]+')':''),onclick:()=>pick(t)});b.innerHTML=icon(t);b.dataset.t=t;b.setAttribute('aria-label',ST[t]);return b}));
document.querySelectorAll('section h2').forEach(h=>{const id=h.parentNode.id.slice(2);h.append(el('button',{type:'button',textContent:'×',title:'Close (Window menu brings it back)',onclick:()=>run('w-'+id)}))});
function pick(t){if(drawing||mv)return;U.tool=t;ui()}

/* ---------- dialogs ---------- */
function box(t,body,ok){$('dt').textContent=t;$('db').replaceChildren(...body);$('no').hidden=!ok;$('dlg').onclose=()=>{const y=$('dlg').returnValue==='ok';$('dlg').returnValue='';if(y)ok?.();view.focus?.()};$('dlg').showModal()}
$('no').onclick=()=>$('dlg').close('');
function sizeForm(){const w=el('input',{type:'number',id:'dw',min:100,max:4000,value:W,required:true}),h=el('input',{type:'number',id:'dh',min:100,max:4000,value:H,required:true}),p=el('select',{id:'dp',onchange:()=>{const q=PAGES[p.value];if(q){w.value=q[1];h.value=q[2]}}},el('option',{value:'',textContent:'Custom'}),...PAGES.map((q,i)=>el('option',{value:i,textContent:q[0]})));p.value=String(PAGES.findIndex(q=>q[1]===W&&q[2]===H)).replace('-1','');w.oninput=h.oninput=()=>p.value='';
  return[el('label',{htmlFor:'dp',textContent:'Paper'}),p,el('label',{htmlFor:'dw',textContent:'Width (pixels)'}),w,el('label',{htmlFor:'dh',textContent:'Height (pixels)'}),h]}
const newDlg=(then)=>box('New Drawing',sizeForm(),()=>{const w=+$('dw').value,h=+$('dh').value;then?then(w,h):page(w,h,true)});
const sizeDlg=()=>box('Canvas Size',[...sizeForm(),el('p',{textContent:'Your drawing stays centered. Anything past the new edge is cut off.'})],()=>page(+$('dw').value,+$('dh').value));

/* ---------- edit and layer actions ---------- */
function hist(f){const w=W,h=H;f();if(w!==W||h!==H){sel=null;fit()}}
const area=()=>sel||[0,0,W,H],cropC=(l,a)=>{const c=mk(a[2],a[3]);c.getContext('2d').drawImage(l.c,-a[0],-a[1]);return c};
function copy(){const a=area();clip={c:cropC(active(),a),x:a[0],y:a[1]};try{clip.c.toBlob(b=>navigator.clipboard.write([new ClipboardItem({'image/png':b})]).catch(()=>{}))}catch{}}
function wipe(){const a=area();change([a[0],a[1],a[0]+a[2],a[1]+a[3]],x=>x.clearRect(...a),{t:'clear',c:'',s:1,o:1,p:[],k:a.slice()})}
const free=()=>{let i=1;while(D.layers.some(l=>l.name==='Layer '+i))i++;return'Layer '+i};
function insL(l){if(D.layers.length>=20)return say('20 layers is the limit');const n=D.layers.slice();n.splice(D.cur+1,0,l);setLayers(n,D.cur+1);ui()}
const addL=()=>insL(layer(free()));
function dupL(){const a=active(),l=layer(a.name+' copy');Object.assign(l,{op:a.op,blend:a.blend});l.x.drawImage(a.c,0,0);insL(l)}
function paste(){if(!clip)return;const l=layer(free());l.x.drawImage(clip.c,clip.x,clip.y);insL(l);U.tool='move'}
function mergeL(){const a=D.layers[D.cur-1],b=active(),l=layer(a.name);l.blend=a.blend;l.show=true;l.x.globalAlpha=a.op;if(a.show)l.x.drawImage(a.c,0,0);l.x.globalAlpha=b.op;l.x.globalCompositeOperation=b.blend;if(b.show)l.x.drawImage(b.c,0,0);l.x.globalAlpha=1;l.x.globalCompositeOperation='source-over';const n=D.layers.slice();n.splice(D.cur-1,2,l);setLayers(n,D.cur-1)}
function ordL(d){const n=D.layers.slice(),[l]=n.splice(D.cur,1);n.splice(D.cur+d,0,l);setLayers(n,D.cur+d)}
function flipL(){const a=area(),c=cropC(active(),a);change([a[0],a[1],a[0]+a[2],a[1]+a[3]],x=>{x.clearRect(...a);x.save();x.translate(a[0]+a[2],a[1]);x.scale(-1,1);x.drawImage(c,0,0);x.restore()},{t:'flip',c:'',s:1,o:1,p:[],k:a.slice()})}
function renL(i){const l=D.layers[i],s=$('lays').querySelector(`[data-i="${i}"] span`);if(!s)return;const q=el('input',{value:l.name,maxLength:40});let done=false;const end=y=>{if(done)return;done=true;if(y&&q.value.trim()&&q.value!==l.name){l.name=q.value.trim();touch()}lays()};s.replaceWith(q);q.select();q.onblur=()=>end(true);q.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')end(true);if(e.key==='Escape')end(false)}}

/* ---------- panels ---------- */
let hsv=[0,0,0];const toHSV=h=>{const[r,g,b]=rgb(h).map(v=>v/255),m=Math.max(r,g,b),d=m-Math.min(r,g,b);let u=hsv[0];if(d)u=(m===r?((g-b)/d+6)%6:m===g?(b-r)/d+2:(r-g)/d+4)/6;return[u,m?d/m:0,m]};
const toHex=([h,s,v])=>'#'+[5,3,1].map(n=>{const k=(n+h*6)%6;return Math.round((v-v*s*Math.max(0,Math.min(k,4-k,1)))*255).toString(16).padStart(2,'0')}).join('');
function setCol(c,keep){c=c.toLowerCase();if(U.tool==='brush'&&U.brush==='highlighter')U.hi=c;else U.fg=c;if(!keep)hsv=toHSV(c);colorUI();preview();remember()}
const wheelBase=(()=>{const c=mk(340,340),x=c.getContext('2d'),g=x.createConicGradient(0,170,170);for(let i=0;i<=12;i++)g.addColorStop(i/12,`hsl(${i*30} 100% 50%)`);x.strokeStyle=g;x.lineWidth=30;x.beginPath();x.arc(170,170,151,0,TAU);x.stroke();x.strokeStyle='#777';x.lineWidth=1.5;for(const r of[136,166]){x.beginPath();x.arc(170,170,r,0,TAU);x.stroke()}return c})();
const SQ=86; // half the side of the inner square
function colorUI(){const x=$('wheel').getContext('2d'),[h,s,v]=hsv,c=col();x.clearRect(0,0,340,340);x.drawImage(wheelBase,0,0);x.fillStyle=`hsl(${h*360} 100% 50%)`;x.fillRect(170-SQ,170-SQ,SQ*2,SQ*2);
  let g=x.createLinearGradient(170-SQ,0,170+SQ,0);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(170-SQ,170-SQ,SQ*2,SQ*2);g=x.createLinearGradient(0,170-SQ,0,170+SQ);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(170-SQ,170-SQ,SQ*2,SQ*2);x.strokeStyle='#777';x.lineWidth=1.5;x.strokeRect(170-SQ,170-SQ,SQ*2,SQ*2);
  for(const[px,py,r]of[[170+Math.cos(h*TAU)*151,170+Math.sin(h*TAU)*151,11],[170-SQ+s*SQ*2,170+SQ-v*SQ*2,8]])for(const[w,q]of[[5,'#000'],[2.5,'#fff']]){x.strokeStyle=q;x.lineWidth=w;x.beginPath();x.arc(px,py,r,0,TAU);x.stroke()}
  $('fg').style.background=c;$('bg').style.background=U.bg;if(document.activeElement!==$('hex'))$('hex').value=c.slice(1);const[r,q,b]=rgb(c);$('rgb').textContent=`R:${r} G:${q}\nB:${b}`}
let wh=null;$('wheel').onpointerdown=e=>{$('wheel').setPointerCapture(e.pointerId);const[x,y]=wp(e);wh=Math.hypot(x,y)>128?'h':'s';wm(e)};const wp=e=>{const r=$('wheel').getBoundingClientRect();return[(e.clientX-r.left)/r.width*340-170,(e.clientY-r.top)/r.height*340-170]};
const wm=e=>{if(!wh)return;const[x,y]=wp(e);if(wh==='h')hsv[0]=((Math.atan2(y,x)/TAU)+1)%1;else hsv=[hsv[0],clamp((x+SQ)/SQ/2),clamp((SQ-y)/SQ/2)];setCol(toHex(hsv),true)};$('wheel').onpointermove=wm;$('wheel').onpointerup=$('wheel').onpointercancel=()=>wh=null;
$('hex').oninput=e=>{const v='#'+e.target.value.replace('#','');if(HEX.test(v))setCol(v)};$('hex').onblur=colorUI;
const swap=()=>{const f=U.fg;U.fg=U.bg;U.bg=f;hsv=toHSV(col());colorUI();preview();remember()};$('swp').innerHTML=icon('swap');$('swp').onclick=$('bg').onclick=swap;
$('pal').append(...PAL.map(c=>el('button',{type:'button',title:c,style:'background:'+c,onclick:()=>setCol(c)})));
function sample(cv,b,size,color){ // draws an example stroke with the real brush engine
  const x=cv.getContext('2d'),w=cv.width,h=cv.height;if(D.live)return;const s=new Stroke({t:b,c:TOOLS[b].erase?'#8a8a8a':color,s:size,o:1}),n=40;for(let i=0;i<=n;i++){const u=i/n;s.add(w*(.1+.8*u),h*(.5+.24*Math.sin(u*TAU)),b==='round'?.8:Math.sin(Math.PI*clamp(u,.03,.97)))}s.end();x.clearRect(0,0,w,h);x.globalAlpha=U.set[b].o;x.drawImage(buf,0,0,w,h,0,0,w,h);x.globalAlpha=1;bx.clearRect(0,0,W,H)}
function preview(){if($('P-preview').hidden)return;sample($('prev'),cb(),Math.min(70,Math.max(1.5,bs().s*Math.min(1,z*2))),col())}
function listB(){const er=U.tool==='eraser';$('blist').replaceChildren(...BRUSHES.map(b=>{const c=mk(100,36);sample(c,b,clamp(TOOLS[b].size/3,3,20),'#000000');const q=el('button',{type:'button',onclick:()=>{if(TOOLS[b].erase){U.er=b;U.tool='eraser'}else{U.brush=b;U.tool='brush'}ui()}},el('b',{textContent:Math.round(U.set[b].s*10)/10}),TOOLS[b].n,c);q.setAttribute('role','option');q.dataset.b=b;return q}))}
const s2v=s=>Math.pow((s-SMIN)/(SMAX-SMIN),1/3),v2s=v=>{const s=SMIN+v*v*v*(SMAX-SMIN);return s<10?Math.round(s*2)/2:Math.round(s)};
function setSize(s){if(isFinite(s)){bs().s=clamp(s,SMIN,SMAX);brushUI();D.dirty=true;remember()}}
function brushUI(){const s=bs();$('size').value=s2v(s.s);if(document.activeElement!==$('sizen'))$('sizen').value=s.s;$('opac').value=$('opacn').value=Math.round(s.o*100);for(const q of $('blist').children){q.setAttribute('aria-selected',q.dataset.b===cb());q.firstChild.textContent=Math.round(U.set[q.dataset.b].s*10)/10}for(const q of $('sgrid').children)q.setAttribute('aria-pressed',+q.dataset.s===s.s);preview()}
$('size').oninput=e=>setSize(v2s(+e.target.value));$('sizen').oninput=e=>e.target.value&&setSize(+e.target.value);$('sizen').onblur=brushUI;$('opac').oninput=$('opacn').onchange=e=>{bs().o=clamp((+e.target.value||1)/100,.01,1);brushUI();remember()};
$('sgrid').append(...SIZES.map(s=>{const d=clamp(s*.55+1,1.5,20),b=el('button',{type:'button',title:s+' pixels',onclick:()=>setSize(s)},el('i',{style:`width:${d}px;height:${d}px`}),String(s));b.dataset.s=s;return b}));
const BN={'source-over':'Normal',multiply:'Multiply',screen:'Screen',overlay:'Overlay',lighter:'Add'};
function lays(){const a=active();$('lop').value=Math.round(a.op*100);$('lopn').textContent=Math.round(a.op*100)+'%';$('lbl').value=a.blend;
  $('lays').replaceChildren(...D.layers.map((l,i)=>{const t=mk(Math.max(6,Math.round(56*Math.min(W/H,1.1))),Math.round(56*Math.min(1,1.1*H/W)));t.getContext('2d').drawImage(l.c,0,0,t.width,t.height);const e=el('button',{type:'button',className:'ib',title:l.show?'Hide layer':'Show layer',onclick:v=>{v.stopPropagation();l.show=!l.show;touch();lays()}});e.innerHTML=l.show?icon('eye'):'';
    const d=el('div',{className:'lay',onpointerdown:v=>{if(!v.target.closest('button,input')&&D.cur!==i){D.cur=i;ui()}},ondblclick:v=>{if(!v.target.closest('button'))renL(i)}},e,t,el('span',{},l.name,el('small',{textContent:Math.round(l.op*100)+'% '+BN[l.blend]})));d.dataset.i=i;d.setAttribute('role','option');d.setAttribute('aria-selected',i===D.cur);return d}).reverse())}
$('lop').oninput=e=>{active().op=e.target.value/100;$('lopn').textContent=e.target.value+'%';D.dirty=true};$('lop').onchange=()=>{touch();lays()};$('lbl').onchange=e=>{active().blend=e.target.value;touch();lays()};
function enable(){document.querySelectorAll('.ib[data-c]').forEach(b=>{const q=C[b.dataset.c];b.disabled=!!(q[3]&&!q[3]());if(q[4])b.setAttribute('aria-pressed',!!q[4]())})}
const CUR={dropper:'crosshair',bucket:'crosshair',select:'crosshair',move:'move',hand:'grab',zoom:'zoom-in'};
function ui(){for(const s of document.querySelectorAll('section'))s.hidden=U.hide.includes(s.id.slice(2));$('left').hidden=!$('left').querySelector('section:not([hidden])');$('right').hidden=!$('right').querySelector('section:not([hidden])');
  for(const b of $('strip').querySelectorAll('.ib'))b.setAttribute('aria-pressed',b.dataset.t===U.tool);$('steady').value=U.steady;view.style.cursor=CUR[U.tool]||'crosshair';$('s4').textContent=HINT[U.tool]||'';hsv=toHex(hsv)===col()?hsv:toHSV(col());colorUI();brushUI();lays();enable();info();remember();D.dirty=true}
function info(){$('s1').textContent=`${W} × ${H} pixels`;$('s2').textContent=Math.round(z*100)+'%';$('s3').textContent=cur?`${Math.round(cur[0])}, ${Math.round(cur[1])}`:'';$('zs').value=Math.log(z/ZMIN)/Math.log(ZMAX/ZMIN)}

/* ---------- the page on the desk ---------- */
function fit(){const r=RL();z=clamp(Math.min((vw-r-36)/W,(vh-r-36)/H),ZMIN,ZMAX);ox=r+(vw-r-W*z)/2;oy=r+(vh-r-H*z)/2;D.dirty=true}
function zoom(f,x=vw/2,y=vh/2){const n=clamp(z*f,ZMIN,ZMAX);ox=x-(x-ox)*n/z;oy=y-(y-oy)*n/z;z=n;D.dirty=true}
$('zs').oninput=e=>zoom(ZMIN*Math.pow(ZMAX/ZMIN,+e.target.value)/z);
let first=true;const ro=new ResizeObserver(()=>{const r=$('desk').getBoundingClientRect(),a=vw,b=vh;dpr=devicePixelRatio||1;vw=r.width;vh=r.height;view.width=Math.round(vw*dpr);view.height=Math.round(vh*dpr);if(first){first=false;fit()}else{ox+=(vw-a)/2;oy+=(vh-b)/2}draw()});
let ants=0;setInterval(()=>{if(sel&&!document.hidden){ants=(ants+1)%8;D.dirty=true}},130);
const base=x=>x.setTransform(dpr*z*(flip?-1:1),0,0,dpr*z,dpr*(ox+(flip?W*z:0)),dpr*oy);
function draw(){
  D.dirty=false;const x=vx;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#d9d9d9';x.fillRect(0,0,view.width,view.height);base(x);x.imageSmoothingEnabled=z<2;x.imageSmoothingQuality='medium';
  x.save();x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=9*dpr;x.shadowOffsetX=x.shadowOffsetY=2*dpr;x.fillStyle='#fff';x.fillRect(0,0,W,H);x.restore();
  D.layers.forEach((l,i)=>{if(!l.show)return;x.globalAlpha=l.op;x.globalCompositeOperation=l.blend;let c=l.c;if(i===D.cur&&(D.live||mv)){tx.globalCompositeOperation='copy';tx.drawImage(l.c,0,0);tx.globalCompositeOperation='source-over';if(D.live)D.live.paint(tx);else{tx.clearRect(...mv.a);tx.drawImage(mv.c,mv.a[0]+mv.dx,mv.a[1]+mv.dy)}c=tmp}
    x.save();x.beginPath();x.rect(0,0,W,H);x.clip();x.drawImage(c,0,0);x.restore()});x.globalAlpha=1;x.globalCompositeOperation='source-over';
  if(U.grid&&z*100>6){x.strokeStyle='rgba(60,110,190,.4)';x.lineWidth=1/z;x.beginPath();for(let i=100;i<W;i+=100){x.moveTo(i,0);x.lineTo(i,H)}for(let i=100;i<H;i+=100){x.moveTo(0,i);x.lineTo(W,i)}x.stroke()}
  if(U.mirror){x.strokeStyle='#d0413a';x.lineWidth=1/z;x.setLineDash([8/z,5/z]);x.beginPath();x.moveTo(W/2,0);x.lineTo(W/2,H);x.stroke();x.setLineDash([])}
  if(sel){const[a,b,w,h]=sel,dx=mv?mv.dx:0,dy=mv?mv.dy:0;x.lineWidth=1/z;x.strokeStyle='#fff';x.strokeRect(a+dx,b+dy,w,h);x.strokeStyle='#000';x.setLineDash([4/z,4/z]);x.lineDashOffset=-ants/z;x.strokeRect(a+dx,b+dy,w,h);x.setLineDash([])}
  if(cur&&!pan&&(U.tool==='brush'||U.tool==='eraser')){const r=Math.max(1.5/z,bs().s/2);for(const[w,c]of[[2.4,'rgba(255,255,255,.8)'],[1,'#000']]){x.strokeStyle=c;x.lineWidth=w/z;x.beginPath();x.arc(cur[0],cur[1],r,0,TAU);x.stroke()}}
  if(U.rulers)rulers(x);bars();info();if(!drawing)navT||(navT=setTimeout(navDraw,60))}
function rulers(x){const R=18;x.setTransform(dpr,0,0,dpr,0,0);const st=[1,2,5,10,20,50,100,200,500,1000,2000].find(s=>s*z>=58)||5000,sub=st/(String(st)[0]==='2'?4:5);x.font='10px "Segoe UI",sans-serif';x.lineWidth=1;
  for(const v of[0,1]){const f=!v&&flip,at=n=>v?oy+n*z:ox+(f?W-n:n)*z,len=v?vh:vw,L=(v?H:W)*z,o=v?oy:ox;x.save();if(v)x.transform(0,1,1,0,0,0);x.fillStyle='#d0d0d0';x.fillRect(0,0,len,R);x.fillStyle='#fff';x.fillRect(o,0,L,R);x.strokeStyle='#808080';x.beginPath();x.moveTo(0,R-.5);x.lineTo(len,R-.5);
    const e=[(R-o)/z,(len-o)/z].map(n=>f?W-n:n).sort((a,b)=>a-b);for(let i=Math.ceil(e[0]/sub);i*sub<=e[1];i++){const p=Math.round(at(i*sub))+.5;x.moveTo(p,R);x.lineTo(p,Math.abs(i*sub/st%1)<.001?R-8:R-4)}x.stroke();x.fillStyle='#222';
    for(let i=Math.ceil(e[0]/st);i*st<=e[1];i++){const p=at(i*st);x.save();if(v){x.transform(0,1,1,0,0,0);x.translate(9,p+3);x.rotate(-Math.PI/2);x.textAlign='right';x.fillText(i*st,0,0)}else x.fillText(i*st,p+3,9);x.restore()}
    if(cur){x.fillStyle='#d0413a';x.fillRect(at(cur[v])-.5,0,1,R)}x.restore()}
  x.fillStyle='#f0f0f0';x.fillRect(0,0,R,R);x.strokeStyle='#808080';x.strokeRect(-.5,-.5,R,R)}
/* scroll bars */
const span=v=>{const s=(v?H:W)*z,V=v?vh:vw,pad=V*.6;return[-pad,s+pad,-(v?oy:ox),V]}; // range start, end, window start, window length
function bars(){for(const v of[0,1]){const t=$(v?'sv':'sh'),i=t.firstChild,L=v?vh:vw,[a,b,p,n]=span(v),lo=Math.min(a,p),T=Math.max(b,p+n)-lo,s=Math.max(24,n/T*L),q=(p-lo)/T*(L-s)/Math.max(1e-6,1-n/T);i.style[v?'height':'width']=s+'px';i.style[v?'top':'left']=clamp(q,0,L-s)+'px'}}
for(const v of[0,1]){const t=$(v?'sv':'sh');let g=null;t.onpointerdown=e=>{t.setPointerCapture(e.pointerId);const c=v?e.clientY:e.clientX,r=t.firstChild.getBoundingClientRect();if(e.target===t){const d=(c<(v?r.top:r.left)?1:-1)*(v?vh:vw)*.8;v?oy+=d:ox+=d;D.dirty=true}else g=c};t.onpointermove=e=>{if(g===null)return;const c=v?e.clientY:e.clientX,[a,b,,]=span(v),d=(c-g)*(b-a)/(v?vh:vw);g=c;v?oy-=d:ox-=d;D.dirty=true};t.onpointerup=t.onpointercancel=()=>g=null}
/* navigator */
let navT=0,NV=[1,0,0];function navDraw(){navT=0;if($('P-nav').hidden)return;const c=$('nav'),x=c.getContext('2d'),q=Math.min((c.width-16)/W,(c.height-16)/H),a=(c.width-W*q)/2,b=(c.height-H*q)/2;NV=[q,a,b];x.setTransform(1,0,0,1,0,0);x.fillStyle='#c4c4c4';x.fillRect(0,0,c.width,c.height);x.setTransform(q,0,0,q,a,b);x.fillStyle='#fff';x.fillRect(0,0,W,H);x.imageSmoothingQuality='high';for(const l of D.layers)if(l.show){x.globalAlpha=l.op;x.globalCompositeOperation=l.blend;x.drawImage(l.c,0,0)}x.globalAlpha=1;x.globalCompositeOperation='source-over';
  const r=RL(),p=toPage(r,r),s=toPage(vw,vh);x.strokeStyle='#e0352b';x.lineWidth=3/q;x.strokeRect(clamp(Math.min(p[0],s[0]),0,W),clamp(p[1],0,H),Math.abs(clamp(s[0],0,W)-clamp(p[0],0,W)),clamp(s[1],0,H)-clamp(p[1],0,H))}
let ng=false;const navGo=e=>{const c=$('nav'),r=c.getBoundingClientRect(),X=((e.clientX-r.left)/r.width*c.width-NV[1])/NV[0],Yy=((e.clientY-r.top)/r.height*c.height-NV[2])/NV[0];ox=vw/2-(flip?W-X:X)*z;oy=vh/2-Yy*z;D.dirty=true};$('nav').onpointerdown=e=>{ng=true;$('nav').setPointerCapture(e.pointerId);navGo(e)};$('nav').onpointermove=e=>ng&&navGo(e);$('nav').onpointerup=$('nav').onpointercancel=()=>ng=false;

/* ---------- drawing ---------- */
const toPage=(x,y)=>{const q=(x-ox)/z;return[flip?W-q:q,(y-oy)/z]},pos=e=>{const r=view.getBoundingClientRect();return toPage(e.clientX-r.left,e.clientY-r.top)};
const P=new Map();let pan=false,space=false,sx=0,sy=0,sp=.5,from=null,mode='',penSeen=false,pinch=null,isPen=false,drawing=false;
(function loop(){if(D.dirty)draw();requestAnimationFrame(loop)})();
function geo(t,a,b,sq){let[x0,y0]=a,[x1,y1]=b;if(sq&&t!=='line'){const m=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));x1=x0+Math.sign(x1-x0||1)*m;y1=y0+Math.sign(y1-y0||1)*m}if(sq&&t==='line'){const q=Math.round(Math.atan2(y1-y0,x1-x0)/(Math.PI/12))*Math.PI/12,l=Math.hypot(x1-x0,y1-y0);x1=x0+Math.cos(q)*l;y1=y0+Math.sin(q)*l}
  if(t.endsWith('oval'))return Array.from({length:97},(_,i)=>[(x0+x1)/2+Math.cos(i/96*TAU)*(x1-x0)/2,(y0+y1)/2+Math.sin(i/96*TAU)*(y1-y0)/2,.9]);const c=t==='line'?[[x0,y0],[x1,y1]]:[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]];return c.flatMap((p,i)=>{const n=c[i+1];return n?Array.from({length:24},(_,k)=>[mix(p[0],n[0],k/24),mix(p[1],n[1],k/24),.9]):[[...p,.9]]})}
const spec=()=>{const f=FILL[U.tool]||U.tool==='shape',t=f?'shape':['line','rect','oval'].includes(U.tool)?U.brush:cb();return{t,c:col(),s:f?1:U.set[t].s,o:f?1:U.set[t].o,...(U.mirror?{m:1}:{}),...(sel?{k:sel.slice()}:{})}};
const whole=a=>{const x=clamp(Math.round(Math.min(a[0],a[2])),0,W),y=clamp(Math.round(Math.min(a[1],a[3])),0,H),X=clamp(Math.round(Math.max(a[0],a[2])),0,W),Yy=clamp(Math.round(Math.max(a[1],a[3])),0,H);return X-x>1&&Yy-y>1?[x,y,X-x,Yy-y]:null};
view.onpointerdown=e=>{
  const r=view.getBoundingClientRect();if(document.activeElement!==document.body)document.activeElement.blur();if(e.clientX-r.left<RL()||e.clientY-r.top<RL())return;
  view.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(e.pointerType==='pen')penSeen=true;
  if(P.size===2){if(drawing){D.live=null;drawing=false}mv=null;pinch=null;pan=true;return}
  if(e.button===1||space||U.tool==='hand'||(penSeen&&e.pointerType==='touch')){pan=true;view.style.cursor='grabbing';return}
  if(e.button||P.size>1||D.live)return;const p=pos(e);from=p;
  if(U.tool==='zoom')return zoom(e.altKey?.7:1.4,e.clientX-r.left,e.clientY-r.top);if(U.tool==='dropper')return eyed(p);
  if(U.tool==='select'){drawing=true;mode='sel';sel=null;D.dirty=true;return}
  if(!active().show)return say('This layer is hidden. Click its eye to show it.');
  if(U.tool==='bucket'){if(p[0]>=0&&p[1]>=0&&p[0]<W&&p[1]<H)bucket(p[0],p[1],col(),sel?.slice());return}
  if(U.tool==='move'){const a=area().slice();mv={a,c:cropC(active(),a),dx:0,dy:0};return}
  drawing=true;mode=['line','rect','oval','frect','foval'].includes(U.tool)?'geo':e.shiftKey&&U.tool!=='shape'?'ruler':'free';isPen=e.pointerType==='pen';[sx,sy]=p;sp=!U.press?.85:isPen?e.pressure:.45;D.live=new Stroke(spec());if(mode!=='geo')D.live.add(sx,sy,mode==='ruler'?.8:sp);D.dirty=true};
view.onpointermove=e=>{
  cur=pos(e);D.dirty=true;const o=P.get(e.pointerId);if(!o)return;
  if(pan){P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size>1){const[a,b]=[...P.values()],r=view.getBoundingClientRect(),d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2-r.left,my=(a[1]+b[1])/2-r.top;if(pinch){ox+=mx-pinch[1];oy+=my-pinch[2];zoom(d/pinch[0],mx,my)}pinch=[d,mx,my]}else{ox+=e.clientX-o[0];oy+=e.clientY-o[1]}return}
  if(mv){mv.dx=Math.round(cur[0]-from[0]);mv.dy=Math.round(cur[1]-from[1]);return}if(!drawing)return;
  if(mode==='sel'){sel=whole([...from,...cur]);return}
  if(mode==='geo'||mode==='ruler'){const s=D.live=new Stroke(spec());for(const q of geo(mode==='ruler'?'line':U.tool,from,cur,mode==='geo'&&e.shiftKey))s.add(...q);return}
  const kk=1-U.steady*.085,ev=e.getCoalescedEvents?.();for(const c of ev?.length?ev:[e]){const q=pos(c),px=sx,py=sy;sx=mix(sx,q[0],kk);sy=mix(sy,q[1],kk);const v=Math.hypot(sx-px,sy-py)*z;sp=!U.press?.85:isPen?mix(sp,c.pressure,.5):mix(sp,clamp(1.05-v/34,.3,1),.18);D.live.add(sx,sy,sp)}};
const lift=e=>{P.delete(e.pointerId);if(pan){if(!P.size){pan=false;view.style.cursor=CUR[U.tool]||'crosshair'}pinch=null;return}
  if(mv){const m=mv;mv=null;if((m.dx||m.dy)&&e.type!=='pointercancel'){const[a,b,w,h]=m.a;change([Math.min(a,a+m.dx),Math.min(b,b+m.dy),Math.max(a,a+m.dx)+w,Math.max(b,b+m.dy)+h],x=>{x.clearRect(...m.a);x.drawImage(m.c,a+m.dx,b+m.dy)},{t:'move',c:'',s:1,o:1,p:[],k:m.a,dx:m.dx,dy:m.dy});if(sel)sel=whole([a+m.dx,b+m.dy,a+m.dx+w,b+m.dy+h])}D.dirty=true;return}
  if(!drawing)return;drawing=false;if(mode==='sel'){enable();D.dirty=true;return}const s=D.live;if(e.type==='pointercancel'){D.live=null;D.dirty=true;return}
  if(mode==='free'){const q=pos(e);for(let i=0;i<4;i++){sx=mix(sx,q[0],.5);sy=mix(sy,q[1],.5);sp*=isPen||!U.press?1:.72;s.add(sx,sy,sp)}}
  const b=s.box;if(s.pts.length&&b[2]>0&&b[3]>0&&b[0]<W&&b[1]<H)commit(s);else D.live=null;D.dirty=true};
view.onpointerup=lift;view.onpointercancel=lift;view.onpointerleave=()=>{if(!drawing){cur=null;D.dirty=true}};view.oncontextmenu=e=>{e.preventDefault();eyed(pos(e))};
function eyed(p){if(drawing||p[0]<0||p[1]<0||p[0]>=W||p[1]>=H)return;const c=mk(1,1),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1,1);for(const l of D.layers)if(l.show){x.globalAlpha=l.op;x.globalCompositeOperation=l.blend;x.drawImage(l.c,-Math.floor(p[0]),-Math.floor(p[1]))}const d=x.getImageData(0,0,1,1).data;setCol('#'+[0,1,2].map(i=>d[i].toString(16).padStart(2,'0')).join(''))}
view.addEventListener('wheel',e=>{e.preventDefault();const r=view.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0014),e.clientX-r.left,e.clientY-r.top)},{passive:false});
addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{
  if($('dlg').open||$('tl').open)return;const k=e.key.toLowerCase(),ty=e.target.matches?.('#hex,input[type=number],.lay input');
  if(openM){const M=Object.keys(MENUS),bs=[...document.querySelectorAll('.menu button:enabled')],i=bs.indexOf(document.activeElement);if(k==='escape'){closeMenu();return}if(k==='arrowright'||k==='arrowleft'){e.preventDefault();return showMenu(M[(M.indexOf(openM)+(k==='arrowright'?1:M.length-1))%M.length],true)}if(k==='arrowdown'||k==='arrowup'){e.preventDefault();return bs[(i+(k==='arrowdown'?1:bs.length-1)+(i<0&&k==='arrowup'?1:0))%bs.length]?.focus()}if(k==='enter')return}
  if(e.altKey&&!e.ctrlKey&&k.length===1){const m=Object.keys(MENUS).find(n=>n[0].toLowerCase()===k);if(m){e.preventDefault();showMenu(m,true)}return}
  if(e.ctrlKey||e.metaKey){if(ty&&'acvxz'.includes(k))return;const s=e.shiftKey,c={z:s?'redo':'undo',y:'redo',n:s?'ladd':'new',o:'open',s:s?'saveas':'save',x:'cut',c:'copy',a:'all',d:'desel',j:'ldup',e:'lmrg',t:'lapse','+':'zin','=':'zin','-':'zout','0':'fit','1':'full'}[k];if(c){e.preventDefault();run(c)}return}
  if(ty){if(k==='enter')e.target.blur();return}if(k==='f1'||k==='f2'){e.preventDefault();return run(k==='f1'?'keys':'lren')}if(k==='delete')return run('wipe');
  if(e.code==='Space'){space=true;e.preventDefault();view.style.cursor='grab';return}
  const t=Object.keys(KEYS).find(t=>KEYS[t].toLowerCase()===k);if(t&&!drawing)return pick(t);if(k==='x')swap();if(k==='['||k===']'){const s=bs().s,d=s<10?.5:s<50?2:10;setSize(k===']'?s+d:s-d)}});
addEventListener('keyup',e=>{if(e.code==='Space'){space=false;if(!pan)view.style.cursor=CUR[U.tool]||'crosshair'}});
addEventListener('paste',async e=>{if(e.target.matches?.('input'))return;const f=[...e.clipboardData?.files||[]].find(f=>f.type.startsWith('image/'));e.preventDefault();if(f)try{const im=await createImageBitmap(f);if(!clip||clip.c.width!==im.width||clip.c.height!==im.height){const c=mk(im.width,im.height);c.getContext('2d').drawImage(im,0,0);clip={c,x:Math.round((W-im.width)/2),y:Math.round((H-im.height)/2)}}}catch{}run('paste')});

/* ---------- keeps your last drawing and settings between sessions ---------- */
const DB='sketch-desk-app',KEY=DB;function remember(){try{localStorage.setItem(KEY,JSON.stringify(U))}catch{}}
const idb=(mode,fn)=>new Promise((ok,no)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore('d');q.onerror=()=>no(q.error);q.onsuccess=()=>{const t=q.result.transaction('d',mode),r=fn(t.objectStore('d'));t.oncomplete=()=>{q.result.close();ok(r.result)};t.onerror=()=>no(t.error)}});
const blob=c=>new Promise(r=>c.toBlob(r,'image/png'));let sv,ready=false;
const stored=new Set();let storing=Promise.resolve();const store=()=>storing=storing.then(store1);
async function store1(){try{const o={w:W,h:H,cur:D.cur,unsaved:!!D.unsaved,ops:D.ops.slice(-3000)};const steps=await REC.steps();o.L=await Promise.all(D.layers.map(async l=>({name:l.name,show:l.show,op:l.op,blend:l.blend,b:await blob(l.c)})));o.rec=steps.map(e=>e.id);const add=steps.filter(e=>!stored.has(e.id)),ids=new Set(o.rec),gone=[...stored].filter(i=>!ids.has(i));await idb('readwrite',s=>{for(const e of add)s.put({id:e.id,w:e.w,h:e.h,b:e.b,op:e.op,d:e.d},'r'+e.id);for(const i of gone)s.delete('r'+i);return s.put(o,'page')});for(const e of add)stored.add(e.id);for(const i of gone)stored.delete(i)}catch{}}
D.onchange=()=>{if(!ready)return;lays();enable();clearTimeout(sv);sv=setTimeout(store,900)};
async function boot(){
  try{const o=JSON.parse(localStorage.getItem(KEY));if(o){for(const b of BRUSHES)if(o.set?.[b])U.set[b]={s:clamp(+o.set[b].s||1,SMIN,SMAX),o:clamp(+o.set[b].o||1,.01,1)};for(const c of['fg','bg','hi'])if(HEX.test(o[c]))U[c]=o[c];if(ST[o.tool])U.tool=o.tool;if(TOOLS[o.brush]&&!TOOLS[o.brush].erase&&o.brush!=='shape')U.brush=o.brush;if(TOOLS[o.er]?.erase)U.er=o.er;U.steady=clamp(o.steady|0,0,10);for(const f of['press','rulers','grid','mirror'])if(typeof o[f]==='boolean')U[f]=o[f];if(Array.isArray(o.hide))U.hide=o.hide.filter(h=>C['w-'+h])}}catch{}
  let d,kept=[];try{d=await idb('readonly',s=>s.get('page'));const q=await idb('readonly',s=>s.getAll(IDBKeyRange.bound('r','s'))),m=new Map(q.map(e=>[e.id,e]));for(const e of q)stored.add(e.id);kept=(d?.rec||[]).map(i=>m.get(i))}catch{}
  try{if(d?.L?.length){sheet(d.w,d.h);const n=[];for(const q of d.L){const l=layer(q.name),im=await createImageBitmap(q.b);Object.assign(l,{show:q.show,op:q.op,blend:BN[q.blend]?q.blend:'source-over'});l.x.drawImage(im,0,0);n.push(l)}D.layers=n;D.cur=clamp(d.cur|0,0,n.length-1);D.ops=d.ops||[];D.unsaved=!!d.unsaved}}catch{D.layers=[];kept=[]}
  if(!D.layers.length){sheet(1700,2200);D.layers=[layer('Layer 1')];D.cur=0;kept=[]}
  REC.load(kept);ready=true;hsv=toHSV(col());listB();ui();ro.observe($('desk'))}
const booted=boot();
