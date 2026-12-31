// Equipment lives in the save. Smoke dissipates on a real-time clock and ends when the day changes.
const fieldKit=(()=>{
 const smokes=new WeakMap()
 const label=kind=>kind==='deep'?'Brood deep':'Honey super'
 function cargoLabel(){
  const f=G.carriedFrame
  return f?frameSize(f)+' '+frameMark(f):G.carriedBox?label(G.carriedBox)+' '+boxTag(G.boxTag):''
 }
 function smoke(h){
  if(G.smokerStored||!h.bees)return 0
  const until=performance.now()+30000
  smokes.set(h,{day:elapsedDays(),until});h.alarm=0
  return until
 }
 function calmUntil(h){
  const puff=smokes.get(h)
  return puff?.day===elapsedDays()&&puff.until>performance.now()?puff.until:0
 }
 const link=(key,symbol,caption,detail='')=>btn(key,icon(symbol)+'<span><b>'+caption+'</b><small>'+detail+'</small></span>','kitLink')
 const grid=items=>'<div class="kitGrid">'+items.join('')+'</div>'
 function home(){
  const pending=calls().length+G.hives.filter(h=>!h.call&&h.recheck&&h.bees).length
  const w=weather(G.day),id=walkMode.focused??0
  panel('Apiary', '<div class="kitSummary">'+icon(w.icon)+'<div><b>'+names[G.scene]+' · '+today()+'</b><small>'+w.temp+'°C · '+w.bloom+' · Visit '+G.day+' / 42</small></div></div>'+
   grid([link('apiary','apiary','Colonies',G.hives.length+' stands'),
    link('mail','mail','Field reports',pending?pending+' pending':'All caught up'),
    link('journal'+id,'journal','Journal','History and notes'),
    link('kit-shed','tools','Equipment shed',cargoLabel()?cargoLabel()+' in hand':walkMode.shedDistance()),
    link('harvest','harvest','Harvest',kg(G.harvest)+' collected'),
    link('timeline','sun','Season','Timeline and forecast')])+
   btn('run-truck',icon('truck')+'Pickup truck · '+walkMode.truckDistance(),'truckShortcut')+
   btn(G.day===42?'finale':'kit-confirm',G.day===42?'Season results':'Next visit · '+calendarDay(G.day+1)+' (+'+visitSpan()+')','gold')+
   '<div class="tabs">'+btn('kit-overview','Overview')+btn('close','Resume')+'</div>')
 }
 function speeds(){
  return '<div class="tabs">'+btn('kit-day','Advance one day')+btn('kit-advance','+'+visitSpan(),'gold',daysToVisit()===1)+'</div>'+
   btn('kit-skip','Next decision','soft',fieldHold())+
   '<small>'+(fieldHold()?'Resolve reports due now or pending mite checks before skipping.':'Stops for reports, deadlines, mite checks and losses.')+'</small>'
 }
 function next(){
  const urgent=calls()
  panel('Next visit',timeline()+'<p>Advance '+visitSpan()+' to '+calendarDay(G.day+1)+'. Your colonies will forage, raise brood and consume stores.</p>'+
   (urgent.length?'<div class="dangerNote">'+urgent.map(h=>'<div>'+h.name+' · '+concern[danger(h)]+' · '+dueText(h)+'</div>').join('')+'</div>'+btn('mail','Review field reports'):'')+
   speeds()+btn('close','Stay here'))
 }
 function arrived(change,advanced){
  const w=weather(G.day)
  panel(today()+' · +'+advanced+(advanced===1?' day':' days'),timeline()+'<p>'+w.desc+' · '+w.temp+'°C · '+w.bloom+'</p>'+
   '<div class="row"><b>Honey change</b><b>'+(change>0?'+':'')+kg(change)+'</b></div>'+
   G.hives.map(h=>{
    const stored=forageRun.receipts(h)
    return '<div class="row"><span><b>'+h.name+'</b><br><small>'+fmt(h.bees)+' bees · '+stageOf(h)+'</small>'+
     (stored?'<br><small>'+stored+'</small>':'')+'</span>'+
    (h.call?btn('case:'+h.id,'Report'):btn('journal'+h.id,'Journal'))+'</div>'}).join('')+speeds()+btn('close','Back to the field'))
 }
 function tools(id){
  const h=G.hives[id]
  if(!h)return
  toolHive=id
  const state=h.bees?(calmUntil(h)?'Calm':tone(h)>=1.45?'Defensive':tone(h)>=.7?'Alert':'Quiet'):'Empty'
  panel(h.name+' · Field kit','<div class="kitSummary"><img alt="" src="hive'+id%3+'.webp"><div><b>'+state+' · '+stageOf(h)+'</b><small>'+fmt(h.bees)+' workers · '+kg(total(h,'h'))+' honey</small></div></div>'+
   (h.call?btn('case:'+id,concern[danger(h)]+' · '+dueText(h),'gold'):'')+
   grid([link('inspect'+id,'apiary','Inspect','Open the hive'),link('tools'+id,'tools','Hive tools','Feed, boxes and care'),
    link('journal'+id,'journal','Journal',h.visited===G.day?'Inspected this visit':'Colony history'),
    link('family:'+id,'fly','Genetics','Queen and workers')])+
   (h.bees?'<div class="row"><span><b>Varroa</b><br><small>'+miteLabel(h)+'</small></span>'+btn('sample','Take sample','soft',!!h.treat)+'</div>':'')+
   (h.bees&&boxCount(h)<4?equipment(h):'')+
   btn('kit-shed','Equipment shed · '+walkMode.shedDistance())+btn('close','Resume','gold'))
 }
 function frameCard(f){
  const mark=frameMark(f)
  return '<div class="combCard"><i aria-hidden="true" class="miniComb '+frameDepth(f)+'" style="--drawn:'+Math.round((f.drawn??1)*100)+'%"><span>'+mark+'</span></i><span><b>'+frameSize(f)+' frame '+mark+'</b><small>'+drawnLabel(f)+' · Empty</small></span></div>'
 }
 function frameRack(){
  const rack=G.shedFrames||[]
  return '<h3>Spare frames</h3><p>Drawn comb gives bees empty cells right away. A deep fits a brood box. A shorter frame fits a honey super.</p>'+
   rack.map(f=>btn('kit-take:'+f.mark,frameCard(f)+'<b>Take</b>','rackPick')).join('')+
   '<div class="tabs">'+['deep','super'].map(k=>btn('kit-spare:'+k,(k==='deep'?'Deep':'Super')+' · 1 supply','soft',G.supplies<1)).join('')+'</div>'+
   '<small>New drawn frames cost one supply each. Return an unused purchase for a refund.</small>'
 }
 function destinations(){
  return G.hives.map(h=>{
   const i=spareSlot(h)
   const details=i>=0?boxName(h,Math.floor(i/10))+' · Slot '+(i%10+1):
    frameDepth(G.carriedFrame)==='super'&&boxCount(h)<3?'No honey super':
    !h.bees?'Colony lost':combRestricted(h)?'Check colony health':'No empty frame of this depth'
   return pickButton('kit-route:'+h.id,'Walk to '+h.name,i>=0?details:'Unavailable · '+details,'hive'+h.id%3,i<0)
  }).join('')
 }
 function smokerShelf(){
  const stored=G.smokerStored
  return '<div class="row smokerShelf"><img class="tiny" src="icon2.webp" alt=""><div><b>Smoker</b><br><small>'+(stored?'On the shelf':'In field kit')+'</small></div>'+
   (stored?btn('kit-collect','Take smoker','gold'):btn('kit-stow','Stow smoker'))+'</div>'
 }
 function boxRack(){
  if(!G.shedBoxes?.length)return ''
  return '<h3>Stored boxes</h3>'+G.shedBoxes.map(b=>pickButton('kit-box:'+b.tag,'Take '+label(b.kind).toLowerCase()+' '+boxTag(b.tag),
   '10 frames · '+drawnLabel({drawn:sum(b.frames.map(f=>f.drawn??1))/10})+' · No charge',b.kind==='deep'?'hive0':'hive2')).join('')
 }
 function boxed(){
  const tag=boxTag(G.boxTag),frames=G.boxFrames
  return '<h3>'+label(G.carriedBox)+' '+tag+'</h3><div class="boxMarks">'+frames.map(f=>'<span>'+frameMark(f)+'</span>').join('')+'</div>'+
   (G.usedBox?btn('kit-store:'+G.boxTag,'Store '+tag+' on rack','gold'):btn('kit-store:'+G.boxTag,'Return box · Recover 1 supply'))+
   '<p>Walk to a compatible stand to fit this box.</p>'+
   G.hives.map(h=>btn('kit-route:'+h.id,'Walk to '+h.name+' · '+boxCount(h)+(boxCount(h)===1?' box':' boxes'),'soft',!carriedFor(h)||!canFitBox(h))).join('')
 }
 function shed(){
  const held=G.carriedBox,f=G.carriedFrame
  panel('Equipment shed','<div class="eyeline"><span>'+supply()+'</span><span>'+ (cargoLabel()?'Carrying · '+cargoLabel() : 'Hands free')+'</span></div>'+smokerShelf()+
   (f?frameCard(f)+btn('kit-return:'+f.mark,G.frameReceipt===f.mark?'Return unused frame · Recover 1 supply':'Store '+frameMark(f)+' on rack','gold')+
    '<p>At the stand, choose Find slot or lift an empty frame and choose Swap. Bring the removed frame back here.</p>'+destinations():
    held?boxed():boxRack()+
    '<h3>Boxes with ten foundation frames</h3>'+
    ['deep','super'].map(k=>pickButton('kit-load:'+k,label(k)+' · 1 supply',k==='deep'?'For a colony with one brood box':'For a colony with two or three boxes',k==='deep'?'hive0':'hive2',G.supplies<1)).join('')+frameRack())+
   '<div class="tabs">'+btn('moreStock','Add colony')+btn('orders','Honey orders')+'</div>'+btn('close','Leave shed','gold'))
 }
 function findSlot(h){
  const f=G.carriedFrame,i=spareSlot(h)
  if(i<0){say('No suitable empty frame here. Try another hive or return to the shed.');return}
  const old=h.frames[i]
  panel('Find a slot · '+h.name,frameCard(f)+'<p>'+boxName(h,Math.floor(i/10))+' · Slot '+(i%10+1)+' holds '+frameMark(old)+' · '+drawnLabel(old)+'. Inspect both sides, then choose Swap to fit '+frameMark(f)+'.</p>'+
   btn('kit-check:'+spareQuote(h,i),'Inspect '+frameMark(old),'gold')+btn('close','Cancel'))
 }
 function action(a){
  if(!a.startsWith('kit-'))return false
  if(!walkMode.on||active>=0||grove.on)return true
  const [key,value]=a.split(':')
  switch(key){
   case 'kit-home':home();break
   case 'kit-overview':closePop();walkMode.exit();break
   case 'kit-confirm':next();break
   case 'kit-day':closePop();advance(1);break
   case 'kit-skip':closePop();advance(autumnDay);break
   case 'kit-advance':closePop();advance();break
   case 'kit-shed':walkMode.toShed();break
   case 'kit-route':walkMode.toStand(+value);break
   case 'kit-stow':case 'kit-collect':{
    const store=key==='kit-stow'
    if(!walkMode.atShed()||!!G.smokerStored===store)break
    G.smokerStored=store;save();shed()
    break
   }
   case 'kit-box':case 'kit-store':{
    if(!walkMode.atShed())break
    const ok=key==='kit-store'?G.boxTag===+value&&carryBox('return'):carryBox(+value)
    if(ok){save();chime(672,.21);shed()}
    break
   }
   case 'kit-load':case 'kit-take':case 'kit-spare':case 'kit-return':{
    if(!walkMode.atShed())break
    const ok=key==='kit-load'?value!=='return'&&carryBox(value):key==='kit-return'?returnSpare(+value):takeSpare(key==='kit-take'?+value:value)
    if(ok){save();chime(672,.21);shed()}
    break
   }
   case 'kit-check':{
    const h=G.hives[walkMode.focused],i=h&&G.carriedFrame?spareSlot(h):-1
    if(i>=0&&value===spareQuote(h,i))inspect(h.id,i)
    else{closePop();say('Check the stand and frame again.')}
    break
   }
   case 'kit-tool':case 'kit-inspect':case 'kit-smoke':case 'kit-install':{
    const id=walkMode.focused,h=G.hives[id]
    if(!h)return true
    if(key==='kit-tool')tools(id)
    if(key==='kit-inspect')inspect(id)
    if(key==='kit-install'&&G.carriedFrame)findSlot(h)
    else if(key==='kit-install'&&carriedFor(h)&&boxCount(h)<4&&h.bees)offerSuper(h)
    if(key==='kit-smoke'&&h.bees){
     if(G.smokerStored)walkMode.toShed()
     else{smoke(h);save();walkMode.puff(id)}
    }
    break
   }
  }
  return true
 }
 return {action,arrived,smoke,calmUntil,shed,label,cargoLabel,frameCard}
})()
