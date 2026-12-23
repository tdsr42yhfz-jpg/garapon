'use strict'
const sounds={spin:'ドラムの回転',fall:'玉の落下',tray:'受け皿の着地',win:'当選チャイム',jackpot:'鐘とファンファーレ',click:'ボタン操作'}
const sources=Object.fromEntries(Object.keys(sounds).map(k=>[k,k+'.mp3']))
let audio,resuming,epoch=0,turning=null
const clips=new Map(),playing=new Set(),voices=new Map()
function audioReady(){
 try{
  if(!audio||audio.state==='closed'){
   audio=new (window.AudioContext||window.webkitAudioContext)()
   clips.clear()
  }
  if(audio.state==='running')return
  // WebKit needs both resume and a source start inside user activation.
  const pending=audio.resume().catch(()=>{})
  resuming=pending
  pending.then(()=>{if(resuming===pending)resuming=null})
  const silent=audio.createBufferSource()
  silent.buffer=audio.createBuffer(1,1,audio.sampleRate)
  silent.connect(audio.destination)
  silent.onended=()=>silent.disconnect()
  silent.start()
 }catch{}
}
function releaseVoice(track,fade=.02){
 if(!track?.node)return
 const {node,amp}=track,now=node.context.currentTime
 if(track.ending)return
 track.ending=true
 try{
  amp.gain.cancelScheduledValues(now)
  amp.gain.setTargetAtTime(0,now,.008)
  node.stop(now+fade)
 }catch{node.disconnect();amp.disconnect();playing.delete(node)}
}
function stopClip(k){
 const old=voices.get(k)
 voices.delete(k)
 releaseVoice(old)
}
function stopTurnSound(){
 const old=turning
 turning=null
 if(old){clearTimeout(old.timer);releaseVoice(old,.045)}
}
function stopSound(){
 epoch++
 stopTurnSound()
 for(const k of voices.keys())stopClip(k)
}
function decode(src){
 if(!clips.has(src)){
  const pending=fetch(src).then(r=>{
   if(!r.ok)throw Error('audio')
   return r.arrayBuffer()
  }).then(bytes=>audio.decodeAudioData(bytes))
  clips.set(src,pending)
  pending.catch(()=>{if(clips.get(src)===pending)clips.delete(src)})
 }
 return clips.get(src)
}
async function clipFor(k,data){
 const src=data['snd'+k]
 if(src)try{return await decode(src)}catch{}
 return decode(sources[k])
}
function prepareAudio(){
 if(muted||!config.volume)return
 audioReady()
 if(audio)for(const k of Object.keys(sounds))clipFor(k,pictures).catch(()=>{})
}
function attach(track,clip,k,gain,rate){
 const node=audio.createBufferSource(),amp=audio.createGain()
 node.buffer=clip;node.loop=k==='spin'
 node.playbackRate.value=rate; amp.gain.value=gain
 node.connect(amp).connect(audio.destination)
 Object.assign(track,{node,amp})
 playing.add(node)
 node.onended=()=>{
  playing.delete(node)
  if(voices.get(k)===track)voices.delete(k)
  node.disconnect();amp.disconnect()
 }
 node.start()
}
async function play(k,length=0,c=config,data=pictures,preview=false){
 if(!preview&&(muted||!c.volume||!(k==='click'?c.clickSound:k==='win'||k==='jackpot'?c.winSound:c.spinSound)))return
 if(document.hidden||!audio)return
 stopClip(k)
 const track={epoch,at:performance.now()}
 voices.set(k,track)
 try{
  const clip=await clipFor(k,data)
  if(resuming)await resuming
  if(epoch!==track.epoch||voices.get(k)!==track)return
  const elapsed=(performance.now()-track.at)/1000
  if((length&&elapsed>=length)||(!length&&k!=='spin'&&elapsed>.35&&!preview)){voices.delete(k);return}
  const v=c.volume/100*(k==='click'?.24:k==='spin'?.57:.8)
  attach(track,clip,k,v,k==='spin'?Math.sqrt(c.speed/100):1)
  if(length){
   const t=audio.currentTime+length-elapsed
   track.amp.gain.setValueAtTime(v,Math.max(audio.currentTime,t-.08))
   track.amp.gain.linearRampToValueAtTime(0,t)
   track.node.stop(t)
  }
 }catch{
  if(voices.get(k)===track)stopClip(k)
  if(preview)alert('この音声を再生できません。MP3またはWAVをお試しください。')
 }
}
async function soundTurn(speed,dt){
 if(!audio||muted||!config.spinSound||!config.volume||document.hidden)return
 const track=turning??={speed:0}
 // A time constant keeps the pitch response consistent at 60/120 Hz.
 track.speed+=(Math.min(1500,speed)-track.speed)*(1-Math.exp(-dt/42))
 clearTimeout(track.timer)
 track.timer=setTimeout(stopTurnSound,Math.min(240,Math.max(125,dt*2)))
 if(!track.node){
  if(track.loading)return
  track.loading=true
  try{
   const clip=await clipFor('spin',pictures)
   if(resuming)await resuming
   if(track!==turning)return
   attach(track,clip,'spin',0,.65)
  }catch{if(turning===track)stopTurnSound();return}
 }
 const rate=Math.min(1.7,.57+track.speed/815)
 const gain=config.volume/100*.57*Math.min(1,Math.sqrt(track.speed/360))
 track.node.playbackRate.setTargetAtTime(rate,audio.currentTime,.035)
 track.amp.gain.setTargetAtTime(gain,audio.currentTime,.022)
}
function resumeSound(){
 if(audio&&!muted&&audio.state!=='running')audioReady()
}
addEventListener('pagehide',stopSound)
addEventListener('pageshow',resumeSound)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stopSound()
 else resumeSound()
})
for(const type of ['pointerdown','touchend','keydown']){
 document.addEventListener(type,resumeSound,{capture:true,passive:true})
}
