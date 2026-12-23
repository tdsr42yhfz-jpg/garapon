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
  else doc.events.push({id,title:e.c.title,counts:e.counts,winBaseline:e.winBaseline,total:e.total,inventory:e.inventory,rows:await historyOf(id)})
 }
 download(JSON.stringify(doc),'application/json','ガラポン'+(settings?'設定':'履歴')+today()+'.json')
}
async function restore(data){
 const invalid=()=>{throw Error('バックアップの内容を確認してください。履歴は同じイベントの設定を復元した後に読み込めます。')}
 if(data.version===1)data={version:2,kind:'backup',active:ev.id,general:draft.general,events:[{id:ev.id,c:upgrade(data.settings),images:data.images}]}
 if(data.version!==2||!Array.isArray(data.events)||new Set(data.events.map(e=>e?.id)).size!==data.events.length||!data.events.length||!['backup','history'].includes(data.kind))invalid()
 const next=copy(draft),updates={},records={}
 for(const item of data.events){
  const id=item.id
  if(!safeId(id))invalid()
  let e=next.events.find(x=>x.id===id)
  if(data.kind==='backup'){
   if(!e){e=fresh();e.id=id;next.events.push(e)}
   e.c=item.c
   migrateDelay(e.c)
   migrateModel(e.c)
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
   const base=item.winBaseline
   if(base!==undefined){
    if(!base||Array.isArray(base)||typeof base!=='object'||Object.entries(base).some(([k,v])=>!safeId(k)||!Number.isSafeInteger(v)||v<0||v>(item.counts[k]||0)))invalid()
    e.winBaseline=base
   }else delete e.winBaseline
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
  delete next.general.icon // Backups through 2.11.0 included gear visibility.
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
let filtered=[],offset=0,reportRequest
function reportRows(){
 // One read per visit to the Basic tab, shared with the summary.
 return reportRequest??=historyOf(ev.id)
}
function clearReport(){
 reportRequest=null;filtered=[];offset=0
}
const periodNames={all:'全期間',today:'今日',yesterday:'昨日',week:'今週',month:'今月',custom:'期間指定'}
function periodBounds(mode,now=new Date()){
 // Use local calendar days rather than fixed 24 h intervals.
 const day=n=>today(new Date(now.getFullYear(),now.getMonth(),n,12))
 const d=now.getDate(),monday=d-(now.getDay()+6)%7
 switch(mode){
  case 'today':return {start:day(d),end:day(d)}
  case 'yesterday':return {start:day(d-1),end:day(d-1)}
  case 'week':return {start:day(monday),end:day(monday+6)}
  case 'month':return {start:day(1),end:today(new Date(now.getFullYear(),now.getMonth()+1,0,12))}
  default:return {start:'',end:''}
 }
}
const searchKey=s=>s.normalize('NFKC').trim().toLowerCase()
function statsPage(){
 return '<div id="totals"></div><div id="filters" hidden>'+
  '<div class="filterHead"><h3>集計期間</h3><button id="resetFilters">絞り込みを解除</button></div>'+
  '<div class="periodChoices" role="group" aria-label="集計期間">'+Object.entries(periodNames).map(([id,label])=>
    '<button data-period="'+id+'" aria-pressed="'+(id==='all')+'">'+label+'</button>').join('')+'</div>'+
  '<div id="periodLabel"></div>'+dateRangeHTML('reportDates')+
  '<label class="row"><span>等級</span><select id="gradeFilter"><option value="">すべての等級</option></select></label>'+
  '<div class="prizeQuery">'+icon('M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16 16l6 6')+
  '<input type="search" id="search" autocomplete="off" placeholder="景品名で検索" aria-label="景品名で検索"><button id="clearSearch" class="erase" aria-label="景品名をクリア" hidden>×</button></div>'+
  '<label class="row"><span>集計単位</span><select id="interval"><option value="10">日別</option><option value="7">月別</option></select></label>'+
  '<div id="matchCount" role="status"></div></div><div id="report">履歴を読み込み中…</div>'
}
async function loadStats(){
 const report=$('#report')
 const rows=await reportRows()
 if(!report.isConnected)return
 const list=[]
 for(let i=rows.length-1;i>=0;i--){
  const r=rows[i]
  list.push({...r,date:today(r.time),keyword:searchKey(r.item+' '+r.balls+'球')})
 }
 const now=today(),day=list.filter(r=>r.date===now)
 $('#totals').textContent='本日　抽選 '+day.length.toLocaleString()+' 回　配布 '+sumBalls(day).toLocaleString()+' 球'
 const grade=$('#gradeFilter'),search=$('#search'),interval=$('#interval'),dates=$('#reportDates')
 const grades=new Map(ev.c.prizes.filter(p=>!p.miss||p.enabled).map(p=>[p.id,p.name]))
 for(const r of list)if(!grades.has(r.id))grades.set(r.id,r.name+'（過去）')
 for(const [id,name] of grades)grade.add(new Option(name,id))
 const custom={start:'',end:''}
 let mode='all'
 function update(){
  const {start,end}=mode==='custom'?custom:periodBounds(mode)
  const terms=searchKey(search.value).split(/\s+/),id=grade.value
  $('#clearSearch').hidden=!search.value
  const label=$('#periodLabel')
  label.hidden=mode==='all'||mode==='custom'
  label.textContent=(start===end?start:start+' 〜 '+end).replaceAll('-','/')
  filtered=list.filter(r=>(!start||r.date>=start)&&(!end||r.date<=end)&&(!id||r.id===id)&&terms.every(term=>r.keyword.includes(term)))
  reportStats(+interval.value)
 }
 function choosePeriod(next){
  mode=next
  for(const el of panel.querySelectorAll('[data-period]'))el.setAttribute('aria-pressed',String(el.dataset.period===mode))
  dates.hidden=mode!=='custom'
  update()
 }
 function bindCustom(){bindDateRange(dates,custom,update)}
 bindCustom()
 for(const el of panel.querySelectorAll('[data-period]'))el.onclick=()=>choosePeriod(el.dataset.period)
 grade.onchange=interval.onchange=search.oninput=update
 $('#clearSearch').onclick=()=>{search.value='';update();search.focus({preventScroll:true})}
 $('#resetFilters').onclick=()=>{
  grade.value=search.value=custom.start=custom.end=''
  bindCustom();choosePeriod('all')
 }
 $('#filters').hidden=false
 choosePeriod('all')
 if(!$('#historyPanel').hidden)$('#historyPanel').scrollIntoView({block:'start'})
}
function reportStats(len){
 $('#matchCount').innerHTML='<b>検索結果　'+filtered.length.toLocaleString()+' 件</b><span>配布 '+sumBalls(filtered).toLocaleString()+' 球</span>'
 if(!filtered.length){
  $('#report').innerHTML='<p class="noResults">該当する抽選履歴がありません</p>'
  return
 }
 const map=new Map(),periods=new Map()
 for(const p of distribution(ev).list)if(!p.miss||p.enabled||filtered.some(r=>r.id===p.id))map.set(p.id,{p,n:0})
 for(const r of filtered){
  if(!map.has(r.id))map.set(r.id,{p:{...r,color:'#888',left:'—'},n:0})
  map.get(r.id).n++
  const date=r.date.slice(0,len)
  if(!periods.has(date))periods.set(date,{n:0,balls:0})
  const v=periods.get(date);v.n++;v.balls+=r.balls
 }
 $('#report').innerHTML=block('等級別の当選実績',[...map.values()].map(({p,n})=>{
  const percentage=n*100/filtered.length
  return '<div class="stat"><div>'+E(p.name)+'　'+n+'回（'+percentage.toFixed(2)+'%）<span>残 '+(p.left===Infinity?'∞':p.left)+'</span></div><progress max="100" value="'+percentage+'" style="accent-color:'+p.color+'"></progress></div>'
 }).join(''),'当選率は検索結果のうちの割合です。残数は現在の本数です。')+
 block(len===10?'日別集計':'月別集計','<div class="periods">'+[...periods].map(([date,v])=>'<div class="row"><span>'+date+'</span>'+v.n+' 回　'+v.balls+' 球</div>').join('')+'</div>')+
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
