'use strict'
// Only the visible grade slots move. The disabled miss entry, inventory,
// media and recorded wins stay attached to their original IDs.
function moveGrade(rows,from,to){
 if(from===to||to<0||to>=rows.length)return
 const c=ev.c,visible=c.prizes.filter(showGrade)
 if(visible.length!==rows.length||visible.some((p,i)=>p.id!==rows[i].dataset.pid))return
 const special=specialPrize(c)
 if(special)c.specialPrizeId=special.id
 visible.splice(to,0,visible.splice(from,1)[0])
 let next=0
 c.prizes=c.prizes.map(p=>showGrade(p)?visible[next++]:p)
 const list=rows[from].parentElement
 list.insertBefore(rows[from],from<to?rows[to].nextElementSibling:rows[to])
 // Rebind positional form paths without rebuilding the fields. Keep open
 // sections, invalid input and in-progress edits intact.
 const indices=new Map(c.prizes.map((p,i)=>[p.id,i]))
 for(const line of list.children){
  const i=indices.get(line.dataset.pid)
  for(const el of line.querySelectorAll('[data-field]')){
   el.dataset.field=el.dataset.field.replace(/^prizes\.\d+\./,'prizes.'+i+'.')
  }
  const del=line.querySelector('[data-action^="delete:"]')
  if(del)del.dataset.action='delete:'+i
  line.querySelector('.steps').innerHTML=stepButtons(c.prizes[i],visible)
 }
 dirty=true
 probability()
}
function stepGrade(row,step){
 const rows=[...row.parentElement.children],from=rows.indexOf(row)
 moveGrade(rows,from,from+step)
 row.querySelector('.sortGrip').focus({preventScroll:true})
 row.querySelector('.stockLine').scrollIntoView({block:'nearest'})
}

let gradeDrag=null
function armGrade(grip,point,pointer){
 if(gradeDrag||loading||grip.closest('#gradeList').childElementCount<2)return
 const row=grip.closest('.prizeEdit'),list=row.parentElement
 const d=gradeDrag={row,list,pointer,x:point.clientX,start:point.clientY,y:point.clientY}
 grip.classList.add('arming')
 d.timer=setTimeout(()=>{
  if(!row.isConnected||!admin.open||loading)return cancelGradeDrag()
  d.rows=[...list.children]
  d.to=d.from=d.rows.indexOf(row)
  const top=row.getBoundingClientRect().top
  d.grab=d.start-top
  // Hide expanded fields only for the gesture. Keep the handle under the finger.
  list.style.minHeight=list.offsetHeight+'px'
  panel.classList.add('sorting')
  row.classList.add('lifted')
  panel.scrollTop+=row.getBoundingClientRect().top-top
  d.view=panel.getBoundingClientRect()
  d.boxes=d.rows.map(line=>{
   const rect=line.getBoundingClientRect()
   return {top:rect.top+panel.scrollTop,height:rect.height}
  })
  const box=d.boxes[d.from]
  d.gap=box.height+parseFloat(getComputedStyle(row).marginBottom)
  d.last=performance.now()
  d.frame=requestAnimationFrame(trackGrade)
 },300)
}
function trackGrade(time){
 const d=gradeDrag
 if(!d?.rows)return
 const {view,y,boxes,from,row}=d,box=boxes[from],end=boxes[boxes.length-1]
 const edge=Math.min(62,view.height/5)
 const speed=Math.min(1,Math.max(0,1-(view.bottom-y)/edge))-Math.min(1,Math.max(0,1-(y-view.top)/edge))
 const elapsed=Math.max(0,Math.min(32,time-d.last))
 d.last=time
 if(speed&&Math.abs(y-d.start)>5){
  const scroll=panel.scrollTop+speed*elapsed*.7
  if(speed>0&&end.top+end.height-panel.scrollTop>view.bottom-14)panel.scrollTop=Math.min(scroll,end.top+end.height-view.bottom+14)
  if(speed<0&&boxes[0].top-panel.scrollTop<view.top+14)panel.scrollTop=Math.max(scroll,boxes[0].top-view.top-14)
 }
 const top=Math.max(boxes[0].top,Math.min(end.top+end.height-box.height,y-d.grab+panel.scrollTop))
 // Switch when the lifted row crosses the midpoint between insertion slots.
 const halfGap=(d.gap-box.height)/2
 // A few pixels of hysteresis prevent a trembling finger from toggling rows.
 let to=d.to
 while(to>0&&top<boxes[to-1].top+boxes[to-1].height/2+halfGap-3)to--
 while(to<boxes.length-1&&top+box.height>boxes[to+1].top+boxes[to+1].height/2-halfGap+3)to++
 row.style.transform='translate3d(0,'+(top-box.top)+'px,0) scale(1.018)'
 if(to!==d.to){
  d.to=to
  d.rows.forEach((other,i)=>{
   if(i===from)return
   const shift=i<from&&i>=to?d.gap:i>from&&i<=to?-d.gap:0
   other.style.transform='translate3d(0,'+shift+'px,0)'
  })
 }
 d.frame=requestAnimationFrame(trackGrade)
}
function slideGrade(point){
 const d=gradeDrag
 if(!d)return
 if(!d.rows&&Math.hypot(point.clientX-d.x,point.clientY-d.start)>9)return cancelGradeDrag()
 d.y=point.clientY
}
function finishGrade(commit,point){
 const d=gradeDrag
 if(!d)return
 d.row.querySelector('.sortGrip').classList.remove('arming')
 clearTimeout(d.timer)
 cancelAnimationFrame(d.frame)
 if(commit&&point&&d.rows){
  d.y=point.clientY
  trackGrade(performance.now())
  cancelAnimationFrame(d.frame)
 }
 gradeDrag=null
 if(!d.rows)return
 const {row,rows,list,from,to}=d
 const oldTop=row.getBoundingClientRect().top
 const target=commit?to:from,box=d.boxes[target]
 const slot=box.top+(target>from?box.height-d.boxes[from].height:0)-panel.scrollTop
 panel.classList.remove('sorting')
 row.classList.remove('lifted')
 list.style.minHeight=''
 for(const line of rows)line.style.transform=''
 if(commit)moveGrade(rows,from,to)
 panel.scrollTop+=row.getBoundingClientRect().top-slot
 const delta=oldTop-row.getBoundingClientRect().top
 if(row.animate&&config.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  row.animate([{transform:'translateY('+delta+'px) scale(1.018)'},{transform:'none'}],{duration:180,easing:'cubic-bezier(.2,.8,.3,1)'})
 }
}
function cancelGradeDrag(){finishGrade(false)}
function bindGradeHandles(){
 for(const grip of panel.querySelectorAll('.sortGrip')){
  grip.onclick=grip.oncontextmenu=e=>{e.preventDefault();e.stopPropagation()}
  grip.onkeydown=e=>{
   if(!gradeDrag&&['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault()
    stepGrade(grip.closest('.prizeEdit'),e.key==='ArrowUp'?-1:1)
   }
  }
  // Leave early swipes to Safari's native scrolling. Only cancel scrolling
  // after a stationary hold, and only on the handle that started the gesture.
  grip.addEventListener('touchstart',e=>{
   if(e.touches.length===1)armGrade(grip,e.touches[0],null)
  },{passive:true})
  grip.addEventListener('touchmove',e=>{
   if(gradeDrag?.pointer!==null)return
   if(gradeDrag.rows&&e.cancelable)e.preventDefault()
   slideGrade(e.touches[0])
  },{passive:false})
  grip.ontouchend=e=>{
   if(gradeDrag?.pointer===null)finishGrade(true,e.changedTouches[0])
  }
  grip.ontouchcancel=cancelGradeDrag
  grip.onpointerdown=e=>{
   if(e.pointerType==='touch'||!e.isPrimary||e.button!==0)return
   e.preventDefault()
   try{grip.setPointerCapture(e.pointerId)}catch{return}
   armGrade(grip,e,e.pointerId)
  }
  grip.onpointermove=e=>{if(gradeDrag?.pointer===e.pointerId)slideGrade(e)}
  grip.onpointerup=e=>{if(gradeDrag?.pointer===e.pointerId)finishGrade(true,e)}
  grip.onpointercancel=grip.onlostpointercapture=e=>{if(gradeDrag?.pointer===e.pointerId)cancelGradeDrag()}
 }
}
window.addEventListener('touchstart',e=>{if(e.touches.length>1)cancelGradeDrag()},{capture:true,passive:true})
window.addEventListener('blur',cancelGradeDrag)
window.addEventListener('resize',cancelGradeDrag)
document.addEventListener('visibilitychange',cancelGradeDrag)
admin.addEventListener('close',cancelGradeDrag)
admin.addEventListener('keydown',e=>{
 if(gradeDrag&&e.key==='Escape'){e.preventDefault();cancelGradeDrag()}
})
