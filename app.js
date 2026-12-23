// The same pre-baked light map overlays the grade colour in HTML and SVG.
// Keep the old event-wide setting as a read-only fallback, including for
// pending prizes and backups made before individual finishes were available.
function ballSurface(c,p){
 const finish=p?.ballFinish??c.ballFinish
 return owns(ballFinishes,finish)?finish:'normal'
}
function ballHTML(color,finish){
 return '<span aria-hidden="true" class="ball" data-finish="'+finish+'" style="--ball:'+color+'"></span>'
}
function prizeVisual(c,p,src,award=false){
 const finish=ballSurface(c,p),ball=ballHTML(p.color,finish)
 if(!src)return ball
 const img='<img '+(award?'':'class="prizeImg" ')+'alt="" src="'+src+'">'
 return finish==='normal'?img:'<span class="prizePhoto">'+img+ball+'</span>'
}
function photo(type,src,c){
 const {x,y,z}=c[type]
 return src?'<div class="photo '+type+'"><img alt="" src="'+src+'" style="left:'+x+'%;top:'+y+'%;transform:translate(-'+x+'%,-'+y+'%) scale('+z/100+');transform-origin:'+x+'% '+y+'%"></div>':''
}
const queuedFits=new WeakSet()
function queueFit(root){
 if(!root||queuedFits.has(root))return
 queuedFits.add(root)
 requestAnimationFrame(()=>{
  queuedFits.delete(root)
  if(root.isConnected&&root.clientWidth)fit(root)
 })
}
function fit(root){
 root.querySelectorAll('.photo img').forEach(img=>{
  const frame=img.parentElement
  const scale=Math.max(frame.clientWidth/img.naturalWidth,frame.clientHeight/img.naturalHeight)
  if(isFinite(scale)){img.style.width=img.naturalWidth*scale+'px';img.style.height=img.naturalHeight*scale+'px'}
 })
 const button=root.querySelector('.start span')
 if(button){
  button.style.fontSize=''
  const max=root.querySelector('.start').clientWidth*.76
  if(button.scrollWidth>max)button.style.fontSize=(max/button.scrollWidth)+'em'
 }
 const name=root.querySelector('.shopName')
 if(name){
  const row=name.parentElement
  name.classList.remove('wrap')
  name.style.fontSize=name.style.width=''
  const logo=row.querySelector('.logo')
  const width=row.clientWidth-(logo?logo.offsetWidth:0)-(logo?3:2)*parseFloat(getComputedStyle(row).columnGap)-30
  if(width>0&&name.offsetWidth>width){
   const size=parseFloat(getComputedStyle(name).fontSize)
   let fit=size*width/name.offsetWidth
   if(fit<12&&row.clientHeight>=26){
    name.classList.add('wrap')
    name.style.width=width+'px'
    fit=Math.min(size,row.clientHeight/2.4)
    name.style.fontSize=fit+'px'
    while(name.offsetHeight>row.clientHeight&&fit>6){
     fit-=.5
     name.style.fontSize=fit+'px'
    }
   }else name.style.fontSize=fit+'px'
  }
 }
 const title=root.querySelector('h1')
 if(title){
  title.style.fontSize='calc(var(--unit)*'+root.dataset.size+')'
  const size=parseFloat(getComputedStyle(title).fontSize)
  if(matchMedia('(orientation:landscape) and (max-height:560px)').matches){
   const cells=[...title.textContent].length
   title.style.fontSize=Math.min(size,root.clientHeight*.104,root.clientWidth*.39/Math.min(10,cells),root.clientWidth*1.17/cells)+'px'
  }else if(title.offsetHeight>size*1.5)title.style.fontSize=Math.min(size,root.clientWidth*1.7/title.textContent.length,root.clientHeight*.069)+'px'
 }
 const preview=root.querySelector('.device>.machine[data-outlet]')
 if(preview?.layout&&!preview.parts?.disk)fitCabinet(preview,getComputedStyle(preview))
}
const brand=`<div class="brand">GOLF<svg viewBox="0 0 64 60" fill="currentColor"><path id="club" d="M8 6Q7 2 12 3L25 21 23 23 48 51Q60 45 61 51Q59 60 48 56L20 23 19 24Z"/><use href="#club" transform="translate(64) scale(-1 1)"/><circle cx="32" cy="13" r="6"/><path d="M29 21H35L32 27Z"/></svg>LOTTERY</div>`
// A hidden prize row cannot warm the textures before the first hand turn.
const hiddenListBalls=new Map()
function render(root,c,imgs){
 if(root===game&&!c.list){
  for(const p of c.prizes){
   const finish=ballSurface(c,p)
   if(!p.enabled||finish==='normal'||hiddenListBalls.has(finish))continue
   const image=new Image()
   image.src='ball-'+finish+'.png'
   hiddenListBalls.set(finish,image)
  }
 }
 const t=themeFor(c),seasonal=t.id!=='standard'
 root.dataset.season=t.id
 if(root===game)$('.tools').style.cssText=themePaint(t)
 if(seasonal)c={...c,theme:t.trim,btn:t.button,bg:t.base,titleColor:'#fffdf3',fg:'#ffffff'}
 const prizes=c.prizes.filter(p=>p.enabled)
 root.style.cssText=themePaint(t)+'--fg:'+c.fg+';--bg:'+c.bg+';--btn:'+c.btn+';--accent:'+c.theme+';--title:'+c.titleColor+';--bold:'+c.weight+';--cover:'+c.height+'%;--corner:'+c.radius+'px;--buttonRadius:'+({pill:'100px',round:'18px',square:'3px'})[c.shape]+';--text:'+c.text/100
 root.classList.toggle('custom',!!imgs.background)
 root.classList.toggle('banner',c.showCover&&!c.showTitle)
 root.classList.toggle('widePrizes',prizes.some(p=>p.name.length>3||p.balls>99))
 if(root===game){
  stopTurning()
  rigObserver?.disconnect();rigObserver=null
  if(crank.event!==state.active||!c.handle||!c.drag){
   crank.event=state.active
   crank.reset()
  }
 }
 root.dataset.size=c.size*.092*c.text/100
 const logo=c.store&&imgs.logo?'<img class="logo" alt="" src="'+imgs.logo+'">':''
 const host=c.store?escapeText(c.host.trim()):''
 const showCover=c.showCover&&(imgs.cover||c.defaultCover)
 const crest='<svg viewBox="-18 -18 36 36" aria-hidden="true">'+themeArt.marks[t.mark]+'</svg>'
 const themedBrand=seasonal?brand.replace(/<svg.*<\/svg>/,crest):brand
 const org=host?'<div class="shopBrand">'+logo+'<span class="shopName">'+host+'</span></div>':
  logo?'<div class="org">'+logo+(c.showTitle?themedBrand:'')+'</div>':c.showTitle?themedBrand:''
 root.innerHTML=(seasonal?themeArt.scene(t):'')+photo('background',imgs.background,c)+(showCover&&(!seasonal||imgs.cover)?photo('cover',imgs.cover||'course.jpg',c):'')+
 '<div class="veil"></div><div class="heading'+(host?' withShop':'')+'">'+org+(c.showTitle?'<h1>'+escapeText(c.title)+'</h1>':'')+
 '<div class="subtitle">'+escapeText(c.subtitle)+'</div></div><div class="device" style="transform:translate('+c.dx+'%,'+c.dy+'%) scale('+c.scale/100+')">'+machine(c)+'</div>'+
 (c.list?'<div class="prizes '+(prizes.length>5?'many':'')+'">'+prizes.map(p=>
 '<div class="prize">'+prizeVisual(c,p,imgs[p.id])+'<div><small>'+escapeText(p.name)+'</small>'+(p.miss?'―':p.item?escapeText(p.item):'<strong>'+p.balls+'</strong>球')+'</div></div>').join('')+'</div>':'')+
 '<button class="start"><svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 6.8M20 5v6h-6"/></svg><span></span></button>'+
 '<div class="hint">'+(c.notice?'<button class="notice">注意事項</button>':'')+(c.guide?(c.drag&&c.handle?'<svg viewBox="0 0 24 24"><path d="M9 13V5a1.6 1.6 0 0 1 3.2 0v6-2q2-2 3 1 2-2 3 1 3-1 3 2l-1 6-2 3H10l-7-8q-.5-3 3-1l3 2ZM5 8a6 6 0 1 1 11-2"/></svg>ハンドルを右に3回回して'+(c.tap?'も抽選できます':'ください'):'ボタンをタップして抽選'):'')+'</div>'+(c.test?'<div class="test">テスト中</div>':'')
 if(c.notice)root.querySelector('.notice').onclick=()=>{if(!busy)alert(c.notice)}
 const handle=root.querySelector('.handle')
 const machineView=handle.ownerSVGElement
 const cabinet=!!machineView.dataset.outlet
 root.classList.toggle('walnutStage',cabinet)
 if(cabinet){
  // Apply the saved position and size just once, in the shared viewBox.
  machineView.parentElement.style.transform='none'
  machineView.layout={scale:c.scale/100,dx:c.dx/100,dy:c.dy/100}
 }
 if(!c.handle)root.querySelector('.arm').style.display='none'
 if(!c.handle||!c.drag)root.querySelector('.arrow').style.display='none'
 root.querySelectorAll('img').forEach(img=>img.onload=()=>queueFit(root))
 const btn=root.querySelector('.start')
 const stop=root===game?stopped(active(state)):''
 btn.disabled=!!stop||!c.tap
 btn.querySelector('span').textContent=stop||(c.tap?c.label:'ハンドルを回してください')
 const rgb=c.btn.slice(1).match(/../g).map(n=>parseInt(n,16))
 if(rgb[0]*.3+rgb[1]*.6+rgb[2]*.1<130)btn.style.color='white'
 // Fit the title and button before measuring the remaining drum space.
 fit(root)
 if(root===game&&window.ResizeObserver)prepareRig(handle.ownerSVGElement)
 rotate(root,root===game?crank.angle:0)
 if(root!==game)return
 btn.onclick=()=>{if(!crank.release)draw(crank.angle)}
 if(c.drag&&c.handle)bindCrank(handle)
}
// Positive SVG angles are clockwise. The furthest counterclockwise position is the
// zero of the ratchet. Progress comes from the same unwrapped angle as the arm.
const turnEpsilon=.0001,releaseDegrees=3*360
const crank={
 angle:0,origin:0,event:null,release:null,
 get progress(){return this.angle-this.origin},
 reset(){this.angle=this.origin=0}
}
function stopTurning(){crank.release?.()}
addEventListener('blur',stopTurning)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTurning()})
// Use the animation step already needed for motion. When frames are late,
// thin only secondary work. Don't poll the device or time idle frames.
function motionStep(svg,dt){
 if(dt<=0||dt>160)return
 const debt=svg.debt||0
 svg.debt=Math.max(0,Math.min(16,debt+(dt>26?4:-1)))
 if(svg.debt>=8)svg.economy=true
 if(!svg.debt)svg.economy=false
}
function bindCrank(handle){
 const svg=handle.ownerSVGElement,arrow=svg.querySelector('.arrow')
 if(crank.progress>0)arrow.style.visibility='hidden'
 let pointer=null,matrix,previous,lastTime,frame=0,painted=crank.angle,travel=0,paintTime=0
 function paint(now=performance.now()){
  if(paintTime)motionStep(svg,now-paintTime)
  paintTime=now
  frame=0
  if(!svg.isConnected||busy)return
  if(crank.angle!==painted){
   rotate(game,crank.angle)
   painted=crank.angle
  }
 }
 function resize(){
  // A change of orientation is not a crank movement.
  matrix=null
 }
 function sample(point,m){
  if(!previous){previous=point;return}
  if(point.clientX===previous.clientX&&point.clientY===previous.clientY)return
  const ax=m.a*previous.clientX+m.c*previous.clientY+m.e-340
  const ay=m.b*previous.clientX+m.d*previous.clientY+m.f-205
  const bx=m.a*point.clientX+m.c*point.clientY+m.e-340
  const by=m.b*point.clientX+m.d*point.clientY+m.f-205
  previous=point
  if(ax*ax+ay*ay<32*32||bx*bx+by*by<32*32)return
  // Signed angle between successive vectors, continuous across 0/360.
  const delta=Math.atan2(ax*by-ay*bx,ax*bx+ay*by)*180/Math.PI
  if(!delta||Math.abs(delta)>180-turnEpsilon)return
  crank.angle+=delta
  crank.origin=Math.min(crank.origin,crank.angle)
  if(delta>0&&crank.progress>=releaseDegrees-turnEpsilon){
   crank.angle=crank.origin+releaseDegrees
   // draw takes the single-draw lock synchronously, before releasing the pointer.
   draw(crank.angle,null,true)
   return
  }
  travel+=Math.abs(delta)

 }
 function move(e){
  if(pointer!==e.pointerId)return
  if(busy||!svg.isConnected||!$('#pin').hidden||admin.open){finish();return}
  const current=matrix||svg.getScreenCTM()
  if(!current||!Number.isFinite(current.a)||!current.a)return finish()
  if(!matrix){
   matrix=current;previous=e;lastTime=e.timeStamp;travel=0
   return
  }
  const inverse=matrix.inverse()
  for(const point of e.getCoalescedEvents?.()||[]){
   sample(point,inverse)
   if(pointer===null)return
  }
  sample(e,inverse)
  if(pointer!==null&&travel){
   if(!frame)frame=requestAnimationFrame(paint)
   const dt=e.timeStamp-lastTime
   if(dt>=5){
    soundTurn(travel*1000/dt,dt)
    lastTime=e.timeStamp;travel=0
   }
  }
 }
 function up(e){
  if(pointer!==e.pointerId)return
  audioReady()
  move(e)
  finish()
 }
 function cancel(e){if(pointer===e.pointerId)finish()}
 function finish(){
  const id=pointer
  if(id===null)return
  pointer=previous=null
  crank.release=null
  removeEventListener('pointermove',move,true)
  removeEventListener('pointerup',up,true)
  removeEventListener('pointercancel',cancel,true)
  svg.invalidateGesture=null
  removeEventListener('resize',resize)
  if(frame)cancelAnimationFrame(frame)
  frame=0
  // A browser may already have retired this pointer or suspended the sound.
  // Neither cleanup operation is allowed to abort a draw.
  try{if(handle.hasPointerCapture(id))handle.releasePointerCapture(id)}catch{}
  try{stopTurnSound()}catch{}
  if(!busy)paint()
  arrow.style.visibility=crank.progress>0?'hidden':''
 }
 handle.onpointerdown=e=>{
  if(busy||crank.release||!e.isPrimary||e.button!==0||stopped(active(state)))return
  e.preventDefault()
  pointer=e.pointerId;paintTime=0
  previous=e;lastTime=e.timeStamp;matrix=svg.getScreenCTM();travel=0;painted=crank.angle
  cancelAnimationFrame(frame);frame=0
  crank.release=finish
  arrow.style.visibility='hidden'
  // Track the active ID until up/cancel, even if SVG pointer capture is lost.
  addEventListener('pointermove',move,true)
  addEventListener('pointerup',up,true)
  addEventListener('pointercancel',cancel,true)
  svg.invalidateGesture=resize
  addEventListener('resize',resize)
  try{handle.setPointerCapture(pointer)}catch{}
  prepareAudio()
 }
 handle.oncontextmenu=e=>e.preventDefault()
}
// Roll along the bore normal, then leave the drum tangentially. All positions
// use the machine's SVG coordinates, including the shadow on the felt.
function marbleMotion(svg,color,finish=ballSurface(config)){
 const ball=svg.querySelector('.marble'),shadow=svg.querySelector('.contact')
 const {x,y,angle,depth,ground,friction,bounce}=outlets[svg.dataset.outlet||svg.dataset.model]
 const dx=-Math.sin(angle*Math.PI/180),dy=Math.cos(angle*Math.PI/180)
 const prefix=svg.dataset.prefix,paint=prefix+'marble'
 ball.dataset.finish=finish
 const surface=finish==='normal'?'<defs><radialGradient id="'+paint+'" cx=".32" cy=".24" r=".8"><stop stop-color="white"/><stop offset=".36" stop-color="'+color+'"/><stop offset=".77" stop-color="'+color+'"/><stop offset="1" stop-color="#462611"/></radialGradient></defs>'+
  '<circle r="15" fill="url(#'+paint+')"/>':
  '<defs><clipPath id="'+paint+'"><circle r="15"/></clipPath></defs><circle r="15" fill="'+color+'"/>'+
  '<image href="ball-'+finish+'.png" x="-15" y="-15" width="30" height="30" clip-path="url(#'+paint+')"/>'
 ball.innerHTML=surface+'<circle r="15" fill="#180901" class="shadeBall"/>'
 const shade=ball.querySelector('.shadeBall')
 shadow.setAttribute('fill','url(#'+prefix+'shadow)')
 shadow.setAttribute('cy',ground+15)
 // Match tangent velocity on both sides of the lip. Time is in seconds
 // at normal drop speed. Solve the first impact, then dissipate energy.
 const exit=15,travel=depth+exit,release=.24,gravity=1450
 const speed=travel*1.29/release,vx=speed*dx,vy=speed*dy
 const impactV=Math.sqrt(vy*vy+2*gravity*(ground-y-exit*dy))
 const flight=(impactV-vy)/gravity,impact=release+flight
 const hitX=x+dx*exit+vx*flight,rolling=vx*.78,stop=Math.abs(rolling)/friction
 const hopTime=2*impactV*bounce/gravity
 let shown=false,settled=false
 return function place(t){
  if(settled)return {released:true,landed:true}
  let cx,cy,dim=0
  if(t<release){
   const u=t/release,q=travel*(.71*u+.29*u*u)-depth
   cx=x+dx*q;cy=y+dy*q
   dim=Math.min(1,Math.max(0,(exit-q)/travel))**1.2
  }else if(t<impact){
   const dt=t-release
   cx=x+dx*exit+vx*dt;cy=y+dy*exit+vy*dt+gravity*dt*dt/2
  }else{
   const dt=t-impact,roll=Math.min(dt,stop)
   settled=dt>=stop&&dt>=hopTime*(1+bounce)
   cx=hitX+rolling*roll*(1-roll/(2*stop))
   const hop=dt<hopTime?dt:dt-hopTime,span=dt<hopTime?hopTime:hopTime*bounce
   cy=ground-.5*gravity*hop*Math.max(0,span-hop)
  }
  shadow.setAttribute('rx',16+Math.min(9,(ground-cy)*.17))
  shade.setAttribute('opacity',dim)
  ball.setAttribute('transform','translate('+cx+' '+cy+')')
  if(!shown){ball.setAttribute('visibility','visible');shown=true}
  shadow.setAttribute('cx',cx)
  shadow.setAttribute('opacity',.83*Math.exp(-Math.max(0,ground-cy)/18))
  return {released:t>=release,landed:t>=impact}
 }
}
let audition=false
async function draw(from=0,forced=null,manual=false){
 if(busy||!$('#pin').hidden||$('#admin').open||(!manual&&crank.release))return
 busy=true;stopGearPress()
 stopTurning()
 prepareAudio();if(!manual)play('click')
 let p
 try{
  p=forced||(config.test?choose(active(state)):await commitDraw())
  if(!p)throw Error('抽選終了')
 }catch(e){busy=false;alert(e.message);location.reload();return}
 if(!config.animate){crank.reset();celebrate(p);return}
 // Normally the bore is already at the tray after three full turns.
 // Turning past zero counterclockwise can change the starting phase. Only then
 // continue clockwise until the outlet is over the tray.
 const turns=Math.max(1,Math.round(config.duration*config.speed/100))
 const phase=((-from%360)+360)%360
 const align=phase<turnEpsilon||360-phase<turnEpsilon?0:phase
 const end=manual?360*Math.round((from+align)/360):360*(Math.round(from/360)+(config.direction==='ccw'?-turns:turns))
 const d=manual?(align?Math.max(.12,align/720):0):config.duration,fall=100/config.drop
 game.querySelector('.arrow').style.visibility='hidden'
 game.querySelector('.start').disabled=true
 game.querySelector('.start span').textContent='抽選中…'
 const svg=game.querySelector('.machine')
 const place=marbleMotion(svg,p.color,ballSurface(config,p))
 // End the loop at the actual lip frame, even if frames arrive late.
 if(d)play('spin')
 let lastDropFrame=null,dropTime=0,landed=false,emitted=false
 let lastFrame=performance.now(),t=0
 function frame(now){
  // Mobile Safari can pause animation for minutes. Don't skip the
  // release or land the ball in the same frame as its first appearance.
  motionStep(svg,now-lastFrame)
  t+=Math.min(.16,Math.max(0,now-lastFrame)/1000)
  lastFrame=now
  const s=d?Math.min(1,t/d):1
  if(lastDropFrame===null)rotate(game,from+(end-from)*(s-Math.sin(2*Math.PI*s)/(2*Math.PI)))
  if(t>=d){
   if(lastDropFrame===null){lastDropFrame=now;stopClip('spin');play('fall')}
   // A delayed first frame must not skip straight from the bore to the result.
   const step=Math.max(0,now-lastDropFrame)/(1000*fall)
   dropTime+=Math.min(.055,step)
   lastDropFrame=Math.max(lastDropFrame,now)
   const ball=place(dropTime)
   if(ball.released&&!emitted){crank.reset();emitted=true}
   if(ball.landed&&!landed){play('tray');landed=true}
  }
  if(dropTime<1.05)requestAnimationFrame(frame)
  else celebrate(p)
 }
 if(manual&&!d)frame(lastFrame)
 else requestAnimationFrame(frame)
}
function fitAward(){
 const article=result.querySelector('article')
 if(!article)return
 const available=result.clientHeight-parseFloat(getComputedStyle(result).paddingTop)-parseFloat(getComputedStyle(result).paddingBottom)-34
 const payout=article.querySelector('.payout')
 if(payout){
  payout.style.fontSize=''
  if(payout.scrollWidth>payout.clientWidth)payout.style.fontSize=(.9*payout.clientWidth/payout.scrollWidth)+'em'
 }
 article.style.setProperty('--fit',Math.min(1,Math.max(1,available)/Math.max(1,article.offsetHeight)))
}
function specialPrize(c){
 const eligible=p=>p.enabled&&!p.miss
 return c.prizes.find(p=>p.id===c.specialPrizeId&&eligible(p))||c.prizes.find(eligible)
}
async function celebrate(p,resumed=false){
 const c=config,t=themeFor(c),seasonal=t.id!=='standard',effects=c.winEffects!==false,top=effects&&c.special&&!p.miss&&p.id===specialPrize(c)?.id
 if(!resumed&&!p.miss)play(top?'jackpot':'win')
 result.hidden=false;result.className=c.layout+(effects&&c.glow?"":" noGlow")+(effects?"":" quiet")
 result.dataset.season=t.id
 result.classList.toggle('grand',top)
 result.classList.toggle('replay',resumed)
 result.style.cssText=themePaint(t)+'--result:'+(seasonal?t.base:c.resultBg)+';--glow:'+(c.glow?(top?'#ffbd11':p.color+'bb'):c.resultBg)+';--rank:'+Math.min(19*c.resultSize/100,83/p.name.length)+';--num:'+Math.min(23*c.resultSize/100,63/String(p.balls).length)+';'
 const motion=effects&&c.animate&&!resumed&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const light=!!game.querySelector('.machine')?.economy
 const confetti=motion&&c.confetti&&!p.miss?loop(light?(top?26:12):(top?62:20),i=>'<i aria-hidden="true" style="left:'+Math.random()*100+'%;background:'+(top?['#ffdc82','#fff3cf','#f1b53e'][i%3]:i%2?p.color:'#ffde85')+';animation-duration:'+(1.5+Math.random()*1.65)+'s;animation-delay:-'+Math.random()*.6+'s"></i>'):''
 const prize=prizeVisual(c,p,pictures[p.id],true)
 result.innerHTML=(seasonal?seasonalResult(t,motion,light):'')+confetti+
  '<article><div class="congrats">'+(c.test?'【テスト】':'')+(p.miss?'':escapeText(c.message))+'</div>'+
  '<div class="awardMedal">'+prize+'</div><h2>'+escapeText(p.name)+'</h2>'+
  (p.item?'<div class="gift">'+escapeText(p.item)+'</div>':'')+
  (p.miss?'':'<div class="payout"><strong>'+p.balls+'</strong> 球 獲得！</div>')+'<p></p></article>'
 const article=result.querySelector('article')
 if(pictures[p.id])article.querySelector('img').onload=fitAward
 const prompt=article.querySelector('p')
 prompt.textContent='\u00a0'
 if(resumed)article.style.animation='none'
 fitAward()
 // The lock starts with the result itself, independently of the chime and effects.
 let deadline=resumed?state.pending.until:null
 if(deadline==null){
  deadline=Date.now()+c.delay*1000
  if(!c.test)try{deadline=await startCountdown(deadline)}
  catch(e){alert(e.message);location.reload();return}
 }
 let done=false
 async function finish(){
  if(done||Date.now()<deadline)return
  done=true
  if(!c.test)try{await acknowledge()}catch(e){alert(e.message);location.reload();return}
  result.hidden=true;result.innerHTML='';result.onclick=null;result.className=''
  stopSound();busy=false
  if(audition){
   audition=false;config=merged(state);pictures=savedMedia;muted=!config.sound
   admin.showModal();touchAdmin()
  }
  if(admin.open||game.dataset.season!==themeFor(config).id)render(game,config,pictures)
  else{
   const btn=game.querySelector('.start'),stop=stopped(active(state))
   btn.disabled=!!stop||!config.tap
   btn.querySelector('span').textContent=stop||(config.tap?config.label:'ハンドルを回してください')
   game.querySelector('.arrow').style.visibility=''
   game.querySelector('.marble').setAttribute('visibility','hidden')
   game.querySelector('.contact').setAttribute('opacity','0')
   rotate(game,0);queueFit(game)
  }
  if(directLogin)showPin()
  else syncIdle()
 }
 function count(){
  if(done)return
  const left=Math.ceil((deadline-Date.now())/1000)
  prompt.classList.toggle('ready',left<=0)
  prompt.textContent=left>0?left+' 秒後にタップできます':'画面をタップして戻る'
  if(!article.dataset.fitted||left<=0){fitAward();article.dataset.fitted='1'}
  if(left>0)setTimeout(count,Math.max(1,deadline-Date.now()-(left-1)*1000))
 }
 result.onclick=finish
 count()
}
addEventListener('resize',()=>{
 queueFit(game)
 if($('#demo').open)queueFit($('#demo .stage'))
 if(!result.hidden)fitAward()
})
let wake
async function preventSleep(){
 try{
  if(!config?.awake){await wake?.release();wake=null}
  else if(document.visibilityState==='visible'&&(!wake||wake.released))wake=await navigator.wakeLock?.request('screen')
 }catch{}
}
function apply(){
 document.documentElement.dataset.mode=config.mode
 document.documentElement.style.setProperty('--ui',config.text/100)
 document.body.classList.toggle('noMotion',!config.animate)
 document.body.classList.toggle('noSwitch',!config.transition)
 render(game,config,pictures);preventSleep()
}
document.addEventListener('visibilitychange',preventSleep)
setInterval(()=>{
 if(!document.hidden&&!busy&&!crank.release&&!admin.open&&config&&$('#game .start')){
  const stop=stopped(active(state))
  if(game.dataset.season!==themeFor(config).id||(stop||(!config.tap?'ハンドルを回してください':config.label))!==$('#game .start span').textContent)render(game,config,pictures)
 }
},15000)
async function boot(){
 try{
  await initStorage()
  apply()
  if(state.pending){
   hidePin()
   celebrate(state.pending.p,true)
  }else{
   busy=false
   if(directLogin)showPin()
  }
 }catch(e){
  console.error(e)
  hidePin()
  game.innerHTML='<div class="startup">データを開けませんでした。ブラウザの保存設定と空き容量をご確認ください。<br><button onclick="location.reload()">再読み込み</button></div>'
 }
}

// Refresh idle customer displays after staff save stock in another tab.
let syncNeeded=false
async function syncIdle(){
 if(!syncNeeded||busy||admin.open||!pinDialog.hidden||!state)return
 syncNeeded=false
 busy=true
 try{
  const newer=await readStore('meta','state')
  if(newer.rev===state.rev)return
  if(newer.pending){syncNeeded=true;return}
  const data=await readStore('media',newer.active)
  const soundChanged=config.sound!==active(newer).c.sound
  state=newer;config=merged(state);pictures=data||{}
  if(soundChanged)muted=!config.sound
  clips.clear()
  apply()
 }catch{syncNeeded=true}finally{busy=false}
}
addEventListener('storage',e=>{if(e.key===key+'v2'){syncNeeded=true;syncIdle()}})
addEventListener('pageshow',e=>{if(e.persisted){syncNeeded=true;syncIdle()}})
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncNeeded=true;syncIdle()}})
