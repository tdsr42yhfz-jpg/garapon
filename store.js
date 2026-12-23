'use strict'
const $=s=>document.querySelector(s),game=$('#game'),result=$('#result')
const owns=(obj,name)=>Object.prototype.hasOwnProperty.call(obj,name)
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const colors=['#ffc31a','#c8d0db','#ff2718','#2282ff','#ffffff']
const ballFinishes={normal:'通常カラー',metal:'メタリック',dimple:'ゴルフボール'}
const defaults={
 title:'ガラポン抽選会',subtitle:'ハズレなし！ 練習球プレゼント',size:100,showTitle:true,showCover:true,
 bg:'#004434',fg:'#fffdf2',btn:'#f4c154',label:'抽選スタート',
 cover:{x:72,y:50,z:100},background:{x:50,y:50,z:100},
 prizes:colors.map((color,i)=>({color,name:i+1+'等',balls:[50,30,20,10,5][i],rate:[2,8,15,25,50][i],limit:0})),
 sound:true,volume:65,duration:3,delay:2,pin:'1234',test:false
}
const key='golf-lottery-v1:'+location.pathname.replace(/(?:index|settings|inventory|grades|lottery|start)\.html$/,'')
const copy=window.structuredClone||(value=>JSON.parse(JSON.stringify(value))), uid=()=>Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('')
const general={pin:'1234',mode:'system',text:100,awake:false,animate:true,transition:true,guide:true,confirmations:true,lock:5,test:false}
const designKeys=['showTitle','size','showCover','cover','background','bg','fg','btn','theme','titleColor','weight','radius','height','shape','list','defaultCover','model','ballFinish','scale','dx','dy','metal','handle']
Object.assign(defaults,{
 start:'',end:'',host:'',store:true,notice:'',theme:'#ffe19b',titleColor:'#fffdf2',weight:'800',radius:0,height:45,shape:'pill',list:true,defaultCover:true,
 model:'wood',scale:100,dx:0,dy:0,metal:'#19d8ff',handle:true,drag:true,tap:true,speed:100,direction:'cw',
 method:'chance',max:0,paused:false,ended:false,drop:100,layout:'full',resultSize:100,confetti:true,glow:true,special:true,resultBg:'#00261d',message:'おめでとうございます！',back:'tap',spinSound:true,winSound:true,clickSound:true
})
delete defaults.pin
delete defaults.test
const newPrize=(name='新等級',color='#43c896')=>({id:uid(),name,color,balls:1,rate:0,limit:0,stock:1,item:'',enabled:true,miss:false})
const validDelay=n=>Number.isInteger(n)&&n>=1&&n<=60
function migrateDelay(c){
 // Earlier releases allowed 0–120 seconds. Preserve valid staff settings.
 if(c.delay===undefined)c.delay=defaults.delay
 if(Number.isInteger(c.delay)&&c.delay>=0&&c.delay<=120)c.delay=Math.min(60,Math.max(1,c.delay))
}
function migrateModel(c){
 if(c.model!==defaults.model&&!owns(models,c.model))c.model=defaults.model
}
function upgrade(old={}){
 const c={...copy(defaults),ballFinish:'normal',titleColor:old.fg||defaults.fg,...old}
 migrateDelay(c)
 migrateModel(c)
 delete c.pin;delete c.test;delete c.icon
 c.prizes=c.prizes.map((p,i)=>({...newPrize(),...p,id:'old'+i,stock:p.limit||Math.max(1,Math.round(p.rate))}))
 c.prizes.push({...newPrize('ハズレ','#555555'),balls:0,miss:true,enabled:false})
 return c
}
const fresh=(c=upgrade())=>({id:uid(),c,counts:{},total:0,seq:0})
const active=s=>s.events.find(e=>e.id===s.active)
const merged=s=>({...active(s).c,...Object.fromEntries(Object.keys(general).map(k=>[k,s.general[k]]))})
let db,state,config,pictures={},busy=true,muted=false
const sql=(store,method,...args)=>new Promise((resolve,reject)=>{
 const q=store[method](...args)
 q.onsuccess=()=>resolve(q.result)
 q.onerror=()=>reject(q.error)
})
function openDB(name,version){
 return new Promise((resolve,reject)=>{
  const q=indexedDB.open(name,version)
  q.onupgradeneeded=()=>{
   for(const k of version===1?['images']:['meta','media','rows'])q.result.createObjectStore(k)
  }
  q.onblocked=()=>reject(Error('ほかの画面を閉じてください。'))
  q.onerror=()=>reject(q.error);q.onsuccess=()=>resolve(q.result)
 })
}
function readStore(k,id){return sql(db.transaction(k).objectStore(k),'get',id)}
const rangeFor=id=>IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER])
function getRows(id){return sql(db.transaction('rows').objectStore('rows'),'getAll',rangeFor(id))}
// All draws and admin saves compete for one serialized read/write transaction.
function write(fn,mirror=true){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['meta','rows','media'],'readwrite')
  const meta=tx.objectStore('meta'),q=meta.get('state')
  let next,reason
  q.onsuccess=()=>{
   try{
    next=fn(q.result,tx.objectStore('rows'),tx.objectStore('media'))
    if(!next)return
    next.rev=(q.result?.rev||0)+1
    meta.put(next,'state')
   }catch(e){reason=e;tx.abort()}
  }
  tx.onabort=()=>reject(reason||Error('保存できません。空き容量を確認してください。'))
  tx.oncomplete=()=>{
   if(next){
    // Stock, history and pending results live in IndexedDB. Avoid re-serializing
    // every event for the countdown of the same draw.
    state=next;config=merged(state)
    try{if(mirror)localStorage.setItem(key+'v2',JSON.stringify({rev:state.rev,general:state.general,active:state.active,events:state.events.map(({id,c})=>({id,c}))}))}catch{}
   }
   resolve(next)
  }
 })
}
async function initStorage(){
 db=await openDB(key+'business',2)
 db.onversionchange=()=>db.close()
 state=await readStore('meta','state')
 if(!state){
  const old=JSON.parse(localStorage.getItem(key+'settings')||'{}'),history=JSON.parse(localStorage.getItem(key+'history')||'[]')
  const legacy=await openDB(key,1)
  const data=await sql(legacy.transaction('images').objectStore('images'),'get','current')
  legacy.close()
  await write((existing,rows,media)=>{
   if(existing)return
   const ev=fresh(upgrade(old))
   for(const [time,i,name,balls] of history){
    const id='old'+i
    ev.counts[id]=(ev.counts[id]||0)+1;ev.total++
    rows.put({time,id,name,balls,item:''},[ev.id,++ev.seq])
   }
   media.put(data||{},ev.id)
   return {active:ev.id,events:[ev],general:{...general,pin:old.pin||'1234',test:!!old.test}}
  })
  state=await readStore('meta','state')
 }
 // Migrate every event in one transaction, retaining stock, media and any pending draw.
 if(owns(state.general,'icon')||state.events.some(e=>!owns(models,e.c.model))){
  await write(s=>{
   delete s.general.icon
   for(const e of s.events)migrateModel(e.c)
   return s
  })
 }
 if(state.events.some(e=>!e.inventory||!validDelay(e.c.delay)||e.c.prizes.some(p=>p.limited&&e.inventory[p.id]>p.initial))){
  await write(s=>{
   for(const event of s.events){
    prepareInventory(event,!event.inventory)
    migrateDelay(event.c)
   }
   return s
  })
 }
 config=merged(state);pictures=await readStore('media',state.active)||{}
 muted=!config.sound
}
// Legacy limits and fixed quantities are used once, when importing pre-inventory data.
function prepareInventory(event,legacy=false){
 event.inventory??={}
 for(const p of event.c.prizes){
  if(typeof p.limited!=='boolean'){
   const fixed=event.c.method==='fixed'
   p.limited=fixed||p.limit>0
   p.initial=fixed?p.stock:p.limit
  }
  if(p.limited&&!owns(event.inventory,p.id)){
   event.inventory[p.id]=Math.max(0,p.initial-(legacy?event.counts[p.id]||0:0))
  }
  if(p.limited&&event.inventory[p.id]>p.initial){
   // Preserve the pre-cap stock from releases that permitted overfilling.
   event.inventoryBeforeCap??={}
   event.inventoryBeforeCap[p.id]??=event.inventory[p.id]
   event.inventory[p.id]=p.initial
   if(event.undo?.id===p.id)delete event.undo
  }
 }
 if(event.undo&&!event.c.prizes.some(p=>p.limited&&p.id===event.undo.id))delete event.undo
}
function remaining(event,p){
 return p.limited?Math.min(event.inventory?.[p.id]??p.initial,p.initial):Infinity
}
function distribution(ev){
 const c=ev.c,done=c.max>0&&ev.total>=c.max
 const list=c.prizes.map(p=>{
  const left=remaining(ev,p)
  const weight=done||!p.enabled||!(left>0)||!(p.rate>0)?0:Math.round(100*p.rate)
  return {...p,left,weight}
 })
 // An enabled miss must not keep the event running once all prizes are gone.
 if(!list.some(p=>p.enabled&&!p.miss&&p.left>0))for(const p of list)p.weight=0
 const total=list.reduce((a,p)=>a+p.weight,0)
 for(const p of list)p.chance=total?p.weight/total:0
 return {list,total,mean:list.reduce((a,p)=>a+p.chance*p.balls,0)}
}
// Keep lifetime wins intact for backups, draw caps and historical reports.
function displayWins(event,id){
 return (event.counts[id]||0)-(event.winBaseline?.[id]||0)
}
// Use the same limits for immediate operations and edits awaiting Save.
function applyStockAction(event,op,id,amount){
 let message
 const list=event.c.prizes.filter(p=>p.limited)
 const p=list.find(p=>p.id===id)
 if(op==='resetWins'){
  event.winBaseline={...event.counts}
  message='当選済み個数をリセットしました'
 }else if(op==='resetAllStock'){
  if(!list.length)throw Error('個数制限のある景品がありません。')
  for(const prize of list)event.inventory[prize.id]=prize.initial
  delete event.undo
  message='全景品を初期個数に戻しました'
 }else{
  if(!p)throw Error('保存済みの景品を確認してください。')
  const current=remaining(event,p)
  if(op==='supply'){
   if(!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(current+amount))throw Error('補充する個数は1以上の整数で入力してください。')
   amount=Math.min(p.initial-current,amount)
   if(amount<=0)throw Error('初期在庫数に達しています。')
   event.inventory[id]=current+amount
   event.undo={id,amount,after:current+amount}
   message=p.name+'に'+amount+'個補充しました'
  }else if(op==='undoStock'){
   const last=event.undo
   if(!last||last.id!==id||last.after!==current||current<last.amount)throw Error('この補充は取り消せません。')
   event.inventory[id]=current-last.amount
   delete event.undo
   message=p.name+'の補充を取り消しました'
  }else if(op==='resetStock'){
   event.inventory[id]=p.initial
   delete event.undo
   message=p.name+'を初期個数に戻しました'
  }else throw Error('在庫を更新できませんでした。')
 }
 return message
}
// Only the committed record participates in stock actions. Never serialize the form here.
async function changeStock(eventId,op,id,amount,rev){
 let message=''
 await write(s=>{
  checkRevision(s)
  if(s.rev!==rev)throw Error('設定が更新されました。画面を開き直してください。')
  const event=s.events.find(e=>e.id===eventId)
  if(!event)throw Error('先にイベントを保存してください。')
  message=applyStockAction(event,op,id,amount)
  return s
 })
 return message
}
// Exact integer tickets in hundredths of a percentage point. Reject the
// incomplete interval at the top so every remaining ticket is equiprobable.
function ticket(total){
 const word=new Uint32Array(1),limit=4294967296-4294967296%total
 do{crypto.getRandomValues(word)}while(word[0]>=limit)
 return word[0]%total
}
function choose(ev){
 const {list,total}=distribution(ev)
 if(!Number.isSafeInteger(total)||total<1||total>4294967296)return
 let n=ticket(total)
 return list.find(p=>(n-=p.weight)<0)
}
function today(t=Date.now()){
 const d=new Date(t)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function stopped(ev){
 const c=ev.c
 return c.ended||c.end&&today()>c.end?'イベント終了':c.paused?'一時停止中':c.start&&today()<c.start?'開催前':!distribution(ev).total?'抽選終了':''
}
function checkRevision(s,expected=state.rev){
 if(s.rev!==expected||s.pending)throw Error('別の画面で更新されています。再読み込みしてください。')
}
async function commitDraw(){
 const expected=state.rev
 const committed=await write((s,rows)=>{
  checkRevision(s,expected)
  if(s.general.test)throw Error('テストモードでは本番記録を作成できません。')
  const ev=active(s),stop=stopped(ev)
  if(stop)throw Error(stop)
  const p=choose(ev),time=Date.now()
  if(!p)throw Error('抽選終了')
  if(p.limited){
   if(!Number.isSafeInteger(ev.inventory[p.id])||ev.inventory[p.id]<=0)throw Error('在庫切れ')
   ev.inventory[p.id]--
  }
  delete ev.undo
  ev.counts[p.id]=(ev.counts[p.id]||0)+1;ev.total++
  rows.add({time,id:p.id,name:p.name,balls:p.balls,item:p.item},[ev.id,++ev.seq])
  s.pending={p,token:uid(),until:null}
  return s
 })
 return committed.pending.p
}
async function startCountdown(deadline){
 const token=state.pending.token
 await write(s=>{
  if(s.pending?.token!==token)throw Error('結果が更新されました。再読み込みしてください。')
  // A second tab may have started this same countdown already.
  s.pending.until??=deadline
  return s
 },false)
 return state.pending.until
}
async function acknowledge(){
 const token=state.pending?.token
 await write(s=>{
  if(!token||s.pending?.token!==token)throw Error('結果が更新されました。再読み込みしてください。')
  delete s.pending;return s
 })
}
