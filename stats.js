function download(data,type,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([data],{type}));link.download=name
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
async function backup(kind){
 if(!valid())return
 const settings=kind==='backup'
 const doc={version:2,kind,active:draft.active,events:[]}
 if(settings){
  doc.general={...draft.general};delete doc.general.pin
 }
 for(const e of draft.events){
  const id=e.id
  if(settings)doc.events.push({id,c:e.c,images:assets[id]||await readStore('media',id)||{}})
  else doc.events.push({id,title:e.c.title,counts:e.counts,total:e.total,inventory:e.inventory,rows:await historyOf(id)})
 }
 download(JSON.stringify(doc),'application/json','ガラポン'+(settings?'設定':'履歴')+today()+'.json')
}
async function restore(data){
 const invalid=()=>{throw Error('バックアップの内容を確認してください。履歴は同じイベントの設定を復元した後に読み込めます。')}
 if(data.version===1)data={version:2,kind:'backup',active:ev.id,general:draft.general,events:[{id:ev.id,c:upgrade(data.settings),images:data.images}]}
 if(data.version!==2||!Array.isArray(data.events)||!data.events.length||!['backup','history'].includes(data.kind))invalid()
 const next=copy(draft),updates={},records={}
 for(const item of data.events){
  const id=item.id
  if(!safeId(id))invalid()
  let e=next.events.find(x=>x.id===id)
  if(data.kind==='backup'){
   if(!e){e=fresh();e.id=id;next.events.push(e)}
   e.c=item.c
   migrateDelay(e.c)
   prepareInventory(e)
   if(checkConfig(e.c)||!item.images||Array.isArray(item.images))invalid()
   for(const [k,v] of Object.entries(item.images)){
    if(typeof v!=='string')invalid()
    if(k.startsWith('snd')&&owns(sounds,k.slice(3))){
     if(!/^data:(audio\/[\w.+-]+|application\/octet-stream);base64,[A-Za-z0-9+/=]+$/.test(v))invalid()
    }else{
     if(!['logo','background','cover'].includes(k)&&!safeId(k))invalid()
     if(!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v))invalid()
    }
   }
   updates[id]=item.images
  }else{
   if(!e||!Array.isArray(item.rows)||!item.counts||Array.isArray(item.counts)||typeof item.counts!=='object')invalid()
   let sum=0
   for(const [k,v] of Object.entries(item.counts)){
    if(!safeId(k)||!Number.isSafeInteger(v)||v<0)invalid()
    sum+=v
   }
   if(sum!==item.total||!item.rows.every(r=>safeId(r.id)&&Number.isSafeInteger(r.time)&&r.time>=0&&r.time<8640000000000000&&typeof r.name==='string'&&typeof r.item==='string'&&Number.isInteger(r.balls)&&r.balls>=0&&r.balls<=9999))invalid()
   e.counts=item.counts;e.total=sum;records[id]=item.rows
   if(item.inventory!==undefined){
    if(!item.inventory||typeof item.inventory!=='object'||Array.isArray(item.inventory)||Object.entries(item.inventory).some(([k,v])=>!safeId(k)||!Number.isSafeInteger(v)||v<0))invalid()
    e.inventory=item.inventory;prepareInventory(e)
   }else{
    e.inventory={};prepareInventory(e,true)
   }
   delete e.undo
  }
 }
 if(data.kind==='backup'){
  next.active=data.active;next.general={...data.general,pin:draft.general.pin}
 }
 if(validate(next))invalid()
 if(!confirm((data.kind==='backup'?'設定と素材':'履歴・当選数・在庫')+'を復元しますか？ 同じイベントのデータを上書きします。'))return
 if(data.kind==='backup')restoringSettings=true
 draft=next;Object.assign(assets,updates);Object.assign(restored,records)
 ev=active(draft);edit=assets[ev.id];dirty=true
 alert('復元内容を確認し、保存してください。')
}
const historyOf=id=>restored[id]||(resets[id]?[]:getRows(id))
const dateTime=t=>today(t)+' '+new Date(t).toTimeString().slice(0,8)
const sumBalls=rows=>rows.reduce((s,r)=>s+r.balls,0)
let filtered=[],offset=0
function statsPage(){
 return '<div id="totals"></div>'+block('集計対象','<label class="row"><span>開始日</span><input type="date" id="since"></label><label class="row"><span>終了日</span><input type="date" id="until"></label><label class="row"><span>検索</span><input type="search" id="search" placeholder="等級・景品名・日時"></label><label class="row"><span>集計単位</span><select id="interval"><option value="10">日別</option><option value="7">月別</option></select></label>')+'<div id="report">履歴を読み込み中…</div>'
}
async function loadStats(){
 const report=$('#report')
 const rows=await historyOf(ev.id)
 if(!report.isConnected)return
 logRows=rows.slice().reverse()
 const now=today(),day=logRows.filter(r=>today(r.time)===now)
 $('#totals').innerHTML='<div class="metrics">'+[['累計抽選',rows.length,'回'],['本日の抽選',day.length,'回'],['累計配布',sumBalls(rows),'球'],['本日の配布',sumBalls(day),'球']].map(([t,n,u])=>'<div>'+t+'<b>'+n.toLocaleString()+' '+u+'</b></div>').join('')+'</div>'
 panel.querySelectorAll('#since,#until,#search,#interval').forEach(el=>el.addEventListener('input',reportStats))
 reportStats()
}
function reportStats(){
 const start=$('#since').value,end=$('#until').value,q=$('#search').value.trim().toLowerCase(),len=+$('#interval').value
 filtered=logRows.filter(r=>{
  const date=today(r.time)
  return (!start||date>=start)&&(!end||date<=end)&&(!q||[r.name,r.item,dateTime(r.time)].join(' ').toLowerCase().includes(q))
 })
 const map=new Map(),periods=new Map()
 for(const p of distribution(ev).list)map.set(p.id,{p,n:0})
 for(const r of filtered){
  if(!map.has(r.id))map.set(r.id,{p:{...r,color:'#888',left:'—'},n:0})
  map.get(r.id).n++
  const date=today(r.time).slice(0,len)
  if(!periods.has(date))periods.set(date,{n:0,balls:0})
  const v=periods.get(date);v.n++;v.balls+=r.balls
 }
 $('#report').innerHTML=block('対象期間　'+filtered.length+' 回 ・ '+sumBalls(filtered)+' 球',[...map.values()].map(({p,n})=>{
  const percentage=n*100/(filtered.length||1)
  return '<div class="stat"><div>'+E(p.name)+'　'+n+'回（'+percentage.toFixed(2)+'%）<span>残 '+(p.left===Infinity?'∞':p.left)+'</span></div><progress max="100" value="'+percentage+'" style="accent-color:'+p.color+'"></progress></div>'
 }).join(''),'当選率は対象期間の実績です。残数は現在の本数です。')+
 block(len===10?'日別集計':'月別集計','<div class="periods">'+([...periods].map(([date,v])=>'<div class="row"><span>'+date+'</span>'+v.n+' 回　'+v.balls+' 球</div>').join('')||note('該当データなし'))+'</div>')+
 block('抽選履歴',action('csv','CSV出力')+'<div id="records"></div>'+action('more','さらに表示'))
 offset=0;moreRows()
}
function moreRows(){
 $('#records').insertAdjacentHTML('beforeend',filtered.slice(offset,offset+60).map(r=>'<div class="row"><span>'+E(r.name)+' '+E(r.item)+'<br><small>'+dateTime(r.time)+'</small></span>'+r.balls+' 球</div>').join(''))
 offset+=60
 $('[data-action=more]').hidden=offset>=filtered.length
}
function csv(){
 const quote=s=>'"'+(/^[\s=+@-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"'
 download('\ufeff日時,等級,景品,球数\r\n'+filtered.map(r=>[dateTime(r.time),quote(r.name),quote(r.item),r.balls].join(',')).join('\r\n'),'text/csv;charset=utf-8','抽選履歴'+today()+'.csv')
}
