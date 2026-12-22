const sounds={spin:'ドラムの回転',fall:'玉の落下',tray:'受け皿の着地',win:'当選チャイム',jackpot:'鐘とファンファーレ',click:'ボタン操作'}
const sources=Object.fromEntries(Object.keys(sounds).map(k=>[k,k+'.mp3']))
let audio,epoch=0
const clips=new Map(),playing=new Set()
function audioReady(){
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state!=='running')audio.resume().catch(()=>{})
  const silent=audio.createBufferSource()
  silent.buffer=audio.createBuffer(1,1,audio.sampleRate);silent.connect(audio.destination);silent.start()
 }catch{}
}
function stopSound(){
 stopTurnSound()
 epoch++
 for(const node of playing)try{node.stop()}catch{}
 playing.clear()
}
function decode(src){
 if(!clips.has(src))clips.set(src,fetch(src).then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)).catch(e=>{clips.delete(src);throw e}))
 return clips.get(src)
}
function prepareAudio(){
 audioReady()
 if(audio&&!muted)for(const k of Object.keys(sounds))decode(pictures['snd'+k]||sources[k]).catch(()=>{})
}
async function play(k,length=0,c=config,data=pictures,preview=false){
 if(!preview&&(muted||!(k==='click'?c.clickSound:k==='win'||k==='jackpot'?c.winSound:c.spinSound)))return
 const ticket=epoch
 try{
  const clip=await decode(data['snd'+k]||sources[k])
  if(epoch!==ticket)return
  const node=audio.createBufferSource(),amp=audio.createGain()
  node.buffer=clip;node.loop=k==='spin'
  const v=c.volume/100*(k==='click'?.24:k==='spin'?.57:.8)
  amp.gain.value=v
  if(node.loop)node.playbackRate.value=Math.sqrt(c.speed/100)
  node.connect(amp).connect(audio.destination)
  playing.add(node);node.onended=()=>playing.delete(node)
  node.start()
  if(k==='win'||k==='jackpot'){
   // Safari may suspend Web Audio on backgrounding without firing ended.
   return new Promise(resolve=>{
    const timeout=setTimeout(resolve,clip.duration*1000+250)
    node.onended=()=>{playing.delete(node);clearTimeout(timeout);resolve()}
   })
  }
  if(length){
   const t=audio.currentTime+length
   amp.gain.setValueAtTime(v,t-.08);amp.gain.linearRampToValueAtTime(0,t)
   node.stop(t)
  }
 }catch{if(preview)alert('この音声を再生できません。MP3またはWAVをお試しください。')}
}

// A hand-driven spin uses the configured loop, with a short release so a
// pause or a lost pointer never leaves the loop running.
let turning=null
function stopTurnSound(){
 const track=turning
 if(!track)return
 turning=null
 clearTimeout(track.timer)
 if(!track.node)return
 const now=audio.currentTime
 track.amp.gain.setTargetAtTime(0,now,.012)
 track.node.stop(now+.06)
}
async function soundTurn(speed){
 if(!audio||muted||!config.spinSound||!config.volume)return
 const track=turning??={speed:0}
 track.speed=.65*track.speed+.35*Math.min(1250,speed)
 clearTimeout(track.timer)
 track.timer=setTimeout(stopTurnSound,100)
 if(!track.node){
  if(track.loading)return
  track.loading=true
  try{
   const clip=await decode(pictures.sndspin||sources.spin)
   if(track!==turning)return
   const node=audio.createBufferSource(),amp=audio.createGain()
   node.buffer=clip;node.loop=true
   amp.gain.value=0
   node.connect(amp).connect(audio.destination)
   node.onended=()=>playing.delete(node)
   node.start()
   playing.add(node)
   track.node=node;track.amp=amp
  }catch{if(turning===track)stopTurnSound();return}
 }
 const rate=Math.min(1.65,.55+track.speed/800)
 const gain=config.volume/100*.57*Math.min(1,Math.sqrt(track.speed/360))
 track.node.playbackRate.setTargetAtTime(rate,audio.currentTime,.035)
 track.amp.gain.setTargetAtTime(gain,audio.currentTime,.022)
}
