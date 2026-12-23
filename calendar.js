'use strict'
// Dates stay in the same local YYYY-MM-DD format as the event and history.
function validDate(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith('0000'))return false
 const d=new Date(s+'T00:00:00Z')
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s
}
function dateRangeHTML(scope){
 const calendarIcon=icon('M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M8 14h2 M14 14h2 M8 17h2')
 return '<div class="dateRange" id="'+scope+'">'+['開始日','終了日'].map((label,i)=>
  '<div class="row dateRow" data-bound="'+(i?'end':'start')+'"><span>'+label+'</span><div class="dateEntry">'+
  '<button type="button" class="pickDate" aria-haspopup="dialog">'+calendarIcon+'<span></span></button>'+
  '<button type="button" class="erase" aria-label="'+label+'をクリア">×</button></div></div>'
 ).join('')+'</div>'
}
function bindDateRange(node,range,changed){
 for(const row of node.querySelectorAll('.dateRow')){
  const key=row.dataset.bound,label=row.firstChild.textContent
  const field=row.querySelector('.pickDate'),clear=row.querySelector('.erase')
  function show(){
   const value=range[key],text=value?value.replaceAll('-','/'):'日付を選択'
   field.querySelector('span').textContent=text
   field.setAttribute('aria-label',label+'　'+text)
   field.classList.toggle('empty',!value)
   clear.hidden=!value
  }
  function set(value){
   if(range[key]===value)return
   range[key]=value
   show();changed()
  }
  field.onclick=()=>openCalendar(label,range[key],key==='end'?range.start:'',key==='start'?range.end:'',set)
  clear.onclick=()=>{set('');field.focus({preventScroll:true})}
  show()
 }
}
// The dialog edits a temporary selection. Only 決定 writes it to the caller.
const calendar=$('#calendar')
function fitCalendar(){
 if(!calendar.open)return
 const wide=innerHeight<560&&innerWidth>=540
 calendar.classList.toggle('split',wide)
 if(wide){
  calendar.style.top='50%'
  calendar.style.maxHeight='calc(100dvh - 8px - env(safe-area-inset-top) - env(safe-area-inset-bottom))'
  calendar.style.setProperty('--cell','min(46px, (100dvh - 60px - env(safe-area-inset-top) - env(safe-area-inset-bottom)) / 6)')
  calendar.classList.add('tight')
  return
 }
 const box=panel.getBoundingClientRect()
 calendar.style.top=(box.top+box.height/2)+'px'
 calendar.style.maxHeight=Math.max(0,box.height-10)+'px'
 calendar.style.setProperty('--cell',Math.max(32,Math.min(52,Math.floor((box.height-216)/6)))+'px')
 calendar.classList.toggle('tight',box.height<478)
}
window.addEventListener('resize',fitCalendar)
if(window.ResizeObserver)new ResizeObserver(fitCalendar).observe($('#panel'))
function openCalendar(label,value,min,max,commit){
 if(loading||calendar.open)return
 const now=today(),allowed=s=>(!min||s>=min)&&(!max||s<=max)
 let selected=value
 const initial=value||(!allowed(now)?min||max:now)
 let [year,month]=initial.split('-').map(Number)
 const options=(first,last,n,unit)=>loop(last-first+1,i=>'<option value="'+(first+i)+'"'+(first+i===n?' selected':'')+'>'+(first+i)+unit+'</option>')
 calendar.innerHTML='<div class="calTop"><h2 id="dateTitle">'+label+'</h2><strong aria-live="polite"></strong></div>'+
  '<div class="calNav"><button aria-label="前の月" data-step="-1">‹</button><select aria-label="年"></select><select aria-label="月">'+options(1,12,month,'月')+'</select><button aria-label="次の月" data-step="1">›</button></div>'+
  '<div class="weekdays" aria-hidden="true">'+[...'月火水木金土日'].map(d=>'<span>'+d+'</span>').join('')+'</div><div class="calDays"></div>'+
  '<div class="calActions"><button data-cal="today">今日</button><button data-cal="clear">クリア</button><button data-cal="cancel">キャンセル</button><button data-cal="ok">決定</button></div>'
 const [yy,mm]=calendar.querySelectorAll('select'),grid=calendar.querySelector('.calDays')
 calendar.querySelector('[data-cal=today]').disabled=!allowed(now)
 function drawMonth(){
  const first=Math.max(min?+min.slice(0,4):1,year-100),last=Math.min(max?+max.slice(0,4):9999,year+100)
  const low=min&&year===+min.slice(0,4)?+min.slice(5,7):1
  const high=max&&year===+max.slice(0,4)?+max.slice(5,7):12
  month=Math.min(high,Math.max(low,month))
  for(const o of mm.options)o.disabled=+o.value<low||+o.value>high
  yy.innerHTML=options(first,last,year,'年')
  mm.value=month
  calendar.querySelector('[data-step="-1"]').disabled=year===first&&month===low
  calendar.querySelector('[data-step="1"]').disabled=year===last&&month===high
  calendar.querySelector('strong').textContent=selected?selected.replaceAll('-','/'):'日付を選択'
  const date=new Date(0)
  date.setUTCFullYear(year,month-1,1)
  const blanks=(date.getUTCDay()+6)%7
  date.setUTCMonth(month,0)
  const prefix=String(year).padStart(4,'0')+'-'+String(month).padStart(2,'0')+'-'
  grid.innerHTML='<span></span>'.repeat(blanks)+loop(date.getUTCDate(),i=>{
   const key=prefix+String(i+1).padStart(2,'0')
   return '<button data-day="'+key+'" aria-label="'+year+'年'+month+'月'+(i+1)+'日" aria-pressed="'+(key===selected)+'"'+
    (key===now?' aria-current="date"':'')+(allowed(key)?'':' disabled')+'>'+(i+1)+'</button>'
  })
 }
 yy.onchange=mm.onchange=()=>{year=+yy.value;month=+mm.value;drawMonth()}
 calendar.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  const {day,cal,step}=b.dataset
  if(cal==='cancel')return calendar.close()
  if(cal==='ok'){
   if(selected&&!allowed(selected))return
   calendar.close();commit(selected);return
  }
  if(day)selected=day
  if(cal==='clear')selected=''
  if(cal==='today'){selected=now;[year,month]=now.split('-').map(Number)}
  if(step){
   month+=Number(step)
   if(month>12){year++;month=1}
   if(month<1){year--;month=12}
  }
  drawMonth()
  if(day)grid.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 drawMonth()
 calendar.onclose=()=>{if(!calendar.open){calendar.onclick=null;calendar.replaceChildren()}}
 calendar.showModal()
 fitCalendar()
}
