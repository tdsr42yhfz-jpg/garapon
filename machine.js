// A single source of truth for the lip, clip and flight. Coordinates are
// measured in the projected SVG, not in CSS pixels. The felt is 15 below ground.
const outlets={
 wood:    {x:168.16,y:313.16,angle:32.19,depth:29,ground:376,friction:214,bounce:.24},
 gold:    {x:207,y:298,angle:24,depth:36,ground:369,friction:165,bounce:.19},
 festival:{x:201,y:303,angle:22,depth:37,ground:369,friction:166,bounce:.23},
 clear:   {x:208,y:297,angle:24,depth:35,ground:370,friction:148,bounce:.28},
 retro:   {x:198,y:301,angle:20,depth:37,ground:371,friction:145,bounce:.27},
 future:  {x:201,y:296,angle:23,depth:36,ground:369,friction:160,bounce:.22}
}
// The same opening defines the bore and the visible side of the ball path.
// SVG units for the classic drum are measured on the projected octagon.
function releaseMask(x,y,angle,rx,ry){
 return '<clipPath id="release"><path transform="translate('+x+' '+y+') rotate('+angle+')" d="M-'+rx+' 0 A'+rx+' '+ry+' 0 0 1 '+rx+' 0 H180V180H-180V0Z"/></clipPath>'
}
const marbleLayer='<ellipse class="contact" cy="391" rx="22" ry="5" opacity="0"/><g clip-path="url(#release)"><g class="marble" visibility="hidden"></g></g>'
// Cabinet finishes: stain, opacity over oak, enamel band, velvet, hardware.
const finishes={
 standard:['#773312',.16,'#542008','#a51918','brass'],
 christmas:['#840919',.81,'#063f30','#0b6040','gold'],
 finale:['#080a10',.90,'#181719','#50121b','gold'],
 newyear:['#9d0710',.90,'#fff1df','#af1118','gold'],
 valentine:['#3d140c',.74,'#6b2d34','#c87185','rose'],
 white:['#def2fb',.90,'#47789e','#71bada','silver'],
 sakura:['#ffd4da',.82,'#ad526e','#df93ac','rose'],
 golden:['#317830',.71,'#174d2b','#318a44','gold'],
 summer:['#b6772e',.12,'#1c3865','#1d4376','brass'],
 halloween:['#291037',.78,'#110e18','#a74514','copper'],
 autumn:['#752110',.65,'#4e1b0f','#83231b','copper'],
 golf:['#74481c',.15,'#004b38','#075b3d','brass']
}
const alloys={
 brass:['#39220e','#804312','#bc8138','#e6b466','#ffebad','#fff9e1'],
 gold:['#48270c','#945017','#d29426','#ffcc53','#fff1a4','#fffde8'],
 silver:['#24303e','#485668','#7b94a8','#b3cfdf','#deefff','#fff'],
 copper:['#401c14','#873819','#ba6134','#e79b6b','#ffdbb3','#fff3dc'],
 rose:['#532926','#955143','#c78066','#f0b19a','#ffe2ce','#fff9ed']
}
function classic(t){
 const {x,y,angle}=outlets.wood
 const [stain,opacity,band,velvet,alloy]=finishes[t.id]||finishes.standard
 const [dark,low,mid,warm,light,white]=alloys[alloy]
 const iron=[dark,low,warm,light,white,warm,mid,low,dark,mid,light,warm,low]
 const rolled=[low,light,white,warm,mid,low,dark,mid,warm,low]
 const grain=(name,angle,extra='')=>'<pattern id="'+name+'" width="460" height="460" patternUnits="userSpaceOnUse" x="-230" y="-230" patternTransform="rotate('+angle+')"><image href="oak.jpg" width="460" height="460"/><rect width="460" height="460" fill="'+stain+'" opacity="'+opacity+'"/>'+extra+'</pattern>'
 const stops=colors=>colors.map((s,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+s+'"/>').join('')
 const grad=(id,colors,x=1,y=1)=>'<linearGradient id="'+id+'" x2="'+x+'" y2="'+y+'">'+stops(colors)+'</linearGradient>'
 const radial=(id,colors,cx=.35,cy=.25,r=.79)=>'<radialGradient id="'+id+'" cx="'+cx+'" cy="'+cy+'" r="'+r+'">'+stops(colors)+'</radialGradient>'
 const paint=c=>c==='none'||c.startsWith('#')?c:'url(#'+c+')'
 const shape=(s,f,b='none',w=1)=>'<'+s+' fill="'+paint(f)+'" stroke="'+paint(b)+'" stroke-width="'+w+'"/>'
 const path=(d,...args)=>shape('path d="'+d+'"',...args)
 const rect=(x,y,w,h,r,...args)=>shape('rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"',...args)
 const disc=(x,y,r,...args)=>shape('circle cx="'+x+'" cy="'+y+'" r="'+r+'"',...args)
 const oval=(x,y,w,h,...args)=>shape('ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'"',...args)
 const group=(tr,body)=>'<g transform="'+tr+'">'+body+'</g>'
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const oct=r=>'M'+repeat(8,i=>{const a=(i+.5)*Math.PI/4;return [r*Math.cos(a),r*Math.sin(a)].join(',')+' '})+'Z'
 const use=(id,x,y,s=1,a=0)=>'<use href="#'+id+'" transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')"/>'
 const screw=(x,y,s=1)=>use('screw',x,y,s,(x*11+y*3)%150)
 const stripe=(x,y,w,h)=>rect(x,y,w,h,h/3,'rolled',dark,.6)
 const ring=(r,f,s='none',w=1)=>disc(0,0,r,f,s,w)
 const stand='M282 403Q301 354 304 208A36 36 0 0 1 376 208Q380 354 398 403Z'
 const finish=({white:'.32',sakura:'.28',newyear:'.43',finale:'.40',christmas:'.29'})[t.id]||'.15'
 const stamp=seasonalBand(t,band,light)
 // Buffed radial machining on the spindle; tiny wedges approximate a polished annulus.
 const turned=repeat(48,i=>{
  const a=i*2*Math.PI/48,brilliance=Math.max(0,Math.sin(2*a+.68))**7
  const color=brilliance>.1?white:dark
  return '<path transform="rotate('+i*7.5+')" d="M0 0V-34L4.64 -34Z" fill="'+color+'" opacity="'+(.15+.68*brilliance+.06*Math.cos(a*16))+'"/>'
 })
 const foot=x=>rect(x,449,58,16,6,'#1c120f')+stripe(x+1,453,56,6)
 const shoe=x=>rect(x,420,37,26,3,'metal',dark)+rect(x+2,422,33,22,2,'none',light,.7)+screw(x+18,433,.84)
 const cheek=path('M-54 -163L-48 -171L48 -171L54 -163L46 -154L18 -150L10 -146H-10L-18 -150L-46 -154Z','metal',dark,1.2)+
  path('M-51 -163L-46 -169H45L51 -163','none',white,.9)+path('M-34 -159H-12L0 -153L12 -159H34','none',low,.9)+screw(-40,-162,.82)+screw(40,-162,.82)+screw(0,-161,.92)
 // Contoured amber varnish and a narrow bevel on every stave.
 const pores=repeat(56,i=>{
  const x=-172+i*6.23,offset=i%6-3
  return path('M'+x+' -174q'+offset+' 70 0 119t0 119t0 119','none',i%3?'#431a0520':'#ffeac536',i%3?.72:1.1)
 })
 const cushion='M46 396L80 369H205L232 396Z'
 return `<svg data-x="${x}" data-y="${y}" viewBox="0 0 650 490" xmlns="http://www.w3.org/2000/svg" class="machine" aria-label="八角木製ガラポン抽選機">
 <defs>
 ${grad('metal',iron,.93,.55)}${grad('cross',iron,1,0)}${grad('rolled',rolled,0,1)}
 ${grad('reverse',iron.slice().reverse(),.35,.92)}${grad('rim',[dark,mid,white,light,mid,low,warm],.25,.89)}
 ${grad('bronze',[dark,low,mid,light,low,dark],1,0)}
 ${grad('velvet',[band,velvet,velvet],0,1)}${grad('cut',[dark,stain,low,light],0,1)}
 ${grad('polish',['#ffefca55','#f6b68411','#3f170612','#210d055e','#16080588'],.64,1)}
 ${grad('plinth',['#0e0404ab','#17060448','#14090815','#0f050776','#160602bf'],0,1)}
 ${grad('upright',['#1f0902a6','#fff3ce28','#4a201200','#1d060761','#100204a2'],1,0)}
 ${grad('glint',['#ffffff00','#ffffff66','#ffffff00','#ffffff00','#ffffff32','#ffffff00'],1,.32)}
 ${radial('stud',[white,light,warm,low,dark,mid])}
 ${radial('knob',['#fff9ec',t.grip,t.grip,t.grip,t.grip,band,t.grip],.31,.18,.92)}
 ${radial('orbLight',['#fffffca0','#fffefb19','#4100000c','#14040470','#100403b3','#ffdbad4a'],.32,.25,.78)}
 ${radial('shadow',['#100501da','#11050092','#00000000'],.5,.5,.5)}
 ${radial('bevel',['#10050100','#13040100','#13040100','#1e07003d','#100501a6'],.5,.5,.52)}
 ${radial('hole',['#030101','#0b0401','#241003','#502513'],.5,.55,.55)}
 ${grain('grain',0)}${grain('sideGrain',90)}${grain('plank',90,rect(0,0,460,460,0,'#18070355'))}
 <g id="screw">${ring(6,'#1a0d08')}${disc(.6,1,5.55,'rim')}${ring(4.7,'stud',low,.4)}${path('M-3.6 .7H3.6','none',light,.95)}${path('M-3.7 -.3H3.7','none',dark,1.35)}</g>
 <g id="hex">${path('M-10 -6V6L0 12L10 6V-6L0 -12Z','metal',dark,.9)}${ring(7,'reverse',white,.6)}${ring(4.5,'stud',dark,.75)}</g>
 <g id="keeper">${cheek}</g>
 <clipPath id="face"><path d="${oct(176)}"/></clipPath>
 <clipPath id="bore"><circle r="24"/></clipPath>
 ${releaseMask(x,y,angle,28.4,9.77)}
 </defs>
 ${oval(316,454,313,35,'shadow')}${foot(96)}${foot(514)}
 ${rect(71,409,523,46,8,'plank','#190902',1.6)}${rect(71,409,523,46,8,'plinth')}
 ${stripe(76,446,513,4)}${rect(79,439,506,3,1,'#170805')}
 ${path('M65 413L128 371H529L596 413Z','plank','#321708',2)}
 ${path('M65 413L128 371H529L596 413Z','polish')}
 ${oval(310,405,226,20,'shadow')}${oval(144,413,122,27,'shadow')}
 ${rect(63,410,535,13,4,'plank',dark)}${stripe(63,410,535,5)}${stripe(66,420,529,3)}
 ${shoe(76)}${shoe(552)}${stripe(138,429,390,3)}
 ${path('M205 387L220 202H283L294 387Z','grain',dark,2)}${stripe(201,382,93,8)}
 <g class="side"></g>
 <g class="port">
  ${ring(28,'cut','#241001',1.2)}${ring(25.5,'reverse',dark,.6)}
  ${ring(24,'plank','#1c0803',1)}
  <g clip-path="url(#bore)">${ring(25,'bevel')}${disc(0,-8,23.5,'hole','#130903',1.2)}</g>
  ${path('M-22 15Q0 39 22 15','none',light,1.1)}
 </g>
 <g transform="translate(340 205) scale(.91 1)">
  <g class="rotor">
   ${path(oct(196),'plank',dark,1.7)}${path(oct(192),'rim',light,.8)}
   ${path(oct(187),'metal',dark,.9)}${path(oct(181),'plank',white,.66)}
   ${path(oct(176),'grain',dark,1.5)}
   <g clip-path="url(#face)">
    ${pores}
    ${repeat(7,i=>rect(-175+i*50,-180,50,360,0,['#ffeba30c','#33090112','#ffb78112'][i%3],'#24080440',1.1)+path('M'+(-174+i*50)+' -175v350','none','#fff4dc5e',.9))}
   </g>
   ${ring(151,'none',dark,2)}${ring(149,'none',light,.9)}${ring(143,'none',low,1.2)}
   ${stamp}
   ${repeat(8,i=>use('keeper',0,0,1,i*45))}
   ${ring(74,'none',dark,1.5)}${ring(71,'none',light,.75)}
   ${ring(65,'none','metal',3)}${ring(61,'none',dark,1)}
   ${ring(111,'none','#ffd48a70',.9)}${ring(109,'none','#170e0855',1)}
   ${repeat(8,i=>group('rotate('+45*i+')',screw(0,-82,.68)))}
   ${path(oct(192),'polish')}
   <path d="${oct(184)}" fill="url(#glint)" opacity="${finish}"/>
  </g>
  ${ring(148,'bevel')}
  ${path('M-153 -8A153 153 0 0 1 109 -107Q-56 -147 -153 -8','#fff5d64a')}
  ${path('M-118 91Q0 194 127 72A150 150 0 0 1 -118 91','#16090730')}
  ${oval(10,34,96,112,'shadow')}
 </g>
 ${path('M257 398Q279 335 280 203Q283 165 328 165L362 198L382 398Z','plank',dark,1.2)}
 ${path('M257 398Q279 335 280 203Q283 165 328 165L362 198L382 398Z','#15070285')}
 ${path(stand,'grain',dark,2)}${path(stand,'upright')}
 ${path('M289 393Q307 318 311 207H369Q373 318 391 393','none','metal',3)}
 ${path('M310 373L323 267H357L370 373Q340 365 310 373Z',band,'rim',2)}
 ${path('M315 365L327 272H353L365 365Q340 359 315 365Z','none',light,.85)}
 ${t.id==='standard'?path('M340 287L345 318L340 350L335 318Z','metal'):(t.id==='newyear'?disc(340,317,15,'#9c1413',warm,1):'')+themeArt.place(t.mark,340,317,.98)}
 ${oval(340,404,101,17,'shadow')}${rect(278,381,124,27,4,'metal',dark)}${rect(291,385,98,15,3,'bronze',light,.8)}
 ${screw(303,392)}${screw(377,392)}${stripe(269,402,142,11)}${stripe(266,412,148,6)}
 ${oval(339,219,63,67,'shadow')}
 ${disc(331,205,51,'bronze',dark,1.4)}${disc(340,205,51,'metal',dark,.85)}
 ${disc(340,205,48,'reverse',light,1.2)}${disc(340,205,44,band,dark,1)}
 ${repeat(6,i=>group('rotate('+i*60+' 340 205)',screw(340,166,.68)))}
 ${disc(340,205,34,'#140904',light,1.5)}
 ${oval(148,423,121,23,'shadow')}
 ${rect(37,391,207,38,10,'plank',dark,1.5)}${rect(37,391,207,38,10,'plinth')}
 ${stripe(37,418,207,7)}
 ${path('M38 393L70 359Q74 355 82 355H203Q212 355 216 361L245 393Q246 402 237 402H46Q35 402 38 393','metal',dark,1.6)}
 ${path('M50 393L77 362H208L233 393Z',dark,light,1)}
 ${path(cushion,'velvet',low,.9)}
 ${repeat(12,i=>path('M'+(82+i*11)+' 371l-7 22','none','#ffc49c1c',.8))}
 ${path('M49 392L76 361H208','none',white,1.45)}
 ${path('M54 390L79 365H207L227 390L208 376H79Z','#19020460')}
 ${marbleLayer}
 ${stripe(35,394,211,10)}${rect(48,404,185,13,3,band,'rim',1)}
 ${stripe(77,409,128,2)}${screw(59,410,.7)}${screw(222,410,.7)}
 <g class="arm">
  <g transform="translate(340 205) rotate(-29)">
   ${rect(0,-11,187,36,15,'#16090369')}
   ${path('M-7 -15L26 -23L145 -14L178 -22L192 -2L178 24L145 19L28 27L-7 20Z','bronze',dark,1.2)}
   ${path('M-6 -20L22 -24Q93 -18 152 -17L179 -22V18L153 13L26 20L-6 17Z','rolled',mid,1)}
   ${path('M15 -21L151 -15','none',white,1.6)}
   ${path('M34 -12L149 -9Q155 -3 149 4L34 9Q27 0 34 -12','reverse',dark,.8)}
   ${path('M37 -9L146 -7Q151 -2 146 1L37 6Q32 0 37 -9',band,white,.65)}
   ${path('M47 -2H136','none',warm,1.3)}
   ${disc(177,0,26,'metal',dark,1.2)}${disc(177,0,23,'reverse',light,1)}
  </g>
  ${rect(490,102,46,38,14,'rolled',dark,1.2)}
  ${repeat(3,i=>oval(498+i*5,120,9,20,'cross',dark,.7))}
  ${oval(501,120,11,21,'cross',low,.7)}${oval(510,122,9,20,'rolled',dark,.7)}
  <g class="gripFinish">${disc(543,125,36,'knob','#220d07',1.7)}${disc(543,125,35.5,'orbLight')}
  ${path('M516 108Q523 91 549 93Q523 99 523 116Z','#ffffff73')}
  ${oval(528,104,6,3,'#ffffffd8')}${path('M538 157Q564 159 575 130Q570 160 538 157',light)}
  </g><circle cx="543" cy="125" r="58" fill="transparent" class="handle"/>
 </g>
 <g transform="translate(340 205)">
  ${ring(34,'metal',dark,1.1)}${turned}
  ${ring(31,'none',white,.8)}${ring(29,'none',low,1.3)}
  ${ring(22,'reverse',dark,1.2)}${ring(19,'metal',white,.7)}${use('hex',0,0,1.24,14)}
 </g>
 <g class="arrow" fill="${light}"><path d="M574 172Q601 226 568 284" stroke="${light}" stroke-width="4" stroke-dasharray="9 11" fill="none"/><path d="M553 300L560 261 590 280Z"/></g>
 </svg>`
}
function woodTurn(svg,deg){
 const side=svg.parts.side??=svg.querySelector('.side')
 if(!side.childNodes.length){
  // Local coordinates on each wooden side keep the grain and bands attached as it turns.
  const url=k=>'url(#'+svg.dataset.prefix+k+')'
  const stripe=(x,w,fill)=>'<rect x="'+x+'" y="0" width="'+w+'" height="150" fill="'+url(fill)+'"/>'
  side.innerHTML=('<g><rect width="80" height="150" fill="'+url('sideGrain')+'" stroke="#1c08038c" stroke-width="1.5"/>'+
   stripe(0,80,'upright')+stripe(3,8,'cross')+stripe(15,1.6,'metal')+stripe(65,1.6,'metal')+stripe(70,8,'cross')+
   '<path d="M0 1H80M0 148H80" stroke="#ffefce70" stroke-width="1.4"/><rect width="80" height="150" fill="#150903"/></g>').repeat(8)
 }
 const points=svg.points??=Array.from({length:8},()=>[0,0])
 const radians=deg*Math.PI/180
 for(let i=0;i<8;i++){
  const a=(i+.5)*Math.PI/4+radians
  points[i][0]=340+178*Math.cos(a)
  points[i][1]=205+196*Math.sin(a)
 }
 // Project the circular cut directly onto the panel between vertices 2 and 3.
 // It foreshortens with the panel and disappears on the back of the drum.
 const port=svg.parts.port??=svg.querySelector('.port')
 const [ax,ay]=points[2],[bx,by]=points[3]
 const tx=(ax-bx)/150,ty=(ay-by)/150
 const visible=ty*.8-tx*.13>0
 port.style.display=visible?'':'none'
 if(visible){
  const x=bx+.38*(ax-bx)-44,y=by+.38*(ay-by)-7.15
  const a=.776681,b=.629894
  port.setAttribute('transform','matrix('+[tx*a+.8*b,ty*a+.13*b,tx*b-.8*a,ty*b-.13*a,x,y].join(' ')+')')
 }
 points.forEach(([x,y],i)=>{
  const [u,v]=points[(i+1)%8],panel=side.children[i]
  const tx=(u-x)/150,ty=(v-y)/150
  const visible=ty*80-tx*13<0
  panel.style.display=visible?'':'none'
  if(!visible)return
  panel.setAttribute('transform','matrix(-1 -.1625 '+tx+' '+ty+' '+x+' '+y+')')
  panel.lastElementChild.setAttribute('opacity',Math.max(0,.29-.31*tx+.09*ty))
 })
}
const models={wood:'木製クラシック',gold:'ゴールド高級',festival:'紅白お祭り',clear:'透明クリア',retro:'球体レトロ',future:'近未来デジタル'}
let serial=0
const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function machine(c){
 const key='svg'+(++serial)+'_'
 const t=themeFor(c)
 const svg=c.model==='wood'?classic(t):seasonalMachine(modern(c),t)
 return svg.replaceAll('href="#','href="#'+key).replaceAll('id="','id="'+key).replaceAll('url(#','url(#'+key).replace('<svg ','<svg data-prefix="'+key+'" data-model="'+c.model+'" ')
}
function modern(c){
 const t=themeFor(c)
 const type=c.model,g=type==='gold',f=type==='festival',cy=type==='future',r=type==='retro',glass=type==='clear'
 const accent=cy||glass?c.metal:f?'#e21e27':r?'#146755':'#77330c'
 const finish=finishes[t.id],alloy=t.id==='standard'?(g?'gold':f||r?'brass':'silver'):finish[4]
 const [black,low,mid,high,light,white]=alloys[alloy]
 const metal=[black,mid,light,white,high,mid,low,black,mid,light,low]
 const lining=t.id==='standard'?(cy?'#15384a':f?'#c52a22':r?'#155044':glass?'#1c5868':'#7b0b1a'):finish[3]
 const url=k=>'url(#'+k+')'
 const paint=k=>k[0]==='#'||k==='none'?k:url(k)
 const group=(trans,body)=>'<g transform="'+trans+'">'+body+'</g>'
 const spokes=(n,body)=>loop(n,i=>group('rotate('+360*i/n+')',body))
 const path=(d,fill,stroke='none',width=1)=>'<path d="'+d+'" fill="'+paint(fill)+'" stroke="'+paint(stroke)+'" stroke-width="'+width+'"/>'
 const oval=(x,y,w,h,fill,stroke='none',width=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+paint(fill)+'" stroke="'+paint(stroke)+'" stroke-width="'+width+'"/>'
 const circle=(x,y,w,...args)=>oval(x,y,w,w,...args)
 const ring=(w,stroke,width)=>circle(0,0,w,'none',stroke,width)
 const bar=(x,y,w,h,rad,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" fill="'+paint(fill)+'"/>'
 const poly=(n,size)=>'M'+loop(n,i=>[size*Math.cos((i+.5)*2*Math.PI/n),size*Math.sin((i+.5)*2*Math.PI/n)].join(',')+' ')+'Z'
 function grad(id,colors,kind='linearGradient',params='x2="0" y2="1"'){
  return '<'+kind+' id="'+id+'" '+params+'>'+colors.map((color,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+color+'"/>').join('')+'</'+kind+'>'
 }
 const radial=(id,colors)=>grad(id,colors,'radialGradient','cx=".33" cy=".24" r=".78"')
 const bolt=circle(0,0,5.2,black)+circle(0,0,4.4,'pearl')+path('M-3 0H3','none',black,1.2)
 const stud=(x,y)=>group('translate('+x+' '+y+') rotate(35)',bolt)
 const defs=grad('edge',metal)+grad('metal',metal,'linearGradient','x2=".9" y2=".48"')+grad('reverse',metal.slice().reverse())+
 grad('nap',[black,lining,lining,'#100708'])+radial('pearl',[white,light,high,mid,black,low])+
 radial('depth',['#fff7da55','#f7ffdf08','#07202000','#050b1473','#0b071589'])+
 grad('coat',['#ffffff55','#efebc012','#200f0d00','#0c0f1b58','#10080288'],'linearGradient','x2=".75" y2="1"')+
 grad('shell',['#100a0c',mid,low,black,mid,high,black])+grad('tube',metal,'linearGradient','x2="1" y2="0"')+grad('satin',['#fff9cc','#ab5311','#fffbb6','#ffc93a','#fffde3','#a15b10'],'linearGradient','x2="1" y2=".5"')+
 grad('lacquer',['#540306','#ec2a22','#ff9280','#cf1616','#6e0006'])+grad('dark',['#0d1723','#39475a','#090e14','#455563','#0a0b11'])+
 radial('hub',[white,high,mid,low,light,black,high])+radial('orb',['#ffffff','#edffff65','#9ccde81a','#09213677','#bcf7ff9a'])+
 radial('knob',['#fff',accent,accent,'#121117','#8e9195'])+loop(5,i=>radial('ball'+i,['#fff',colors[i],colors[i],'#27212a']))+
 '<radialGradient id="floor"><stop stop-opacity=".8"/><stop offset="1" stop-opacity="0"/></radialGradient>'
 const base=g?bar(102,398,460,62,13,'dark')+bar(87,417,490,21,8,'edge')+bar(121,447,420,8,3,'satin'):
 f?bar(86,394,476,65,8,'lacquer')+loop(12,i=>bar(97+i*39,400,17,49,1,'#fff7ee'))+bar(74,384,503,20,5,'edge')+bar(78,448,493,13,3,'edge'):
 r?oval(330,434,213,31,'edge')+oval(330,421,207,27,'dark','edge',5)+path('M246 423Q310 410 315 350H365Q365 405 434 423Z','tube'):
 glass?bar(83,409,480,43,20,'edge')+bar(90,419,465,7,3,accent)+bar(138,389,385,25,12,'tube'):
 path('M69 429L158 384H506L593 429 554 456H103Z','dark','edge',5)+path('M87 429H550L570 418','none',accent,6)+bar(293,440,86,5,2,accent)
 const stand=r?path('M135 204A205 205 0 0 0 545 204','none','tube',21)+bar(108,182,460,41,16,'edge'):
 cy?path('M175 402L109 232 144 185M475 402L551 232 531 185','none','edge',34)+path('M175 402L109 232 144 185M475 402L551 232 531 185','none',accent,7):
 path('M212 410L301 193H380L463 410Z',f?'lacquer':'tube','edge',7)
 const plinth=oval(331,449,256,16,'floor')+base+
  (r?oval(330,429,192,16,'none',light,1.6):bar(119,435,418,5,2,'edge')+stud(273,413)+stud(510,413))+
  oval(170,419,146,20,'floor')
 const inside=!f&&!g?'<g class="inside">'+loop(27,i=>circle(0,0,16,'ball'+(i*3%5)))+'</g>':''
 let surface
 if(g)surface=path(poly(12,193),'satin','#7d4103',5)+path(poly(12,176),'dark','edge',7)+spokes(12,path('M0 -165L37 -135 0 -56 -37 -135Z','satin','#a06617',2)+circle(0,-171,6,'hub'))+ring(125,'edge',8)+ring(85,'edge',4)+circle(0,0,63,'satin','edge',9)
 if(f)surface=path(poly(8,200),'lacquer','edge',8)+circle(0,0,171,'#fff9df','edge',6)+spokes(12,path('M0 0L-22 -165Q0 -169 22 -165Z','#da111e')+circle(0,-160,5,'hub'))+ring(138,'edge',5)+circle(0,0,70,'lacquer','edge',5)+spokes(5,oval(0,-39,16,23,'#fff1d3'))
 if(glass)surface=ring(180,'edge',13)+ring(166,accent,4)+spokes(8,path('M0 -165L-13 -119 7 -124 10 -165Z','#ebffff7a','#dfffff',2)+circle(0,-178,7,'hub'))+spokes(4,path('M0 -164V-30','none','#ffffff66',6))
 if(r)surface=ring(181,'tube',10)+loop(8,i=>oval(0,0,(i+1)*22,180,'none','tube',4))+loop(9,i=>{const y=(i-4)*36,x=Math.sqrt(180**2-y*y);return path('M-'+x+' '+y+'q'+x+' 39 '+2*x+' 0','none','edge',4)})+spokes(12,circle(0,-181,5,'hub'))
 if(cy)surface=path(poly(6,205),'#07183245','edge',14)+ring(164,'dark',21)+ring(165,accent,4)+spokes(6,path('M-87 -153L-44 -153 -24 -136H36L52 -153H85','none',accent,5)+path('M-10 -150L0 -91 10 -150Z','edge'))+spokes(36,bar(-2,-163,4,10,1,'#faffff'))+ring(78,accent,3)
 if(g)surface+=ring(178,'reverse',3)+ring(169,'metal',2)+spokes(12,path('M0 -160L29 -135 0 -68Z','#43250063')+path('M-28 -135L0 -158V-73','none','#fff6ae',1.8)+stud(0,-171))
 if(f)surface+=ring(166,'reverse',2)+ring(144,'metal',3)+spokes(12,path('M-17 -157Q0 -133 17 -157M-12 -157Q0 -141 12 -157','none','#fdd692',1.6)+stud(0,-178))
 if(glass)surface+=ring(157,'#b2f2ff9c',2)+spokes(8,stud(0,-178)+path('M14 -179Q59 -179 99 -149','none','#fffefa',1.3))
 if(r)surface+=ring(174,'reverse',2)+spokes(12,stud(0,-181))+oval(0,0,61,180,'none',light,1.6)
 if(cy)surface+=spokes(6,path('M-66 -144H-45L-32 -133H32L45 -144H66','none',accent,2)+stud(0,-167))+ring(85,'#ddffff80',1.5)
 const sx=r?1:.94,{x:exitX,y:exitY,angle}=outlets[type]
 const outlet='<g class="port">'+group('translate('+((exitX-340)/sx)+' '+(exitY-205)+')',
  circle(1,3,27,'#00000085')+circle(0,0,26,f?'lacquer':g?'satin':r?'tube':'dark',cy?accent:'metal',2)+
  circle(0,0,22,'reverse',black,1)+circle(0,0,20,'#130f0e')+oval(0,-3,19,16,'#020305')+
  path('M-16 14Q0 30 16 14','none',light,1.5))+'</g>'
 const shell=group('translate(340 205) scale('+sx+' 1)',
  oval(7,8,192,193,'floor')+circle(0,0,180,r?'#10252166':'orb','shell',10)+inside+
  '<g class="rotor">'+surface+outlet+'</g>'+
  circle(0,0,180,'depth')+circle(0,0,179,'coat')+
  path('M-160 -42A166 166 0 0 1 97 -135Q-59 -176 -160 -42',g||f?'#fff6d637':'#fcffff61')+
  path('M-114 -121Q-66 -171 15 -163','none','#fffef4d0',2.1)+
  path('M156 55Q129 147 36 162','none',cy?accent:'#fff4da99',1.2))
 const support=g?path('M268 414L319 199H361L411 414Z','tube','#804505',4)+bar(256,394,169,20,6,'edge'):f?path('M287 389L320 205H360L393 389Z','lacquer','edge',6):glass?path('M305 406L328 204H352L375 406Z','#b0faff66','tube',8):''
 const armShape=r?'M340 205H453V124H531':f?'M340 205Q436 228 464 130H531':cy?'M340 205L424 205 474 126H535':g?'M340 205Q415 94 537 126':'M340 205L535 125'
 const arm='<g class="arm">'+group('translate(4 8)',path(armShape,'none','#0b101552',34))+
  path(armShape,'none',black,32)+path(armShape,'none',f?'lacquer':'edge',27)+path(armShape,'none',cy?accent:'#ffffff77',4)+(r?bar(512,68,42,113,18,'tube'):cy?group('translate(536 125)',path(poly(6,37),'dark',accent,6)):glass?circle(535,125,34,'orb',accent,5):g?circle(535,125,37,'hub','edge',6):bar(486,98,88,55,24,'lacquer')+bar(521,98,15,55,0,'edge'))+oval(535,125,23,22,'coat')+path('M519 112Q528 101 544 106','none',white,2)+'<circle class="handle" cx="535" cy="125" r="55" fill="transparent"/></g>'
 const tray=cy?path('M59 381H256L226 429H88Z','dark',accent,5):r?path('M46 385Q130 508 237 385Z','tube','edge',5):bar(44,377,202,52,f?6:g?15:25,f?'lacquer':'edge')
 const rim=oval(145,382,100,22,'metal',black,1.4)+oval(145,382,94,18,'nap',light,1.6)+
  path('M55 385Q139 362 231 385Q220 357 145 364Q85 364 55 385','#140b0959')+
  path('M52 379Q112 347 228 373','none',white,1.3)
 const hub=circle(340,205,35,'reverse',black,1.2)+circle(340,205,31,'metal',light,1.1)+
  circle(340,205,26,f?'lacquer':'dark','edge',3)+circle(340,205,18,'hub',light,1.1)+
  group('translate(340 205)',spokes(6,group('translate(0 -23) scale(.52)',bolt))+path(poly(6,12),'metal',black,1.1)+circle(0,0,6,'pearl'))
 const lip=path('M52 387Q150 418 238 386','none',black,10)+path('M52 386Q150 417 238 385','none','metal',8)+
  path('M56 384Q150 414 233 384','none',light,1.5)+stud(75,407)+stud(213,407)
 return '<svg class="machine" data-x="'+exitX+'" data-y="'+exitY+'" viewBox="0 0 650 490" aria-label="'+models[type]+'"><defs>'+defs+releaseMask(exitX,exitY,angle,19,18)+'</defs>'+oval(324,447,319,43,'floor')+plinth+stand+shell+support+circle(340,205,43,'tube')+arm+hub+tray+rim+marbleLayer+lip+'<g class="arrow" fill="#ffe295"><path d="M574 172Q601 226 568 284" stroke="#ffe295" stroke-width="5" stroke-dasharray="10 10" fill="none"/><path d="M553 300L560 261 590 280Z"/></g></svg>'
}
// Gravity, pair collisions and friction against the turning inner wall.
function tumble(svg,deg){
 const group=svg.parts.inside
 if(!group)return
 if(!svg.bodies){
  svg.bodies=Array.from(group.children,(el,i)=>({el,x:(i%7-3)*32,y:Math.floor(i/7)*-33,vx:0,vy:0}))
  svg.last=deg
 }
 const now=performance.now()
 const elapsed=svg.time?Math.min(48,now-svg.time)+(svg.remainder||0):800
 const steps=Math.floor(elapsed/8)
 svg.time=now
 svg.remainder=elapsed-steps*8
 if(!steps)return
 // Limit wall impulse on a dropped frame without discarding actual turns.
 const spin=Math.max(-.24,Math.min(.24,(deg-svg.last)/steps*Math.PI/180))
 svg.last=deg
 const bodies=svg.bodies
 for(let j=0;j<steps;j++){
  for(const a of bodies){
   a.vy+=.21;a.x+=a.vx;a.y+=a.vy
   if(a.x*a.x+a.y*a.y>141*141){
    const d=Math.sqrt(a.x*a.x+a.y*a.y),nx=a.x/d,ny=a.y/d
    const v=Math.max(0,a.vx*nx+a.vy*ny)
    const drag=(spin*68+a.vx*ny-a.vy*nx)*.28
    a.x=141*nx;a.y=141*ny
    a.vx-=v*1.53*nx+drag*ny;a.vy+=drag*nx-v*1.53*ny
   }
  }
  for(let i=1;i<bodies.length;i++)for(let k=0;k<i;k++){
   const a=bodies[i],b=bodies[k],dx=a.x-b.x,dy=a.y-b.y
   if(dx*dx+dy*dy>=1024)continue
   const d=Math.sqrt(dx*dx+dy*dy)||1,nx=dx/d,ny=dy/d,push=(32-d)/2
   const v=Math.min(0,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*.78
   a.x+=nx*push;a.y+=ny*push;b.x-=nx*push;b.y-=ny*push
   a.vx-=nx*v;a.vy-=ny*v;b.vx+=nx*v;b.vy+=ny*v
  }
 }
 for(const a of bodies)a.el.setAttribute('transform','translate('+a.x.toFixed(2)+' '+a.y.toFixed(2)+')')
}
function rotate(root,deg){
 const svg=root.querySelector('.machine')
 const parts=svg.parts??={rotor:svg.querySelector('.rotor'),arm:svg.querySelector('.arm'),grip:svg.querySelector('.gripFinish'),inside:svg.querySelector('.inside')}
 parts.rotor.setAttribute('transform','rotate('+deg+')')
 parts.arm.setAttribute('transform','rotate('+deg+' 340 205)')
 if(svg.dataset.model==='wood'){
  // The round grip spins freely on its pin. Its highlight stays under the same light.
  parts.grip.setAttribute('transform','rotate('+(-deg)+' 543 125)')
  woodTurn(svg,deg)
 }
 else tumble(svg,deg)
}
