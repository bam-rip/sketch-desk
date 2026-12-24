// 16 x 16 icons drawn for this program, shaded like Windows 7: gradient body, coloured outline, light inner edge, soft shadow.
const GR={yl:['#fff7cf','#fbd45c','#dc9b1c'],bl:['#d6ebff','#62a4ec','#1c5cb5'],gr:['#dcf8c8','#68c04b','#2a7d20'],rd:['#ffd0c6','#ec5d4f','#a51a16'],pa:['#ffffff','#f6f9fd','#cfdcec'],me:['#ffffff','#c3ccd6','#7c8997'],wd:['#fbe3b4','#cd9446','#8a5420'],pk:['#ffe9ef','#f295ad','#c9546f'],dk:['#97a1ad','#4d5762','#20262d'],sk:['#fff3e4','#fbd9b5','#e2a873']};
const stops=c=>c.map((v,i)=>`<stop offset="${[0,.5,1][i]}" stop-color="${v}"/>`).join('');
document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+Object.entries(GR).map(([n,c])=>`<linearGradient id="g-${n}" x1=".2" y1="0" x2=".6" y2="1">${stops(c)}</linearGradient><linearGradient id="s-${n}" gradientUnits="userSpaceOnUse" x1="0" y1="1" x2="0" y2="15">${stops(c)}</linearGradient>`).join('')+'<radialGradient id="g-gl" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#d3eafc"/><stop offset="1" stop-color="#6fabe0"/></radialGradient></defs></svg>');
const OUT={yl:'#9c6a0c',bl:'#173f7d',gr:'#1d5c16',rd:'#7a100d',pa:'#6d7f95',me:'#4f5b68',wd:'#5f3812',pk:'#8e3049',dk:'#14181d',sk:'#8a5a2b',gl:'#3c5876'};
const f=(d,g,s=OUT[g])=>`<path d="${d}" fill="url(#g-${g})" stroke="${s}" stroke-width=".9" stroke-linejoin="round"/>`,
 l=(d,c,w=1)=>`<path d="${d}" fill="none" stroke="${GR[c]?`url(#s-${c})`:c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
 hi=(d,o=.85,w=.8)=>`<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`,
 el2=(x,y,rx,ry,g)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#g-${g})" stroke="${OUT[g]}" stroke-width=".9"/>`,
 thick=(d,g,w)=>l(d,OUT[g],w+1.4)+l(d,g,w);
const sheetI=f('M3.500 1.500h6l3 3v10h-9z','pa')+f('M9.500 1.500v3h3z','me','#6d7f95')+l('M5.500 7.500h5M5.500 9.500h5M5.500 11.500h3','#a9bbd0',.8);
const glass=thick('M10.600 10.600l3.200 3.200','wd',1.700)+el2(6.500,6.500,4.900,4.900,'gl')+`<circle cx="6.500" cy="6.500" r="4" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".7"/>`;
const plus=f('M10.500 8.500h2v2h2v2h-2v2h-2v-2h-2v-2h2z','gr')+hi('M11.200 9.300v1.700H9.300',.7),arr=(y,s,g)=>f(`M8 ${y}l5.500 ${s*6}H10v${s*6}H6v${-s*6}H2.500z`.replace(`v${-s*6}H2`,`v${-s*6}H2`),g);
const lay=(y,g)=>f(`M8 ${y}l6.500 3.200-6.500 3.200-6.500-3.200z`,g)+hi(`M3.500 ${y+3}l4.500-2.200 4 2`,.7);
const oL='M5.800 1.500v3H9.500a4.800 4.800 0 0 1 0 9.700H5v-2.800h4.300a2 2 0 0 0 0-4.100H5.800v3L.8 5.900z';
const flipX=s=>`<g transform="matrix(-1 0 0 1 16 0)">${s}</g>`;
const IC={
 new:sheetI+`<path d="M4 .3l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#ffd83d" stroke="#c98a09" stroke-width=".5"/>`,
 open:f('M1.500 13.500V3.500l1-1h3.500l1.500 1.500h5.500v3','yl')+f('M4 6h8.500v5H4z','pa')+f('M1.500 13.500L4 7.500h11.300L13 13.500z','yl')+hi('M4.600 8.400h9.300',.95),
 save:f('M1.500 2.500l1-1h10l2 2v10l-1 1h-11l-1-1z','bl')+hi('M2.400 3v10',.55)+f('M4.500 1.500h6.500v4.500H4.500z','me')+'<path d="M8.500 2.400h1.600v2.700H8.500z" fill="#24508f"/>'+f('M4 8.500h8v6H4z','pa')+l('M5.500 10.500h5M5.500 12.500h5','#8fb0d8',.8),
 undo:f(oL,'bl')+hi('M2.300 5.700L5 3.400M6 5.300h3.500a4 4 0 0 1 2.900 1.200',.75),redo:flipX(f(oL,'gr')+hi('M2.300 5.700L5 3.400M6 5.300h3.500a4 4 0 0 1 2.900 1.200',.75)),
 cut:thick('M5 1.700l4.700 8.300','me',1)+thick('M11 1.700L6.300 10','me',1)+[4.4,11.6].map(x=>`<circle cx="${x}" cy="12.300" r="2" fill="none" stroke="#7a100d" stroke-width="2.200"/><circle cx="${x}" cy="12.300" r="2" fill="none" stroke="#ee6a5c" stroke-width="1.100"/>`).join(''),
 copy:f('M1.500 1.500h6l2 2v7.500h-8z','pa')+l('M3.500 5h4M3.500 7h4','#a9bbd0',.8)+f('M6.500 5.500h5.500l2.500 2.500v6.500h-8z','pa')+f('M12 5.500V8h2.500z','me','#6d7f95')+l('M8.300 9.500h4.300M8.300 11h4.300M8.300 12.500h3','#5f97dc',.8),
 paste:f('M2 2.500h10v12H2z','wd')+f('M3.500 4h7v9h-7z','pa')+f('M4.800 1.300h4.400v2.700H4.800z','me')+f('M7.500 7h5l2 2v5.500h-7z','pa')+l('M9 10h3.500M9 12h3.500','#5f97dc',.8),
 zin:glass+l('M4.300 6.500h4.400M6.500 4.300v4.400','#1d8a1d',1.500),zout:glass+l('M4.300 6.500h4.400','#c22a20',1.500),zoom:glass+hi('M3.700 5.300a3 3 0 0 1 2-1.900',1,1.300),
 fit:f('M4.500 4h7v8h-7z','pa')+['M1 1h4L1 5z','M15 1v4l-4-4z','M15 15h-4l4-4z','M1 15v-4l4 4z'].map(d=>f(d,'bl')).join(''),
 full:f('M1 3h14v10H1z','pa')+hi('M1.800 3.900h12.400',1)+l('M3.500 6.500l1.300-1v5M10.700 6.500l1.300-1v5','bl',1.300)+'<circle cx="8" cy="6.800" r=".8" fill="#1c5cb5"/><circle cx="8" cy="9.600" r=".8" fill="#1c5cb5"/>',
 flip:f('M6.300 2.500v11H.8z','me')+f('M9.700 2.500v11h5.500z','bl')+hi('M10.600 6v6.700h2.900',.6)+'<path d="M8 .5v15" stroke="#c22a20" stroke-width="1" stroke-dasharray="2 1.200"/>',
 grid:f('M1.500 1.500h13v13h-13z','pa')+'<path d="M2 2h12v3.300H2z" fill="url(#g-bl)" opacity=".55"/>'+l('M5.700 2v12M10.300 2v12M2 5.700h12M2 10.300h12','#6f94c4',.9),
 ruler:f('M.8 11L11 .8l4.200 4.200L5 15.200z','yl')+l('M3.700 8.200l1.700 1.700M6 6l1.200 1.200M8.200 3.700l1.700 1.700M10.400 1.600l1.200 1.200','#7a5206',.9)+hi('M1.900 11L11 1.900',.8),
 mirror:f('M6.500 3.500Q.8 2 1.500 6q.4 2 2.500 2.300-2 1.200-1 3.500 1.300 2 3.500-.8z','bl')+f('M9.500 3.500Q15.200 2 14.500 6q-.4 2-2.500 2.300 2 1.200 1 3.500-1.300 2-3.500-.8z','bl')+'<path d="M8 1v14" stroke="#c22a20" stroke-width="1" stroke-dasharray="2 1.200"/>',
 press:thick('M1.500 13.800q3-2.600 6.500-.8t6.500-1','bl',1.300)+f('M11.300 .8l3 2.400-6.600 7.600-3.200 1.400.4-3.500z','dk')+hi('M11.300 2L5.900 8.600',.7)+f('M4.900 8.700l2.800 2.100-3.200 1.400z','me'),
 brush:f('M14.300 .8q1.400 1-.1 2.700L9 9.600 6.700 7.500l5.800-6q1-1.100 1.800-.7z','wd')+hi('M13.500 1.900L8.200 7.500',.7)+f('M5.700 8.500l1.400-1.400 2.300 2.200L8.200 10.700z','me')+f('M5.700 8.500l2.500 2.200Q8.500 14.800 1 15q2.200-1.700 2-3.700.2-2.500 2.700-2.800z','bl'),
 eraser:f('M9 1.500h2l4 3.700v2L8.300 14H5L1 10.200V9z','pk')+f('M1 9l3.900-3.700 5.600 5.300L8.300 14H5L1 10.200z','pa')+hi('M5.800 5L9.500 2.200h1.300l3 2.900',.8)+l('M8.500 14.700h6','#8b98a8',1),
 bucket:l('M4 7.500Q2.500 1.200 6.500 1.200T9.500 5','#4f5b68',1.500)+f('M7.700 3l6.500 5.300-6 6.200Q4.500 14 1.800 8.800z','me')+f('M7.700 3l6.500 5.300q-3.500 2-6.300 1.600T1.800 8.800z','bl')+f('M14.300 9.300q1.500 2.500 1 3.700-1 1.400-2 0-.4-1.300 1-3.700z','bl')+hi('M4.300 11.300q1.500 1.900 3.300 2.200',.8),
 dropper:f('M1.200 14.800l.7-3 5.700-5.700 2.300 2.300-5.700 5.700z','gl')+'<path d="M2.700 12.200l2.200-2.200h2.500L4 13.500l-1.700.3z" fill="#e0483c"/>'+f('M7 4.300l1-1 4.700 4.700-1 1z','dk')+f('M9.200 4.500l2.300-2.700q1.500-1.500 2.800-.2t-.1 2.900L11.500 6.800z','dk')+hi('M10.600 4l1.700-1.800',.8),
 select:'<path d="M1.500 1.500h13v13h-13z" fill="url(#g-bl)" fill-opacity=".28"/><path d="M1.500 1.500h13v13h-13z" fill="none" stroke="#fff" stroke-width="1.200"/><path d="M1.500 1.500h13v13h-13z" fill="none" stroke="#173f7d" stroke-width="1.200" stroke-dasharray="2.600 1.733"/>',
 move:f('M8 .7l3 3.500H9.300v2.500h2.500V5l3.500 3-3.500 3V9.300H9.300v2.500H11l-3 3.500-3-3.500h1.700V9.300H4.200V11L.7 8l3.500-3v1.700h2.500V4.200H5z','bl')+hi('M8 2v5.500M2.200 7.700h5',.55),
 line:thick('M2.500 13.500l11-11','bl',1.300)+el2(2.700,13.300,1.700,1.700,'pa')+el2(13.300,2.700,1.700,1.700,'pa'),
 rect:'<path d="M2.500 4h11v8h-11z" fill="#fff" stroke="#173f7d" stroke-width="2.800" stroke-linejoin="round"/>'+l('M2.500 4h11v8h-11z','bl',1.300),
 oval:'<ellipse cx="8" cy="8" rx="6" ry="4.600" fill="#fff" stroke="#173f7d" stroke-width="2.800"/><ellipse cx="8" cy="8" rx="6" ry="4.600" fill="none" stroke="url(#s-bl)" stroke-width="1.300"/>',
 frect:f('M1.500 3h13v10h-13z','bl')+hi('M2.400 3.900h11.200',.8)+'<path d="M2 3.500h12v3.700Q8 8.700 2 7.200z" fill="#fff" opacity=".28"/>',foval:el2(8,8,6.700,5.200,'bl')+'<ellipse cx="7.500" cy="5.500" rx="4.600" ry="2" fill="#fff" opacity=".42"/>',
 shape:f('M3 13.300Q.2 7.300 4 3.300t8 0 2.500 5.900-4.300 2.500T3 13.300z','bl')+'<path d="M3.500 6.500Q4.500 3 7 3.300t5 .7q1.500 1.600 1.200 3Q8 5.500 3.500 6.500z" fill="#fff" opacity=".38"/>',
 hand:f('M5.600 14.800L1.900 10Q1.300 8.300 2.800 8.200L5 9.900V3.600q.1-1.200 1-1.200t1 1.200V2.100q.1-1.200 1-1.200t1 1.200v1.100q.1-1.100 1-1.100t1 1.100V5q.1-1 .9-1t1 1v5.500l-1 4.300z','sk')+l('M7 3.600v4M9 3.200v4.400M11 4.900v2.900','#b27a40',.7)+hi('M3.100 9.300l2.900 3',.8),
 ladd:sheetI+plus,ldup:f('M1.500 1.500h8v10h-8z','pa')+f('M5.500 4.500h8v10h-8z','pa')+'<path d="M6.500 5.500h6v5h-6z" fill="url(#g-bl)"/><path d="M6.500 10.500l2-2.500 1.500 1.500 1-1 1.500 2z" fill="url(#g-gr)"/>',
 lmrg:lay(8.500,'bl')+lay(4.800,'pa')+f('M7 .6h2v3.200h1.800L8 6.900 5.200 3.800H7z','gr'),
 lup:arr(1.500,1,'gr')+hi('M8 2.900L4.900 6.600h2V12.700',.65),ldn:`<g transform="matrix(1 0 0 -1 0 16)">${arr(1.500,1,'bl')}</g>`+hi('M7 3.200v6.100H4.800',.65),
 ldel:thick('M3 3l10 10M13 3L3 13','rd',2.300)+hi('M2.900 2.500l4.300 4.300M12.700 2.700L9.300 6.100',.6),
 eye:f('M.8 8.300Q8-.2 15.200 8.300 8 15.800.8 8.300z','pa')+el2(8,8,3.300,3.300,'bl')+'<circle cx="8" cy="8" r="1.500" fill="#10161d"/><circle cx="6.900" cy="6.700" r=".9" fill="#fff"/>',
 lapse:f('M1.500 2.500h13v11h-13z','dk')+[2.700,6,9.300].map(x=>`<path d="M${x} 3.500h2v1.300h-2zM${x} 11.200h2v1.300h-2z" fill="#fff"/>`).join('')+'<path d="M12.300 3.500h1v1.300h-1zM12.300 11.200h1v1.300h-1z" fill="#fff"/>'+f('M2.500 5.700h11v4.600h-11z','bl')+f('M6.500 5.500l4.200 2.500-4.200 2.500z','pa'),
 swap:l('M3 9V4h7M8 2l2 2-2 2M13 7v5H6M8 10l-2 2 2 2','#3a5f94',1.300)
};
const icon=n=>`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">${IC[n]||''}</svg>`;
