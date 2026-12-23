'use strict'
// ID, display name, sky, horizon, ground, lacquer, trim, grip, button, particle, motion.
// The same artwork is used in the picker, draw and result. No external fonts or requests.
const themes=Object.fromEntries([
 ['standard','スタンダード','#1d5746','#b99850','#003a2b','#bb6b27','#ffe19b','#cd2311','#f4c154','star','glint'],
 ['christmas','クリスマス','#061d34','#1c6564','#062c28','#a31128','#ffe79c','#16826a','#dc2442','snow','snowfall'],
 ['finale','年末・打ち納め','#0b0c0f','#63523b','#0e0e10','#161519','#ffdf83','#b6731e','#ffc765','bell','glint'],
 ['newyear','お正月・初打ち','#880918','#f66743','#620616','#ac1519','#ffe394','#ebede4','#ffcd62','plum','foil'],
 ['valentine','バレンタイン','#421d1a','#ae5b6c','#351917','#522218','#ffced7','#ee3062','#ff93af','heart','rise'],
 ['white','ホワイトデー','#365c81','#9ed8f4','#14335f','#9acde5','#ddf8ff','#6ba5cc','#bceaff','gem','glint'],
 ['sakura','春・桜','#6d355b','#ee90af','#512242','#ed9fb3','#ffe7d2','#a5355d','#ffd0db','blossom','petals'],
 ['golden','ゴールデンウィーク','#0b462e','#8eaf42','#122f20','#577c29','#fff1ae','#207046','#ffdb59','carp','foil'],
 ['summer','夏祭り','#081134','#194b94','#080e32','#142d66','#ffdf9a','#f32b24','#f54a2e','fan','fireworks'],
 ['halloween','ハロウィン','#180831','#663882','#210b31','#291730','#ffcc75','#ef6c0d','#ffa23c','pumpkin','rise'],
 ['autumn','秋・紅葉','#561317','#d15a24','#3e1511','#7b1e13','#ffdb87','#843721','#ffbd5d','maple','leaves'],
 ['golf','ゴルフイベント','#002f38','#168f84','#00332e','#00594d','#fff0aa','#17604c','#c9ee77','flag','drive']
].map(([id,name,sky,horizon,base,lacquer,trim,grip,button,mark,flow])=>[id,{id,name,sky,horizon,base,lacquer,trim,grip,button,mark,flow}]))
const seasonRanges=[
 [101,131,'newyear'],[201,214,'valentine'],[215,314,'white'],[315,426,'sakura'],
 [427,506,'golden'],[507,630,'golf'],[701,831,'summer'],[901,930,'autumn'],
 [1001,1031,'halloween'],[1101,1130,'autumn'],[1201,1225,'christmas'],[1226,1231,'finale']
]
function themeFor(c,date=new Date()){
 const day=(date.getMonth()+1)*100+date.getDate()
 const id=c.autoSeason===true?seasonRanges.find(([a,b])=>day>=a&&day<=b)?.[2]:c.designTheme
 return owns(themes,id)?themes[id]:themes.standard
}
const themeArt=(()=>{
 const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const group=(x,y,s,content,a=0)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+content+'</g>'
 const radiate=(n,content)=>times(n,i=>'<g transform="rotate('+360*i/n+')">'+content+'</g>')
 const disk=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
 const path=(d,c,line='none',width=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+line+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>'
 const line=(d,c='#ffdb8d',w=1)=>path(d,'none',c,w)
 const white='#fffade',gold='#ffe288',deep='#4d1b1b'
 const star=path('M0 -12L3 -3L12 0L3 3L0 12L-3 3L-12 0L-3 -3Z',white)
 const petal=path('M0 2Q-10 -7 -3 -14L0 -11L3 -14Q10 -7 0 2','#ffd8e6')+line('M0 1V-7','#ef729b',1.6)
 const blossom=radiate(5,petal)+disk(0,0,3,gold)
 const plum=radiate(5,disk(0,-7,6,'#fff1d4')+line('M0 0V-8','#db2d27',1.4))+disk(0,0,3,'#fa9e29')
 const maple=path('M0 9L-10 10L-6 6L-15 -1L-10 -2L-11 -7L-4 -4L-3 -10L0 -16L4 -5L11 -9L9 -2L15 -2L7 5L10 9Z','#ff8535','#ffcd60',.8)+line('M0 15V-8M0 4L-8 -2M0 4L8 -3',deep,.8)
 const lantern=path('M-8 -13H8V13H-8Z','#251533')+path('M-7 -11Q-15 0 -7 11H7Q15 0 7 -11Z','#ff4938',gold,.7)+line('M-8 -6H8M-10 0H10M-8 6H8',deep,.8)+line('M0 13V19',gold,2)
 const heart=path('M0 12C-27 -5 -9 -21 0 -9C9 -21 27 -5 0 12','#ff86a0','#ffddc9',1.2)+line('M-10 -5Q-9 -10 -5 -9',white,2)
 const ribbon=path('M0 0Q-24 -16 -20 -1Q-16 9 0 0Q16 9 20 -1Q24 -16 0 0M0 0L-9 18L-10 12L-15 14ZM0 0L9 18L10 12L15 14Z','#df2544',gold,.8)+disk(0,0,3,gold)
 const bat=path('M-18 -7Q-11 -9 -3 -3L-2 -7L0 -4L2 -7L3 -3Q11 -9 18 -7Q10 -3 12 4Q3 2 0 10Q-3 2 -12 4Q-10 -3 -18 -7','#170c2d')
 const marks={star,blossom,plum,maple,heart,lantern,petal,bat,
  snow:radiate(6,line('M0 0V-14M-4 -11L0 -7L4 -11','#e5ffff',1.8))+disk(0,0,2,white),
  bell:disk(0,8,4,gold)+path('M-12 7Q-8 4 -8 -3A8 8 0 0 1 8 -3Q8 4 12 7Z','#efb444',white,1.5)+line('M-5 -3Q-4 -8 -1 -8',white,2),
  gem:path('M-14 -4L-7 -11H7L14 -4L0 12Z','#99defe',white,1.5)+line('M-14 -4H14M-7 -11L0 12L7 -11M-6 -4L0 -11L6 -4',white,1.2),
  carp:path('M-16 -6Q-4 -10 10 -2L16 -7L14 0L16 7L10 2Q-4 10 -16 6Z','#fd5044',white,1)+disk(-10,0,4,white)+disk(-10,0,2,'#162444')+line('M-3 -5Q2 0 -3 5M3 -3Q7 0 3 3',gold,1.5),
  fan:disk(0,-2,11,'#ff6251')+line('M0 14V7M-7 -1L0 7L7 -1M0 7V-3',gold,2)+path('M-9 -3Q0 -13 9 -3Z',white),
  pumpkin:line('M0 0Q-4 -12 4 -13','#9abd36',3)+disk(-5,1,9,'#e86911')+disk(5,1,9,'#e86911')+disk(0,1,10,'#ff9c19')+path('M-9 1L-6 -5L-3 1ZM9 1L6 -5L3 1ZM-8 4L-1 6L1 4L8 4Q0 14 -8 4',deep),
  flag:path('M-6 -13L11 -8L-6 -2Z','#ff4b48',white,.7)+line('M-6 -13V9',white,1.6)+path('M-14 10Q-6 4 11 9Q9 14 -14 10','#c2e673')+disk(7,6,3.6,'white')
 }
 const place=(m,x,y,s=1,a=0)=>group(x,y,s,marks[m],a)
 const fir=path('M0 -70L-19 -32L-11 -32L-29 -6L-18 -7L-37 21H37L18 -7L29 -6L11 -32L19 -32Z','#065349')+path('M0 -70L-16 -39L-4 -46L0 -39L5 -46L15 -39ZM-9 -33L-23 -14L-10 -18L-2 -11L9 -19L21 -14L8 -32L1 -25Z','#b9e8df')+times(11,i=>disk((23-i*1.23)*Math.sin(i*4.78),13-i*4,1.7,i%2?gold:'#ff6154'))
 const cloud=path('M-42 0Q-42 -10 -19 -9Q-2 -38 18 -12Q35 -11 40 0Z',white)
 const waves=c=>times(5,j=>times(10,i=>group(50*i-25*(j%2),695+j*16,1,line('M-25 0A25 25 0 0 1 25 0M-19 0A19 19 0 0 1 19 0M-13 0A13 13 0 0 1 13 0',c,1.2))))
 const landscape=(t,thumb)=>{
  const {id,trim,mark,sky,horizon,base}=t
  const hillside=path('M-10 270Q90 172 174 234T430 190V450H-10Z',sky+'99')+path('M-10 326Q148 207 228 282T421 236V550H-10Z',base+'99')
  const branches=m=>times(2,i=>'<g transform="'+(i?'translate(400 0) scale(-1 1)':'')+'">'+
   path('M-10 212Q4 112 43 64L95 16L49 47L39 71L25 84L53 0L1 92Z',deep)+
   times(thumb?10:27,j=>place(m,6+Math.sin(j*2.15)*17+Math.max(0,84-j*4.7),j*6-4,.58+j%4*.36,j*37))+'</g>')
  const cord=line('M-5 0Q200 52 405 0',gold,1.2)
  const bunting=cord+times(12,i=>group(i*36,26*(1-((i-5.5)/5.5)**2),1,path('M-13 0H13L0 16Z',['#ff6759',white,'#ffcf50','#4ed0c5'][i%4]),17-3*i))
  const moon=disk(326,186,53,'#ffefaf25')+disk(326,186,43,'#ffefaf48')+disk(326,186,36,'#ffe9a2')
  switch(id){
   case 'christmas':return hillside+cord+times(21,i=>{const y=26*(1-((i-10)/10)**2);return disk(i*20,y,7,'#ffe58e44')+disk(i*20,y,3,i%3?gold:'#ff6574')})+
    times(6,i=>group([35,338,395,8,352,24][i],260+i*28,1+i*.22,fir))+times(4,i=>{const x=[23,57,339,377][i],y=[80,39,40,86][i];return line('M'+x+' 0V'+y,gold)+disk(x,y,11,i%2?gold:'#d21d32')+place('snow',x,y,.5)})
   case 'finale':return moon+hillside+group(32,224,1.2,disk(0,0,61,'#1b1917')+radiate(60,line('M0 -54V-57',gold,1))+radiate(12,line('M0 -47V-57',gold,2.5))+line('M-14 -40L0 0V-48',white,3)+disk(0,0,4,gold))+place('bell',353,270,2.5,20)+place('bell',385,290,2.4,-18)+group(370,238,1.5,ribbon)
   case 'newyear':return disk(284,190,52,'#ffd88c')+path('M0 320L138 164H177L400 331V520H0Z','#653451')+path('M65 246L138 164H177L277 239L193 207L197 222L158 194L134 215L140 196Z',white)+group(344,213,1.6,cloud)+group(15,167,1.4,cloud)+times(6,i=>line('M-10 '+(9+i*3)+'Q125 55 200 24C273 -10 256 70 200 24C143 -21 123 69 200 24Q320 47 410 '+(9+i*3),i%2?gold:white,1.8))+place('plum',200,24,1.25)+place('plum',26,69,1.6)+place('plum',368,63,1.3)
   case 'valentine':return times(6,i=>group([32,350,7,386,21,339][i],183+i*59,1.3+i*.23,path('M0 12Q-7 28 0 41T-1 68','none',trim,.55)+heart,i%2?14:-18))+group(200,23,1.9,ribbon)+line('M0 0Q70 45 200 24Q320 50 400 0',trim,3)
   case 'white':return times(12,i=>{const x=i*36,y=18+Math.sin(i*1.9)*14+(i%11===0?60:0);return line('M'+x+' 0V'+y,'#ceefff',.8)+place('gem',x,y,.69)})+times(6,i=>place('gem',i%2?366:25,208+i*62,2+(i%3)*.55,28*i))
   case 'sakura':case 'autumn':return moon+hillside+branches(mark)+times(4,i=>place(mark,i%2?390:12,240+i*81,1.18,i*32))
   case 'golden':return hillside+group(361,175,1.6,cloud)+group(31,291,1.4,cloud)+line('M16 153V525',gold,4)+disk(16,153,8,gold)+times(3,i=>place('carp',68-i*7,190+i*47,3.2-i*.45,-11+i*10))+bunting
   case 'summer':return hillside+cord+times(9,i=>place('lantern',i*50,28-(i-4)**2*1.1,.77,i%2?6:-6))+times(3,i=>place('lantern',i%2?389:18,205+i*124,1.8,6-i*8))
   case 'halloween':return moon+times(5,i=>place('bat',i%2?47:330,155+i*45,1+i*.16,i*19-34))+path('M0 390V260H12V236L3 242L29 184L51 249L41 242V304H69V250L86 211L102 251V419Z','#130d2d')+path('M19 259H29V274H19ZM22 289H32V305H22Z',gold)+place('pumpkin',44,463,3.3)+place('pumpkin',365,441,2.8)+place('pumpkin',392,455,1.9)
   case 'golf':return hillside+path('M0 222Q111 175 217 240T420 219V540H0Z','#207d58')+path('M0 269Q94 230 181 281T400 262V426H0Z','#6dba56')+place('flag',353,208,5.3)+bunting+group(42,280,1,disk(0,0,31,white)+times(10,i=>disk(Math.sin(i*5)*19,17-i*4,2.4,'#a7cabe')))
   default:return ''
  }
 }
 let seq=0
 function scene(t,thumb=false){
  const id='sc'+(++seq),sky=id+'sky',halo=id+'light'
  const motif=['newyear','summer','golden'].includes(t.id)?waves(t.trim):times(8,i=>place(t.mark,i*58,721+(i%2)*14,2,i*30))
  return '<svg class="themeScene" aria-hidden="true" viewBox="0 0 400 740" preserveAspectRatio="none"><defs><linearGradient id="'+sky+'" x2="0" y2="1"><stop stop-color="'+t.sky+'"/><stop offset=".34" stop-color="'+t.horizon+'"/><stop offset=".79" stop-color="'+t.base+'"/></linearGradient><radialGradient id="'+halo+'"><stop stop-color="'+t.trim+'" stop-opacity=".66"/><stop offset="1" stop-color="'+t.trim+'" stop-opacity="0"/></radialGradient></defs><path d="M0 0H400V740H0Z" fill="url(#'+sky+')"/>'+landscape(t,thumb)+
  '<path d="M0 0H400V740H0Z" fill="url(#'+sky+')" opacity=".27"/>'+disk(169,295,246,'url(#'+halo+')')+'<g opacity=".19">'+(thumb?'':motif)+'</g></svg>'
 }
 return {scene,place,marks}
})()
function themePaint(t){
 return '--trim:'+t.trim+';--lacquer:'+t.lacquer+';--ground:'+t.base+';--sky:'+t.sky+';--horizon:'+t.horizon+';'
}
// One engraved sector is repeated around the inset, leaving the natural grain visible.
function seasonalBand(t,band,metal){
 const standard=t.id==='standard'
 const ring=(r,stroke,w)=>'<circle r="'+r+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'"/>'
 const line=(d,stroke=metal,w=1)=>'<path d="'+d+'" stroke="'+stroke+'" fill="none" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'
 const diamond='<path d="M0 -138L3.3 -131L0 -124L-3.3 -131Z" fill="url(#metal)"/>'
 const fan=(r,d)=>line('M-'+r+' '+d+'a'+r+' '+r+' 0 0 1 '+(2*r)+' 0')
 const patterns={
  standard:line('M-14 -130H-6M6 -130H14')+diamond,
  christmas:line('M-15 -132Q0 -120 15 -132M-2 -126L-12 -135M2 -126L12 -135M-6 -127L-14 -129M6 -127L14 -129')+'<circle cy="-132" r="2.9" fill="#cf2336" stroke="'+metal+'"/>',
  finale:line('M-13 -129V-134M-7 -128V-135M0 -124V-139M7 -128V-135M13 -129V-134',metal,1.4),
  newyear:line('M-15 -131L-7 -139L0 -131L8 -139L15 -131L8 -124L0 -131L-7 -124Z','#b62e1f',1.4)+diamond,
  valentine:line('M-14 -130Q-9 -137 0 -130Q9 -123 14 -130Q9 -137 0 -130Q-9 -123 -14 -130','#f6acbd',1.4),
  white:line('M-15 -135L0 -125L15 -135M-15 -126L0 -136L15 -126')+diamond,
  sakura:line('M-16 -131Q-10 -139 0 -130Q6 -126 16 -132','#fff3dd')+themeArt.place('blossom',0,-132,.5),
  golden:line('M-15 -133Q0 -123 15 -133M0 -128Q0 -137 11 -137Q9 -129 0 -128M0 -128Q0 -137 -11 -137Q-9 -129 0 -128'),
  summer:fan(13,-125)+fan(10,-125)+fan(7,-125)+fan(4,-125),
  halloween:line('M-15 -137Q-11 -129 0 -137Q11 -129 15 -137M-15 -130Q-11 -122 0 -130Q11 -122 15 -130M0 -139V-123','#ff974b'),
  autumn:line('M-15 -132L0 -128L15 -132')+themeArt.place('maple',0,-131,.52),
  golf:line('M-15 -131H-5M5 -131H15M-7 -125L7 -137M7 -125L-7 -137')+'<circle cy="-131" r="2" fill="'+metal+'"/>'
 }
 const count=24
 const crest=standard?'':loop(4,i=>'<g transform="rotate('+90*i+')">'+'<circle cy="-98" r="18" fill="url(#reverse)"/><circle cy="-98" r="16.2" stroke="'+metal+'" stroke-width=".7" fill="'+band+'"/>'+themeArt.place(t.mark,0,-98,1.05)+'</g>')
 const leaf=t.id==='newyear'?loop(70,i=>'<rect x="'+(i*71%201-100)+'" y="'+(i*47%193-96)+'" width="'+(.7+i%3)+'" height="'+(1+i%2)+'" transform="rotate('+i*37+')" fill="'+metal+'" opacity=".68"/>'):''
 return ring(131,band,20)+ring(137,'#fff5cb33',1.1)+ring(124,'#08050066',1.8)+ring(142,'url(#metal)',2)+ring(139,metal,.8)+ring(122,metal,1.2)+ring(118,'url(#reverse)',2)+
  loop(count,i=>'<g transform="rotate('+360*i/count+')">'+(patterns[t.id]||diamond)+'</g>')+leaf+crest
}
function seasonalMachine(svg,t){
 if(t.id==='standard')return svg
 return svg.replace('<g class="port">',seasonalBand(t,t.lacquer,t.trim)+'<g class="port">')
  .replace('<circle class="handle"',themeArt.place(t.mark,535,125,1.1)+'<circle class="handle"')
  .replace('</svg>','<path d="M71 409H219" stroke="'+t.lacquer+'" stroke-width="5" stroke-linecap="round"/></svg>')
}
function winAtmosphere(t,light){
 const burst=t.flow==='fireworks'?loop(5,i=>'<b class="firework" style="left:'+ [17,83,55,7,91][i]+'%;top:'+ [26,39,13,65,73][i]+'%;animation-delay:-'+i*1.4+'s;color:'+['#ffc966','#ff72bd','#83fff8','#ff6b45','#fff1a2'][i]+'"></b>'):''
 const pieces=loop(light?7:15,i=>{
  const mark=t.flow==='petals'?'petal':t.flow==='foil'||t.flow==='fireworks'?'star':i%4===0&&t.mark==='pumpkin'?'bat':t.mark
  return '<svg viewBox="-18 -18 36 36" style="left:'+(i*37+3)%100+'%;top:'+(i*23)%100+'%;width:'+(1.4+i%4*.73)+'%;animation-duration:'+(3+i%4)+'s;animation-delay:-'+(i*1.73)+'s">'+themeArt.marks[mark]+'</svg>'
 })
 return '<div class="seasonFX '+t.flow+'" aria-hidden="true">'+burst+pieces+'</div>'
}
function seasonalResult(t,animate,light){
 const flash=animate&&!light?'<div class="seasonBurst '+t.flow+'">'+loop(12,i=>'<svg viewBox="-18 -18 36 36" style="--angle:'+i*30+'deg">'+themeArt.marks[t.mark]+'</svg>')+'</div>':''
 return themeArt.scene(t)+'<div class="seasonShade"></div>'+(animate?winAtmosphere(t,light):'')+flash
}
function themePicker(c){
 const current=themeFor(c)
 const cards=Object.values(themes).map(t=>{
  const img=t.id==='standard'?'<img src="course.jpg" alt="">':themeArt.scene(t,true)
  const medal='<svg class="seal" viewBox="-27 -27 54 54" aria-hidden="true"><path d="M-10 -25H10L25 -10V10L10 25H-10L-25 10V-10Z" fill="'+t.lacquer+'" stroke="'+t.trim+'" stroke-width="2"/><circle r="20" fill="none" stroke="'+t.trim+'"/>'+themeArt.place(t.mark,0,0,1.12)+'</svg>'
  return '<button class="themeTile" data-action="theme:'+t.id+'" aria-pressed="'+(current===t)+'"><span>'+img+medal+'</span>'+t.name+'</button>'
 }).join('')
 const schedule=seasonRanges.map(([a,b,id])=>Math.floor(a/100)+'/'+a%100+'〜'+Math.floor(b/100)+'/'+b%100+'　'+themes[id].name).join('<br>')
 return block('デザインテーマ','<div class="themeStatus">適用中　<strong>'+current.name+'</strong></div><div class="themeGrid">'+cards+'</div>'+
 '<label class="row"><span>季節に合わせて自動切り替え</span><input type="checkbox" role="switch" id="seasonAuto" '+(c.autoSeason===true?'checked':'')+'></label>'+
 '<details class="calendar"><summary>切り替え日を確認</summary>'+schedule+'</details>'+action('resetTheme','スタンダードに戻す'),
 '画像をタップしてプレビュー。「このテーマを使う」で自動保存し、季節の切り替えをオフにします。新規・復元中のイベントは「設定を保存」で確定します。')
}
