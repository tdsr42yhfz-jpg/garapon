// A single source of truth for the lip, clip and flight. Coordinates are
// measured in the projected SVG, not in CSS pixels. The felt is 15 below ground.
const outlets={
 wood:    {x:168.16,y:313.16,angle:32.19,depth:29,ground:376,friction:214,bounce:.24},
 premium: {x:198,y:288,angle:51,rx:34,ry:16,depth:31,ground:357,friction:218,bounce:.18}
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
 brass:['#67411f','#a2652d','#ca903f','#e6b466','#ffebad','#fff9e1'],
 gold:['#86511e','#b57323','#e3ab3d','#ffcc53','#fff1a4','#fffde8'],
 silver:['#46576c','#667f99','#98b1c2','#b3cfdf','#deefff','#fff'],
 copper:['#743c29','#a2512c','#cd7542','#e79b6b','#ffdbb3','#fff3dc'],
 rose:['#7b4942','#ac6556','#d79373','#f0b19a','#ffe2ce','#fff9ed']
}
// The reference cabinet is a slightly deeper box with a veneered octagonal
// face. Its axle is still (340,205) in machine space, including in previews.
const walnut={
 sx:.94, radius:196, backX:-74, backY:-14, boreX:39.5, boreY:101
}
function walnutPoint(i,radians){
 const a=(i+.5)*Math.PI/4+radians
 return [340+walnut.sx*walnut.radius*Math.cos(a),205+walnut.radius*Math.sin(a)]
}
const fittings={
 snow:    {boreX:39,boreY:100,ground:350,friction:181},
 natural: {boreX:41,boreY:98,ground:353,friction:173},
 darkwood:{boreX:38,boreY:99,ground:355,friction:184},
 neo:     {boreX:41,boreY:97,ground:354,friction:170}
}
function cabinetExit({boreX,boreY,ground=351,friction=185}=walnut){
 // Project the centre and both axes of a round bore on the third stave.
 const [x,y]=walnutPoint(2,0),[u,v]=walnutPoint(3,0)
 const a=walnut.backX/80,b=walnut.backY/80,c=(u-x)/150,d=(v-y)/150
 const xx=a*a+c*c,xy=a*b+c*d,yy=b*b+d*d
 const major=Math.sqrt((xx+yy+Math.hypot(xx-yy,2*xy))/2)
 return {x:x+a*boreX+c*boreY,y:y+b*boreX+d*boreY,
  angle:Math.atan2(2*xy,xx-yy)*90/Math.PI,rx:22*major,ry:22*Math.abs(a*d-b*c)/major,
  depth:29,ground,friction,bounce:.22}
}
outlets.walnut=cabinetExit()
for(const [id,spec] of Object.entries(fittings))outlets[id]=cabinetExit(spec)

function walnutCabinet({grad,radial,path,rect,disc,oval,group,repeat,oct,use,ring}){
 const {x,y,angle,rx,ry}=outlets.walnut
 const dark='#663516',edge='#482712',shine='#fff1bc'
 // Fine, slightly wavy walnut lines over the existing oak texture. These
 // paths are shared by all the panels and never regenerated during a turn.
 const fibres=repeat(86,i=>{
  const y=2+i*2.43,drift=2.7*Math.sin(i*.14),wave=1.4*Math.sin(i*.37)
  const x=i%3===1?-75:-90
  const w=i%5===0?3.6:i%3?.73:1.5
  const color=['#31100036','#f6b16f2c','#290d0333','#300c011c','#ffce8a20'][i%5]
  return path('M'+x+' '+(-175+y)+'q30 '+drift+' 58 '+wave+'t48 '+drift+'t74 '+(-wave),'none',color,w)
 })
 const grain=(id,rotation,tint,alpha)=>`<pattern id="${id}" width="440" height="440" patternUnits="userSpaceOnUse" x="-220" y="-220" patternTransform="rotate(${rotation})">
  <image href="oak.jpg" width="440" height="440"/><rect width="440" height="440" fill="${tint}" opacity="${alpha}"/>
  ${id==='veneer'?'<use href="#fibres" transform="translate(220 220) rotate(-90)"/>':''}
 </pattern>`
 const polished=['#9c5826','#edbd69','#fff2bc','#e0ad5f','#99531d','#eac176']
 const rivet=(x,y,s=1)=>use('pin',x,y,s)
 const bolt=(x,y,s=1)=>use('screw',x,y,s)
 const trim=(x,y,w,h)=>rect(x,y,w,h,1.7,'lip',dark,.85)
 const foot=x=>rect(x,432,56,12,4,'#382318',edge)+trim(x+1,434,54,5)
 const shoe=x=>rect(x,401,35,24,2,'mount',edge)+rect(x+1,402,33,22,2,'none','#ffe8a3',.85)+bolt(x+17.5,413,.82)
 const deck='M81 396L143 353H522L589 396Z'
 const leg='M307 228L291 379H389L373 228Z'
 const inset='M322 269Q322 263 328 264Q340 266 352 264Q358 263 358 269L368 361Q368 365 363 365Q340 362 317 365Q312 365 312 361Z'
 const opening='M28 -22L135 -15Q150 -14 163 -20L166 19Q150 14 135 15L28 22Z'
 const slot='M55 -10L139 -6C147 -6 147 6 139 6L55 10C43 10 43 -10 55 -10Z'
 const side='M14 21Q21 21 21 14H59Q59 21 66 21V129Q59 129 59 136H21Q21 129 14 129Z'
 const red='M60 376L89 345H212L236 376Z'
 // Quarter-cut walnut leaves meet under the central bearing. The ring of
 // square end-grain inlays follows the facets rather than a circular dial.
 const leaf=path('M0 0L-56.5 -136H56.5Z','veneer')+
  path('M0 0L-56.5 -136H56.5Z','grainSheen')+
  path('M-56 -135L0 0','none','#38130661',1.2)+path('M-55 -135L0 0','none','#ffcb8a35',.74)
 const veneer=repeat(8,i=>group('rotate('+45*i+')',
  leaf+path('M0 0L-56 -135H56Z',['#2408001a','#28050028','#13040032','#fdab5e0e','#43100812','#46211203','#fa965113','#ffbf6830'][i])))
 const inlay=repeat(8,i=>group('rotate('+45*i+')',
  path('M-58 -143H58V-138H-58Z','#8f4b28')+
  repeat(6,j=>rect(j*19.5-54,-143,9,5,0,'#dca464'))+
  rivet(-66,-159,.92)))
 const brassRim=path(oct(196),'frame',edge,1.6)+path(oct(193.7),'none','#fff0b6',1.05)+
  path(oct(183),'none',dark,2)+path(oct(182),'none','#fff3ba',1.4)
 const stave=rect(0,0,80,150,0,'sideGold',edge,1.25)+
  rect(1.4,1.6,77.2,146.8,0,'none',shine,.75)+
  rect(8,8,64,134,1,'wood',edge,1.3)+rect(8,8,64,134,1,'panelLight')+
  path(side,'none','#dfac66',1.1)+rivet(9,9,.68)+rivet(71,9,.68)+rivet(71,141,.68)+rivet(9,141,.68)
 const bore=ring(23.8,'throat',edge,1.2)+ring(22.7,'none','#e7ae68',1.25)+ring(20.8,'mouth','#42200a',1)
 const back='M45 379L82 340Q84 338 88 338H215Q219 338 221 341L249 379Z'
 return `<svg data-outlet="walnut" data-x="${x}" data-y="${y}" viewBox="-59 -45 770 580.461538" xmlns="http://www.w3.org/2000/svg" class="machine" aria-label="八角木製ガラポン抽選機">
 <defs>
  <g id="fibres">${fibres}</g>
  ${grain('veneer',90,'#321314',.61)}${grain('wood',0,'#371516',.63)}${grain('plank',90,'#4b1b0c',.45)}
  ${grad('grainSheen',['#e390592a','#3b120514','#2c0b0433'],0,1)}
  ${grad('panelLight',['#4d1a1260','#ffcc8e20','#52160416','#1d0a0252'],1,0)}
  ${grad('frame',['#d09749','#ffde8d','#f6cd7e','#d8a258','#a87137','#dfad68'],.47,1)}
  ${grad('sideGold',['#ffda89','#b57935','#e3ae60','#ffe7a2','#e6ac5a'],1,0)}
  ${grad('rim',['#f9d183','#fff0b7','#d49444','#9f5e25','#db9e50'],.4,1)}
  ${grad('lip',['#fff2c2','#e9b568','#c18a3f','#8a4e20','#e5ad5e'],0,1)}
  ${grad('collar',['#8b531f','#e5a758','#ffe7a3','#fff3c8','#e1a85e','#9a5d2b','#d59245'],1,0)}
  ${grad('mount',['#91521d','#d39849','#ffe3a0','#af6c2e','#f1c470'],.9,.45)}
  ${grad('throat',polished,.2,.92)}${grad('reverse',polished.slice().reverse(),.1,.92)}
  ${grad('handleGold',['#fbdf95','#f4c26c','#e3ae5c','#ca8d40','#edba64'],0,1)}
  ${grad('top',['#d2965f55','#f5aa531e','#3b12045e'],0,1)}
  ${grad('plinth',['#49180775','#64351035','#5321086a','#2a11038a'],0,1)}
  ${grad('velvet',['#570403','#a00e10','#c51d1c','#ad090c'],0,1)}
  ${radial('stud',['#fffce1','#ffe9a6','#dc9f4c','#ad6e32','#74411e','#ffe48c'],.31,.22,.82)}
  ${radial('shadow',['#290f05ad','#280e037c','#1e0a0000'],.5,.5,.5)}
  ${radial('mouth',['#281009','#2d1008','#572514','#ac6a35'],.4,.68,.74)}
  ${radial('varnish',['#71361200','#5c210700','#290e034d','#2a0b046b'],.48,.47,.61)}
  ${radial('reflection',['#fff4ca40','#ffc37d1c','#ffda9800'],.28,.21,.30)}
  ${radial('knob',['#e3433c','#ce2521','#ac0c0c','#790309','#460205','#8d2520'],.32,.23,.78)}
  ${radial('shine',['#ffffffec','#ffffff9a','#ffffff00'],.5,.5,.5)}
  <g id="pin">${disc(.4,.9,5.7,'#391804')}${ring(5,'stud','#6a3618',.55)}${disc(-1.7,-2,1.25,'#fff9d4')}</g>
  <g id="screw">${ring(6.1,'reverse',edge,.9)}${ring(5.1,'stud')}${path('M-3 3.5L3.5 -3','none',shine,1.1)}${path('M-3.6 3L3 -3.6','none',dark,1.2)}</g>
  <g id="stave">${stave}</g>
  ${releaseMask(x,y,angle,rx,ry)}
 </defs>
 ${oval(337,440,293,25,'shadow')}${foot(105)}${foot(508)}
 ${rect(81,391,505,43,5,'plank',edge,2)}${rect(81,391,505,43,5,'plinth')}
 ${trim(83,427,500,6)}${rect(87,421,491,3,1,'#311706')}
 ${path(deck,'plank',edge,1.6)}${path(deck,'top')}${oval(326,389,207,15,'shadow')}
 ${trim(78,392,511,11)}${shoe(87)}${shoe(545)}
 ${path('M147 411H521','none','#6e3117',2)}${path('M147 410H521','none','#eaba70',1.25)}
 <g class="side"><g class="port" transform="translate(${walnut.boreX} ${walnut.boreY})">${bore}</g></g>
 <g transform="translate(340 205) scale(${walnut.sx} 1)">
  <g class="rotor" stroke-linejoin="round">
   ${brassRim}
   ${path(oct(181),'plank',edge,1.7)}${path(oct(180),'#33131259')}
   ${path(oct(154.5),'none','#391609',3)}${inlay}
   ${path(oct(156),'none','#f2ba78',1.5)}${path(oct(148),'none','#391807',2.5)}
   ${veneer}${path(oct(147),'none','#ffbf79',1.5)}
   ${path(oct(180),'varnish')}${ring(68,'none',edge,3)}${ring(66,'rim',dark,1.3)}
   ${ring(61,'veneer',edge,1.8)}
  </g>
  ${ring(171,'reflection')}${oval(9,18,87,87,'shadow')}${oval(0,82,73,124,'shadow')}
 </g>
 <path d="${leg}" fill="url(#wood)" stroke="${edge}" stroke-width="4"/>
 ${path(leg,'panelLight','rim',3)}
 ${path(inset,'#41200e',dark,7)}${path(inset,'veneer','frame',4.3)}
 ${path('M315 359L324 270Q340 273 356 270L365 359L353 282H327Z','#270c047a')}
 ${path('M319 344H361M317 355H363','none','#ca8e50',1.3)}
 ${path('M318 346H362','none','#3d1a0e',3)}
 ${oval(339,394,99,13,'shadow')}${path('M276 392L282 378Q283 374 287 374H393Q397 374 398 378L404 392Z','collar',dark,1.2)}
 ${bolt(303,383,.9)}${bolt(377,383,.9)}${trim(269,391,142,8)}
 ${oval(149,406,132,12,'shadow')}
 ${rect(46,376,203,33,5,'plank',edge,1.4)}${rect(46,376,203,33,5,'plinth')}
 ${path(back,'rim',edge,1.6)}${path('M48 377L85 340H217L245 377','none','#ffe6a8',1.45)}
 ${path(red,'velvet',dark,1.2)}
 ${repeat(15,i=>path('M'+(91+i*8.5)+' 349l'+(-11+i*.88)+' 25','none','#fa956223',1.05))}
 ${path('M60 375L89 345H212L235 375L210 351H91Z','#35070185')}
 ${path('M60 375L88 344H212','none',shine,1.3)}
 ${marbleLayer}
 ${trim(45,376,205,9)}${trim(46,399,203,7)}
 ${rect(57,388,180,8,4,'#52240f','#e7ae62',1.1)}${bolt(67,392,.65)}${bolt(227,392,.65)}
 ${path('M88 392H207','none','#bb8147',1.7)}
 <g class="arm">
  <g transform="translate(340 205) rotate(-27.5)">
   ${oval(95,19,117,29,'shadow')}
   <path d="${opening} ${slot}" fill-rule="evenodd" fill="url(#handleGold)" stroke="${dark}" stroke-width="1.4"/>
   ${path('M29 -20L136 -13Q150 -12 161 -17M49 10L140 7Q146 6 146 1','none',shine,1.7)}
   ${path('M51 -8L140 -4Q143 -3 143 0','none','#9f602e',2)}
   ${disc(174,0,25,'rim',dark,1.3)}${disc(174,0,22,'mount',shine,1.1)}
  </g>
  ${rect(490,106,45,30,14,'lip',dark,1)}
  ${oval(499,121,11,15,'rim',dark,1.1)}${rect(499,106,39,30,8,'lip',dark,.7)}
  <g class="gripFinish">
   ${disc(543,125,37,'knob','#470c09',1.5)}
   ${path('M508 122Q514 85 549 90Q519 91 508 122','#ffc6aa95')}
   ${group('rotate(-43 527 108)',oval(527,108,12,6,'shine'))}
   ${path('M518 150Q556 167 578 122Q576 145 557 154Q536 163 518 150','#39080966')}
   ${disc(551,127,15.1,'rim','#54270e',1.2)}${disc(553,127,12.7,'stud',dark,.8)}
   ${oval(549,121,4,2,'#fff1b1ac')}
  </g>
  <circle cx="543" cy="125" r="58" fill="transparent" class="handle"/>
 </g>
 <g transform="translate(340 205)">
  ${ring(50,'rim',edge,1.5)}${ring(47,'frame',shine,1)}${ring(45,'none','#d29a53',1)}
  ${repeat(6,i=>group('rotate('+i*60+')',rivet(0,-40,.81)))}
  ${ring(33,'reverse',dark,1.3)}${ring(29,'rim',shine,1.2)}${ring(23,'mount',dark,1.1)}
  ${ring(18,'rim',shine,1)}${ring(11,'stud',dark,1.1)}
 </g>
 <g class="arrow" fill="${shine}"><path d="M574 172Q601 226 568 284" stroke="${shine}" stroke-width="4" stroke-dasharray="9 11" fill="none"/><path d="M553 300L560 261 590 280Z"/></g>
 </svg>`
}

// Project the same eight panels in a single SVG preview and in the game.
// In the game each panel keeps its texture. Only its matrix and lighting
// change. The hole belongs to panel 2 and cannot slip across a seam.
function walnutPanels(svg,layer){
 const {side,port}=svg.parts
 svg.parts.panels=Array.from({length:8},(_,i)=>{
  const el=layer?layer(0,0,80,150):document.createElementNS(svg.namespaceURI,'g')
  el.innerHTML='<use href="#'+svg.dataset.prefix+'stave"/>'
  if(i===2)el.append(port)
  if(!layer){
   side.append(el)
   el.insertAdjacentHTML('beforeend','<rect width="80" height="150" fill="#1c0903"/>')
   return {el,index:i}
  }
  const panel=el.parentNode
  panel.style.cssText+=';background:#1c0903;transform-origin:0 0;will-change:transform'
  return {el,panel,index:i}
 })
}
function walnutTurn(svg,deg){
 if(!svg.parts.panels)walnutPanels(svg)
 const radians=deg*Math.PI/180
 const dx=walnut.backX/80,dy=walnut.backY/80
 let [x,y]=walnutPoint(0,radians)
 for(const part of svg.parts.panels){
  const {el,panel}=part
  const i=part.index
  const [u,v]=walnutPoint(i+1,radians)
  const tx=(u-x)/150,ty=(v-y)/150
  const visible=dx*ty-dy*tx>0
  if(visible!==part.visible){
   part.visible=visible
   const target=panel||el
   target.style.visibility=visible?'':'hidden'
  }
  if(visible){
   const shade=Math.max(0,Math.min(.44,.12-.37*tx+.05*ty))
   if(panel){
    // WebKit may round a layer's size when translating by percentages.
    // Use the axle's scale directly, without resampling the entire cabinet.
    panel.style.transform='translate3d('+(x*svg.parts.scale)+'px,'+(y*svg.parts.scale)+'px,0) matrix('+dx+','+dy+','+tx+','+ty+',0,0)'
    el.style.opacity=(1-shade).toFixed(2)
   }else{
    el.setAttribute('transform','matrix('+[dx,dy,tx,ty,x,y].join(' ')+')')
    el.lastElementChild.setAttribute('opacity',shade)
   }
  }
  x=u;y=v
 }
}

function cabinet(t,model){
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
 const tools={grad,radial,path,rect,disc,oval,group,repeat,oct,use,ring}
 if(model!=='wood')return collection(model,tools)
 if(t.id==='standard')return walnutCabinet(tools)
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
 ${grad('polish',['#ffefca55','#f6b68411','#3f170612','#522b1240','#44230b5a'],.64,1)}
 ${grad('plinth',['#3e200e86','#32150924','#14090810','#44220850','#230e0699'],0,1)}
 ${grad('upright',['#4422087c','#fff3ce33','#4a201200','#32140742','#2d120872'],1,0)}
 ${grad('glint',['#ffffff00','#ffffff66','#ffffff00','#ffffff00','#ffffff32','#ffffff00'],1,.32)}
 ${radial('stud',[white,light,warm,low,dark,mid])}
 ${radial('knob',['#fff9ec',t.grip,t.grip,t.grip,t.grip,band,t.grip],.31,.18,.92)}
 ${radial('orbLight',['#fffffca0','#fffefb19','#4100000c','#14040470','#100403b3','#ffdbad4a'],.32,.25,.78)}
 ${radial('shadow',['#271006aa','#240c065a','#00000000'],.5,.5,.5)}
 ${radial('bevel',['#10050100','#13040100','#13040100','#3b200429','#2c130769'],.5,.5,.52)}
 ${radial('hole',['#392012','#482310','#603315','#a66737'],.5,.55,.55)}
 <g id="stave"><image href="oak.jpg" width="150" height="150" transform="translate(115 0) rotate(90)"/><rect width="80" height="150" fill="${stain}" opacity="${opacity}"/></g>
 <clipPath id="staveClip"><rect width="80" height="150"/></clipPath>
 ${grain('grain',0)}${grain('plank',90,rect(0,0,460,460,0,'#2f150833'))}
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
  ${ring(24,low,'#1c0803',1)}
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
   ${ring(111,'none','#ffd48a70',.9)}${ring(109,'none','#5b280b3b',1)}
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
 ${path('M257 398Q279 335 280 203Q283 165 328 165L362 198L382 398Z','#46170057')}
 ${path(stand,'grain',dark,2)}${path(stand,'upright')}
 ${path('M289 393Q307 318 311 207H369Q373 318 391 393','none','metal',3)}
 ${path('M310 373L323 267H357L370 373Q340 365 310 373Z',band,'rim',2)}
 ${path('M315 365L327 272H353L365 365Q340 359 315 365Z','none',light,.85)}
 ${(t.id==='newyear'?disc(340,317,15,'#9c1413',warm,1):'')+themeArt.place(t.mark,340,317,.98)}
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
 if(svg.dataset.outlet==='premium')return
 if(svg.dataset.outlet)return walnutTurn(svg,deg)
 const side=svg.parts.side??=svg.querySelector('.side')
 if(!side.childNodes.length){
  // Local coordinates on each wooden side keep the grain and bands attached as it turns.
  const url=k=>'url(#'+svg.dataset.prefix+k+')'
  const stripe=(x,w,fill)=>'<rect x="'+x+'" y="0" width="'+w+'" height="150" fill="'+url(fill)+'"/>'
  side.innerHTML=('<g><use href="#'+svg.dataset.prefix+'stave" clip-path="'+url('staveClip')+'"/><rect width="80" height="150" fill="none" stroke="#1c08038c" stroke-width="1.5"/>'+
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
  panel.lastElementChild.setAttribute('opacity',Math.max(0,.17-.16*tx+.05*ty))
 })
}
const models={
 wood:'木製クラシック',snow:'スノーホワイト',
 premium:'ゴルフプレミアム',natural:'ナチュラルウッド',
 darkwood:'ウォールナット',neo:'ネオグリーン'
}
let serial=0
const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function machine(c){
 const key='svg'+(++serial)+'_'
 const t=themeFor(c)
 const svg=cabinet(t,c.model)
 return svg.replaceAll('href="#','href="#'+key).replaceAll('id="','id="'+key).replaceAll('url(#','url(#'+key).replace('<svg ','<svg data-prefix="'+key+'" data-model="'+c.model+'" ')
}
// Keep the large stationary pieces out of the moving SVG paint areas.
// The original viewBox and the transparent handle still own all hit testing.
// Thumbnails and previews need only one SVG, without composited layers.
let rigObserver
// The cabinet spans x=45..589. Reserve the grip's entire orbit around
// (340,205), even when a turn stops at the top or bottom of the screen.
// The SVG and the individual moving layers share this projection.
function fitCabinet(svg,bounds){
 const w=parseFloat(bounds.width),h=parseFloat(bounds.height)
 if(!(w>4&&h>4))return
 const {scale,dx,dy}=svg.layout
 const radius=Math.hypot(203,80)+38
 const heightLimit=(h-4)/(2*radius)
 const zoom=Math.min(Math.min(w*.85/544,heightLimit)*scale,heightLimit,(w-4)/560)
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
 const spare=h-2*radius*zoom
 const x=clamp(w*(.5+dx),273*zoom+2,w-281*zoom-2)
 const y=radius*zoom+clamp(spare*.64+h*dy,2,spare-2)
 // The machine SVG has the same 2.5% horizontal offset as the rig.
 const box=[317-(x-w*.025)/zoom,205-y/zoom,w/zoom,h/zoom].join(' ')
 if(svg.getAttribute('viewBox')!==box){
  svg.setAttribute('viewBox',box)
  svg.invalidateGesture?.()
 }
}
function prepareRig(svg){
 const root=svg.parentElement
 const select=name=>svg.querySelector('.'+name)
 const rotor=select('rotor'),drum=rotor.parentNode,arm=select('arm'),handle=select('handle')
 const parts=svg.parts={rotor,arm,port:select('port'),side:select('side'),grip:select('gripFinish')}
 const frame=document.createElement('div')
 frame.className='rig'
 frame.setAttribute('aria-hidden','true')
 // Position every view in the same 650 by 490 coordinate system as the machine.
 function layer(x=0,y=0,w=650,h=490,vx=x,vy=y){
  const box=document.createElement('div')
  box.style.cssText='left:'+x/6.5+'%;top:'+y/4.9+'%;width:'+w/6.5+'%;height:'+h/4.9+'%'
  box.innerHTML='<svg viewBox="'+[vx,vy,w,h].join(' ')+'" preserveAspectRatio="none"></svg>'
  frame.append(box)
  return box.firstChild
 }
 function moveTo(node,until,target){
  while(node&&node!==until){
   const next=node.nextElementSibling
   target.append(node);node=next
  }
 }
 const base=layer()
 moveTo(svg.querySelector('defs').nextElementSibling,parts.side,base)
 const cabinet=!!svg.dataset.outlet
 const sphere=svg.dataset.outlet==='premium'
 if(sphere){
  parts.side.remove()
 }else if(cabinet){
  walnutPanels(svg,layer)
  parts.side.remove()
 }else{
  layer(55,-20,561,444).append(parts.side,parts.port)
 }
 // The near bearing projects in front of the sphere's centre. Turn the
 // shell there and the crank around the visible end of the same axle.
 const face=layer(sphere?102:130,sphere?-22:-5,420,420,-210,-210)
 const stretch=face.parentElement
 stretch.style.transform='scaleX('+(sphere?1:cabinet?walnut.sx:.91)+')'
 const disk=parts.disk=document.createElement('div')
 disk.className='turnLayer'
 stretch.append(disk);disk.append(face);face.append(rotor)
 const front=layer()
 // Leave the marble and its shadow in the top interactive SVG.
 moveTo(drum,arm,front)
 const shadow=front.querySelector('.contact')
 arm.before(shadow,shadow.nextElementSibling)
 const crankArt=layer(288,52,307,214)
 const bar=parts.bar=crankArt.parentElement
 bar.className='turnLayer'
 bar.style.transformOrigin=(52/307*100)+'% '+(153/214*100)+'%'
 moveTo(arm.firstElementChild,handle,crankArt)
 const grip=svg.dataset.outlet==='snow'?layer(495,77,96,96):layer(502,84,82,82)
 parts.knob=grip.parentElement
 parts.knob.className='turnLayer'
 grip.append(parts.grip)
 if(arm.style.display==='none'){
  bar.hidden=true
  if(parts.knob)parts.knob.hidden=true
 }
 root.insertBefore(frame,svg)
 function fitRig(){
  const bounds=getComputedStyle(svg)
  const width=parseFloat(bounds.width),height=parseFloat(bounds.height)
  if(cabinet)fitCabinet(svg,bounds)
  const box=svg.viewBox.baseVal
  const scale=Math.min(width/box.width,height/box.height)
  if(!scale)return
  if(parts.scale!==scale||parts.width!==width||parts.height!==height)svg.invalidateGesture?.()
  parts.scale=scale;parts.width=width;parts.height=height
  frame.style.width=650*scale+'px';frame.style.height=490*scale+'px'
  if(cabinet){
   const axis=210*scale+'px'
   disk.style.transformOrigin=stretch.style.transformOrigin=axis+' '+axis
   bar.style.transformOrigin=52*scale+'px '+153*scale+'px'
   if(parts.angle!=null)rotate(root,parts.angle)
  }
  frame.style.left='calc(50% - '+((box.x+box.width/2)*scale-width*.025)+'px)'
  frame.style.top=(height/2-(box.y+box.height/2)*scale)+'px'
 }
 fitRig()
 if(window.ResizeObserver){
  rigObserver=new ResizeObserver(fitRig)
  rigObserver.observe(svg)
 }
}
function rotate(root,deg){
 const svg=root.querySelector('.machine')
 const parts=svg.parts??={rotor:svg.querySelector('.rotor'),arm:svg.querySelector('.arm'),grip:svg.querySelector('.gripFinish'),side:svg.querySelector('.side'),port:svg.querySelector('.port')}
 if(parts.disk){
  const rotation='rotate('+deg+'deg)'
  parts.disk.style.transform=rotation
  parts.bar.style.transform=rotation
  if(parts.knob){
   const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
   const x=203*c+80*s-203,y=203*s-80*c+80
   if(svg.dataset.outlet){
    parts.angle=deg
    parts.knob.style.transform='translate3d('+(x*parts.scale)+'px,'+(y*parts.scale)+'px,0)'+(svg.dataset.outlet==='snow'?rotation:'')
   }else parts.knob.style.transform='translate3d('+(x/.82)+'%,'+(y/.82)+'%,0)'
  }
 }else parts.rotor.setAttribute('transform','rotate('+deg+')')
 parts.arm.setAttribute('transform','rotate('+deg+' 340 205)')
 // Let the grip swivel on its pin as the crank turns.
 if(!parts.knob&&svg.dataset.outlet!=='snow')parts.grip.setAttribute('transform','rotate('+(-deg)+' 543 125)')
 woodTurn(svg,deg)
}

// All five finishes use the same projected drum and crank bearings. Only
// the side that carries the opening is cut, so it turns with the drum.
function collection(model,{grad,radial,path,rect,disc,oval,group,repeat,oct,use,ring}){
 const snow=model==='snow',neo=model==='neo',maple=model==='natural',premium=model==='premium'
 const {x,y,rx,ry,angle}=outlets[model]
 const edge=neo?'#1c2223':snow?'#705536':'#532a10'
 const light=neo?'#f3ffff':snow?'#fffdf1':'#ffe8a5'
 const hi=neo?'#d8dcd7':snow?'#efdeb4':'#f0c77e'
 const mid=neo?'#8e9698':snow?'#b99c69':'#bd823b'
 const low=neo?'#4a5155':snow?'#806344':'#825021'
 const enamel=neo?'#88ffd1':snow?'#a78c5b':'#f8d392'
 const studs=(x,y,z=1)=>use('stud',x,y,z)
 const bevel=(r,fill,line,w)=>path(oct(r),fill,line,w)
 const spoke=(n,paint)=>repeat(n,i=>group('rotate('+360*i/n+')',paint(i)))
 const outline=(d,c,w)=>path(d,'none',c,w)
 const gold=[low,mid,hi,light,hi,mid,low,mid,hi]
 const linear=grad('brass',gold,.82,.57)+grad('plate',[hi,light,hi,mid,low,hi],.28,1)+
  grad('rolled',[low,hi,light,hi,mid,low,edge,mid],0,1)+
  grad('edge',[edge,mid,light,mid,low,hi],.13,.9)+
  grad('rail',[low,hi,mid,light,hi,mid,low,mid,hi,mid],1,0)+
  grad('casting',[light,hi,mid,hi,low],0,1)+
  grad('gilt',['#a17032','#ffda71','#fff2bc','#c29a4e','#744513','#c29749'],.7,.8)+
  grad('ivory',['#e1deda','#fff','#f4f2ee','#d3d1c7','#f4f3ee'],.85,.6)+
  grad('silver',['#747774','#f4f4f2','#bfc2c0','#83888b','#dddeda'],.67,.9)+
  grad('wall',['#1b08043d','#ffc97014','#ffffff09','#20090258'],1,0)+
  grad('shade',['#e8ba8222','#00000000','#38140064'],.7,1)+
  grad('glass',['#ffffff11','#ffffff68','#d3ffff21','#88fff000','#ffffff09'],.75,.92)+
  grad('grip',['#470d08','#7b1818','#c07872','#792021','#47090e','#260707','#721819'],0,1)
 const defs=linear+radial('button',[light,hi,mid,low,edge,mid],.32,.22,.84)+
  radial('shadow',['#160702ad','#14080162','#11060100'],.5,.5,.5)+
  radial('gloss',['#ffffffef','#ffffff66','#ffffff00'],.5,.5,.5)+
  radial('inner',['#1c070100','#20060000','#23050006','#16060269'],.5,.5,.55)+
  radial('hole',['#09090b','#1a100a','#352119',low],.32,.63,.78)+
  radial('red',neo?['#fffbc7','#ffa479','#f45348','#b82523','#ff9b99','#ad221c']:
   maple?['#ffaca8','#ac4040','#82232a','#5f0c11','#330807','#742120']:
   ['#ffaaa3','#e9352c','#b50b0a','#8a0506','#3b0704','#9e4933'],.32,.22,.82)+
  radial('ball',['#fff','#f5f7f5','#b9bebd','#5e6562'],.36,.23,.84)+
  radial('dial',['#149168','#004028','#0a2d21','#0d201f'],.5,.49,.63)
 const grain=(name,rot,stain,tint)=>`<pattern id="${name}" width="420" height="420" x="-210" y="-210" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})">
 <image href="oak.jpg" width="420" height="420"/><rect width="420" height="420" fill="${stain}" opacity="${tint}"/>
 ${snow?'':'<image href="'+woodLines(maple)+'" width="420" height="420" opacity=".68"/>'}</pattern>`
 const stain=maple?'#f3d39e':'#33100c'
 const texture=neo?`<pattern id="carbon" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
 <rect width="8" height="8" fill="#202528"/><path d="M0 1H4M4 5H8" stroke="#464947" stroke-width="2"/><path d="M0 4H4M4 8H8" stroke="#151819" stroke-width="2"/></pattern>`:
 (premium?'':grain('timber',0,stain,maple?.56:.44)+grain('board',90,snow?'#3e0d08':stain,snow?.78:maple?.45:.6))+`
 <pattern id="turf" width="28" height="22" patternUnits="userSpaceOnUse">
 <rect width="28" height="22" fill="#214423"/>${repeat(115,i=>{
  const xx=(i*13.67)%28,yy=(i*i*.671)%22
  return outline('M'+xx+' '+yy+'l'+Math.sin(i)*1.6+' -2.7',['#6d924077','#bfce8655','#102815b0','#55834299'][i%4],.84)
 })}</pattern>`
 const screw=ring(5.6,'edge',edge,.7)+ring(4.6,'button')+(neo?outline('M-3 3L3 -3',edge,1.7):disc(-1.4,-1.8,1.45,light))
 const snowflake=spoke(6,()=>outline('M0 0V-10M-3 -7L0 -4L3 -7M-2 -10L0 -8L2 -10',enamel,1.05))
 const scroll=outline('M0 0C9 -4 10 6 19 3S27 -2 32 0Q34 5 30 3M12 2Q20 1 23 -6Q16 -5 12 2',enamel,1.25)
 const ornament=(px,py,z=1)=>use('flake',px,py,z)+use('scroll',px+9*z,py,z)+
  group('translate('+(px-9*z)+' '+py+') scale('+(-z)+' '+z+')','<use href="#scroll"/>')
 const clubs=['M-19 -23L17 22Q30 24 26 17Q20 16 17 21','M19 -23L-17 22Q-30 24 -26 17Q-20 16 -17 21'].map(d=>
  outline(d,neo?'#6bffc1':'#714524',2.7)+outline(d,light,1)).join('')
 const crest=clubs+(snow?use('flake',0,-22,.75)+use('flake',0,23,.78)+use('flake',-13,0,.6)+use('flake',13,0,.6)+
  repeat(5,i=>outline('M-29 '+(10-i*4)+'q-5 -2 -4 -6M29 '+(10-i*4)+'q5 -2 4 -6','#996331',1.55)):
  outline('M-24 -23Q0 -11 24 -23L21 4Q19 19 0 26Q-19 19 -21 4Z',enamel,1.35)+disc(0,-9,3,enamel)+disc(0,8,2.7,enamel))
 if(premium)return golfSphere({grad,radial,path,rect,disc,oval,group,repeat,use,ring,outline,studs,defs,texture,screw,clubs})
 const led=(d,w=3)=>outline(d,'#52ff9773',w+8)+outline(d,'#58ffbbac',w+4)+outline(d,'#aeffda',w)
 const metal=neo?'silver':'brass'
 const {boreX,boreY}=fittings[model]
 const panel=snow?'ivory':neo?'silver':'timber'
 const stave=rect(0,0,80,150,0,metal,edge,1.4)+rect(2,2,76,146,1,'none',light,.9)+
  rect(7,8,66,134,3,panel,edge,1.5)+rect(8,9,64,132,2,'wall')+
  rect(10,10,60,130,1,'none',snow?mid:light,.7)+
  (snow?repeat(4,i=>use('flake',i%2?63:17,i<2?18:132,.68)):neo?led('M5 42V106M75 42V106',2):'')+
  studs(9,10,.65)+studs(71,10,.65)+studs(9,140,.65)+studs(71,140,.65)
 const bore=ring(25,metal,edge,1.2)+ring(23,'edge',hi,1.1)+ring(21.6,'hole',edge,1.4)
 const rim=bevel(196,metal,edge,1.55)+bevel(193.7,'none',light,1)+bevel(184,'edge',edge,1.2)
 const bolts=spoke(8,()=>studs(-65,-158,.97))
 let face
 if(snow){
  face=bevel(186,'ivory',edge,1.8)+bevel(183,'none',light,1.4)+bevel(154,'plate',low,1.7)+bevel(148,'ivory',edge,1)+
   bevel(140,'none','#9d7f5477',.9)+spoke(8,()=>ornament(0,-157,1.06)+studs(-61,-158,.64)+
   use('flake',-50,-124,.95)+use('flake',-35,-127,.48)+outline('M-24 -129H16','#c0a674',.7))
 }else if(neo){
  const gear=ring(98,'gilt','#6a4c1c',2)+spoke(24,()=>path('M-8 -95L-6 -106H6L8 -95','gilt'))+ring(92,'none','#fff2a1',1.6)+ring(83,'dial',edge,1)
  face=bevel(183,'carbon',edge,1)+bevel(158,'silver',edge,1.5)+bevel(151,'dial',enamel,2)+
   spoke(8,()=>led('M-39 -169H39',4)+led('M-57 -135H57',2)+studs(-65,-157,1.21))+
   ring(123,'none','#8fffc382',1.45)+ring(117,'none','#80ffcb66',.75)+
   spoke(12,()=>repeat(7,j=>group('rotate('+(j*1.4-5)+')',outline('M0 -119V-113',enamel,.95))))+
   gear+ring(76,'none','#71f6a954',10)+spoke(6,()=>led('M-26 -71Q0 -80 26 -71',2.8))+
   group('translate(0 -109) scale(.87)',crest)+ring(69,'none','#90ffca',1)+bevel(151,'glass')
 }else if(maple){
  face=bevel(188,'timber',edge,1.5)+spoke(8,i=>group('rotate(90)',group('rotate(-90)',path('M0 0L71.4 -172H-71.4Z','timber'))+
   path('M0 0L-172 -71.4V71.4Z',i%2?'#ffeab32c':'#6a37112b')))+bevel(186,'none','#6f3918',1.5)+
   bevel(184,'none','#fff3c999',1)+bolts
 }else{
  face=bevel(185,'board',edge,1.7)+bevel(181,'none','#ffda9290',1)+bevel(166,'none','#250c0599',3)+
   bevel(157,'timber','#391608',7)+bevel(155,'none','#f6c28069',1.2)+bevel(154,'inner')+
   bevel(184,'shade')+bolts
 }
 const centre=ring(68,'edge',edge,1.6)+ring(64,neo?'gilt':snow?'ivory':'board',light,1)+ring(57,'none',edge,1.25)
 const foot=px=>rect(px,433,51,11,5,'rail',edge,1)+oval(px+26,442,22,3,'shadow')
 const rail=(x,y,w,h)=>rect(x,y,w,h,2,'rolled',edge,.92)
 const top='M81 402L121 355H526L589 402Z'
 const strip=neo?'carbon':snow||maple?'board':'turf'
 const turf=neo?'carbon':'turf'
 const deck=oval(332,442,309,14,'shadow')+foot(103)+foot(510)+
  rect(80,396,508,40,6,maple?'board':'rail',edge,1.15)+
  rect(113,405,438,24,1,strip,edge,.86)+rail(80,429,508,7)+
  path(top,metal,edge,1.55)+path('M96 396L132 358H521L571 396Z',turf,low,1)+
  rail(80,397,509,8)+oval(334,384,203,15,'shadow')+
  (neo?led('M178 433H485',3):snow?ornament(335,417,1.23)+use('flake',131,417,.68)+use('flake',537,417,.68):
   maple?'':studs(97,418,.82)+studs(571,418,.82))
 const turfBall=oval(502,378,38,5,'shadow')+path('M491 334H509Q502 343 502 350V378H498V350Q497 342 491 334','rail',low,.8)+
  disc(500,327,13.3,'ball','#9c9c8f',.65)+repeat(4,i=>repeat(5,j=>disc(492+j*4+i%2,322+i*3.7,1,'#84887947')))+
  group('translate(472 377) rotate(-11)',path('M-5 -30H5L2 -25V0H-2V-25Z','silver','#666',.65))+
  oval(549,388,6,2.3,'button',edge,.7)
 const frost=(px,py,z)=>group('translate('+px+' '+py+') scale('+z+')',path('M0 0Q18 -4 18 -9Q29 -8 37 -13Q62 -14 74 -7Q83 -5 97 -2L101 1Z','#fbfff6cf')+repeat(39,i=>disc(i*2.57,-Math.sin(i*.081)*9-Math.sin(i*8)*4,1.35,'#ffffffb5')))
 const grass=snow?frost(445,370,.85)+frost(465,395,1):neo?'':turfBall
 const leg='M303 232L289 379H391L377 232Z'
 const inset='M321 270Q322 263 329 265Q340 267 351 265Q358 263 359 270L368 357Q368 362 363 362Q340 360 317 362Q312 362 312 357Z'
 const mount='M277 386L282 370H398L403 386Z'
 const strut=path(leg,neo?'carbon':snow?'ivory':'rail',edge,2.6)+
  outline('M292 378L306 241M388 378L374 241',hi,2)+
  path(inset,snow?'ivory':neo?'carbon':'timber',edge,6.5)+
  path(inset,'inner','plate',3.8)+outline('M317 351H363',low,2)+
  (snow?ornament(340,376,1.1)+path('M293 385Q305 382 309 346L304 383Z','ivory',low,1):
   path(mount,'plate',edge,1)+studs(297,378,.92)+studs(383,378,.92))+
  rail(270,386,140,6)+oval(340,221,69,65,'shadow')
 const trayEdge='M45 388L79 347H218L248 388Z'
 const trayInside='M55 383L84 352H213L239 383Z'
 const felt=snow?'turf':neo?'silver':'casting'
 const tray=oval(148,410,114,16,'shadow')+rect(45,383,203,26,4,'rail',edge,1.35)+
  path(trayEdge,metal,edge,1.4)+path(trayInside,'rolled',light,.8)+
  path('M56 382L84 352H213L238 382L205 368H92Z','rail',low,.8)+
  path('M92 368H205L238 382H56Z',felt,low,.65)+
  path('M56 382L84 352H213L238 382L205 368H92Z',neo?'#08141e80':'#58290975')+
  (snow?path('M56 382L84 352H213L238 382Z','turf')+frost(74,366,.48)+frost(154,381,.69):'')+
  outline('M46 386H247',light,2)
 const lip=rect(45,386,203,23,4,'rail',edge,1.4)+rail(45,405,203,4)+
  (snow?use('scroll',72,397,.86)+group('translate(216 397) scale(-.86 .86)','<use href="#scroll"/>'):'')+
  (maple||neo?'':studs(60,397,.8)+studs(232,397,.8))
 const cutout='M30 -22L139 -15Q151 -14 166 -21V21Q151 14 139 15L30 22Z M51 -10L141 -6C149 -6 149 6 141 6L51 10C39 10 39 -10 51 -10Z'
 const stem=snow?group('translate(340 205) rotate(-29)',
  oval(107,17,112,19,'shadow')+rect(32,-5,137,10,4,'rolled',edge,.9)+
  rect(34,-10,45,20,6,'rolled',low,1)+rect(133,-8,13,16,1,'silver',edge,1)+
  path('M146 -7Q177 -13 186 -6L192 6Q180 2 146 7Z','casting',edge,1)):
  group('translate(340 205) rotate(-27.5)',oval(100,14,100,23,'shadow')+
   `<path d="${cutout}" fill-rule="evenodd" fill="url(#casting)" stroke="${edge}" stroke-width="1.5"/>`+
   outline('M35 -20L144 -13M48 11L143 7',light,1.55)+
   disc(174,0,25,'plate',edge,1.15)+disc(174,0,22,'brass',light,.8))+
   rect(491,105,42,33,15,'rolled',edge,1.35)+oval(502,121,10,16,'rail',low,1)
 const knob=snow?group('translate(543 125) rotate(14)',
  path('M-43 -9Q-25 -10 -9 -15C12 -23 37 -25 37 0S15 24 -8 15Q-31 10 -43 10Z','grip','#381012',1.5)+
  outline('M-35 -6C-11 -5 18 -25 27 -11','#fff4f180',1.6)+
  oval(30,0,7,10,'button',edge,1)+oval(-42,0,3,10,'rail',edge,1)):
  disc(543,125,36.5,neo?'#ff9d9d':'plate',edge,1.1)+
  disc(541,123,34.5,'red',neo?'#fff0e8':'#580802',1)+
  group('rotate(-43 527 105)',oval(527,105,11,6,'gloss'))+
  path('M517 101Q533 79 558 98Q535 88 517 101','#ffded5aa')+
  (neo?disc(543,125,32,'glass','#ffc5ac',1.5)+disc(545,125,15,'gloss'):'')
 const hub=snow?ring(51,'edge',edge,1.4)+ring(47,'brass',light,1)+ring(43,'plate',low,1.6)+
  ring(40,'none',light,.9)+group('scale(1.18)',crest):
  ring(50,neo?'#d2a340':'plate',edge,1.6)+ring(47,'none',light,1)+
  spoke(4,()=>studs(0,-40,.98))+ring(34,'edge',edge,1.45)+ring(29,'plate',light,1)+
  ring(22,'brass',edge,1)+ring(15,'plate',hi,.9)+ring(11,'button',edge,.8)
 return `<svg class="machine" viewBox="-59 -45 770 580.461538" data-outlet="${model}" data-x="${x}" data-y="${y}" aria-label="${models[model]}のガラポン抽選機" xmlns="http://www.w3.org/2000/svg">
 <defs>${defs}${texture}<g id="stud">${screw}</g>
 ${snow?'<g id="flake">'+snowflake+'</g><g id="scroll">'+scroll+'</g>':''}
 <g id="stave">${stave}</g>${releaseMask(x,y,angle,rx,ry)}</defs>
 ${deck}${grass}
 <g class="side"><g class="port" transform="translate(${boreX} ${boreY})">${bore}</g></g>
 <g transform="translate(340 205) scale(${walnut.sx} 1)">
 <g class="rotor" stroke-linejoin="round">${rim}${face}${centre}</g>
 ${oval(12,32,90,94,'shadow')}${oval(0,105,72,93,'shadow')}
 </g>
 ${strut}${tray}${marbleLayer}${lip}
 <g class="arm">${stem}<g class="gripFinish">${knob}</g>
 <circle cx="543" cy="125" r="58" fill="transparent" class="handle"/></g>
 <g transform="translate(340 205)">${hub}</g>
 <g class="arrow" fill="#fff1bc"><path d="M574 172Q601 226 568 284" stroke="#fff1bc" stroke-width="4" stroke-dasharray="9 11" fill="none"/><path d="M553 300L560 261 590 280Z"/></g>
 </svg>`
}

// Cache the transparent grain once. Replaying the curves for every skewed
// panel on every frame is particularly expensive in WebKit.
const veneers=[]
function woodLines(maple){
 const key=Number(maple)
 if(veneers[key])return veneers[key]
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=840
 const ctx=canvas.getContext('2d')
 ctx.scale(2,2);ctx.translate(210,210)
 const paint=(d,c,w)=>{
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(new Path2D(d))
 }
 for(let i=0;i<99;i++){
  const x=Math.round(i*3.38-164),wave=Math.round(4+Math.sin(i*.087)*8)
  paint('M'+x+' -205q'+wave+' 52 0 103t'+wave+' 95t-2 87t2 122',i%3===0?'#ffdda32a':'#26080028',.5+i%5*.33)
 }
 for(let i=0;i<28;i++){
  const x=maple?43:9,y=-163+i*6+Math.round(Math.sin(i*5)*5)
  const w=92-i*2
  paint('M'+(x-w)+' 209C'+(x-w-14)+' 108 '+(x-24)+' '+y+' '+x+' '+y+
   ' S'+(x+w+8)+' 92 '+(x+w)+' 210',i%3?'#380f0528':'#ffce9729',i%4===0?4:1.6)
 }
 return veneers[key]=canvas.toDataURL()
}

// Project staggered rows from the surface of a sphere. At the silhouette
// the radial radius of each recess approaches zero. Bake the relief only,
// leaving the lighting, hatch, bore, stand and handle independent.
const reliefCache=new Map()
function golfRelief(radius,rows){
 if(reliefCache.has(radius))return reliefCache.get(radius)
 const canvas=document.createElement('canvas')
 const size=radius*5
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d')
 ctx.translate(size/2,size/2)
 ctx.scale(2.5,2.5)
 ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);ctx.clip()
 const pitch=Math.PI/rows
 const r=radius*Math.sin(pitch*.56)
 const red=radius<100
 for(let i=0;i<=rows;i++){
  const lat=i*pitch,cos=Math.cos(lat),sin=Math.sin(lat)
  const n=Math.max(1,Math.round(1.76*rows*sin))
  for(let j=0;j<n;j++){
   const lon=(j+(i%2)*.5)*2*Math.PI/n
   const z=sin*Math.cos(lon)
   if(z<.015)continue
   const x=radius*sin*Math.sin(lon),y=radius*cos
   const a=Math.atan2(y,x)
   ctx.save()
   ctx.rotate(-.17)
   ctx.translate(x,y)
   ctx.rotate(a)
   ctx.scale(z,1)
   ctx.rotate(.17-a)
   const g=red?ctx.createRadialGradient(r*.37,r*.45,r*.06,0,0,r):
    ctx.createLinearGradient(-r*.62,-r*.78,r*.62,r*.78)
   g.addColorStop(0,red?'#ffbc8c59':'#5e586420')
   if(!red)g.addColorStop(.2,'#49465635')
   g.addColorStop(.44,red?'#f47a510f':'#5b56621e')
   g.addColorStop(.79,red?'#6f070854':'#ffffff32')
   g.addColorStop(1,red?'#34242300':'#ffffff74')
   ctx.fillStyle=g
   ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill()
   ctx.restore()
  }
 }
 const url=canvas.toDataURL()
 reliefCache.set(radius,url)
 return url
}

function golfSphere({grad,radial,path,rect,disc,oval,group,repeat,use,ring,outline,studs,defs,texture,screw,clubs}){
 const {x,y,angle,rx,ry}=outlets.premium
 const ink='#533318',bright='#fff4bd',rim='#ceae66'
 const relief=(r,n)=>'<image x="'+(-r)+'" y="'+(-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" href="'+golfRelief(r,n)+'"/>'
 const finish=radial('porcelain',['#fff','#fff','#f8f8fa','#ebebef','#d6d8de','#adb1ba','#858893','#656569','#aaa9ae'],.32,.29,.79)+
  radial('sun',['#ffffffd4','#ffffff55','#fff0','#50494404','#3b312d2b','#543d2536'],.33,.27,.73)+
  radial('ruby',['#ffbf9d','#ee563c','#c91e17','#831014','#50060a','#cd6463'],.35,.28,.83)+
  grad('pine',['#546c3e','#234b2b','#133923','#102e1a','#2a4c2d'],.8,.78)+
  grad('antique',['#81502b','#c99854','#fae6a4','#ffeeb9','#c79556','#725030','#d1a464'],.12,.96)+
  grad('hollow',['#190c06','#45210c','#895527','#f3c57d'],0,1)+
  grad('plinth',['#754023','#341c11','#8e5130','#4c2512','#2c180e'],0,1)+
  grad('grassLight',['#0b2412ba','#55942f22','#96ca4069','#2036059c'],.05,1)
 const plate='M-162 -33Q-152 -108 -107 -138Q-88 -144 -46 -132Q-94 -91 -104 -21Z'
 const hatch=path('M-162 -29Q-149 -105 -107 -134L-39 -124Q-82 -80 -99 -15Z','#351e1054')+
  path('M-164 -32Q-149 -105 -107 -141Q-81 -147 -42 -132Q-37 -130 -42 -125Q-81 -84 -101 -17Q-101 -14 -107 -15L-161 -26Z','antique',ink,1.6)+
  path(plate,'antique','#8f612d',1.2)+outline('M-156 -33L-108 -24Q-90 -87 -50 -131',bright,1.1)+
  group('translate(-80 -136) rotate(7)',path('M-25 0L-33 14H-23L-14 0M10 0L1 15H13L21 0','antique',ink,1.3)+
   repeat(3,i=>rect(-27+i*16,-5,16,10,3,'rolled',ink,.8)))+
  studs(-149,-34,.5)+studs(-107,-22,.55)+studs(-52,-126,.53)+studs(-85,-82,.49)+
  oval(-146,-51,10,8,'edge',ink,1)+oval(-150,-53,7,9,'button',ink,1)+oval(-152,-56,2.4,3,bright)
 const bore=group('rotate('+angle+')',
  oval(1,-1,45,24,'shadow')+oval(0,0,43,22.7,'antique',ink,1.25)+
  oval(0,0,41,21,'none',bright,.8)+oval(0,0,rx+1,ry+1,'hollow',ink,1.4)+
  path('M-34 0A34 16 0 0 1 34 0Q0 11 -34 0Z','hole')+studs(-38,0,.4)+studs(38,0,.4))
 const rotor=relief(178,21)+group('translate(-7 -3)',hatch)+'<g class="port" transform="translate('+(x-312)+' '+(y-188)+')">'+bore+'</g>'
 const turf='M47 363L76 344H493L583 402H84Z'
 const button=(px,py,r)=>oval(px-1,py+r*.85,19,5,'shadow')+disc(px,py,r,'button',ink,.65)+disc(px,py,r,'#76573242')+
  group('translate('+px+' '+py+') scale('+(r/36)+')',relief(36,15))
 const deck=oval(319,441,299,13,'shadow')+
  rect(77,438,60,10,5,'plinth',ink,1)+rect(531,438,58,10,5,'plinth',ink,1)+
  path('M47 371L82 415H582L590 442H76L41 404Z','plinth',ink,1.8)+
  rect(84,410,498,28,2,'rail',ink,1)+rect(83,434,501,7,1,'rolled',ink,1)+
  path('M115 412H550L541 422L551 432H114L121 421Z','pine',ink,1.3)+
  rect(281,416,110,13,6,'brass',ink,1.1)+studs(287,422,.45)+studs(384,422,.45)+
  path('M191 422L131 417V427ZM480 422L535 417V427Z','brass',ink,1.1)+studs(101,422,1.4)+studs(565,422,1.4)+
  path('M42 368L85 401V436L42 401Z','plinth',ink,1.35)+
  path('M42 367L76 342H494L586 405V412H81L42 378Z','plinth',ink,1)+
  path(turf,'turf',ink,1.4)+path(turf,'grassLight')+oval(303,370,205,32,'shadow')+
  button(481,346,10)+button(527,383,12)+
  path('M206 370L239 316L250 319L232 369Z','antique',ink,1.8)
 const stand='M302 235Q289 341 247 386L292 388Q302 334 339 334Q378 334 385 388H433Q392 333 379 235Z'
 const opening='M328 272Q340 269 352 272L365 313Q366 321 357 320Q340 317 323 320Q315 320 316 313Z'
 const side=path('M306 257L318 260L309 293L305 292L309 266L305 264ZM302 304L284 370L268 370Q273 380 286 377L305 304Z','antique',ink,.8)+
  outline('M308 265L298 299',bright,1)+studs(310,329,.73)
 const bearing=group('translate(340 205)',ring(74,'edge',ink,1.8)+ring(71,'brass',bright,1)+
  ring(65,'pine',ink,1.7)+ring(62,'none','#97a45d',1)+
  repeat(8,i=>group('rotate('+i*45+')',studs(0,-57,.86))))
 const support=oval(355,231,111,104,'shadow')+oval(340,386,129,15,'shadow')+bearing+
  '<path d="'+stand+' '+opening+'" fill-rule="evenodd" stroke="'+ink+'" stroke-width="9" fill="url(#pine)"/>'+
  path(stand,'none','antique',5)+
  path(opening,'#2a170e31',ink,9)+path(opening,'none','antique',5)+
  side+group('translate(680 0) scale(-1 1)',side)+
  rect(243,385,55,9,3,'rolled',ink,1)+rect(380,385,56,9,3,'rolled',ink,1)+
  group('translate(340 205)',ring(50,'edge',ink,2)+ring(47,'antique',bright,1.1)+
   ring(42,'none','#744524',1.4)+group('scale(1.23)',clubs)+studs(0,-27,1.5)+
   repeat(6,i=>outline('M-32 '+(8-i*4)+'l6 5M32 '+(8-i*4)+'l-6 5','#79502d',1.9)))
 const trough='M49 378L80 344H197L231 378Z'
 const tray=oval(143,395,117,13,'shadow')+path('M45 376L77 341H200L235 376V391H45Z','rail',ink,1.6)+
  path(trough,'pine',bright,1.6)+path('M55 377L85 355H191L225 377Z','turf')+
  path('M55 377L85 355H191L225 377Z','grassLight')+
  rect(45,377,190,16,4,'rail',ink,1.15)+outline('M48 379H231',bright,2)
 const stem=group('translate(340 205) rotate(-34)',
  oval(85,16,102,22,'shadow')+rect(0,-6,157,12,5,'rolled',ink,1)+
  rect(114,-7,16,14,2,'hollow',ink,1)+rect(119,-6,3,12,1,'rolled')+
  path('M130 -6H158Q173 -6 193 17L185 34Q164 6 155 6H130Z','antique',ink,1.5)+
  outline('M132 -3H158Q169 -2 180 9',bright,1.3))+
  path('M481 109Q505 101 526 119L516 152Q493 143 477 124Z','brass',ink,1.4)+
  repeat(6,i=>outline('M487 '+(111+i*2.1)+'l25 '+(2+i*3),'#814a20',1))
 const grip=group('translate(543 125)',ring(36,'ruby','#6d0d0b',1.4)+relief(36,15)+oval(-12,-15,15,11,'gloss'))
 return `<svg class="machine" data-outlet="premium" data-x="${x}" data-y="${y}" viewBox="-59 -45 770 580.461538" aria-label="ゴルフプレミアムのガラポン抽選機" xmlns="http://www.w3.org/2000/svg">
 <defs>${defs}${texture}${finish}<g id="stud">${screw}</g>${releaseMask(x,y,angle,rx,ry)}</defs>
 ${deck}${disc(312,188,178,'porcelain','#c7bfb4',1.1)}
 <g class="side"></g>
 <g transform="translate(312 188)"><g class="rotor">${rotor}</g>${ring(178,'sun')}</g>
 ${support}${tray}${marbleLayer}
 <g class="arm">${stem}<g class="gripFinish">${grip}</g><circle cx="543" cy="125" r="58" fill="transparent" class="handle"/></g>
 <g transform="translate(340 205)">${ring(16,'edge',ink,1.2)}${ring(13,'brass',rim,1)}${ring(8,'button',ink,1)}</g>
 <g class="arrow" fill="#fff1bc"><path d="M574 172Q601 226 568 284" stroke="#fff1bc" stroke-width="4" stroke-dasharray="9 11" fill="none"/><path d="M553 300L560 261 590 280Z"/></g>
 </svg>`
}
