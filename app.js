function photo(type,src,c){
 const {x,y,z}=c[type]
 return src?'<div class="photo '+type+'"><img alt="" src="'+src+'" style="left:'+x+'%;top:'+y+'%;transform:translate(-'+x+'%,-'+y+'%) scale('+z/100+');transform-origin:'+x+'% '+y+'%"></div>':''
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
 const title=root.querySelector('h1')
 if(title){
  title.style.fontSize='calc(var(--unit)*'+root.dataset.size+')'
  const size=parseFloat(getComputedStyle(title).fontSize)
  if(title.offsetHeight>size*1.5)title.style.fontSize=Math.min(size,root.clientWidth*1.7/title.textContent.length,root.clientHeight*.069)+'px'
 }
}
const brand=`<div class="brand">GOLF<svg viewBox="0 0 64 60" fill="currentColor"><path id="club" d="M8 6Q7 2 12 3L25 21 23 23 48 51Q60 45 61 51Q59 60 48 56L20 23 19 24Z"/><use href="#club" transform="translate(64) scale(-1 1)"/><circle cx="32" cy="13" r="6"/><path d="M29 21H35L32 27Z"/></svg>LOTTERY</div>`
function render(root,c,imgs){
 const t=themeFor(c),seasonal=t.id!=='standard'
 root.dataset.season=t.id
 if(seasonal)c={...c,theme:t.trim,btn:t.button,bg:t.base,titleColor:'#fffdf3',fg:'#ffffff'}
 const prizes=c.prizes.filter(p=>p.enabled)
 root.style.cssText=themePaint(t)+'--fg:'+c.fg+';--bg:'+c.bg+';--btn:'+c.btn+';--accent:'+c.theme+';--title:'+c.titleColor+';--bold:'+c.weight+';--cover:'+c.height+'%;--corner:'+c.radius+'px;--buttonRadius:'+({pill:'100px',round:'18px',square:'3px'})[c.shape]+';--text:'+c.text/100
 root.classList.toggle('custom',!!imgs.background)
 root.classList.toggle('banner',c.showCover&&!c.showTitle)
 root.classList.toggle('widePrizes',prizes.some(p=>p.name.length>3||p.balls>99))
 root.classList.toggle('reverse',c.direction==='ccw')
 root.dataset.size=c.size*.092*c.text/100
 const logo=c.store&&imgs.logo?'<img class="logo" alt="" src="'+imgs.logo+'">':''
 const host=c.store?escapeText(c.host):''
 const showCover=c.showCover&&(imgs.cover||c.defaultCover)
 const crest='<svg viewBox="-18 -18 36 36" aria-hidden="true">'+themeArt.marks[t.mark]+'</svg>'
 const themedBrand=seasonal?brand.replace(/<svg.*<\/svg>/,crest):brand
 const org=logo||host?'<div class="org">'+logo+host+'</div>':c.showTitle?themedBrand:''
 root.innerHTML=(seasonal?themeArt.scene(t):'')+photo('background',imgs.background,c)+(showCover&&(!seasonal||imgs.cover)?photo('cover',imgs.cover||'course.jpg',c):'')+
 '<div class="veil"></div><div class="heading">'+org+(c.showTitle?'<h1>'+escapeText(c.title)+'</h1>':'')+
 '<div class="subtitle">'+escapeText(c.subtitle)+'</div></div><div class="device" style="transform:translate('+c.dx+'%,'+c.dy+'%) scale('+c.scale/100+')">'+machine(c)+'</div>'+
 (c.list?'<div class="prizes '+(prizes.length>5?'many':'')+'">'+prizes.map(p=>
 '<div class="prize">'+(imgs[p.id]?'<img class="prizeImg" src="'+imgs[p.id]+'" alt="">':'<span class="ball" style="--ball:'+p.color+'"></span>')+'<div><small>'+escapeText(p.name)+'</small>'+(p.miss?'―':p.item?escapeText(p.item):'<strong>'+p.balls+'</strong>球')+'</div></div>').join('')+'</div>':'')+
 '<button class="start"><svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 6.8M20 5v6h-6"/></svg><span></span></button>'+
 '<div class="hint">'+(c.notice?'<button class="notice">注意事項</button>':'')+(c.guide?(c.drag&&c.handle?'<svg viewBox="0 0 24 24"><path d="M9 13V5a1.6 1.6 0 0 1 3.2 0v6-2q2-2 3 1 2-2 3 1 3-1 3 2l-1 6-2 3H10l-7-8q-.5-3 3-1l3 2ZM5 8a6 6 0 1 1 11-2"/></svg>ハンドルを回して'+(c.tap?'も抽選できます':'ください'):'ボタンをタップして抽選'):'')+'</div>'+(c.test?'<div class="test">テスト中</div>':'')
 if(c.notice)root.querySelector('.notice').onclick=()=>{if(!busy)alert(c.notice)}
 const handle=root.querySelector('.handle')
 if(!c.handle)root.querySelector('.arm').style.display='none'
 if(!c.handle||!c.drag)root.querySelector('.arrow').style.display='none'
 rotate(root,0)
 root.querySelectorAll('img').forEach(img=>img.onload=()=>fit(root))
 fit(root)
 const btn=root.querySelector('.start')
 const stop=root===game?stopped(active(state)):''
 btn.disabled=!!stop||!c.tap
 btn.querySelector('span').textContent=stop||(c.tap?c.label:'ハンドルを回してください')
 const rgb=c.btn.slice(1).match(/../g).map(n=>parseInt(n,16))
 if(rgb[0]*.3+rgb[1]*.6+rgb[2]*.1<130)btn.style.color='white'
 fit(root);if(root!==game)return
 btn.onclick=()=>draw(0)
 if(!c.drag||!c.handle)return
 let initial
 function angle(e){
  const r=game.querySelector('.arm').ownerSVGElement.getScreenCTM().inverse()
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(r)
  return Math.atan2(p.y-205,p.x-340)*180/Math.PI
 }
 handle.onpointerdown=e=>{
  if(busy||stop||!e.isPrimary)return
  prepareAudio()
  initial=angle(e);handle.setPointerCapture(e.pointerId)
 }
 handle.onpointermove=e=>{
  if(!handle.hasPointerCapture(e.pointerId)||busy||initial==null)return
  const delta=(angle(e)-initial+540)%360-180
  if(c.animate)rotate(root,delta)
  if(Math.abs(delta)>22){initial=null;draw(delta)}
 }
 handle.onlostpointercapture=()=>{if(!busy)rotate(root,0);initial=null}
}
// Roll along the bore normal, then leave the drum tangentially. All positions
// use the machine's SVG coordinates, including the shadow on the felt.
function marbleMotion(svg,color){
 const ball=svg.querySelector('.marble'),shadow=svg.querySelector('.contact')
 const wood=svg.dataset.model==='wood',x=+svg.dataset.x,y=+svg.dataset.y
 const angle=(wood?32.19:16)*Math.PI/180,dx=-Math.sin(angle),dy=Math.cos(angle)
 const prefix=svg.dataset.prefix,paint=prefix+'marble'
 ball.innerHTML='<defs><radialGradient id="'+paint+'" cx=".32" cy=".24" r=".8"><stop stop-color="white"/><stop offset=".36" stop-color="'+color+'"/><stop offset=".77" stop-color="'+color+'"/><stop offset="1" stop-color="#462611"/></radialGradient></defs>'+
  '<circle r="15" fill="url(#'+paint+')"/><circle r="15" fill="#180901" class="shadeBall"/>'
 const shade=ball.querySelector('.shadeBall')
 shadow.setAttribute('fill','url(#'+prefix+(wood?'shadow':'floor')+')')
 const depth=wood?29:37,exit=15,travel=depth+exit,release=.26,impact=.44
 const speed=travel*1.35/release,flight=impact-release
 const ground=wood?376:377
 const gravity=2*(ground-y-exit*dy-speed*dy*flight)/(flight*flight)
 const hitX=x+dx*(exit+speed*flight)
 return function place(t){
  let cx,cy,dim=0
  if(t<release){
   const u=t/release,q=travel*(.65*u+.35*u*u)-depth
   cx=x+dx*q;cy=y+dy*q
   dim=Math.min(1,Math.max(0,(exit-q)/travel))**1.4
  }else if(t<impact){
   const dt=t-release,dist=exit+speed*dt
   cx=x+dx*dist;cy=y+dy*dist+gravity*dt*dt/2
  }else{
   const dt=t-impact,roll=Math.min(dt,.51)
   cx=hitX+dx*speed*.79*roll*(1-roll/1.02)
   const hop=dt<.19?dt:dt-.19,span=dt<.19?.19:.08
   cy=ground-.5*gravity*hop*Math.max(0,span-hop)
  }
  shade.setAttribute('opacity',dim)
  ball.setAttribute('transform','translate('+cx+' '+cy+')')
  ball.setAttribute('visibility','visible')
  shadow.setAttribute('cx',cx)
  shadow.setAttribute('opacity',.83*Math.exp(-Math.max(0,ground-cy)/18))
  return t>=impact
 }
}
let audition=false
async function draw(from=0,forced=null){
 if(busy||!$('#pin').hidden||$('#admin').open)return
 busy=true;stopGearPress()
 prepareAudio();play('click')
 let p
 try{
  p=forced||(config.test?choose(active(state)):await commitDraw())
  if(!p)throw Error('抽選終了')
 }catch(e){busy=false;alert(e.message);location.reload();return}
 if(!config.animate){celebrate(p);return}
 const d=config.duration,fall=100/config.drop
 game.querySelector('.arrow').style.visibility='hidden'
 game.querySelector('.start').disabled=true
 game.querySelector('.start span').textContent='抽選中…'
 const place=marbleMotion(game.querySelector('.machine'),p.color)
 play('spin',d)
 let fallingAt=null,landed=false
 const start=performance.now(),end=(config.direction==='ccw'?-1:1)*360*Math.max(1,Math.round(d*config.speed/100))
 function frame(now){
  const t=Math.max(0,(now-start)/1000),s=Math.min(1,t/d)
  rotate(game,from+(end-from)*(s-Math.sin(2*Math.PI*s)/(2*Math.PI)))
  if(t>=d){
   // Always start inside the bore, even after a delayed frame at spin-down.
   if(fallingAt===null){fallingAt=now;play('fall')}
   if(place((now-fallingAt)/(1000*fall))&&!landed){play('tray');landed=true}
  }
  if(fallingAt===null||now-fallingAt<1050*fall)requestAnimationFrame(frame)
  else celebrate(p)
 }
 requestAnimationFrame(frame)
}
function specialPrize(c){
 const eligible=p=>p.enabled&&!p.miss
 return c.prizes.find(p=>p.id===c.specialPrizeId&&eligible(p))||c.prizes.find(eligible)
}
async function celebrate(p,resumed=false){
 const c=config,t=themeFor(c),seasonal=t.id!=='standard',effects=c.winEffects!==false,top=effects&&c.special&&!p.miss&&p.id===specialPrize(c)?.id
 const chime=!resumed&&!p.miss?play(top?'jackpot':'win'):null
 result.hidden=false;result.className=c.layout+(effects&&c.glow?"":" noGlow")+(effects?"":" quiet")
 result.dataset.season=t.id
 result.style.cssText=themePaint(t)+'--result:'+(seasonal?t.base:c.resultBg)+';--glow:'+(c.glow?(top?'#ffbd11':p.color+'bb'):c.resultBg)+';--rank:'+Math.min(19*c.resultSize/100,83/p.name.length)+';--num:'+Math.min(23*c.resultSize/100,63/String(p.balls).length)+';'
 const confetti=effects&&c.confetti&&!p.miss&&c.animate?loop(top?105:32,i=>'<i style="left:'+Math.random()*100+'%;background:'+(top?colors[i%5]:i%2?p.color:'#ffde85')+';animation-duration:'+(1.6+Math.random()*3)+'s;animation-delay:-'+Math.random()*4+'s"></i>'):''
 result.innerHTML=(seasonal?seasonalResult(t,effects&&c.animate&&!resumed):'')+confetti+'<article>'+(c.test?'【テスト】':'')+(p.miss?'':escapeText(c.message))+(pictures[p.id]?'<img src="'+pictures[p.id]+'" alt="">':'<span class="ball" style="--ball:'+p.color+'"></span>')+'<h2>'+escapeText(p.name)+'</h2>'+escapeText(p.item)+(p.miss?'':'<div><strong>'+p.balls+'</strong> 球 獲得！</div>')+'<p></p></article>'
 const article=result.querySelector('article')
 function fitResult(){
  article.style.transform=''
  const factor=Math.min(1,(innerHeight-75)/article.offsetHeight)
  article.style.transform='scale('+factor+')'
 }
 const prompt=article.querySelector('p')
 prompt.textContent='\u00a0'
 if(resumed)article.style.animation='none'
 fitResult()
 // Only the one-shot reveal and chime end. Confetti loops behind the result.
 const reveal=article.getAnimations?.().find(a=>a.animationName==='pop')
 const intro=reveal?.finished?.catch(()=>{})??(getComputedStyle(article).animationName==='pop'
  ?new Promise(resolve=>{
   const fallback=setTimeout(resolve,600)
   article.addEventListener('animationend',()=>{clearTimeout(fallback);resolve()},{once:true})
  }):null)
 const burst=result.querySelector('.seasonBurst')?.getAnimations?.()[0]
 if(intro||chime||burst)await Promise.all([intro,chime,burst?.finished?.catch(()=>{})])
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
  result.hidden=true;result.innerHTML='';result.onclick=null
  stopSound();busy=false
  if(audition){
   audition=false;config=merged(state);pictures=savedMedia;muted=!config.sound
   admin.showModal();touchAdmin()
  }
  render(game,config,pictures)
  if(directLogin)showPin()
 }
 function count(){
  if(done)return
  const left=Math.ceil((deadline-Date.now())/1000)
  if(left<=0&&c.back==='auto'){finish();return}
  prompt.textContent=left>0?left+(c.back==='auto'?' 秒後に戻ります':' 秒後にタップできます'):'画面をタップして戻る'
  if(!article.dataset.fitted||left<=0){fitResult();article.dataset.fitted='1'}
  if(left>0)setTimeout(count,Math.max(1,deadline-Date.now()-(left-1)*1000))
 }
 result.onclick=c.back==='tap'?finish:null
 count()
}
function soundIcon(){
 $('#sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3Z'+(muted?' M16 9l6 6m-6 0 6-6':' M16 8q4 4 0 8M19 5q7 7 0 14')+'"/></svg>'
 $('#sound').ariaLabel=muted?'音をオン':'音をオフ'
}
$('#sound').onclick=()=>{if(!busy){muted=!muted;soundIcon();audioReady();play('click')}}
$('#full').onclick=async()=>{
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  else {const el=document.documentElement;await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}
 }catch{alert('Safariの共有メニューから「ホーム画面に追加」を選択し、ホーム画面から開いてください。')}
}
addEventListener('resize',()=>{fit(game);if($('#demo').open)fit($('#demo .stage'));if($('#live'))live()})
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
 $('#gear').style.opacity=config.icon?1:0
 render(game,config,pictures);soundIcon();preventSleep()
}
document.addEventListener('visibilitychange',preventSleep)
setInterval(()=>{
 if(!busy&&!admin.open&&config&&$('#game .start')){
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
  apply()
 }catch{syncNeeded=true}finally{busy=false}
}
addEventListener('storage',e=>{if(e.key===key+'v2'){syncNeeded=true;syncIdle()}})
addEventListener('pageshow',e=>{if(e.persisted){syncNeeded=true;syncIdle()}})
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncNeeded=true;syncIdle()}})
