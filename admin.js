'use strict'
const admin=$('#admin'),panel=$('#panel'),gear=$('#gear'),pinDialog=$('#pin')
let draft,ev,assets,edit,tab=0,timer,dirty=false,loading=false,lockAt,lockTimer,savedMedia,reviewFrame
const E=escapeText
const action=(id,label,cls='')=>'<button type="button" data-action="'+id+'" class="'+cls+'">'+E(label)+'</button>'
const note=t=>'<p class="note">'+E(t)+'</p>'
const block=(label,content,hint='')=>'<h3>'+E(label)+'</h3><div class="group">'+content+'</div>'+(hint?note(hint):'')
function source(path){
 let target=ev.c
 const parts=path.split('.')
 if(parts[0]==='general'){target=draft.general;parts.shift()}
 const k=parts.pop()
 for(const n of parts)target=target[n]
 return [target,k]
}
function field(path,label,type='text',opts=''){
 const [obj,k]=source(path),val=k==='winEffects'?obj[k]!==false:obj[k],attr=' aria-label="'+label+'" data-field="'+path+'"'
 let html
 if(typeof type==='object'){
  html='<select'+attr+'>'+Object.entries(type).map(([v,t])=>'<option value="'+E(v)+'" '+(val==v?'selected':'')+'>'+E(t)+'</option>').join('')+'</select>'
 }else if(type==='textarea')html='<textarea rows="3" maxlength="600"'+attr+'>'+E(val)+'</textarea>'
 else if(type==='checkbox')html='<input type="checkbox" role="switch" '+attr+(val?' checked':'')+'>'
 else html=(type==='range'?'<output>'+val+'</output>':'')+'<input type="'+type+'" '+attr+' value="'+E(val)+'" '+opts+'>'
 return '<label class="row '+(type==='textarea'?'stack':'')+'"><span>'+label+'</span>'+html+'</label>'
}
const toggle=(k,l)=>field(k,l,'checkbox'),txt=(k,l,n=32)=>field(k,l,'text','maxlength="'+n+'"')
const num=(k,l,max,min=0,step=1)=>field(k,l,'number','min="'+min+'" max="'+max+'" step="'+step+'" inputmode="'+(step===1?'numeric':'decimal')+'"')
function upload(k,label,accept='image/*'){
 return '<label class="upload">'+E(label)+'<input type="file" accept="'+accept+'" data-upload="'+k+'"></label>'
}
function imageButtons(k){
 return '<div class="imageButtons">'+upload(k,edit[k]?'画像を変更':'画像を選択')+
  (edit[k]?action('clear:'+k,'画像を削除','red'):'')+'</div>'
}
function mediaRow(k,label){
 return '<div class="mediaEditor"><div class="row"><span>'+label+'</span>'+
  (edit[k]?'<img src="'+edit[k]+'" alt="'+label+'">':'<small>未登録</small>')+'</div>'+imageButtons(k)+'</div>'
}
function coverEditor(c){
 const theme=themeFor(c),custom=!!edit.cover
 const src=edit.cover||(theme.id==='standard'&&c.defaultCover?'course.jpg':'')
 const sample=src?photo('cover',src,c):theme.id==='standard'?'<div class="noCover">カバー画像なし</div>':themeArt.scene(theme,true)
 return block('カバー画像','<div id="coverSample" style="aspect-ratio:'+innerWidth+'/'+Math.round(innerHeight*c.height/100)+'">'+sample+'</div>'+
  imageButtons('cover')+(!custom&&!c.defaultCover&&theme.id==='standard'?action('defaultCover','初期画像を使う'):'')+
  (src?toggle('showCover','カバー画像を表示'):'')+toggle('showTitle','イベント名を表示'),
  custom?'削除して保存すると、テーマの標準デザインに戻ります。':'選択中のテーマの標準デザインを使用します。')
}
const tabs=[
 ['景品・在庫管理','景品・在庫管理','M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C2 8 6-3 12 8C18-3 22 8 12 8'],
 ['イベント設定','イベント設定','M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 14h6'],
 ['基本設定','基本設定','M3 7h18M3 17h18M9 4v6M15 14v6']
]
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const totalRate=c=>c.prizes.reduce((sum,p)=>sum+(p.enabled&&Number.isFinite(p.rate)?Math.round(p.rate*100):0),0)
const validRate=n=>Number.isFinite(n)&&n>=0&&n<=100&&Math.abs(n*100-Math.round(n*100))<1e-7
const savedEvent=()=>state.events.find(e=>e.id===ev.id)
const fold=(title,html)=>'<details class="fold"><summary>'+title+'</summary><div class="foldBody">'+html+'</div></details>'
function stockNotice(text=''){
 const last=ev.undo
 const p=last&&ev.c.prizes.find(p=>p.id===last.id)
 const undo=tab===0&&p&&p.limited&&!restored[ev.id]&&!restoringSettings
 const bar=$('#stockMessage')
 bar.innerHTML=(text||undo?'<span>'+E(text||(p.name+'に'+last.amount+'個補充済み'))+'</span>':'')+
  (undo?action('undoStock:'+p.id,'補充を取り消す'):'')
 clearTimeout(messageTimer)
 if(text)messageTimer=setTimeout(()=>stockNotice(),3200)
}
const showGrade=p=>!p.miss||p.enabled
function stepButtons(p,visible){
 const pos=visible.indexOf(p)
 return (pos>0?action('up','↑ 上へ'):'')+(pos<visible.length-1?action('down','↓ 下へ'):'')
}
// Quantities in the inline editor belong to the form until settings are saved.
function stockCell(p,kind){
 return '<button type="button" class="stockCell '+kind+'Cell" data-stock-kind="'+kind+'" aria-expanded="false" aria-controls="stock-'+p.id+'"></button>'
}
function paintStock(line,p,sourceInput){
 const left=remaining(ev,p)
 for(const cell of line.querySelectorAll('.stockCell')){
  const initial=cell.dataset.stockKind==='initial'
  const value=initial?p.initial:left
  const label=initial?'初期在庫':'残り在庫'
  cell.textContent=value===Infinity?'∞':value
  cell.setAttribute('aria-label',p.name+'の'+label+'を変更、'+(value===Infinity?'無制限':value+'個'))
  cell.classList.toggle('longNumber',value!==Infinity&&value>=1000)
  cell.classList.toggle('wideNumber',value!==Infinity&&value>=100000)
  if(!initial)cell.dataset.level=!p.limited?'unlimited':value===0?'empty':value<=2?'low':'ok'
 }
 const box=line.querySelector('.quantityPanel')
 if(!box)return
 const initial=box.dataset.kind==='initial',value=initial?p.initial:left
 const input=box.querySelector('.quantityValue')
 const limit=initial?9999999:p.initial
 input.max=limit
 input.disabled=value===Infinity
 if(input!==sourceInput)input.value=input.disabled?'':value
 box.querySelector('[data-step-stock="-1"]').disabled=input.disabled||value<=0
 box.querySelector('[data-step-stock="1"]').disabled=input.disabled||value>=limit
 box.querySelector('.quantityLimit input').checked=p.limited
}
function closeStockPanel(focus=false){
 const box=panel.querySelector('.quantityPanel')
 if(!box)return
 const trigger=box.parentElement.querySelector('.stockCell[aria-expanded=true]')
 trigger.setAttribute('aria-expanded','false')
 box.remove()
 if(focus)trigger.focus({preventScroll:true})
}
function openStockPanel(cell){
 const line=cell.closest('.prizeEdit'),kind=cell.dataset.stockKind
 const current=cell.getAttribute('aria-expanded')==='true'
 closeStockPanel()
 if(current)return
 const editing=panel.querySelector('.editGrade[aria-expanded=true]')
 if(editing)expandGrade(editing.closest('.prizeEdit'),false)
 const p=ev.c.prizes.find(row=>row.id===line.dataset.pid)
 const title=kind==='initial'?'初期在庫':'残り在庫'
 cell.setAttribute('aria-expanded','true')
 const box=document.createElement('section')
 box.id='stock-'+p.id
 box.className='quantityPanel'
 box.dataset.kind=kind
 box.setAttribute('aria-label',p.name+'の'+title+'を変更')
 box.innerHTML='<div class="quantityHead"><b>'+title+'を変更</b><button type="button" data-action="closeStock">閉じる</button></div>'+
  '<div class="quantityStep"><button type="button" aria-label="'+title+'を1減らす" data-step-stock="-1">−</button>'+
  '<input class="quantityValue" type="number" min="0" inputmode="numeric" step="1" enterkeyhint="done" placeholder="∞" aria-label="'+title+'の個数">'+
  '<button type="button" aria-label="'+title+'を1増やす" data-step-stock="1">＋</button></div>'+
  '<label class="quantityLimit">個数を制限<input type="checkbox"></label>'
 line.querySelector('.stockLine').after(box)
 paintStock(line,p)
 if(line.offsetHeight<=panel.clientHeight)line.scrollIntoView({block:'nearest'})
 else box.scrollIntoView({block:'nearest'})
}
function setQuantity(line,kind,target,input){
 const p=ev.c.prizes.find(row=>row.id===line.dataset.pid)
 const initial=kind==='initial'
 if(!p||(!initial&&!p.limited)||!Number.isFinite(target))return
 const value=Math.max(0,Math.min(initial?9999999:p.initial,Math.trunc(target)))
 if(input&&value!==target)input.value=value
 if(initial){
  p.initial=value
  // Keep the pre-edit balance while replacing a multi-digit number digit by digit.
  if(owns(ev.inventory,p.id)){
   const balance=input?.dataset.balance??ev.inventory[p.id]
   ev.inventory[p.id]=Math.min(+balance,value)
  }
 }else ev.inventory[p.id]=value
 if(ev.undo?.id===p.id)delete ev.undo
 updateEditor(line,input)
 dirty=true
 probability()
 stockNotice()
}
function quantityType(el){
 if(el.matches('[data-field$=".initial"]'))return 'initial'
 if(el.matches('.quantityValue'))return el.closest('.quantityPanel').dataset.kind
}
admin.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.isComposing&&e.target.matches('input[type=number]')){
  e.preventDefault();e.target.blur()
 }
})
admin.addEventListener('focusin',e=>{
 if(e.target.matches('input[type=number]'))e.target.select()
})
panel.addEventListener('focusin',e=>{
 const el=e.target,line=el.closest('.prizeEdit')
 if(!line||!quantityType(el))return
 if(quantityType(el)==='initial'&&owns(ev.inventory,line.dataset.pid))el.dataset.balance=ev.inventory[line.dataset.pid]
})
panel.addEventListener('focusout',e=>{
 const el=e.target,line=el.closest('.prizeEdit')
 if(!line||!quantityType(el))return
 delete el.dataset.balance
 updateEditor(line)
})
function prizeEditor(p,i,visible){
 const k='prizes.'+i+'.'
 const committed=savedEvent()?.c.prizes.find(row=>row.id===p.id)
 const canSupply=committed?.limited&&!restored[ev.id]&&!restoringSettings
 return '<article class="prizeEdit" data-pid="'+p.id+'">'+
 '<div class="stockLine">'+
 '<div class="gradeName"><b><i></i><span></span></b><small></small></div>'+
 stockCell(p,'initial')+'<span class="wins"></span>'+stockCell(p,'left')+
 '<button class="editGrade" data-action="editPrize:'+p.id+'" aria-expanded="false" aria-controls="fields-'+p.id+'">編集</button>'+
 '<button type="button" class="sortGrip" aria-keyshortcuts="ArrowUp ArrowDown">'+icon('M3 6h18M3 12h18M3 18h18')+'</button></div>'+
 '<div hidden class="fields" id="fields-'+p.id+'">'+
 txt(k+'name','等級名',8)+(p.miss?'':txt(k+'item','景品内容',24)+num(k+'balls','獲得球数',9999))+
 field(k+'rate','当選確率（%）','number','min="0" max="100" step="0.01" inputmode="decimal"'+(oddsLocked(ev.c,p.id)?' disabled':''))+
 (p.enabled?action('odds:'+p.id,'当選確率を設定　›','editOdds'):'')+field(k+'color','玉の色','color')+
 toggle(k+'limited','個数制限')+num(k+'initial','初期在庫数',9999999)+
 (canSupply?'<div class="individual"><div class="quick">'+[1,5,10].map(n=>action('supply:'+p.id+':'+n,'＋'+n)).join('')+action('custom:'+p.id,'個数指定')+'</div>'+
 '<div class="customSupply" hidden><input inputmode="numeric" type="number" min="1" step="1" placeholder="個数" aria-label="'+E(p.name)+'の補充個数">'+action('supply:'+p.id,'補充する')+'</div>'+
 action('resetStock:'+p.id,'初期個数に戻す','resetOne')+'</div>':'')+
 fold('詳細設定',(p.miss?'':mediaRow(p.id,'景品画像'))+toggle(k+'enabled','抽選に使用')+'<div class="row steps">'+stepButtons(p,visible)+'</div>')+
 (p.miss?'':action('delete:'+i,'この等級を削除','red'))+'</div></article>'
}
function prizePage(){
 const visible=ev.c.prizes.filter(showGrade)
 return '<div id="gradeList">'+ev.c.prizes.map((p,i)=>showGrade(p)?prizeEditor(p,i,visible):'').join('')+'</div>'+
 action('newPrize','＋ 等級を追加','newPrize')+
 '<div class="gradeExtras">'+fold('抽選の条件',num('max','抽選回数の上限',9999999)+toggle('prizes.'+ev.c.prizes.findIndex(p=>p.miss)+'.enabled','ハズレを使用'))+action('previewStock','プレビュー')+'</div>'
}
function expandGrade(line,open){
 if(open){
  closeStockPanel()
  const other=panel.querySelector('.editGrade[aria-expanded=true]')?.closest('.prizeEdit')
  if(other&&other!==line)expandGrade(other,false)
 }
 const button=line.querySelector('.editGrade')
 line.querySelector('.fields').hidden=!open
 button.setAttribute('aria-expanded',String(open))
 button.textContent=open?'完了':'編集'
}
function updateEditor(line,sourceInput){
 const p=ev.c.prizes.find(p=>p.id===line.dataset.pid)
 const left=remaining(ev,p),wins=displayWins(ev,p.id)
 const name=line.querySelector('.gradeName')
 name.querySelector('b span').textContent=p.name+(p.miss?'':' '+(Number.isFinite(p.balls)?p.balls:'―')+'球')
 name.querySelector('i').style.background=p.color
 name.querySelector('small').textContent=(p.enabled?'':'無効　')+p.item
 line.querySelector('.sortGrip').setAttribute('aria-label',p.name+'を並び替え')
 const supply=line.querySelector('.individual')
 if(supply){
  supply.hidden=!p.limited
  for(const btn of supply.querySelectorAll('.quick button'))btn.disabled=left>=p.initial
 }
 const detail=line.querySelector('.fields [data-field$=".initial"]')
 if(detail!==sourceInput&&detail.value!==String(p.initial))detail.value=p.initial
 line.querySelector('.fields [data-field$=".limited"]').checked=p.limited
 paintStock(line,p,sourceInput)
 const count=line.querySelector('.wins')
 count.textContent=wins
 count.classList.toggle('longNumber',wins>=1000)
 count.classList.toggle('wideNumber',wins>=100000)
}
function refreshStock(){
 for(const line of panel.querySelectorAll('.prizeEdit'))updateEditor(line)
}
// The models share their renderers with the draw and preview. Don't build
// their SVG trees until a staff member actually opens the chooser.
function bindModels(){
 const picker=$('#modelPicker'),grid=picker.querySelector('.models')
 picker.ontoggle=()=>{
  if(!picker.isConnected||!picker.open||grid.childElementCount)return
  grid.innerHTML=Object.entries(models).map(([id,name])=>
   '<button type="button" data-action="model:'+id+'" aria-pressed="'+(ev.c.model===id)+'"><span aria-hidden="true">'+
   machine({...ev.c,model:id})+'</span>'+name+'</button>').join('')
  for(const button of grid.children)rotate(button,0)
 }
}
const ballPresets=[
 ['金',colors[0]],['銀',colors[1]],['白',colors[4]],['赤',colors[2]],['青',colors[3]],['黄','#ffdf00'],
 ['緑','#15b36a'],['紫','#914ee0'],['ピンク','#ff6baf'],['オレンジ','#ff821b'],['黒','#24252d'],['水色','#48c9fb']
]
function ballPicker(c){
 const grades=c.prizes.filter(showGrade)
 if(!grades.length)return block('玉のデザイン',note('先に等級を追加してください。'))
 const first=grades.find(p=>p.enabled)||grades[0],finish=ballSurface(c,first)
 const tile=(id,label,selected,style,color)=>'<button type="button" data-action="'+id+'" aria-pressed="'+selected+'">'+
  ballHTML(color,style)+'<span>'+E(label)+'</span></button>'
 return '<details class="fold" id="ballPicker" data-grade="'+first.id+'"><summary>玉のデザイン　<b>等級別</b></summary>'+
  '<div class="foldBody"><h4>変更する等級</h4><div class="ballGrades" role="group" aria-label="変更する等級">'+
  grades.map(p=>tile('ballGrade:'+p.id,p.name||'等級名未入力',first===p,ballSurface(c,p),p.color)).join('')+'</div>'+
  '<h4 class="finishLabel">'+E(first.name||'選択中の等級')+'のデザイン</h4><div class="finishCards" role="group" aria-label="玉のデザイン">'+
  Object.entries(ballFinishes).map(([key,label])=>tile('finish:'+key,label,finish===key,key,first.color)).join('')+'</div>'+
  '<div class="ballControls"><div class="ballEditor">'+ballHTML(first.color,finish)+
  '<div><strong>'+E(first.name||'選択中の等級')+'の色</strong><div class="ballInputs">'+
  '<input type="color" id="ballColor" value="'+first.color+'" aria-label="玉の色を選択">'+
  '<label>HEX<input type="text" id="ballHex" aria-describedby="hexHint" maxlength="7" autocapitalize="characters" autocomplete="off" spellcheck="false" value="'+first.color.toUpperCase()+'"></label></div></div></div>'+
  '<div role="group" aria-label="色見本" class="ballPalette">'+ballPresets.map(([name,color],i)=>
   '<button type="button" data-action="swatch:'+i+'" aria-pressed="'+(first.color.toLowerCase()===color)+'"><i style="background:'+color+'"></i>'+name+'</button>').join('')+'</div></div>'+
  '<p hidden id="hexHint" role="alert">HEXは半角の0〜9とA〜Fで6桁入力してください。</p>'+
  action('previewStock','抽選画面でプレビュー','ballDemo')+'</div></details>'
}
function syncBallPicker(p,typing=false){
 const picker=$('#ballPicker'),finish=ballSurface(ev.c,p)
 picker.dataset.grade=p.id
 const name=p.name||'選択中の等級'
 picker.querySelector('.finishLabel').textContent=name+'のデザイン'
 picker.querySelector('.ballEditor strong').textContent=name+'の色'
 for(const button of picker.querySelectorAll('[aria-pressed]')){
  const [cmd,key]=button.dataset.action.split(':')
  const on=cmd==='finish'?key===finish:cmd==='swatch'?ballPresets[key][1]===p.color.toLowerCase():key===p.id
  button.setAttribute('aria-pressed',String(on))
 }
 for(const ball of picker.querySelectorAll('.ballGrades [aria-pressed=true] .ball,.ballEditor .ball')){
  ball.dataset.finish=finish
  ball.style.setProperty('--ball',p.color)
 }
 for(const sample of picker.querySelectorAll('.finishCards .ball'))sample.style.setProperty('--ball',p.color)
 $('#ballHex').removeAttribute('aria-invalid')
 $('#hexHint').hidden=true
 if(!typing)$('#ballHex').value=p.color.toUpperCase()
 if($('#ballColor').value!==p.color.toLowerCase())$('#ballColor').value=p.color
 probability()
}
function editBallColor(input){
 if(loading)return
 const hex=input.id==='ballHex',value=input.value.trim().replace(/^#/,'')
 if(!/^[0-9a-f]{6}$/i.test(value)){
  input.setAttribute('aria-invalid','true')
  $('#hexHint').hidden=false
  probability();return
 }
 const p=ev.c.prizes.find(p=>p.id===$('#ballPicker').dataset.grade)
 const color='#'+value.toLowerCase()
 if(color!==p.color){p.color=color;dirty=true}
 syncBallPicker(p,hex)
}
function ballChoice(cmd,key){
 const c=ev.c,p=c.prizes.find(row=>row.id===(cmd==='ballGrade'?key:$('#ballPicker').dataset.grade))
 if(cmd==='finish'&&owns(ballFinishes,key)&&ballSurface(c,p)!==key){p.ballFinish=key;dirty=true}
 if(cmd==='swatch'&&p.color!==ballPresets[key][1]){p.color=ballPresets[key][1];dirty=true}
 syncBallPicker(p)
}

function eventPage(){
 const c=ev.c
 return block('イベント',txt('title','イベント名')+txt('host','店舗名',64))+themePicker(c)+
 '<details class="fold" id="modelPicker"><summary>ガラポン本体　<b>'+models[c.model]+'</b></summary><div class="foldBody"><div class="models"></div>'+action('previewStock','本体をプレビュー')+'</div></details>'+ballPicker(c)+coverEditor(c)+
 fold('背景画像',mediaRow('background','背景画像'))+
 fold('イベントの切り替え','<label class="row"><span>イベント</span><select id="eventChoice">'+draft.events.map((e,i)=>'<option value="'+e.id+'" '+(ev===e?'selected':'')+'>'+E(e.c.title)+'（'+(i+1)+'）</option>').join('')+'</select></label>'+action('add','＋ 新しいイベント')+action('duplicate','このイベントを複製')+note('新規・複製したイベントは初期個数から始まります。切り替えは保存後に反映します。'))+
 fold('開催期間・案内',dateRangeHTML('eventDates')+txt('subtitle','サブタイトル',48)+toggle('store','店舗名・ロゴを表示')+mediaRow('logo','店舗ロゴ')+txt('label','抽選ボタン',12)+field('notice','注意事項','textarea'))
}
function fullScreenLabel(){
 return document.fullscreenElement||document.webkitFullscreenElement?'全画面表示を終了':'全画面表示にする'
}
function syncFullScreen(){
 const button=panel.querySelector('[data-action="full"]')
 if(button)button.textContent=fullScreenLabel()
}
for(const eventName of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(eventName,syncFullScreen)
async function toggleFullScreen(){
 try{
  const el=document.documentElement
  if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)
  syncFullScreen()
 }catch{alert('Safariの共有メニューから「ホーム画面に追加」を選択し、ホーム画面から開いてください。')}
}
// Staff-only, session-local diagnostics. With the switch off there is no
// animation callback, timer, sample history or change to the business data.
const fpsMonitor=(()=>{
 const badge=document.createElement('output')
 badge.id='fpsMeter';badge.hidden=true
 badge.setAttribute('aria-hidden','true')
 document.body.append(badge)
 let enabled=false,frame=0,start=0,samples=0
 function display(text){
  badge.textContent=text
  const value=$('#fpsValue')
  if(value)value.textContent=text
 }
 function sample(now){
  if(!enabled||document.hidden)return
  if(!start)start=now
  else samples++
  const elapsed=now-start
  if(elapsed>=700){
   const ms=elapsed/samples
   display((1000/ms).toFixed(1)+' FPS　'+ms.toFixed(2)+' ms')
   start=now;samples=0
  }
  frame=requestAnimationFrame(sample)
 }
 function stop(){
  cancelAnimationFrame(frame)
  frame=start=samples=0
  badge.hidden=true
 }
 function sync(){
  stop()
  if(enabled&&!document.hidden){
   badge.hidden=false
   display('計測中…')
   frame=requestAnimationFrame(sample)
  }else display('停止中')
 }
 document.addEventListener('visibilitychange',sync)
 addEventListener('pagehide',stop)
 addEventListener('pageshow',e=>{if(e.persisted)sync()})
 return {
  get enabled(){return enabled},
  set enabled(v){enabled=v;sync()},
  get text(){return enabled?badge.textContent:'停止中'}
 }
})()
function basicPage(){
 return block('音と画面',toggle('sound','効果音')+toggle('winEffects','当選演出')+field('general.mode','表示モード',{system:'端末に合わせる',light:'ライト',dark:'ダーク'})+action('full',fullScreenLabel(),'fullScreenAction'))+
 block('当選確率',action('odds','当選確率を設定　'+oddsLabels[oddsLevel(ev.c)]+'　›','basicOdds'))+
 block('初期画面に戻るまでの待機時間',
 '<label class="row timerRow"><span>待機時間</span><input type="number" data-field="delay" aria-label="初期画面に戻るまでの待機時間" min="1" max="60" step="1" inputmode="numeric" value="'+ev.c.delay+'">秒</label>',
 '結果が表示されてから、画面をタップして戻れるまでの時間です（1〜60秒、標準2秒）。自動では戻りません。')+
 block('抽選履歴','<div id="quickStats"></div>'+action('viewHistory','抽選履歴を確認','historyLink')+
 '<div id="historyPanel" hidden></div>'+action('resetHistory','抽選履歴・累計当選個数をリセット','red')+
 (resets[ev.id]?note('保存すると履歴と累計が消えます。キャンセルで取り消せます。'):''),'在庫と初期個数は変わりません。')+
 fold('スタッフ用の操作',toggle('paused','抽選を一時停止')+toggle('ended','イベント終了')+toggle('general.test','テストモード')+note('テスト中は在庫、履歴、当選数を変更しません。')+
 field('general.pin','管理者PIN','password','autocomplete="new-password" maxlength="12" inputmode="numeric"')+(navigator.wakeLock?toggle('general.awake','スリープを防止'):'')+
 fold('等級を指定して演出を確認',ev.c.prizes.map((p,i)=>p.enabled?action('test:'+i,p.name+' を試す'):'').join('')))+
 fold('動作診断','<label class="row"><span>FPS・フレーム時間を表示</span><input id="fpsSwitch" type="checkbox"'+(fpsMonitor.enabled?' checked':'')+'></label>'+
 '<div class="row"><span>直近の平均</span><output id="fpsValue">'+fpsMonitor.text+'</output></div>'+
 note('抽選画面の左上に表示します。60 FPS の目安は 16.67 ms です。変更はすぐに反映され、再起動するとオフになります。'))+
 fold('バックアップ・復元',action('backup','設定と画像・音源を保存')+action('history','履歴・累計・在庫を保存')+upload('restore','バックアップから復元','.json,application/json')+note('全イベントが対象です。設定にはPINを含みません。復元は設定、履歴の順で行います。'))+
 '<div class="version">ガラポン抽選会 3.0.0 <span id="offline"></span></div>'
}
async function quickStats(){
 const node=$('#quickStats'),rows=await reportRows()
 if(node.isConnected)node.textContent='抽選 '+rows.length.toLocaleString()+' 回　配布 '+sumBalls(rows).toLocaleString()+' 球'
}
function checkConfig(c){
 const validFinish=f=>f===undefined||(typeof f==='string'&&owns(ballFinishes,f))
 if(!validFinish(c.ballFinish))return '玉のデザインを確認してください。'
 const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
 const str=(s,n)=>typeof s==='string'&&s.length<=n
 const color=s=>typeof s==='string'&&/^#[\da-f]{6}$/i.test(s)
 if((c.designTheme!==undefined&&!owns(themes,c.designTheme))||(c.autoSeason!==undefined&&typeof c.autoSeason!=='boolean'))return 'デザインテーマを確認してください。'
 if(!Object.entries(defaults).every(([k,v])=>typeof c[k]===typeof v))return '設定が不足しています。'
 if(!str(c.title,32)||!c.title.trim()||!str(c.subtitle,48)||!str(c.label,12)||!c.label.trim()||!str(c.host,64)||!str(c.message,32)||!str(c.notice,600))return 'イベント名・抽選ボタンなどの文字を確認してください。'
 if([c.start,c.end].some(s=>s&&!validDate(s))||c.start&&c.end&&c.start>c.end)return '開催期間を確認してください。'
 if(![c.theme,c.titleColor,c.bg,c.btn,c.fg,c.metal,c.resultBg].every(color)||![c.cover,c.background].every(a=>a&&int(a.z,100,500)&&int(a.x,0,100)&&int(a.y,0,100)))return '画像・色の設定を確認してください。'
 if(!validDelay(c.delay))return '初期画面に戻るまでの待機時間は1〜60秒の整数にしてください。'
 for(const [k,a,b] of [['volume',0,100],['size',40,180],['radius',0,60],['height',15,80],['scale',65,115],['dx',-10,10],['dy',-12,12],['speed',50,200],['max',0,9999999],['drop',50,200],['resultSize',65,145]])if(!int(c[k],a,b))return '数値の範囲を確認してください。'
 if(!owns(models,c.model)||!['800','600','400'].includes(c.weight)||!['pill','round','square'].includes(c.shape)||!['cw','ccw'].includes(c.direction)||!['full','card'].includes(c.layout)||!['tap','auto'].includes(c.back)||!['chance','fixed'].includes(c.method))return '選択項目を確認してください。'
 if(!c.tap&&!(c.handle&&c.drag))return '抽選ボタン、またはハンドルの表示と操作を有効にしてください。'
 if(!Number.isFinite(c.duration)||c.duration<1||c.duration>15)return '回転時間は1〜15秒です。'
 if(!Array.isArray(c.prizes)||new Set(c.prizes.map(p=>p.id)).size!==c.prizes.length||c.prizes.filter(p=>p.miss).length!==1||!c.prizes.some(p=>!p.miss&&p.enabled))return 'ハズレ以外の景品を有効にしてください。'
 for(const p of c.prizes){
  if(!validFinish(p.ballFinish))return '等級ごとの玉のデザインを確認してください。'
  if(typeof p.limited!=='boolean'||!int(p.initial,0,9999999)||!safeId(p.id)||!str(p.name,8)||!p.name.trim()||!str(p.item,24)||!color(p.color)||typeof p.enabled!=='boolean'||typeof p.miss!=='boolean'||(p.miss&&p.balls!==0)||!int(p.balls,0,9999)||!int(p.limit,0,9999999)||!int(p.stock,0,9999999)||!validRate(p.rate))return '等級名・初期個数・獲得球数・確率（小数第2位まで）を確認してください。'
 }
 if(!validOdds(c.drawOdds))return '当選確率の設定を確認してください。'
 if(totalRate(c)!==10000)return '有効な景品の確率合計を100%にしてください。'

}
function safeId(id){return typeof id==='string'&&/^(?:old\d+|[a-z0-9]{10,30})$/.test(id)&&!owns(Object.prototype,id)}
function validate(s=draft){
 const g=s.general
 if(!g||Object.keys(g).some(k=>!owns(general,k))||!/^\d{4,12}$/.test(g.pin)||typeof g.pin!=='string'||!Number.isInteger(g.lock)||g.lock<1||g.lock>120||!Number.isInteger(g.text)||g.text<80||g.text>125||!['dark','light','system'].includes(g.mode)||!Object.keys(general).every(k=>typeof g[k]===typeof general[k]))return 'PIN・自動ロック時間・一般設定を確認してください。'
 if(!Array.isArray(s.events)||!active(s)||new Set(s.events.map(e=>e.id)).size!==s.events.length)return 'イベントが不正です。'
 for(const e of s.events){
  if(!safeId(e.id))return 'イベントが不正です。'
  if(e.id!==ev.id&&!restoringSettings&&state.events.some(old=>old.id===e.id&&JSON.stringify(old.c)===JSON.stringify(e.c)))continue
  const error=checkConfig(e.c)
  if(error)return (e.c.title||'イベント')+'：'+error
 }
}
function valid(){
 const error=validate()
 if(error)alert(error)
 return !error
}
function touchAdmin(){
 if(!admin.open||!config)return
 lockAt=Date.now()+config.lock*60000
 clearTimeout(lockTimer);lockTimer=setTimeout(checkLock,config.lock*60000+30)
}
let locked=false
function checkLock(){
 if(admin.open&&Date.now()>=lockAt){
  calendar.close();$('#demo').close();admin.close();locked=true;stopSound();showPin()
 }
}
document.addEventListener('visibilitychange',checkLock)
for(const kind of ['pointerdown','keydown','input','scroll'])admin.addEventListener(kind,touchAdmin,true)
// The PIN page does not rely on native dialog support or a software keyboard.
let directLogin=/\/(?:inventory|settings|grades)\.html$/.test(location.pathname)||location.hash==='#settings'
const pinInput=$('#unlock input'),pinNote=$('#unlock p')
const pinHint='数字キーでPINコードを入力してください'
function hidePin(){
 pinInput.value=''
 pinDialog.hidden=true
 game.inert=false;$('.tools').inert=false
 gear.focus({preventScroll:true})
}
function cancelPin(){
 if(locked&&dirty&&!confirm('未保存の変更を破棄しますか？'))return
 if(locked)freeAdmin()
 locked=false;hidePin()
}
$('#pinCancel').onclick=cancelPin
function showPin(){
 if(admin.open||!result.hidden||!config)return
 stopTurning()
 directLogin=false
 pinInput.value=''
 pinNote.textContent=pinHint
 $('#unlock .primary').disabled=false
 pinDialog.hidden=false
 game.inert=true;$('.tools').inert=true
 pinInput.focus({preventScroll:true})
}
$('#digits').onclick=e=>{
 const digit=e.target.closest('[data-digit]')?.dataset.digit
 if(digit==null||busy)return
 if(digit==='clear')pinInput.value=''
 else if(digit==='back')pinInput.value=pinInput.value.slice(0,-1)
 else if(pinInput.value.length<12)pinInput.value+=digit
 pinNote.textContent=pinHint
}
pinInput.oninput=()=>{pinInput.value=pinInput.value.replace(/[^0-9]/g,'');pinNote.textContent=pinHint}
pinInput.oninvalid=e=>{e.preventDefault();pinNote.textContent='4〜12桁の数字を入力してください'}
document.addEventListener('keydown',e=>{
 if(pinDialog.hidden)return
 if(e.key==='Escape'){e.preventDefault();cancelPin()}
 if(e.key==='Tab'){
  const first=pinInput,last=$('#unlock .primary')
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }
})
// Older browsers can treat a closed dialog as a normal full-screen element.
for(const sheet of [admin,$('#demo'),calendar]){
 if(typeof sheet.showModal==='function')continue
 if(!('open' in sheet))Object.defineProperty(sheet,'open',{get(){return this.hasAttribute('open')}})
 sheet.classList.add('compat')
 sheet.showModal=()=>{sheet.setAttribute('open','');sheet.querySelector('button')?.focus()}
 sheet.close=()=>{
  if(!sheet.open)return
  sheet.removeAttribute('open');sheet.dispatchEvent(new Event('close'))
 }
}
$('#endPreview').onclick=()=>$('#demo').close()
function stopGearPress(){
 clearTimeout(timer)
 gear.classList.remove('holding')
}
gear.oncontextmenu=e=>e.preventDefault()
gear.onpointerdown=e=>{
 if(busy||!e.isPrimary||e.button!==0)return
 stopGearPress()
 if(gear.hasPointerCapture&&!gear.hasPointerCapture(e.pointerId)){
  try{gear.setPointerCapture(e.pointerId)}catch{}
 }
 gear.classList.add('holding')
 timer=setTimeout(()=>{
  stopGearPress()
  if(!busy)showPin()
 },3000)
}
gear.onpointerup=gear.onpointercancel=gear.onlostpointercapture=stopGearPress
window.addEventListener('blur',stopGearPress)
gear.onclick=()=>{
 stopGearPress()
 if(!busy)showPin()
}
$('#unlock').onsubmit=async e=>{
 e.preventDefault()
 if(busy||!config||pinDialog.hidden)return
 if(pinInput.value!==config.pin){pinNote.textContent='PINコードが違います';pinInput.value='';pinInput.focus();return}
 hidePin()
 if(locked){locked=false;admin.showModal();touchAdmin();return}
 if(busy)return
 busy=true
 try{
  draft=copy(state);ev=active(draft);assets={[ev.id]:{...pictures}};edit=assets[ev.id]
  dirty=false;resets={};restored={};restoringSettings=false;lastOperation=''
  admin.showModal();showTab(0);touchAdmin()
 }finally{busy=false}
}
function freeAdmin(){
 clearTimeout(lockTimer);clearTimeout(messageTimer)
 clearReport();leaveOdds();oddsCaller=null
 panel.replaceChildren()
 draft=ev=assets=edit=savedMedia=null
 resets={};restored={};dirty=false
}
admin.addEventListener('close',()=>{
 if(!admin.open&&!locked&&!audition)freeAdmin()
})
function discard(){
 if(loading||dirty&&!confirm('未保存の変更を破棄しますか？'))return
 stopSound();admin.close();dirty=false;syncIdle();document.documentElement.dataset.mode=config.mode
 document.documentElement.style.setProperty('--ui',config.text/100)
}
$('#cancel').onclick=discard
admin.oncancel=e=>{
 e.preventDefault()
 if(oddsOpen())closeOdds()
 else if(panel.querySelector('.quantityPanel'))closeStockPanel(true)
 else discard()
}
$('#backOdds').onclick=closeOdds
$('#saveState').onclick=e=>{
 const b=e.target.closest('#openOdds')
 if(b)openOdds(b)
}
let messageTimer,lastOperation='',lastAt=0,restoringSettings=false
function probability(){
 const c=ev.c,sum=totalRate(c)
 const invalid=c.prizes.some(p=>!validRate(p.rate))||!c.prizes.some(p=>p.enabled&&!p.miss)
 const bad=invalid||sum!==10000
 const total='確率合計 '+sum/100+'%'
 const warning=!c.prizes.some(p=>p.enabled&&!p.miss)?'景品を有効にしてください。':invalid?'確率は0〜100%で小数第2位までです。':(sum<10000?'あと'+(10000-sum)/100+'%で100%です。':(sum-10000)/100+'%超過しています。')
 const saveState=$('#saveState')
 const saved=savedEvent(),canUpdate=saved&&!restoringSettings&&!restored[ev.id]&&!loading
 $('#resetWins').disabled=!canUpdate||!!resets[ev.id]
 $('#restock').disabled=!canUpdate||!c.prizes.some(p=>p.limited)
 saveState.classList.toggle('red',bad)
 const basic=panel.querySelector('.basicOdds')
 const label=oddsLabels[oddsLevel(c)]
 if(basic)basic.textContent='当選確率を設定　'+label+'　›'
 if(tab===0&&!oddsOpen()){
  saveState.innerHTML='<button id="openOdds"><span>当選確率を設定　›</span><small>'+label+'　合計 '+sum/100+'%</small></button>'
 }else{
  saveState.innerHTML=(bad||oddsOpen()?'<b>'+total+'</b>':'')+(bad?'<small>'+warning+'</small>':oddsOpen()?'':'<small>'+(dirty?'未保存の変更があります':'設定は保存済みです')+'</small>')
 }
 if(!validDelay(c.delay)&&!oddsOpen()){
  saveState.classList.add('red')
  saveState.innerHTML='<b>初期画面に戻るまでの待機時間</b><small>1〜60秒の整数で入力してください。</small>'
 }
 $('#save').disabled=loading||bad||!!panel.querySelector('#ballHex[aria-invalid=true]')||!validDelay(c.delay)||draft.events.some(e=>e!==ev&&totalRate(e.c)!==10000)
 $('#cancel').textContent=tab!==0&&dirty?'キャンセル':'閉じる'
}
function showTab(i){
 clearReport()
 leaveOdds()
 cancelGradeDrag()
 tab=i;stopSound()
 admin.classList.toggle('inventoryMode',i===0)
 admin.querySelector('header h2').textContent=i===0?'管理者設定':'設定'
 $('nav').innerHTML=tabs.map(([name,short,d],j)=>'<button data-tab="'+j+'" aria-label="'+name+'" aria-pressed="'+(j===i)+'">'+icon(d)+'<span>'+name+'</span><b>'+short+'</b></button>').join('')
 panel.innerHTML=[prizePage,eventPage,basicPage][i]()
 if(i===0){bindGradeHandles();refreshStock()}
 panel.scrollTop=0
 probability();stockNotice()
 if(i===1){
  bindModels()
  bindDateRange($('#eventDates'),ev.c,()=>{dirty=true;probability()})
  const img=$('#coverSample img')
  if(img){img.onload=()=>fit(panel);fit(panel)}
 }
 if(i===2){quickStats();offlineStatus()}
}
function refresh(openId){
 const y=panel.scrollTop,opened=openId||panel.querySelector('.editGrade[aria-expanded=true]')?.closest('.prizeEdit').dataset.pid
 const foldKey=n=>(n.closest('[data-pid]')?.dataset.pid||'')+'|'+n.querySelector('summary').textContent
 const openFolds=new Set([...panel.querySelectorAll('.fold[open]')].map(foldKey))
 showTab(tab)
 panel.querySelectorAll('.fold').forEach(n=>n.open=openFolds.has(foldKey(n)))
 panel.querySelectorAll('.prizeEdit').forEach(n=>expandGrade(n,n.dataset.pid===opened))
 panel.scrollTop=y
}
$('nav').onclick=e=>{
 const b=e.target.closest('button')
 if(b&&!loading)showTab(+b.dataset.tab)
}
function setBusy(value){
 loading=value
 admin.classList.toggle('saving',value)
 admin.setAttribute('aria-busy',String(value))
 probability()
}
async function task(fn){
 if(loading)return
 setBusy(true)
 try{await fn()}catch(e){alert(e.message||'処理できませんでした。')}finally{setBusy(false)}
}
panel.oninput=e=>{
 if(e.target.id==='ballColor'||e.target.id==='ballHex')return editBallColor(e.target)
 const el=e.target,k=el.dataset.field,kind=quantityType(el)
 if(kind){
  if(!loading&&el.value!=='')setQuantity(el.closest('.prizeEdit'),kind,el.valueAsNumber,el)
  return
 }
 if(el.matches('.quantityLimit input')){
  const line=el.closest('.prizeEdit')
  const p=ev.c.prizes.find(row=>row.id===line.dataset.pid)
  p.limited=el.checked
  dirty=true;updateEditor(line);probability();stockNotice()
  return
 }
 if(!k)return
 const [obj,prop]=source(k)
 const level=prop==='enabled'?oddsLevel(ev.c):null
 if(prop==='rate')customOdds(ev.c)
 obj[prop]=el.type==='checkbox'?el.checked:['number','range'].includes(el.type)?el.valueAsNumber:el.value
 dirty=true
 const line=el.closest('.prizeEdit')
 if(prop==='enabled')resizeOdds(ev.c,level)
 if(k==='general.mode')document.documentElement.dataset.mode=el.value
 if(line)updateEditor(line,el)
 probability()
}
function supplyAction(cmd,id,amount,button){
 const card=button.closest('.prizeEdit')
 if(cmd==='custom'){
  const extra=card.querySelector('.customSupply')
  extra.hidden=!extra.hidden
  if(!extra.hidden)extra.querySelector('input').focus()
  return
 }
 if(cmd==='supply'&&!amount){
  const input=card.querySelector('.customSupply input')
  amount=input.valueAsNumber
  if(!Number.isSafeInteger(amount)||amount<1){
   input.focus();stockNotice('1以上の整数を入力してください');return
  }
 }
 const event=savedEvent(),prize=ev.c.prizes.find(p=>p.id===id)
 if(!event||restoringSettings||restored[ev.id])return
 const stamp=performance.now(),operation=[cmd,id,amount].join(':')
 if(operation===lastOperation&&stamp-lastAt<420)return
 // Refill against the values staff see. Never commit pending stock edits as a side effect.
 function stockChanged(p){
  const saved=event.c.prizes.find(row=>row.id===p.id)
  return !saved||saved.limited!==p.limited||saved.initial!==p.initial||event.inventory[p.id]!==ev.inventory[p.id]
 }
 const batch=cmd==='resetAllStock'
 const staged=batch?ev.c.prizes.some(stockChanged)||event.c.prizes.some(p=>p.limited&&!ev.c.prizes.some(row=>row.id===p.id)):
  cmd!=='resetWins'&&(stockChanged(prize)||cmd==='undoStock'&&JSON.stringify(ev.undo)!==JSON.stringify(event.undo))
 const notice=staged?'\nこの補充は「設定を保存」で確定します。':''
 if(cmd==='resetStock'&&!confirm(prize.name+'の在庫を初期個数（'+prize.initial+'個）に戻しますか？\n当選数と履歴は変わりません。'+notice))return
 if(cmd==='resetWins'&&!confirm('全等級の当選済み個数を0にしますか？\n残り在庫、抽選履歴、抽選回数は変わりません。'))return
 if(batch&&!confirm('個数制限のある全景品を、それぞれの初期数まで補充しますか？\n無制限の景品、当選数、履歴は変わりません。'+notice))return
 lastOperation=operation;lastAt=performance.now()
 task(async()=>{
  if(staged){
   const message=applyStockAction(ev,cmd,id,+amount)
   dirty=true
   refreshStock()
   stockNotice(message+'（設定を保存で確定）')
   return
  }
  const message=await changeStock(ev.id,cmd,id,+amount,draft.rev)
  const saved=savedEvent()
  if(cmd==='resetWins')ev.winBaseline=copy(saved.winBaseline)
  else{
   if(batch){
    for(const item of ev.c.prizes)if(item.limited)ev.inventory[item.id]=saved.inventory[item.id]
   }else ev.inventory[id]=saved.inventory[id]
   if(saved.undo)ev.undo=copy(saved.undo)
   else delete ev.undo
  }
  draft.rev=state.rev
  refreshStock()
  stockNotice(message)
  if(cmd!=='resetWins'&&state.active===ev.id)render(game,config,pictures)
 })
}
async function switchEvent(id){
 if(!assets[id])assets[id]=await readStore('media',id)||{}
 draft.active=id;ev=active(draft);edit=assets[id];dirty=true;showTab(1)
}
panel.onchange=e=>{
 if(e.target.id==='ballColor')return editBallColor(e.target)
 const el=e.target,k=el.dataset.upload,file=el.files?.[0]
 if(el.id==='fpsSwitch'){fpsMonitor.enabled=el.checked;return}
 if(el.id==='seasonAuto')return applySeason(ev.c.designTheme||'standard',el.checked)
 if(el.id==='eventChoice')return task(()=>switchEvent(el.value))
 if(el.dataset.field?.endsWith('.enabled')){
  // Both miss switches control the same row. Keep the visible sort slots in sync.
  refresh()
 }
 if(!k||!file)return
 task(async()=>{
  if(k==='restore'){
   const data=JSON.parse(await file.text())
   await restore(data)
   refresh()
   return
  }
  const url=URL.createObjectURL(file),img=new Image()
  try{
   img.src=url;await img.decode()
   const canvas=document.createElement('canvas'),scale=Math.min(1,2560/Math.max(img.naturalWidth,img.naturalHeight))
   canvas.width=Math.max(1,img.naturalWidth*scale);canvas.height=Math.max(1,img.naturalHeight*scale)
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
   edit[k]=canvas.toDataURL(k==='cover'?'image/jpeg':'image/png',.9)
   if(k==='background')ev.c.background=copy(defaults.background)
   if(k==='cover'){ev.c.cover={x:50,y:50,z:100};ev.c.showCover=true}
  }finally{URL.revokeObjectURL(url)}
  dirty=true;refresh()
 })
 el.value=''
}
let candidateTheme=null
function previewSeason(id){
 candidateTheme=id
 const demo=$('#demo')
 $('#applySeason').hidden=false
 $('#applySeason').textContent='このテーマを使う'
 $('#endPreview').textContent='戻る'
 demo.showModal()
 render($('#demo .stage'),{...merged(draft),designTheme:id,autoSeason:false},edit)
}
function applySeason(id,auto){
 if(loading||!owns(themes,id))return
 const choice={designTheme:id,autoSeason:auto}
 const immediate=savedEvent()&&!restoringSettings
 task(async()=>{
  try{
   if(immediate){
    await write(s=>{
     checkRevision(s)
     if(draft.rev!==s.rev)throw Error('別の画面で変更されています。設定を開き直してください。')
     Object.assign(s.events.find(e=>e.id===ev.id).c,choice)
     return s
    })
    draft.rev=state.rev
   }else dirty=true
   Object.assign(ev.c,choice)
   if(immediate&&ev.id===state.active)render(game,config,pictures)
   if($('#demo').open)$('#demo').close()
   refresh()
   stockNotice(immediate?'デザインテーマを保存しました':'イベントの保存時に反映します')
  }catch(error){
   if($('#seasonAuto'))$('#seasonAuto').checked=ev.c.autoSeason===true
   throw error
  }
 })
}
$('#applySeason').onclick=()=>applySeason(candidateTheme,false)
$('#demo').addEventListener('close',()=>{
 candidateTheme=null;$('#applySeason').hidden=true;$('#endPreview').textContent='プレビューを閉じる'
 $('#demo .stage').replaceChildren()
})
$('#preview').onclick=()=>{
 if(!valid())return
 $('#demo').showModal();render($('#demo .stage'),merged(draft),edit)
}
$('#demo').addEventListener('close',()=>{if(!locked)touchAdmin()})
$('#resetWins').onclick=$('#restock').onclick=panel.onclick=$("#stockMessage").onclick=e=>{
 const cell=e.target.closest('.stockCell')
 if(cell&&!loading)return openStockPanel(cell)
 const step=e.target.closest('[data-step-stock]')
 if(step&&!loading){
  const line=step.closest('.prizeEdit'),kind=step.closest('.quantityPanel').dataset.kind
  const p=ev.c.prizes.find(row=>row.id===line.dataset.pid)
  return setQuantity(line,kind,(kind==='initial'?p.initial:remaining(ev,p))+Number(step.dataset.stepStock))
 }
 const button=e.target.closest('[data-action]')
 if(!button||loading)return
 const [cmd,arg,numText]=button.dataset.action.split(':'),i=Number(arg),c=ev.c,ps=c.prizes
 if(cmd==='finish'||cmd==='ballGrade'||cmd==='swatch')return ballChoice(cmd,arg)
 if(cmd==='odds')return openOdds(button,arg)
 if(cmd==='model'&&owns(models,arg)){
  if(c.model===arg)return
  c.model=arg;dirty=true
  $('#modelPicker summary b').textContent=models[arg]
  for(const tile of button.parentElement.children)tile.setAttribute('aria-pressed',String(tile===button))
  probability();return
 }
 if(cmd==='theme')return previewSeason(arg)
 if(cmd==='resetTheme')return applySeason('standard',false)
 if(['supply','custom','undoStock','resetStock','resetAllStock','resetWins'].includes(cmd))return supplyAction(cmd,arg,numText,button)
 if(cmd==='closeStock')return closeStockPanel(true)
 if(cmd==='previewStock')return $('#preview').click()
 if(cmd==='editPrize'){
  const line=panel.querySelector('[data-pid="'+arg+'"]')
  if(line){
   const open=line.querySelector('.fields').hidden
   expandGrade(line,open)
   if(open)line.scrollIntoView({block:'start'})
  }
  return
 }
 if(cmd==='viewHistory'){
  const history=$('#historyPanel')
  history.hidden=!history.hidden
  button.textContent=history.hidden?'抽選履歴を確認':'履歴を閉じる'
  if(!history.hidden){history.innerHTML=statsPage();loadStats()}
  else{history.replaceChildren();filtered=[]}
  return
 }
 if(cmd==='resetHistory'){
  if(!confirm('このイベントの抽選履歴と累計当選個数を消去しますか？\n在庫は変わりません。「設定を保存」で確定します。'))return
  resets[ev.id]=true;delete restored[ev.id]
  ev.total=0;ev.counts={};delete ev.winBaseline
 }
 if(cmd==='defaultCover'){c.defaultCover=true;c.showCover=true}
 if(cmd==='full')return toggleFullScreen()
 if(cmd==='test'){
  if(loading||busy)return
  const error=checkConfig(c)
  if(error)return alert(error)
  savedMedia=pictures;pictures=edit;config={...merged(draft),test:true};muted=!config.sound
  audition=true;admin.close();render(game,config,pictures);draw(0,ps[i]);return
 }
 if(cmd==='backup'||cmd==='history')return task(()=>backup(cmd))
 if(cmd==='csv')return csv()
 if(cmd==='more')return moreRows()
 if(cmd==='add'||cmd==='duplicate'){
  const e=fresh(cmd==='add'?upgrade():copy(c))
  e.c.title=cmd==='add'?'新しいイベント':(c.title.slice(0,27)+'（複製）')
  prepareInventory(e);draft.events.push(e);assets[e.id]=cmd==='add'?{}:{...edit}
  return task(()=>switchEvent(e.id))
 }
 if(cmd==='clear'){
  if(!edit[arg])return
  const name=({cover:'カバー画像',logo:'店舗ロゴ',background:'背景画像'})[arg]||'景品画像'
  if(!confirm(name+'を削除しますか？'+(arg==='cover'?'テーマの標準デザインに戻ります。':'')+'「設定を保存」で端末から削除します。'))return
  delete edit[arg]
  if(arg==='cover'){c.defaultCover=true;c.showCover=true;c.cover=copy(defaults.cover)}
  if(arg==='background')c.background=copy(defaults.background)
  dirty=true;refresh();stockNotice('画像の削除は「設定を保存」で確定します')
  return
 }
 if(cmd==='newPrize'){
  const p={...newPrize(),ballFinish:'normal',limited:false,initial:0}
  const level=oddsLevel(c)
  ps.push(p);resizeOdds(c,level);dirty=true;refresh(p.id)
  panel.querySelector('[data-pid="'+p.id+'"]').scrollIntoView({block:'start'});return
 }
 if(cmd==='up'||cmd==='down')return stepGrade(button.closest('.prizeEdit'),cmd==='up'?-1:1)
 if(cmd==='delete'){
  if(ps[i].enabled&&ps.filter(p=>!p.miss&&p.enabled).length===1)return alert('有効な景品を1つ以上残してください。')
  if(!confirm(ps[i].name+' を削除しますか？ 保存するとこの景品の在庫と画像も削除されます。過去の履歴は残ります。'))return
  const level=oddsLevel(c)
  delete edit[ps[i].id];ps.splice(i,1);resizeOdds(c,level)
 }
 dirty=true;refresh()
}
let resets={},restored={}
$('#save').onclick=()=>{
 if(loading||gradeDrag||!valid())return
 if(Object.keys(resets).length&&!confirm('指定したイベントの履歴と累計当選個数を消去して保存します。元に戻せません。よろしいですか？'))return
 task(async()=>{
  await write((s,rows,media)=>{
   checkRevision(s)
   if(draft.rev!==s.rev)throw Error("抽選履歴が変更されました。もう一度設定を開いてください。")
   for(const e of draft.events){
    prepareInventory(e)
    if(assets[e.id]){
     // Replace the event record instead of merging old image keys back in.
     if(Object.keys(assets[e.id]).length)media.put(assets[e.id],e.id)
     else media.delete(e.id)
    }
    if(resets[e.id]||restored[e.id]){
     rows.delete(rangeFor(e.id));e.seq=0
     for(const r of restored[e.id]||[])rows.put(r,[e.id,++e.seq])
    }
   }
   return draft
  })
  stopSound();clips.clear();dirty=false;locked=false
  pictures=edit;muted=!config.sound;admin.close();apply()
 })
}
let statusCheck=0
async function offlineStatus(){
 const el=$('#offline'),id=++statusCheck
 if(!el)return
 el.textContent='オフライン利用を確認中…'
 try{
  const reg=await navigator.serviceWorker.getRegistration()
  if(!reg)throw Error()
  if(reg.waiting||reg.installing||!reg.active){
   el.textContent='更新中です。完了までオンラインでお待ちください。'
   setTimeout(()=>{
    if(id===statusCheck&&el.isConnected)el.textContent='更新待ちです。操作を終えたら、アプリを一度閉じて再度開いてください。'
   },9000)
   return
  }
  const channel=new MessageChannel()
  const ready=await new Promise(resolve=>{
   const timeout=setTimeout(()=>resolve(false),1800)
   channel.port1.onmessage=e=>{clearTimeout(timeout);resolve(e.data===document.querySelector('meta[name=app-version]').content)}
   reg.active?.postMessage('garapon:ready',[channel.port2])
  })
  channel.port1.close()
  if(id!==statusCheck)return
  el.textContent=ready?'オフライン利用の準備完了':'準備中です。オンラインで再度ご確認ください。'
 }catch{el.textContent='オフライン登録にはHTTPSでのアクセスが必要です。'}
}
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 const sw=navigator.serviceWorker,release=document.querySelector('meta[name="app-version"]').content
 let checking=false,pendingRelease='',timer,lastInteraction=0
 const noteInteraction=()=>{lastInteraction=Date.now()}
 for(const name of ['pointerdown','pointerup','keydown'])addEventListener(name,noteInteraction,true)
 function applyUpdate(){
  clearTimeout(timer)
  if(!pendingRelease||document.hidden)return
  if(busy||loading||admin.open||!pinDialog.hidden||!result.hidden||$('#demo').open||
    crank.release||crank.progress>0||Date.now()-lastInteraction<1500){
   timer=setTimeout(applyUpdate,1000)
   return
  }
  // A versioned navigation uses the newly installed release even offline.
  const url=new URL(location.href)
  url.searchParams.set('v',pendingRelease)
  pendingRelease=''
  location.replace(url.href)
 }
 function askVersion(){sw.controller?.postMessage('garapon:version')}
 sw.addEventListener('message',e=>{
  if(e.source!==sw.controller||e.data?.type!=='garapon:version')return
  if(e.data.release.localeCompare(release,'en',{numeric:true})>0){
   pendingRelease=e.data.release
   applyUpdate()
  }
 })
 sw.addEventListener('controllerchange',()=>{
  askVersion()
  if(admin.open&&tab===2)offlineStatus()
 })
 function activate(reg){
  // A navigation can interrupt the original installer's activation request.
  // Only installed workers have successfully precached the full release.
  reg.waiting?.postMessage('garapon:activate')
  const worker=reg.installing
  if(!worker)return
  const handle=()=>{
   if(worker.state==='installed')worker.postMessage('garapon:activate')
   if(worker.state!=='installing')worker.removeEventListener('statechange',handle)
  }
  worker.addEventListener('statechange',handle)
  handle()
 }
 async function checkUpdate(){
  if(checking||document.hidden)return
  checking=true
  try{
   const reg=await sw.register('./sw.js',{updateViaCache:'none'})
   if(reg.active&&!reg.installing&&!reg.waiting&&navigator.onLine)await reg.update()
   activate(reg)
   // Don't wake an outgoing worker while its replacement is being installed.
   if(!reg.installing&&!reg.waiting)askVersion()
  }catch{}finally{checking=false}
 }
 addEventListener('online',checkUpdate)
 addEventListener('pageshow',e=>{if(e.persisted)checkUpdate()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkUpdate();applyUpdate()}})
 setInterval(checkUpdate,600000)
 checkUpdate()
}
boot()
