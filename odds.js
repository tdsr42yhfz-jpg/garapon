'use strict'
// One unit is 0.01 percentage point. The draw reads only prizes[].rate.
// Match the near-pin profiles, with an intermediate level between hard and extreme.
const oddsLabels=['普通（標準）','難しい','かなり難しい','激ムズ','カスタム']
const customLevel=4
const oddsPresets=[
 [500,1000,1500,3000,4000],
 [200,500,1000,2800,5500],
 [125,325,750,2300,6500],
 [50,150,500,1800,7500]
]
const oddsUnits=n=>Math.round(n*100)
const oddsPrizes=c=>c.prizes.filter(p=>p.enabled).sort((a,b)=>Number(a.miss)-Number(b.miss))
function presetRates(level,n){
 if(n<2)return n?[10000]:[]
 const weights=oddsPresets[level]
 // Keep first prize intact and resample the other four cumulative intervals.
 let previous=0
 const result=[weights[0]]
 for(let i=1;i<n;i++){
  const x=4*i/(n-1),k=Math.floor(x)
  const cumulative=weights.slice(1,k+1).reduce((a,b)=>a+b,0)+Math.round((x-k)*(weights[k+1]||0))
  result.push(cumulative-previous)
  previous=cumulative
 }
 return result
}
function oddsLevel(c){
 if(c.drawOdds?.selected===customLevel)return customLevel
 const list=oddsPrizes(c)
 if(list.length<2)return c.drawOdds?.selected??customLevel
 const match=oddsPresets.findIndex((_,level)=>presetRates(level,list.length).every((v,i)=>v/100===list[i].rate))
 return match<0?customLevel:match
}
function oddsLocked(c,id){
 return c.drawOdds?.selected===customLevel&&c.drawOdds.locks.includes(id)
}
function customOdds(c){
 if(c.drawOdds?.selected!==customLevel)c.drawOdds={selected:customLevel,locks:[]}
 return c.drawOdds
}
function validOdds(data){
 return data===undefined||(
  Number.isInteger(data?.selected)&&data.selected>=0&&data.selected<=customLevel&&
  Array.isArray(data.locks)&&data.locks.every(safeId)&&
  (data.custom===undefined||Array.isArray(data.custom)&&data.custom.every(row=>safeId(row?.id)&&validRate(row.rate))))
}
function applyPreset(c,level){
 const list=oddsPrizes(c),values=presetRates(level,list.length)
 list.forEach((p,i)=>p.rate=values[i]/100)
}
function selectOdds(c,level){
 const was=oddsLevel(c)
 if(level===was)return
 if(level===customLevel){
  const rates=new Map(c.drawOdds?.custom?.map(row=>[row.id,row.rate]))
  const locks=c.drawOdds?.locks||[]
  if(c.drawOdds?.custom)for(const p of c.prizes)p.rate=rates.get(p.id)??0
  c.drawOdds={selected:level,locks}
 }else{
  // Keep a separate custom allocation by prize ID across preset switches.
  if(was===customLevel)c.drawOdds={
   selected:level,locks:c.drawOdds?.locks||[],
   custom:c.prizes.filter(p=>validRate(p.rate)).map(p=>({id:p.id,rate:p.rate}))
  }
  else c.drawOdds={locks:[],...c.drawOdds,selected:level}
  applyPreset(c,level)
 }
}
// Follow configured grades, not remaining stock. Inventory only affects distribution().
function resizeOdds(c,level){
 if(!c.drawOdds&&level===customLevel)return
 c.drawOdds??={selected:level,locks:[]}
 const ids=new Set(c.prizes.map(p=>p.id))
 c.drawOdds.locks=c.drawOdds.locks.filter(id=>ids.has(id))
 if(c.drawOdds.custom)c.drawOdds.custom=c.drawOdds.custom.filter(p=>ids.has(p.id))
 if(level!==customLevel)applyPreset(c,level)
}
// Largest remainders produce exactly 10,000 units even for e.g. three equal shares.
function oddsShares(weights,units){
 if(!weights.some(Boolean))weights=weights.map(()=>1)
 const sum=weights.reduce((a,b)=>a+b,0)
 const parts=weights.map(w=>Math.floor(w*units/sum))
 const order=weights.map((w,i)=>({i,r:(w*units)%sum})).sort((a,b)=>b.r-a.r||a.i-b.i)
 const extra=units-parts.reduce((a,b)=>a+b,0)
 for(let i=0;i<extra;i++)parts[order[i].i]++
 return parts
}
function balanceOdds(c,how){
 const list=oddsPrizes(c),free=list.filter(p=>!oddsLocked(c,p.id))
 const left=10000-list.reduce((a,p)=>a+(oddsLocked(c,p.id)?oddsUnits(p.rate):0),0)
 if(!free.length||left<0)return
 const normal=presetRates(0,list.length)
 const weights=free.map(p=>how==='equal'?1:how==='normal'?normal[list.indexOf(p)]:oddsUnits(p.rate))
 const rates=oddsShares(weights,left)
 customOdds(c)
 free.forEach((p,i)=>p.rate=rates[i]/100)
}
function oddsRow(p){
 const title=E(p.name),detail=[p.item,!p.miss?p.balls+'球':''].filter(Boolean).join(' ')
 return '<div class="chance" data-chance="'+p.id+'">'+
  '<div class="chanceName"><b style="border-color:'+p.color+'">'+title+'</b><small>'+E(detail)+'</small><small class="effective"></small></div>'+
  '<input class="chanceRange" type="range" min="0" max="100" step="0.01" aria-label="'+title+'の確率スライダー">'+
  '<div class="chanceStep"><button type="button" data-delta="-1" aria-label="'+title+'を1ポイント下げる">−</button>'+
  '<div><input class="chanceValue" type="number" enterkeyhint="done" inputmode="decimal" min="0" max="100" step="0.01" aria-label="'+title+'の当選確率（%）"><span>%</span></div>'+
  '<button type="button" data-delta="1" aria-label="'+title+'を1ポイント上げる">＋</button></div>'+
  '<button type="button" class="chanceLock" aria-label="'+title+'の確率を固定">'+
  '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M12 14v3"/><path class="shackle" d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><span></span></button></div>'
}
function oddsOpen(){return admin.classList.contains('oddsMode')}
let oddsCaller
function openOdds(caller,id){
 if(loading||oddsOpen())return
 oddsCaller=caller
 const view=$('#oddsPanel')
 admin.classList.add('inventoryMode','oddsMode')
 admin.querySelector('header h2').textContent='当選確率の設定'
 $('#backOdds').textContent=tab===0?'在庫に戻る':'基本設定に戻る'
 view.innerHTML='<div class="oddsChoices" role="group" aria-label="抽選の難易度">'+
  oddsLabels.map((name,i)=>'<button type="button" data-level="'+i+'" aria-label="'+name+'">'+(i===0?'普通<small>（標準）</small>':i===2?'かなり<wbr>難しい':name)+'</button>').join('')+
  '</div><p id="oddsHint"></p><div class="oddsActions">'+
  '<button type="button" data-balance="adjust">100%に自動調整</button><button type="button" data-balance="equal">均等配分</button><button type="button" data-balance="normal">初期値に戻す</button></div>'+
  oddsPrizes(ev.c).map(oddsRow).join('')
 view.oninput=editOdds
 view.onclick=clickOdds
 view.scrollTop=0
 paintOdds()
 $('#backOdds').focus({preventScroll:true})
 if(id)view.querySelector('[data-chance="'+id+'"]')?.scrollIntoView({block:'nearest'})
}
function leaveOdds(){
 if(!oddsOpen())return
 admin.classList.remove('oddsMode')
 admin.classList.toggle('inventoryMode',tab===0)
 admin.querySelector('header h2').textContent=tab===0?'管理者設定':'設定'
 $('#oddsPanel').replaceChildren()
}
function closeOdds(){
 leaveOdds()
 for(const line of panel.querySelectorAll('.prizeEdit')){
  const p=ev.c.prizes.find(p=>p.id===line.dataset.pid)
  const input=line.querySelector('[data-field$=".rate"]')
  input.value=Number.isFinite(p.rate)?p.rate:''
  input.disabled=oddsLocked(ev.c,p.id)
 }
 probability()
 const caller=oddsCaller?.isConnected?oddsCaller:$('#openOdds')
 caller?.focus({preventScroll:true})
}
function editOdds(e){
 if(loading)return
 const input=e.target,row=input.closest('.chance')
 if(!row||!input.matches('input'))return
 const p=ev.c.prizes.find(p=>p.id===row.dataset.chance)
 if(oddsLocked(ev.c,p.id))return
 customOdds(ev.c)
 p.rate=input.valueAsNumber
 dirty=true
 paintOdds(input)
}
function clickOdds(e){
 const button=e.target.closest('button')
 if(!button||loading)return
 const c=ev.c,d=button.dataset
 if(d.level!==undefined)selectOdds(c,+d.level)
 else if(d.balance)balanceOdds(c,d.balance)
 else{
  const p=c.prizes.find(p=>p.id===button.closest('.chance').dataset.chance)
  const data=customOdds(c)
  if(d.delta){
   p.rate=Math.min(10000,Math.max(0,oddsUnits(p.rate||0)+100*Number(d.delta)))/100
  }else if(oddsLocked(c,p.id))data.locks=data.locks.filter(id=>id!==p.id)
  else data.locks.push(p.id)
 }
 dirty=true
 paintOdds()
}
function paintOdds(editing){
 const c=ev.c,view=$('#oddsPanel'),level=oddsLevel(c),{list,total}=distribution(ev)
 const enabled=list.filter(p=>p.enabled),locked=enabled.filter(p=>oddsLocked(c,p.id))
 const available=enabled.some(p=>!p.miss)
 const fixed=locked.reduce((sum,p)=>sum+oddsUnits(p.rate),0)
 const invalid=enabled.some(p=>!validRate(p.rate))
 const noSpace=fixed>10000||locked.length===enabled.length
 const normalizing=enabled.some(p=>p.left===0&&p.rate>0),complete=totalRate(c)===10000
 view.querySelectorAll('[data-level]').forEach(b=>{
  b.setAttribute('aria-pressed',String(+b.dataset.level===level))
  b.disabled=!available
 })
 const hint=['標準の配分','上位が当たりにくい配分','上位がさらに当たりにくい配分','上位が最も当たりにくい配分','固定した等級は自動調整の対象外です'][level]
 $('#oddsHint').textContent=!available?'在庫管理で景品を有効にしてください':noSpace?'調整するには固定を解除してください':normalizing&&complete?(total?'在庫切れを除いた現在の確率を表示しています':'抽選できる景品がありません'):hint
 for(const b of view.querySelectorAll('[data-balance]'))b.disabled=!available||noSpace||(invalid&&b.dataset.balance==='adjust')
 const byId=new Map(enabled.map(p=>[p.id,p]))
 for(const row of view.querySelectorAll('.chance')){
  const p=byId.get(row.dataset.chance),lock=oddsLocked(c,p.id)
  const [minus,plus,button]=row.querySelectorAll('button')
  const [range,number]=row.querySelectorAll('input')
  button.setAttribute('aria-pressed',String(lock))
  button.querySelector('span').textContent=lock?'固定中':'固定'
  button.disabled=!validRate(p.rate)
  minus.disabled=lock||p.rate<=0
  plus.disabled=lock||p.rate>=100
  range.disabled=number.disabled=lock
  if(editing!==range)range.value=p.rate||0
  range.setAttribute('aria-valuetext',range.value+'%')
  if(editing!==number)number.value=Number.isFinite(p.rate)?p.rate:''
  number.setAttribute('aria-invalid',String(!validRate(p.rate)))
  const note=row.querySelector('.effective')
  note.textContent=!p.left?'在庫切れ':normalizing&&!invalid&&total&&complete?'現在 '+Number((p.chance*100).toFixed(2))+'%':''
  note.classList.toggle('red',!p.left)
 }
 probability()
}
