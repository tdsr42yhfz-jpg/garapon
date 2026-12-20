// The same opening defines the bore and the visible side of the ball path.
// SVG units for the classic drum are measured on the projected octagon.
function releaseMask(x,y,angle,rx,ry){
 return '<clipPath id="release"><path transform="translate('+x+' '+y+') rotate('+angle+')" d="M-'+rx+' 0 A'+rx+' '+ry+' 0 0 1 '+rx+' 0 H180V180H-180V0Z"/></clipPath>'
}
const marbleLayer='<ellipse class="contact" cy="391" rx="22" ry="5" opacity="0"/><g clip-path="url(#release)"><g class="marble" visibility="hidden"></g></g>'
function classic(){
 const metal=['#542500','#ad6318','#ffdc70','#fff7bb','#d29326','#8f4e0c','#ffe285','#a25a0d']
 const wood=['#481702','#87380d','#c57129','#f1ac5c','#aa5017','#612204']
 function grad(id,colors,x=1,y=1,rad=false){
  let tag=rad?'radialGradient':'linearGradient'
  return '<'+tag+' id="'+id+'" '+(rad?'cx="32%" cy="22%" r="80%"':'x2="'+x+'" y2="'+y+'"')+'>'+colors.map((s,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+s+'"/>').join('')+'</'+tag+'>'
 }
 const fill=c=>c.startsWith('#')||c==='none'?c:'url(#'+c+')'
 const shape=(s,f,b='#411800',w=1)=>'<'+s+' fill="'+fill(f)+'" stroke="'+fill(b)+'" stroke-width="'+w+'"/>'
 const path=(d,...args)=>shape('path d="'+d+'"',...args)
 const rect=(x,y,w,h,r,...args)=>shape('rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"',...args)
 const disc=(x,y,r,...args)=>shape('circle cx="'+x+'" cy="'+y+'" r="'+r+'"',...args)
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const bolt=(x,y)=>disc(x,y,5,'stud','#592900')+path('M'+(x-2)+' '+(y+2)+'l4 -4','none','#693609',1.3)
 const oct=(r)=>'M'+repeat(8,i=>{let a=(i+.5)*Math.PI/4;return [r*Math.cos(a),r*Math.sin(a)].join(',')+' '})+'Z'
 const stand='M289 416L310 201Q340 155 370 201L400 416Z'
 return `<svg data-x="168.16" data-y="313.16" viewBox="0 0 650 490" xmlns="http://www.w3.org/2000/svg" class="machine" aria-label="木製ガラポン抽選機">
 <defs>${grad('gold',metal)}${grad('brass',metal,1,0)}${grad('edge',metal,0,1)}${grad('wood',wood,1,0)}${grad('base',wood,0,1)}
 ${grad('stud',['#ffffee','#fff093','#d38a20','#703300','#f7b839'],0,0,true)}
 ${grad('knob',['#fff2c1','#ff7151','#e3240e','#a20e05','#510501','#220000','#922211'],0,0,true)}
 ${grad('shade',['#fff4b244','#ff9b1500','#7f270037','#5c1b00b0'],0,0,true)}
 <radialGradient id="shadow"><stop stop-color="#000" stop-opacity=".9"/><stop offset="1" stop-opacity="0"/></radialGradient>
 <pattern id="grain" width="400" height="400" patternUnits="userSpaceOnUse"><image href="oak.jpg" width="400" height="400"/></pattern>
 <pattern id="sideGrain" width="400" height="400" patternUnits="userSpaceOnUse"><image href="oak.jpg" width="400" height="400"/><rect width="400" height="400" fill="#4c1600" opacity=".55"/></pattern>
 ${grad('cutEdge',['#351201','#81340c','#cd742d','#ffda91'],0,1)}
 ${grad('endGrain',['#170900','#361601','#6e2b08','#ad591d','#5b2305'],0,1)}
 ${grad('cavity',['#0b0501','#160903','#3d1805'],0,1)}
 ${releaseMask(168.16,313.16,32.19,28.4,9.77)}
 <clipPath id="bore"><circle r="24"/></clipPath>
 <clipPath id="face"><path d="${oct(175)}"/></clipPath>
 <clipPath id="support"><path d="${stand}"/></clipPath>
 </defs>
 <ellipse cx="320" cy="444" rx="320" ry="46" fill="url(#shadow)"/>
 ${rect(90,416,467,44,10,'base')}${rect(91,432,465,11,4,'edge')}
 ${path('M94 418L147 372H499L555 419Z','grain')}${path('M94 418L147 372H499L555 419Z','#5b190080')}
 ${rect(82,415,483,17,6,'base')}${rect(84,416,479,4,2,'#f7bb64','none')}
 ${rect(200,189,65,205,6,'wood')}${rect(186,375,97,18,5,'edge')}
 <g class="side"></g>
 <g class="port">
  ${disc(0,0,28,'cutEdge','#542207',1.4)}
  ${disc(0,0,24,'endGrain','#301000',1.1)}
  <g clip-path="url(#bore)">
   ${repeat(13,i=>path('M'+(i*4-24)+' 10l-1 16','none',i%2?'#ffba6655':'#40140088',.65))}
   ${disc(0,-9,23.5,'cavity','#290d02',1)}
  </g>
  ${path('M-21 17Q0 38 21 17','none','#ffd391',1.2)}
 </g>
 <g transform="translate(340 205) scale(.91 1)">
 <g class="rotor">
 ${path(oct(196),'base','#542300',3)}${path(oct(190),'gold','#ffd380',2)}
 ${path(oct(181),'wood')}${path(oct(175),'grain','#642400',3)}
 <g clip-path="url(#face)">${repeat(7,i=>rect(-175+i*50,-180,50,360,0,['#ffbe4722','#76240022','#e9700022'][i%3],'#843608',1)+path('M'+(-174+i*50)+' -175v350','none','#ffe9a0',1))}</g>
 ${path(oct(175),'shade','none')}
 ${disc(0,0,145,'none','#883909',3)}${disc(0,0,142,'none','#ffe598',1)}
 ${disc(0,0,135,'none','#a4591a',1)}
 ${repeat(8,i=>'<g transform="rotate('+45*i+')">'+path('M-33 -162L0 -176 33 -162 30 -149 0 -160 -30 -149Z','gold')+bolt(0,-167)+bolt(0,-151)+'</g>')}
 ${disc(0,0,70,'none','#9d5219',3)}${disc(0,0,65,'none','#ffcf70',2)}
 </g></g>
 ${path('M265 412L296 206H365L375 412Z','#4b1c07')}
 ${path(stand,'grain','#572407',4)}
 <g clip-path="url(#support)">${rect(288,173,115,250,0,'shade','none')}</g>
 ${path('M299 393L316 225M380 393L364 225','none','#ffd27a',3)}
 ${rect(283,388,115,23,5,'brass')}${rect(268,404,145,17,4,'base')}${rect(263,417,156,8,3,'edge')}
 ${bolt(299,398)}${bolt(382,398)}
 ${disc(340,208,52,'gold','#5b2b0b',3)}${disc(340,205,44,'wood')}${disc(340,205,40,'gold')}
 <g class="arm">
 ${path('M335 188L488 111Q521 109 504 142L352 232Z','#492000')}
 ${path('M327 183L487 103Q513 100 507 132L350 227Z','edge','#532702',2)}
 ${path('M343 185L492 107','none','#fff6b0',4)}
 ${path('M370 190L483 130','none','#99500a',3)}
 ${disc(495,119,24,'gold')}${disc(505,122,19,'brass')}${rect(501,107,33,31,7,'edge')}
 ${disc(543,125,36,'knob','#480b03',2)}
 <ellipse cx="531" cy="107" rx="10" ry="5" transform="rotate(-32 531 107)" fill="#fff" opacity=".72"/>
 <circle cx="543" cy="125" r="58" fill="transparent" class="handle"/>
 </g>
 ${disc(340,205,32,'gold')}${disc(340,205,24,'stud')}${disc(340,205,13,'gold')}
 <g class="arrow" fill="#ffe295"><path d="M574 172Q601 226 568 284" stroke="#ffe295" stroke-width="5" stroke-dasharray="10 10" fill="none"/><path d="M553 300L560 261 590 280Z"/></g>
 ${rect(40,397,206,36,12,'brass')}
 ${rect(37,391,212,22,9,'base')}
 ${path('M40 392L74 360H220L247 392Q250 402 237 402H48Q35 402 40 392','gold')}
 ${path('M52 393L80 366H214L235 393Z','#690510')}
 ${path('M55 393L87 375H208L232 393Z','#ce1c21','none')}
 ${marbleLayer}
 ${rect(38,396,210,9,4,'edge')}${rect(37,418,212,9,4,'base')}
 </svg>`
}
function woodTurn(svg,deg){
 const side=svg.querySelector('.side')
 if(!side.childNodes.length) side.innerHTML='<path stroke="#612700" stroke-width="1"/>'.repeat(8*5)
 const points=Array.from({length:8},(_,i)=>{
  const a=(i+.5)*Math.PI/4+deg*Math.PI/180
  return [340+178*Math.cos(a),205+196*Math.sin(a)]
 })
 // Project the circular cut directly onto the panel between vertices 2 and 3.
 // It foreshortens with the panel and disappears on the back of the drum.
 const port=svg.querySelector('.port')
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
  const [u,v]=points[(i+1)%8], offsets=[0,.16,.24,.83,.96,1]
  const light=Math.max(0,(u-x)/150)
  for(let j=0;j<5;j++){
   const p=side.childNodes[5*i+j],a=offsets[j],b=offsets[j+1]
   p.style.display=(v-y)*80-(u-x)*13<0?'':'none'
   if(p.style.display==='none')continue
   p.setAttribute("fill","url(#"+svg.dataset.prefix+(j%2?"gold":light>.46?"grain":"sideGrain")+")")
   p.setAttribute('d','M'+[x-80*a,y-13*a]+'L'+[u-80*a,v-13*a]+' '+[u-80*b,v-13*b]+' '+[x-80*b,y-13*b]+'Z')
  }
 })
}
const models={wood:'木製クラシック',gold:'ゴールド高級',festival:'紅白お祭り',clear:'透明クリア',retro:'球体レトロ',future:'近未来デジタル'}
let serial=0
const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function machine(c){
 const key='svg'+(++serial)+'_'
 const svg=c.model==='wood'?classic():modern(c)
 return svg.replaceAll('id="','id="'+key).replaceAll('url(#','url(#'+key).replace('<svg ','<svg data-prefix="'+key+'" data-model="'+c.model+'" ')
}
function modern(c){
 const type=c.model,g=type==='gold',f=type==='festival',cy=type==='future',r=type==='retro',glass=type==='clear'
 const accent=cy||glass?c.metal:f?'#e21e27':r?'#146755':'#77330c'
 const metal=g||r||f?['#6d2901','#ffc141','#fff9bb','#b46308','#ffdb6e','#753900']:['#24344c','#94b5cd','#f7ffff','#63748c','#d0f6ff','#152539']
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
 const defs=grad('edge',metal)+grad('tube',metal,'linearGradient','x2="1" y2="0"')+grad('satin',['#fff9cc','#ab5311','#fffbb6','#ffc93a','#fffde3','#a15b10'],'linearGradient','x2="1" y2=".5"')+
 grad('lacquer',['#540306','#ec2a22','#ff9280','#cf1616','#6e0006'])+grad('dark',['#0d1723','#39475a','#090e14','#455563','#0a0b11'])+
 radial('hub',metal.slice().reverse())+radial('orb',['#ffffff','#edffff65','#9ccde81a','#09213677','#bcf7ff9a'])+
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
 const inside=!f&&!g?'<g class="inside">'+loop(27,i=>circle(0,0,16,'ball'+(i*3%5)))+'</g>':''
 let surface
 if(g)surface=path(poly(12,193),'satin','#7d4103',5)+path(poly(12,176),'dark','edge',7)+spokes(12,path('M0 -165L37 -135 0 -56 -37 -135Z','satin','#a06617',2)+circle(0,-171,6,'hub'))+ring(125,'edge',8)+ring(85,'edge',4)+circle(0,0,63,'satin','edge',9)
 if(f)surface=path(poly(8,200),'lacquer','edge',8)+circle(0,0,171,'#fff9df','edge',6)+spokes(12,path('M0 0L-22 -165Q0 -169 22 -165Z','#da111e')+circle(0,-160,5,'hub'))+ring(138,'edge',5)+circle(0,0,70,'lacquer','edge',5)+spokes(5,oval(0,-39,16,23,'#fff1d3'))
 if(glass)surface=ring(180,'edge',13)+ring(166,accent,4)+spokes(8,path('M0 -165L-13 -119 7 -124 10 -165Z','#ebffff7a','#dfffff',2)+circle(0,-178,7,'hub'))+spokes(4,path('M0 -164V-30','none','#ffffff66',6))
 if(r)surface=ring(181,'tube',10)+loop(8,i=>oval(0,0,(i+1)*22,180,'none','tube',4))+loop(9,i=>{const y=(i-4)*36,x=Math.sqrt(180**2-y*y);return path('M-'+x+' '+y+'q'+x+' 39 '+2*x+' 0','none','edge',4)})+spokes(12,circle(0,-181,5,'hub'))
 if(cy)surface=path(poly(6,205),'#07183245','edge',14)+ring(164,'dark',21)+ring(165,accent,4)+spokes(6,path('M-87 -153L-44 -153 -24 -136H36L52 -153H85','none',accent,5)+path('M-10 -150L0 -91 10 -150Z','edge'))+spokes(36,bar(-2,-163,4,10,1,'#faffff'))+ring(78,accent,3)
 const sx=r?1:.94,exitX=340-131*sx,exitY=298
 const outlet='<g class="port">'+circle(-131,93,25,f?'lacquer':g?'satin':r?'tube':'dark',cy?accent:'edge',2)+
  circle(-131,93,21,'dark','#230e08',1)+oval(-131,90,19,17,'#0d0908')+
  path('M-147 106Q-131 121 -115 106','none',f?'#ffaaa2':'#ffffff80',1.6)+'</g>'
 const body=group('translate(340 205) scale('+sx+' 1)',(!r?circle(0,0,179,'orb'):circle(0,0,178,'#17363277'))+inside+'<g class="rotor">'+surface+outlet+'</g>'+(!r?path('M-134 -52Q-95 -177 36 -146Q-78 -140 -134 -52','#ffffff56'):''))
 const support=g?path('M268 414L319 199H361L411 414Z','tube','#804505',4)+bar(256,394,169,20,6,'edge'):f?path('M287 389L320 205H360L393 389Z','lacquer','edge',6):glass?path('M305 406L328 204H352L375 406Z','#b0faff66','tube',8):''
 const armShape=r?'M340 205H453V124H531':f?'M340 205Q436 228 464 130H531':cy?'M340 205L424 205 474 126H535':g?'M340 205Q415 94 537 126':'M340 205L535 125'
 const arm='<g class="arm">'+path(armShape,'none','#172026',32)+path(armShape,'none',f?'lacquer':'edge',27)+path(armShape,'none',cy?accent:'#ffffff77',4)+(r?bar(512,68,42,113,18,'tube'):cy?group('translate(536 125)',path(poly(6,37),'dark',accent,6)):glass?circle(535,125,34,'orb',accent,5):g?circle(535,125,37,'hub','edge',6):bar(486,98,88,55,24,'lacquer')+bar(521,98,15,55,0,'edge'))+'<circle class="handle" cx="535" cy="125" r="55" fill="transparent"/></g>'
 const tray=cy?path('M59 381H256L226 429H88Z','dark',accent,5):r?path('M46 385Q130 508 237 385Z','tube','edge',5):bar(44,377,202,52,f?6:g?15:25,f?'lacquer':'edge')
 const rim=oval(145,382,96,19,cy?accent:f?'#fff5e8':r?'#241000':glass?'#1c5868':'#7b0b1a','edge',6)
 return '<svg class="machine" data-x="'+exitX+'" data-y="'+exitY+'" viewBox="0 0 650 490" aria-label="'+models[type]+'"><defs>'+defs+releaseMask(exitX,exitY,16,19.5,20)+'</defs>'+oval(324,447,319,43,'floor')+base+stand+body+support+circle(340,205,43,'tube')+arm+circle(340,205,32,'hub','edge',5)+circle(340,205,14,'knob')+tray+rim+marbleLayer+path('M52 387Q150 418 238 386','none',cy?accent:'edge',7)+'<g class="arrow" fill="#ffe295"><path d="M574 172Q601 226 568 284" stroke="#ffe295" stroke-width="5" stroke-dasharray="10 10" fill="none"/><path d="M553 300L560 261 590 280Z"/></g></svg>'
}
// Gravity, pair collisions and friction against the turning inner wall.
function tumble(svg,deg){
 const group=svg.querySelector('.inside')
 if(!group)return
 if(!svg.bodies){
  svg.bodies=Array.from(group.children,(el,i)=>({el,x:(i%7-3)*32,y:Math.floor(i/7)*-33,vx:0,vy:0}))
  svg.last=deg
 }
 const steps=svg.time?Math.max(1,Math.min(6,Math.round((performance.now()-svg.time)/8))):100
 svg.time=performance.now()
 const spin=(deg-svg.last)/steps*Math.PI/180
 svg.last=deg
 const bodies=svg.bodies
 for(let j=0;j<steps;j++){
  for(const a of bodies){
   a.vy+=.21;a.x+=a.vx;a.y+=a.vy
   const d=Math.hypot(a.x,a.y),nx=a.x/d,ny=a.y/d
   if(d>141){
    const v=Math.max(0,a.vx*nx+a.vy*ny)
    const drag=(spin*68+a.vx*ny-a.vy*nx)*.28
    a.x=141*nx;a.y=141*ny
    a.vx-=v*1.53*nx+drag*ny;a.vy+=drag*nx-v*1.53*ny
   }
  }
  for(let i=1;i<bodies.length;i++)for(let k=0;k<i;k++){
   const a=bodies[i],b=bodies[k],dx=a.x-b.x,dy=a.y-b.y
   if(dx*dx+dy*dy>=1024)continue
   const d=Math.hypot(dx,dy)||1,nx=dx/d,ny=dy/d,push=(32-d)/2
   const v=Math.min(0,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*.78
   a.x+=nx*push;a.y+=ny*push;b.x-=nx*push;b.y-=ny*push
   a.vx-=nx*v;a.vy-=ny*v;b.vx+=nx*v;b.vy+=ny*v
  }
 }
 for(const a of bodies)a.el.setAttribute('transform','translate('+a.x+' '+a.y+')')
}
function rotate(root,deg){
 const svg=root.querySelector('.machine')
 svg.querySelector('.rotor').setAttribute('transform','rotate('+deg+')')
 svg.querySelector('.arm').setAttribute('transform','rotate('+deg+' 340 205)')
 if(svg.dataset.model==='wood')woodTurn(svg,deg)
 else tumble(svg,deg)
}
