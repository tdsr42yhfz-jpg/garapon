'use strict'
const admin=$('#admin'),panel=$('#panel'),gear=$('#gear'),pinDialog=$('#pin')
let draft,ev,assets,edit,tab=0,timer,dirty=false,loading=false,lockAt,lockTimer,savedMedia,logRows=[],reviewFrame
const E=escapeText
const tabs=[
 ['一般設定','#788798','M4 7h16M4 17h16M9 4v6M15 14v6'],
 ['イベント設定','#ef5251','M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 14h6'],
 ['デザイン設定','#9272dc','M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1'],
 ['ガラポン設定','#d89322','M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 12l6-4M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0'],
 ['景品・当選確率設定','#ee6456','M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C2 8 6-3 12 8C18-3 22 8 12 8'],
 ['抽選演出設定','#427dea','M12 2l2.8 7L22 12l-7.2 3L12 22l-3-7-7-3 7-3z'],
 ['サウンド設定','#e64d86','M4 9h4l5-5v16l-5-5H4zM16 9q4 3 0 6M19 6q6 6 0 12'],
 ['抽選履歴・統計','#20a379','M4 19V9h3v10zm7 0V4h3v15zm7 0v-7h3v7z'],
 ['管理者設定','#5569bd','M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3'],
 ['データ管理','#2996c2','M4 6q8-7 16 0v12q-8 7-16 0zM4 6q8 7 16 0M4 12q8 7 16 0'],
 ['アプリ情報','#768692','M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 11v6M12 7v.5']
]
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
 const [obj,k]=source(path),val=obj[k],attr=' aria-label="'+label+'" data-field="'+path+'"'
 let html
 if(typeof type==='object'){
  html='<select'+attr+'>'+Object.entries(type).map(([v,t])=>'<option value="'+E(v)+'" '+(val==v?'selected':'')+'>'+E(t)+'</option>').join('')+'</select>'
 }else if(type==='textarea')html='<textarea rows="3" maxlength="600"'+attr+'>'+E(val)+'</textarea>'
 else if(type==='checkbox')html='<input type="checkbox" role="switch" '+attr+(val?' checked':'')+'>'
 else html=(type==='range'?'<output>'+val+'</output>':'')+'<input type="'+type+'" '+attr+' value="'+E(val)+'" '+opts+'>'
 return '<label class="row '+(type==='textarea'?'stack':'')+'"><span>'+label+'</span>'+html+'</label>'
}
const toggle=(k,l)=>field(k,l,'checkbox'),txt=(k,l,n=32)=>field(k,l,'text','maxlength="'+n+'"')
const slider=(k,l,min,max)=>field(k,l,'range','min="'+min+'" max="'+max+'"')
const num=(k,l,max,min=0,step=1)=>field(k,l,'number','min="'+min+'" max="'+max+'" step="'+step+'" inputmode="'+(step===1?'numeric':'decimal')+'"')
const backChoice=()=>field('back','ホームに戻る方法',{tap:'タップで戻る',auto:'自動で戻る'})
function upload(k,label,accept='image/*'){
 return '<label class="upload">'+E(label)+'<input type="file" accept="'+accept+'" data-upload="'+k+'"></label>'
}
function mediaRow(k,label){
 return '<div class="row">'+(edit[k]?'<img src="'+edit[k]+'" alt="">':'')+'<span>'+label+'</span>'+upload(k,edit[k]?'変更':'選択')+(edit[k]?action('clear:'+k,'削除','red'):'')+'</div>'
}
function generalPage(){
 return block('画面',action('full','全画面表示を切り替える')+(navigator.wakeLock?toggle('general.awake','スリープを防止')+note(wake&&!wake.released?'スリープ防止中':'保存後、画面表示中に端末へスリープ防止を要求します。'):note('この環境ではスリープ防止に対応していません。'))+
 field('general.mode','設定画面の外観',{system:'システム',light:'ライト',dark:'ダーク'})+slider('general.text','文字サイズ（%）',80,125))+
 block('操作',toggle('general.animate','アニメーション')+toggle('general.transition','画面切り替えアニメーション')+backChoice()+toggle('general.guide','操作ガイド')+toggle('general.confirmations','確認メッセージ'),'削除・初期化および未保存の警告は常に表示します。')
}
function eventsPage(){
 return block('登録イベント','<label class="row"><span>イベント</span><select id="eventChoice">'+draft.events.map((e,i)=>'<option value="'+e.id+'" '+(ev===e?'selected':'')+'>'+E(e.c.title)+'（'+(i+1)+'）</option>').join('')+'</select></label>'+action('add','＋ 新しいイベント')+action('duplicate','このイベントを複製'),'保存すると選択中のイベントに切り替わります。履歴と当選本数はイベントごとに管理します。')+
 block('基本情報',txt('title','イベント名')+txt('subtitle','サブタイトル',48)+txt('host','主催者・店舗名')+toggle('store','店舗名・ロゴを表示')+mediaRow('logo','店舗ロゴ')+txt('label','抽選ボタン',12))+
 block('開催期間',field('start','開始日','date')+field('end','終了日','date'),'端末の日付を使用します。空欄にすると日付を制限しません。')+
 block('ご案内',field('notice','注意事項','textarea'),'入力すると抽選画面に「注意事項」ボタンが表示されます。')
}
function imagePage(k,label){
 const cover=k==='cover'
 return block(label,(cover?toggle('showCover','カバーを表示'):'')+mediaRow(k,'画像')+
 (cover&&!edit.cover?action('defaultCover',ev.c.defaultCover?'初期画像を外す':'初期画像を使う'):'')+
 slider(k+'.z','倍率（%）',100,500)+slider(k+'.x','左右の位置',0,100)+slider(k+'.y','上下の位置',0,100)+
 (cover?slider('height','表示高さ（%）',15,80)+slider('radius','角丸',0,60):''),'元の縦横比を保ち、枠の外側を切り取ります。')
}
function designPage(){
 return '<div id="live"><div class="stage"></div><small>プレビュー</small></div>'+
 block('タイトル',toggle('showTitle','題名を表示')+slider('size','文字サイズ（%）',40,180)+field('titleColor','文字色','color')+field('weight','太さ',{'400':'標準','600':'中太','800':'太字'}))+
 imagePage('cover','カバー画像')+imagePage('background','背景画像')+
 block('配色とボタン',field('bg','背景色','color')+field('fg','文字色','color')+field('theme','テーマカラー','color')+field('btn','ボタンの色','color')+field('shape','ボタンの形',{pill:'カプセル',round:'角丸',square:'四角'})+toggle('list','景品一覧を表示'))+action('resetDesign','初期デザインに戻す','red')
}
function live(){
 cancelAnimationFrame(reviewFrame)
 reviewFrame=requestAnimationFrame(()=>{
  const frame=$('#live')
  if(!frame)return
  const node=frame.querySelector('.stage')
  const zoom=Math.min(frame.clientWidth/innerWidth,frame.clientHeight/innerHeight)
  render(node,merged(draft),edit)
  Object.assign(node.style,{width:innerWidth+'px',height:innerHeight+'px',transform:'scale('+zoom+')',left:(frame.clientWidth-innerWidth*zoom)/2+'px'})
  fit(node)
 })
}
function machinesPage(){
 return '<div id="machines">'+Object.entries(models).map(([model,label])=>'<button data-action="model:'+model+'" class="model '+(model===ev.c.model?'selected':'')+'">'+machine({...ev.c,model})+'<b>'+label+'</b></button>').join('')+'</div>'+
 block('配置',slider('scale','本体サイズ（%）',65,115)+slider('dx','左右の位置',-10,10)+slider('dy','上下の位置',-12,12)+(['clear','future'].includes(ev.c.model)?field('metal','本体カラー','color'):'')+toggle('handle','ハンドルを表示'))+
 block('回転',slider('speed','回転速度（%）',50,200)+field('direction','方向',{cw:'時計回り',ccw:'反時計回り'})+num('duration','回転時間（秒）',15,1,.1))+
 block('抽選方法',toggle('tap','ボタンをタップ')+toggle('drag','ハンドルを回す'),'いずれかの操作を有効にしてください。')
}
function prizePage(){
 const c=ev.c,fixed=c.method==='fixed'
 return block('抽選方式',field('method','方式',{chance:'確率方式',fixed:'本数固定方式'})+num('max','抽選回数の上限',9999999),'抽選回数の上限は 0 で無制限です。'+(fixed?'各等級の残数に比例して抽選します。':'等級の上限は 0 で無制限です。'))+
 '<div id="prob"></div>'+c.prizes.map((p,i)=>{
 const k='prizes.'+i+'.'
 return '<details class="prizeEdit" data-pid="'+p.id+'"><summary><i style="background:'+p.color+'"></i><b>'+E(p.name)+'</b><span>'+(!p.enabled?'無効':fixed?p.stock+' 本':p.rate+'%')+'</span></summary>'+
 toggle(k+'enabled',p.miss?'ハズレを有効にする':'有効')+txt(k+'name','等級名',8)+(p.miss?'':num(k+'balls','獲得球数',9999,0)+txt(k+'item','景品名',24)+mediaRow(p.id,'景品画像'))+field(k+'color','玉の色','color')+
 (fixed?num(k+'stock','固定本数',9999999):num(k+'rate','当選確率（%）',100,0,.01)+num(k+'limit','当選上限本数',9999999))+
 '<div class="row">'+(i?action('up:'+i,'↑ 上へ'):'')+(i<c.prizes.length-1?action('down:'+i,'↓ 下へ'):'')+(p.miss?'':action('delete:'+i,'削除','red'))+'</div></details>'
 }).join('')+action('newPrize','＋ 等級を追加')+note('有効な景品の先頭が1等専用演出の対象です。並べ替えても本数は維持されます。')
}
const totalRate=c=>c.prizes.reduce((sum,p)=>sum+(p.enabled?Math.round(p.rate*100):0),0)
const validRate=n=>Number.isFinite(n)&&n>=0&&n<=100&&Math.abs(n*100-Math.round(n*100))<1e-7
function probability(){
 const c=ev.c,{list,mean,total}=distribution(ev),fixed=c.method==='fixed',sum=totalRate(c)
 const warn=!fixed&&(sum!==10000||c.prizes.some(p=>!validRate(p.rate)))
 $('#prob').innerHTML='<div class="summary '+(warn?'red':'')+'">'+(fixed?'残り '+total+' 本':'確率合計 '+(sum/100).toFixed(2)+'%')+'　期待値 '+mean.toFixed(2)+' 球 / 回</div>'+
 (warn?'<p class="red">小数第2位までで合計を100%にしてください。</p>':'')+'<div class="rates">'+list.filter(p=>p.enabled).map(p=>'<div><b>'+E(p.name)+'</b> 残 '+(p.left===Infinity?'∞':p.left)+' 本 · '+(p.chance*100).toFixed(2)+'%</div>').join('')+'</div>'
 $('#save').disabled=warn
}
function effectsPage(){
 return block('動き',num('duration','回転時間（秒）',15,1,.1)+slider('drop','玉の落下速度（%）',50,200)+toggle('confetti','紙吹雪')+toggle('glow','光の演出')+toggle('special','1等専用の特別演出'))+
 block('結果表示',field('layout','表示方法',{full:'全面表示',card:'カード表示'})+slider('resultSize','当選文字サイズ（%）',65,145)+field('resultBg','背景色','color')+txt('message','当選メッセージ',32)+num('delay','待機時間（秒）',120)+backChoice())
}
function soundPage(){
 return block('サウンド',toggle('sound','すべてのサウンド')+slider('volume','音量',0,100)+toggle('spinSound','抽選音')+toggle('winSound','当選音')+toggle('clickSound','ボタン操作音'))+
 block('試聴・音源変更',Object.entries(sounds).map(([k,name])=>'<div class="row"><span>'+name+(edit['snd'+k]?'<br><small>変更済み</small>':'')+'</span>'+action('play:'+k,'▶ 試聴')+upload('snd'+k,'変更','audio/*')+(edit['snd'+k]?action('clear:snd'+k,'戻す'):'')+'</div>').join('')+action('silence','■ 停止'),'試聴はオン／オフに関係なく設定音量で再生します。端末で再生可能な短い音源をお使いください。')
}
function securityPage(){
 return block('管理者',field('general.pin','PIN（数字4〜12桁）','password','autocomplete="new-password" maxlength="12" inputmode="numeric"')+num('general.lock','自動ロック（分）',120,1)+toggle('general.icon','設定アイコンを表示'),'非表示でも右上の同じ位置を3秒長押しすると開けます。ロック時は下書きを保持し、再認証を求めます。')+
 block('運営',toggle('paused','抽選を一時停止')+toggle('ended','イベント終了')+toggle('general.test','テストモード'),'テストモードは全イベント共通です。本番の履歴や残数は変わりません。')+
 block('演出テスト',ev.c.prizes.map((p,i)=>action('test:'+i,p.name+' を試す')).join(''),'編集中の演出を確認した後、設定画面に戻ります。')
}
function dataPage(){
 return block('バックアップ',action('backup','設定と素材を保存')+action('history','履歴と当選本数を保存')+upload('restore','バックアップから復元','.json,application/json'),'全イベントが対象です。設定にはPINを含めません。別端末へは設定、履歴の順で復元してください。')+
 block('選択中のイベント',action('resetHistory','抽選履歴のみ消去','red')+action('resetCount','当選本数のみリセット','red')+action('resetDesign','デザインのみ初期化','red'),'履歴の消去では抽選上限や残数は変わりません。当選本数のリセットは抽選上限のカウントも戻します。')+
 block('すべてのイベント',action('resetAll','すべての設定を初期化','red'),'PINも1234に戻ります。記録済みの履歴と当選本数は残ります。')
}
function infoPage(){
 return '<div class="product"><img src="icon-192.png"><b>ゴルフ ガラポン抽選会</b>バージョン 2.0.2</div>'+
 block('オフライン','<div id="offline">確認中…</div>')+
 block('使い方',note('ボタンをタップするか、ハンドルを回して抽選します。右上の歯車をタップしてPINを入力します。非表示時は右上を3秒長押ししてください。設定を保存する前にプレビューで確認できます。'))+
 block('よくある質問',note('全画面にならない場合は？　Safariの共有メニューからホーム画面に追加し、アイコンから開きます。')+note('端末を変える場合は？　データ管理で設定と履歴の両方を保存してください。データは端末・公開先ごとに保存されます。')+note('再読み込みすると？　本番結果は確定済みの内容が表示されます。'))+
 block('更新履歴',note('2.0.2　PIN専用ページと数字キーを追加。')+note('2.0.1　歯車のタップと長押しの両方でPIN入力画面を開けます。')+note('2.0.0　イベント切替、6種類の抽選機、固定本数、音源変更、統計、結果の復帰を追加。')+note('1.0.0　木製ガラポン、景品設定、オフライン機能を提供。'))+
 block('素材・ライセンス',note('初期のコース写真はAI生成画像です。抽選機・アイコン・木目・効果音は本アプリ用のオリジナル制作物です。組み込み素材はアプリの一部として利用できます。追加素材には権利者の利用条件が適用されます。'))
}
function checkConfig(c){
 const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
 const str=(s,n)=>typeof s==='string'&&s.length<=n
 const color=s=>typeof s==='string'&&/^#[\da-f]{6}$/i.test(s)
 if(!Object.entries(defaults).every(([k,v])=>typeof c[k]===typeof v))return '設定が不足しています。'
 if(!str(c.title,32)||!c.title.trim()||!str(c.subtitle,48)||!str(c.label,12)||!c.label.trim()||!str(c.host,32)||!str(c.message,32)||!str(c.notice,600))return 'イベント名・抽選ボタンなどの文字を確認してください。'
 if([c.start,c.end].some(s=>s&&!/^\d{4}-\d\d-\d\d$/.test(s))||c.start&&c.end&&c.start>c.end)return '開催期間を確認してください。'
 if(![c.theme,c.titleColor,c.bg,c.btn,c.fg,c.metal,c.resultBg].every(color)||![c.cover,c.background].every(a=>a&&int(a.z,100,500)&&int(a.x,0,100)&&int(a.y,0,100)))return '画像・色の設定を確認してください。'
 for(const [k,a,b] of [['volume',0,100],['size',40,180],['radius',0,60],['height',15,80],['scale',65,115],['dx',-10,10],['dy',-12,12],['speed',50,200],['max',0,9999999],['drop',50,200],['resultSize',65,145],['delay',0,120]])if(!int(c[k],a,b))return '数値の範囲を確認してください。'
 if(!owns(models,c.model)||!['800','600','400'].includes(c.weight)||!['pill','round','square'].includes(c.shape)||!['cw','ccw'].includes(c.direction)||!['full','card'].includes(c.layout)||!['tap','auto'].includes(c.back)||!['chance','fixed'].includes(c.method))return '選択項目を確認してください。'
 if(!c.tap&&!(c.handle&&c.drag))return '抽選ボタン、またはハンドルの表示と操作を有効にしてください。'
 if(!Number.isFinite(c.duration)||c.duration<1||c.duration>15)return '回転時間は1〜15秒です。'
 if(!Array.isArray(c.prizes)||new Set(c.prizes.map(p=>p.id)).size!==c.prizes.length||c.prizes.filter(p=>p.miss).length!==1||!c.prizes.some(p=>!p.miss&&p.enabled))return 'ハズレ以外の景品を有効にしてください。'
 for(const p of c.prizes){
  if(!safeId(p.id)||!str(p.name,8)||!p.name.trim()||!str(p.item,24)||!color(p.color)||typeof p.enabled!=='boolean'||typeof p.miss!=='boolean'||(p.miss&&p.balls!==0)||!int(p.balls,0,9999)||!int(p.limit,0,9999999)||!int(p.stock,0,9999999)||!validRate(p.rate))return '景品の名前・本数・確率（小数第2位まで）を確認してください。'
 }
 if(c.method==='chance'&&totalRate(c)!==10000)return '有効な景品の確率合計を100%にしてください。'
 if(c.method==='fixed'&&!c.prizes.some(p=>p.enabled&&p.stock>0&&!p.miss))return '景品の固定本数を指定してください。'
}
function safeId(id){return typeof id==='string'&&/^(?:old\d+|[a-z0-9]{10,30})$/.test(id)&&!owns(Object.prototype,id)}
function validate(s=draft){
 const g=s.general
 if(!g||Object.keys(g).some(k=>!owns(general,k))||!/^\d{4,12}$/.test(g.pin)||typeof g.pin!=='string'||!Number.isInteger(g.lock)||g.lock<1||g.lock>120||!Number.isInteger(g.text)||g.text<80||g.text>125||!['dark','light','system'].includes(g.mode)||!Object.keys(general).every(k=>typeof g[k]===typeof general[k]))return 'PIN・自動ロック時間・一般設定を確認してください。'
 if(!Array.isArray(s.events)||!active(s)||new Set(s.events.map(e=>e.id)).size!==s.events.length)return 'イベントが不正です。'
 for(const e of s.events){
  if(!safeId(e.id))return 'イベントが不正です。'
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
  $('#demo').close();admin.close();locked=true;stopSound();showPin()
 }
}
document.addEventListener('visibilitychange',checkLock)
for(const kind of ['pointerdown','keydown','input','scroll'])admin.addEventListener(kind,touchAdmin,true)
// The PIN page does not rely on native dialog support or a software keyboard.
let directLogin=location.pathname.endsWith('/settings.html')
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
 locked=false;hidePin()
}
$('#pinCancel').onclick=cancelPin
function showPin(){
 if(admin.open||!result.hidden||!config)return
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
for(const sheet of [admin,$('#demo')]){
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
 if(config?.icon&&!busy)showPin()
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
  dirty=false;resets={};restored={};admin.classList.remove('detail')
  admin.showModal();showTab(0,false);touchAdmin()
 }finally{busy=false}
}
function discard(){
 if(loading||dirty&&!confirm('未保存の変更を破棄しますか？'))return
 stopSound();admin.close();dirty=false;document.documentElement.dataset.mode=config.mode
 document.documentElement.style.setProperty('--ui',config.text/100)
}
$('#cancel').onclick=discard
admin.oncancel=e=>{e.preventDefault();discard()}
$('#back').onclick=()=>admin.classList.remove('detail')
function showTab(i,detail=true){
 tab=i;stopSound()
 if(detail)admin.classList.add('detail')
 $('#bar h2').textContent=tabs[i][0]
 $('nav').innerHTML='<div class="navTitle">設定</div>'+tabs.map(([name,col,d],j)=>'<button data-tab="'+j+'" class="'+(j===i?'active':'')+'"><svg style="background:'+col+'" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'+name+'<span>›</span></button>').join('')
 $('#save').disabled=false
 panel.innerHTML=[generalPage,eventsPage,designPage,machinesPage,prizePage,effectsPage,soundPage,statsPage,securityPage,dataPage,infoPage][i]()
 panel.scrollTop=0
 if(config.transition&&config.animate&&detail&&panel.animate)panel.animate([{opacity:.35,transform:'translateX(6px)'},{opacity:1,transform:'none'}],{duration:145})
 if(i===2)live()
 if(i===3)panel.querySelectorAll('.model').forEach(b=>rotate(b,0))
 if(i===4)probability()
 if(i===7)loadStats()
 if(i===10)offlineStatus()
}
function refresh(openId){
 const y=panel.scrollTop,opened=[...panel.querySelectorAll('details[open]')].map(n=>n.dataset.pid)
 showTab(tab)
 panel.querySelectorAll('details').forEach(n=>n.open=n.dataset.pid===openId||opened.includes(n.dataset.pid))
 panel.scrollTop=y
}
$('nav').onclick=e=>{
 const b=e.target.closest('button')
 if(b&&!loading)showTab(+b.dataset.tab)
}
function setBusy(value){
 loading=value
 admin.classList.toggle('saving',value)
 $('#save').disabled=value
 if(!value&&tab===4)probability()
}
async function task(fn){
 if(loading)return
 setBusy(true)
 try{await fn()}catch(e){alert(e.message||'処理できませんでした。')}finally{setBusy(false)}
}
panel.oninput=e=>{
 const el=e.target,k=el.dataset.field
 if(!k)return
 const [obj,prop]=source(k)
 obj[prop]=el.type==='checkbox'?el.checked:['number','range'].includes(el.type)?el.valueAsNumber:el.value
 if(el.type==='range')el.previousElementSibling.textContent=el.value
 dirty=true
 if(k==='general.mode')document.documentElement.dataset.mode=el.value
 if(k==='general.text')document.documentElement.style.setProperty('--ui',el.value/100)
 if(tab===2)live()
 if(tab===4)probability()
}
async function switchEvent(id){
 if(!assets[id])assets[id]=await readStore('media',id)||{}
 draft.active=id;ev=active(draft);edit=assets[id];dirty=true;showTab(1)
}
panel.onchange=e=>{
 const el=e.target,k=el.dataset.upload,file=el.files?.[0]
 if(el.id==='eventChoice')return task(()=>switchEvent(el.value))
 if(tab===4&&el.dataset.field){
  if(el.dataset.field==='method')refresh()
  else{
   const line=el.closest('details')
   if(line){
    const p=ev.c.prizes.find(p=>p.id===line.dataset.pid)
    line.querySelector('summary b').textContent=p.name
    line.querySelector('summary i').style.background=p.color
    line.querySelector('summary span').textContent=!p.enabled?'無効':ev.c.method==='fixed'?p.stock+' 本':p.rate+'%'
   }
  }
 }
 if(tab===3&&el.dataset.field==='metal')refresh()
 if(!k||!file)return
 task(async()=>{
  if(k==='restore')return restore(JSON.parse(await file.text()))
  if(k.startsWith('snd')){
   audioReady()
   const data=await new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)
   })
   await decode(data);edit[k]=data
  }else{
   const url=URL.createObjectURL(file),img=new Image()
   try{
    img.src=url;await img.decode()
    const canvas=document.createElement('canvas'),scale=Math.min(1,2560/Math.max(img.naturalWidth,img.naturalHeight))
    canvas.width=Math.max(1,img.naturalWidth*scale);canvas.height=Math.max(1,img.naturalHeight*scale)
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
    const bg=['cover','background'].includes(k)
    edit[k]=canvas.toDataURL(bg?'image/jpeg':'image/png',.9)
    if(bg)ev.c[k]={x:50,y:50,z:100}
    if(k==='cover')ev.c.showCover=true
   }finally{URL.revokeObjectURL(url)}
  }
  dirty=true;refresh()
 })
 el.value=''
}
$('#preview').onclick=()=>{
 if(!valid())return
 $('#demo').showModal();render($('#demo .stage'),merged(draft),edit)
}
$('#demo').addEventListener('close',()=>{if(!locked)touchAdmin()})
function resetStyle(){
 for(const k of designKeys)ev.c[k]=copy(defaults[k])
 delete edit.cover;delete edit.background
}
panel.onclick=e=>{
 if(e.target.closest('#live'))return $('#preview').click()
 const button=e.target.closest('[data-action]')
 if(!button||loading)return
 const [cmd,arg]=button.dataset.action.split(':'),i=Number(arg),c=ev.c,ps=c.prizes
 if(cmd==='full')return $('#full').click()
 if(cmd==='silence')return stopSound()
 if(cmd==='play'){audioReady();stopSound();return play(arg,arg==='spin'?3:0,c,edit,true)}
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
  draft.events.push(e);assets[e.id]=cmd==='add'?{}:{...edit}
  return task(()=>switchEvent(e.id))
 }
 if(cmd==='clear'){
  if(!confirm('この素材を削除しますか？'))return
  delete edit[arg];if(arg==='cover')c.defaultCover=false
 }
 if(cmd==='model')c.model=arg
 if(cmd==='defaultCover'){if(c.defaultCover&&!confirm('初期画像を外しますか？'))return;c.defaultCover=!c.defaultCover}
 if(cmd==='newPrize'){
  const p=newPrize();ps.push(p);dirty=true;refresh(p.id);panel.scrollTop=panel.scrollHeight;return
 }
 if(cmd==='up'||cmd==='down')ps.splice(i+(cmd==='up'?-1:1),0,ps.splice(i,1)[0])
 if(cmd==='delete'){
  if(!confirm(ps[i].name+' を削除しますか？ 過去の履歴は残ります。'))return
  delete edit[ps[i].id];ps.splice(i,1)
 }
 if(cmd.startsWith('reset')){
  if(!confirm(button.textContent+'を実行しますか？ 保存時に反映します。'))return
  if(cmd==='resetHistory'){resets[ev.id]=true;delete restored[ev.id]}
  if(cmd==='resetCount'){ev.counts={};ev.total=0}
  if(cmd==='resetDesign')resetStyle()
  if(cmd==='resetAll'){
   draft.general={...general}
   for(const e of draft.events){e.c=upgrade();assets[e.id]={}}
   edit=assets[ev.id]
  }
 }
 dirty=true;refresh()
}
let resets={},restored={}
$('#save').onclick=()=>{
 if(!valid())return
 if(draft.general.confirmations&&!confirm('設定を保存して抽選画面に戻りますか？'))return
 task(async()=>{
  await write((s,rows,media)=>{
   checkRevision(s)
   if(draft.rev!==s.rev)throw Error("抽選履歴が変更されました。もう一度設定を開いてください。")
   for(const e of draft.events){
    if(assets[e.id])media.put(assets[e.id],e.id)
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
async function offlineStatus(){
 const el=$('#offline')
 try{
  const reg=await navigator.serviceWorker.getRegistration()
  if(!reg)throw Error()
  const cache=await caches.open('garapon:'+reg.scope+':2.0.2')
  el.textContent=reg.active&&(await cache.keys()).length>=20?'オフライン利用の準備完了':'準備中です。オンラインで再度ご確認ください。'
 }catch{el.textContent='オフライン登録にはHTTPSでのアクセスが必要です。'}
}
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(console.error)
boot()
