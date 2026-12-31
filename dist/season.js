const orders={
 tea:['Lake House Tea Room','A small batch for the scones at afternoon tea.',1.5],
 bakery:['The Night Baker','Honey rye for the first boat across the strait.',2],
 market:['Saturday Market','A case of jars for the last outdoor market.',2.5]
}
const cases={
 chalk:[0,'Chalkbrood in the nest','White, chalky larvae are appearing in the brood area. The affected cohort is losing workers.'],
 sac:[0,'Sacbrood spreading','Discoloured larvae and patchy brood have appeared. Too few new workers are emerging.'],
 skunk:[2,'Scratches at the entrance','A skunk has been drawing out the guards each night. Workers are disappearing and the survivors are defensive.'],
 bear:[2,'A bear has found the yard','A stand has been knocked sideways. Secure the site before the bear returns and destroys the colony.'],
 mites:[2,'Trouble on the landing board','A few workers have crumpled wings. Check the mite count before the next wave of brood emerges. A high count unlocks three turns of care.'],
 swarm:[0,'A swarm in the making','The brood nest is crowded and workers are building swarm cells. Without a split, the queen will take about two fifths of the workers with her.'],
 loss:[1,'The queen has vanished','There are no new eggs. Watch the brood pattern and decide whether to bring in a queen or wait for a homegrown daughter.'],
 raid:[2,'Raid on the honey stores','Fighting at the entrance. Strangers are slipping past the guards. The colony could lose workers and honey, and pick up mites.'],
 heat:[2,'Bees on the porch','A beard of bees hangs from the landing board. A hot nest can interrupt laying and cost workers.'],
 dearth:[3,'Empty pollen baskets','The nurses are running short of pollen. Laying slows and fewer larvae survive when their food runs out.'],
 storm:[2,'A loose lid after the storm','The wind has shifted the cover. Cold rain could chill the outer brood.'],
 flow:[3,'A surprise bloom','Scouts found a patch of flowers beyond the creek. Exploit the short nectar flow or harvest a full frame to give the foragers more space.'],
 cold:[2,'A cold front rolls in','A small cluster is struggling to cover the brood on a cold, wet night. Protect the youngest larvae before the temperature drops.'],
 wasps:[2,'Wasps at the gate','Wasps are probing the entrance. Without more guards the colony stands to lose honey and foragers.'],
 stores:[3,'A dangerously light box','The colony is burning through its reserves. A hungry colony stops feeding larvae and loses adults.'],
 congestion:[0,'Out of room','The brood nest is filling up. Harvest a ripe frame, send brood to another colony or make room before swarm pressure builds.']
}
const calls=()=>G.hives.filter(h=>h.call).sort((a,b)=>a.call.due-b.call.due)
const pantry=()=>Math.max(0,G.harvest-G.delivered)
const dueText=h=>h.call.due<=G.day?'Act now':'By '+calendarDay(h.call.due)
const reportLine=h=>'<b>'+title(h)+'</b><small>'+concern[danger(h)]+' · '+dueText(h)+'</small>'
const supply=()=>'Supplies · '+G.supplies
const pictureSrc=pic=>pic.startsWith('data:image/')?pic:pic+'.webp'
const pickButton=(a,main,small,pic='',disabled=false)=>btn(a,(pic?'<img src="'+pictureSrc(pic)+'" alt="">':'')+'<span><b>'+main+'</b><small>'+small+'</small></span><strong>›</strong>','choice',disabled)
function fieldDisplay(){
 const pending=calls().length+G.hives.filter(h=>h.bees&&h.recheck&&!h.call).length+G.orders.filter(k=>!G.claims.includes(k)&&pantry()>=orders[k][2]).length
 $('mailbox').innerHTML=icon('mail')+(pending?'<b>'+pending+'</b>':'')
 $('mailbox').setAttribute('aria-label','Field reports'+(pending?' · '+pending+' pending':''))
 document.body.classList.toggle('still',G.still)
 if(!$('meadow').childElementCount)$('meadow').innerHTML=[1,0,2,1].map((i,j)=>'<img alt="" draggable="false" style="--plant:'+j+'" src="wild'+i+'.webp">').join('')
}
let updateTimer
function dailyNews(honey){
 const el=$('news'),w=weather(G.day),reports=calls(),today=G.dispatches.find(a=>a.day===eventDate()&&!a.msg.includes('Respond by'))
 const urgent=reports[0]
 clearTimeout(updateTimer)
 el.innerHTML=btn(urgent?'case:'+urgent.id:'mail','<b>'+w.bloom+' &nbsp; · &nbsp; '+(honey>=0?'+':'')+kg(honey)+'</b><span>'+(urgent?urgent.name+' · '+concern[danger(urgent)]+' · '+dueText(urgent):today?G.hives[today.i].name+' · '+today.msg:'All quiet today')+'</span>','glass')
 updateTimer=setTimeout(()=>el.replaceChildren(),4700)
}
function fieldPost(){
 const pending=calls()
 const recheck=G.hives.filter(h=>h.recheck&&!h.call&&h.bees)
 panel('Field reports','<div class="eyeline"><span>'+today()+' · '+weather(G.day).bloom+'</span><span>'+supply()+'</span></div>'+
 (pending.length||recheck.length?'':'<p>All quiet today. Check the forecast, inspect a colony or fill a honey order before the next visit.</p>')+
 pending.map(h=>pickButton('case:'+h.id,title(h)+' · '+concern[danger(h)],dueText(h)+' · '+cases[danger(h)][1],'case'+cases[danger(h)][0])).join('')+
 recheck.map(h=>pickButton('tools'+h.id,title(h),'Care complete · Recheck mites','case2')).join('')+
 pickButton('orders','Honey orders · '+G.claims.length+' / 3',kg(pantry())+' available · Earn supplies','jar')+
 '<h3>From the yard</h3>'+(G.dispatches.length?G.dispatches.slice(0,6).map(x=>'<div class="dispatch"><b>'+calendarDay(x.day)+'</b><span><strong>'+(x.name||G.hives[x.i].name)+'</strong> · '+x.msg+'</span></div>').join(''):'<small>Watch the red flags and act before the date shown. You can also let an event play out.</small>'))
}
function showOrders(){
 panel('Honey orders','<div class="row"><img class="tiny" alt="" src="jar.webp"><div class="grow"><h3>'+kg(pantry())+' available</h3><small>'+kg(G.delivered)+' delivered · '+supply()+'</small></div></div>'+
 G.orders.map((k,i)=>{
  const [name,desc,amt]=orders[k],due=14*(i+1),filled=G.claims.includes(k)
  return '<section class="order"><div class="eyeline"><span>'+kg(amt)+'</span><span>'+(filled?'Delivered ✓':eventDate()<=due?'+2 supplies by '+calendarDay(due):'+1 supply')+'</span></div><h3>'+name+'</h3><p>'+desc+'</p>'+(filled?'':btn('send:'+k,pantry()>=amt?'Deliver '+kg(amt):kg(amt-pantry())+' to go','gold',pantry()<amt))+'</section>'
 }).join('')+'<small>All orders pay one supply, plus a bonus for on-time delivery. Delivered honey counts toward your season total.</small>'+(active<0?btn('mail','Field reports'):btn('close','Back to hive')))
}
function accessHive(h){
 return '<div class="tabs">'+btn('family:'+h.id,'Queen line')+(h.call?btn('case:'+h.id,'Field report','gold'):'')+'</div>'
}
function seasonSummary(){
 return '<div class="eyeline"><span>'+G.completed+(G.completed===1?' call':' calls')+' resolved</span><span>'+G.claims.length+' / 3 orders</span><span>'+supply()+'</span></div>'
}
function colonyBook(){
 panel('My apiary',timeline()+seasonSummary()+'<div class="tabs">'+btn('moreStock','Add colony','gold',G.day===42)+btn('startYear','New season')+'</div>'+G.hives.map(h=>{
 const status=issue(h),diff=h.bees-(h.history[h.born-1]?.[0]??h.bees)
 return '<section class="family"><div class="portrait"><img class="tiny" alt="" src="hive'+h.id%3+'.webp"><div><h3>'+title(h)+'</h3><b>'+stockLabel(h.stock)+'</b> · <b class="'+(status?'amber':'up')+'">'+(status||'Healthy')+'</b><br>'+fmt(h.bees)+' bees '+(diff?' <small>('+(diff>0?'+':'')+fmt(diff)+')</small>':'')+' · '+kg(total(h,'h'))+' · '+boxCount(h)+(boxCount(h)===1?' box':' boxes')+'<small>'+originNames[h.origin]+' · '+(h.reason||stageOf(h))+' · '+Math.round(h.growth)+'% swarm pressure</small></div></div><div class="tabs">'+btn('tools'+h.id,'Tools')+(h.bees?btn('divide:'+h.id,'Split'):'')+(h.call?btn('case:'+h.id,'Report'):'')+btn('inspect'+h.id,'Inspect','gold')+'</div></section>'
 }).join('')+'<h3>Winter goals · Oct 23</h3><span>Keep a laying queen, 12,000 adults, 10 kg of honey and mites below 3% in each hive.</span><div class="row"><b>'+G.hives.filter(ready).length+' / '+G.hives.length+' ready</b><b>'+kg(G.harvest)+' of 6 kg harvested</b></div>'+btn('mail','Field reports'),true)
}
function geneBars(q,workers){
 return '<div class="genes">'+traits.map((s,j)=>'<div><span>'+s+'</span><i><em style="width:'+q.genes[j]+'%"></em>'+(workers?'<u style="left:'+workers[j]+'%"></u>':'')+'</i><b>'+q.genes[j]+'</b></div>').join('')+'</div>'
}
function profile(h){
 const q=h.stock,heading=h.queenDue?'Laying from '+calendarDay(h.queenDue):h.queen===null?'Missing':h.age<1?'First month':h.age+' months old'
 const change=h.workers.some((v,i)=>Math.abs(q.genes[i]-v)>=1)
 const effects=[['cleanUntil','Brood protection'],['guardUntil','Wildlife protection'],['shade','Shade'],['screen','Entrance guarded'],['returns','Extra foragers'],['busy','Reduced flights'],['insulated','Insulation'],['breakUntil','Brood pause']].filter(([k])=>h[k]>=G.day).map(([k,n])=>n+' to '+calendarDay(h[k]))
 panel(title(h),'<div class="banner"><img alt="" src="case1.webp"><span>'+stockLabel(q)+'<small>'+heading+(q.mother?' · Daughter of '+q.mother:'')+'</small></span></div>'+
 '<div class="eyeline"><span>Queen traits</span><span>'+['Quiet','Alert','Defensive'][tone(h)<.7?0:tone(h)<1.45?1:2]+' workers</span></div>'+geneBars(q,change?h.workers:null)+
 '<small>'+(change?'Dark ticks show the living workers. Daughters start emerging 21 days after laying begins. ':'')+'Scores are individual game traits, not fixed breed ratings.</small>'+
 '<div class="row"><b>Swarm pressure</b><b>'+Math.round(h.growth)+'%</b></div>'+
 (G.day>h.born||G.visitStep?'<span>Since last visit · '+fmt(h.activity)+' eggs laid · '+kg(h.lastFlight)+' nectar collected</span>':'')+(effects.length?'<small>'+effects.join(' · ')+'</small>':'')+
 '<div class="tabs">'+btn('tools'+h.id,'Hive tools')+(h.call?btn('case:'+h.id,'Report','gold'):active<0?btn('inspect'+h.id,'Inspect','gold'):btn('close','Back to hive','gold'))+'</div>')
}
function candidates(h){
 const r=stream(G.seed,Math.floor((G.day-1)/7),159+h.id)
 const regular=shuffle(lines.map((_,i)=>i).filter(i=>i!==h.stock.id),r).slice(0,2).map(i=>lineage(i,r))
 return regular.concat(Object.values(G.exploration?.breeders||{}))
}
function donors(h){
 return [h,...G.hives.filter(x=>x!==h&&x.queen!==null)].filter(x=>x.bees&&youngBrood(x)>0)
}
function breeding(h){
 if(!h.bees||h.queenDue)return
 const queens=candidates(h)
 panel('Queen breeding','<div class="eyeline"><span>'+title(h)+'</span><span>'+supply()+'</span></div>'+
 '<p>'+(h.queen===null?'The brood nest is queenless.':'This will retire '+stockLabel(h.stock)+'.')+' A mated queen starts laying next visit. A daughter takes about 25 days to raise and mate.</p>'+
 queens.map((q,i)=>'<details class="order"><summary><b>'+stockLabel(q)+'</b>'+(q.source?' · '+q.source:'')+' · View traits</summary>'+geneBars(q)+btn('mate:'+h.id+':'+i,'Introduce · 1 supply','gold',G.supplies===0)+'</details>').join('')+
 '<h3>Raise a daughter</h3><small>Free · Use young larvae from a colony. Her traits will vary from her mother’s. '+(G.day>37?'She will start laying after the season ends.':'')+'</small>'+
 (donors(h).map(x=>pickButton('rear:'+h.id+':'+x.id,'From '+x.name+' · '+stockLabel(x.stock),'Forage '+x.stock.genes[1]+' · Hygiene '+x.stock.genes[4]+' · Gentleness '+x.stock.genes[3])).join('')||'<p>No young larvae available.</p>')+btn('tools'+h.id,'Back to tools'))
}

// The choice list is also checked at commit time. Each response changes
// flight, space, brood, reserves or worker population in the simulation.
function responses(h){
 const kind=danger(h)
 switch(kind){
 case 'chalk':case 'sac':return [
  ['Call the bee inspector','1 supply · A managed recovery plan protects brood for six turns.',1,()=>{h.cleanUntil=G.day+6}],
  ['Assign workers to brood hygiene','The colony recovers with reduced foraging for two turns.',0,()=>{h.cleanUntil=h.busy=G.day+2}]]
 case 'bear':case 'skunk':return [
  ['Install wildlife fencing','2 supplies · Protect the whole apiary for the season.',2,()=>{G.fenced=true;for(const x of G.hives){x.guardUntil=42;if(x!==h&&['bear','skunk'].includes(danger(x)))resolve(x,'Wildlife fencing secured the yard.')}}],
  ['Move to a sheltered stand','Temporary protection for this colony. Two turns of reduced flights.',0,()=>{h.guardUntil=G.day+4;h.busy=G.day+2}]]
 case 'heat':return [
  ['Fit a shade board','1 supply · Protect the hive for six turns.',1,()=>{h.shade=G.day+5}],
  ['Send foragers for water','Cool the brood at the cost of two turns of reduced nectar.',0,()=>{h.shade=G.day+1;h.busy=G.day+2}]]
 case 'raid':case 'wasps':return [
  ['Fit a robbing screen','1 supply · Guard the entrance for six turns. Slightly less traffic.',1,()=>{h.screen=G.day+5}],
  ['Narrow the entrance','A three-turn defence. Fewer bees can forage.',0,()=>{h.screen=h.busy=G.day+2}]]
 case 'cold':case 'storm':return [
  ['Wrap and strap the boxes','1 supply · Keep brood warm for seven turns.',1,()=>{h.insulated=G.day+6}],
  ['Patch the cover','Save the brood. Workers spend a turn on repairs.',0,()=>{h.insulated=h.busy=G.day}]]
 case 'dearth':return [
  ['Offer a pollen patty','1 supply · Restore up to 750 g of pollen reserves.',1,()=>{put(h,'p',.75,nest)}],
  ['Divert foragers','Bring back up to 300 g of pollen. Less nectar for three turns.',0,()=>{put(h,'p',.3,nest);h.busy=G.day+2}]]
 case 'flow':return [
  ['Move closer to the bloom','1 supply · Extra nectar for the next four turns.',1,()=>{h.returns=G.day+3}],
  ['Send scouts','Gain extra nectar for two turns. Spend up to 300 g of honey.',0,()=>{take(h,'h',.3,center);h.returns=G.day+1}]]
 case 'swarm':case 'congestion':
  if(G.calendar&&(h.bees<16000||total(h,'b')<3500||total(h,'h')<2))return [['Redistribute the brood nest','Move crowded frames apart. Workers spend two turns rearranging stores.',0,()=>{h.growth=38;h.busy=G.day+2}]]
  return [
  ['Make a split for a neighbour','1 supply · Send 3,500 bees, young brood and 1 kg of honey. Keep the queen.',1,()=>{
   h.bees=Math.max(3000,h.bees-3500);take(h,'h',1,center);h.growth=8
   for(const f of h.frames)for(let j=0;j<9;j++)thinBrood(f,j,Math.floor(f.b[j]*.8))
   tally('split')
  }],
  ['Trade a nucleus for equipment','Send 5,500 bees, 2 kg of honey and a quarter of the brood. Earn one supply.',0,()=>{
   h.bees=Math.max(3000,h.bees-5500);take(h,'h',2,center);h.growth=13;G.supplies++
   for(const f of h.frames)for(let j=0;j<21;j++)thinBrood(f,j,Math.floor(f.b[j]*.75))
   tally('split')
  }]]
 default:return []
 }
}
function report(h){
 if(!h.call)return fieldPost()
 toolHive=h.id
 const {kind,frame}=h.call,[pic,name,desc]=cases[kind],slot=h.frames.findIndex(f=>f.id===frame)
 const high=h.check&&h.count>=9&&!h.recheck
 let actions=responses(h).map(([text,reason,cost],i)=>pickButton('act:'+h.id+':'+i,text,reason,'',cost>G.supplies)).join('')
 if(kind==='congestion'&&boxCount(h)<4)actions=btn('expand:'+h.id,(boxCount(h)===1?'Add second deep':'Add a super')+(carriedFor(h)?' · In hand':' · 1 supply'),'gold',!canFitBox(h)||active>=0&&!work.canExpand())+actions
 if(['swarm','congestion'].includes(kind)){
  const plan=division(h)
  actions=(typeof plan==='string'?'<small>Split · '+plan+'</small>':btn('divide:'+h.id,'Split into my apiary · 1 supply','gold'))+actions
 }
 if(kind==='mites')actions=btn(high?'treat':'sample',high?'Start 3-turn mite care':'Take a Varroa sample','gold')
 if(kind==='stores')actions=btn('feed','Add 2 kg of feed','gold',h.feed>2)
 if(kind==='loss')actions=btn('queen','Choose a queen','gold')
 const hint=slot>=0?boxName(h,Math.floor(slot/10))+' · Frame '+(slot%10+1)+' · Side A':''
 const visit=active<0?btn(slot>=0?'comb:'+h.id:'inspect'+h.id,slot>=0?'See queen cells':'Inspect '+h.name):btn('close','Back to hive')
 panel(concern[kind],'<div class="eyeline"><span>'+title(h)+' · '+dueText(h)+'</span><span>'+supply()+'</span></div><div class="banner"><img src="case'+pic+'.webp" alt=""><span>'+name+'</span></div><p>'+desc+'</p>'+
 (severe(kind)?'<div class="dangerNote">'+(G.day===42?'Resolve before winter to meet the season goal.':h.call.strike===2?'Critical · Colony will die if the next deadline is missed.':h.call.strike?'Worsening · Workers lost. Two missed deadlines from collapse.':'Persistent threat · Repeatedly missing the deadline can kill this colony.')+'</div>':'')+
 (hint?'<b>'+hint+'</b>':'')+actions+'<div class="tabs">'+visit+btn('family:'+h.id,'Lineage')+'</div>'+(active<0?btn('mail','All field reports','reset'):''))
}
function afterAction(h){
 save();closePop()
 if(active>=0)work.refresh()
 else yard()
 chime(655,.32);setTimeout(()=>chime(965,.32),105)
 say(G.dispatches[0].msg)
}
function respond(h,i){
 if(!h.call)return
 const option=responses(h)[i]
 if(!option||option[2]>G.supplies)return
 G.supplies-=option[2];option[3]();record(h)
 resolve(h,concern[danger(h)]+' · '+option[0]+'.')
 afterAction(h)
}
function selectQueen(h,i,local){
 if(!h.bees||h.queenDue||(!local&&G.supplies<1))return
 const q=local?daughter(h,donors(h).find(x=>x.id===i)):candidates(h)[i]
 if(!q)return
 if(local)tally('daughter');else G.supplies--
 introduce(h,q,local?rounds(25):1)
 const message=stockLabel(q)+' · Laying expected '+calendarDay(h.queenDue)+'.'
 if(['loss','swarm','congestion'].includes(danger(h)))resolve(h,message)
 else memo(h,message)
 afterAction(h)
}
function swapSlot(h,f,x){
 const safe=y=>y.bees&&!combRestricted(y)
 if(!h||!x||h===x||!h.frames.includes(f)||!safe(h)||!safe(x)||h.queen===f.id||h.caged&&f.id===4||f.id>=20||h.call?.frame===f.id||!brood(f))return -1
 const list=nest.filter(j=>x.frames[j]&&x.frames[j].id!==x.queen&&!(x.caged&&x.frames[j].id===4)&&x.frames[j].id!==x.call?.frame&&brood(x.frames[j])<brood(f)*.45&&total(x,'h')+f.h-x.frames[j].h>=Math.min(5,total(x,'h')))
 return list.sort((a,b)=>brood(x.frames[a])-brood(x.frames[b])+.12*(x.frames[a].h-x.frames[b].h)*cap)[0]??-1
}
function exchangeKey(a,b){return a.mark+'-'+b.mark}
function transfer(){
 const h=G.hives[active],f=h.frames[pos]
 panel('Share a brood frame','<p>Send '+frameMark(f)+' with '+fmt(brood(f))+' brood cells from '+title(h)+' and receive a lighter frame in return. Adult bees and the queen stay behind.</p>'+
 G.hives.filter(x=>x!==h).map(x=>{
  const j=swapSlot(h,f,x)
  return pickButton('give:'+x.id+':'+(j<0?'':exchangeKey(f,x.frames[j])),title(x)+' · '+fmt(x.bees)+' bees',j===-1?'No safe exchange available':'Receive '+frameMark(x.frames[j])+' with '+fmt(brood(x.frames[j]))+' brood cells and '+kg(x.frames[j].h)+' honey','hive'+x.id%3,j===-1)
 }).join('')+'<small>Both colonies need healthy brood, mites below 3% and no active treatment. A queen or swarm cells on this frame prevent transfer. The recipient must have a lighter deep frame and enough stores.</small>'+btn('close','Keep frame'))
}
function trade(h,f,x,quote){
 const j=swapSlot(h,f,x)
 if(j<0||quote!==exchangeKey(f,x.frames[j]))return false
 const other=x.frames[j],k=h.frames.indexOf(f),n=brood(f)
 h.frames[k]={...other,id:f.id};x.frames[j]={...f,id:other.id}
 h.growth=Math.max(0,h.growth-24);x.growth=clamp(x.growth+8,0,100)
 const msg='Sent '+frameMark(f)+' with '+fmt(n)+' brood cells to '+x.name+' for '+frameMark(other)+'.'
 if(danger(h)==='congestion')resolve(h,msg)
 else memo(h,msg)
 note(title(x)+' received '+frameMark(f)+' from '+h.name+'.')
 record(h);record(x);tally('trade');return true
}
function deliver(key){
 if(!orders[key]||G.claims.includes(key)||pantry()<orders[key][2])return
 const bonus=eventDate()<=(G.orders.indexOf(key)+1)*14?2:1
 G.claims.push(key);G.supplies+=bonus;G.delivered+=orders[key][2];note('Filled the order for '+orders[key][0]+' · +'+bonus+' supplies.');save();fieldDisplay();showOrders()
 chime(880,.45)
}
function fieldAction(action){
 const [a,b,c]=action.split(':'),h=G.hives[+b]
 switch(a){
  case 'heir':panel('Begin a new year?','<p>Your season totals will go in the record book. Your hive journal will start fresh.'+(h?' A daughter of '+stockLabel(h.stock)+' will lead Hive 1.':'')+'</p>'+btn('confirmyear:'+b,'Begin spring','gold')+btn('spring','Back'));break
  case 'confirmyear':nextSpring(b);break
  case 'family':profile(h);break
  case 'expand':offerSuper(h);break
  case 'fit':fitSuper(h,c);break
  case 'case':report(h);break
  case 'mail':fieldPost();break
  case 'orders':showOrders();break
  case 'send':deliver(b);break
  case 'act':respond(h,+c);break
  case 'comb':inspect(h.id,h.frames.findIndex(f=>f.id===h.call.frame));break
  case 'mate':case 'rear':selectQueen(h,+c,a==='rear');break
  case 'transfer':transfer();break
  case 'give':{
   const from=G.hives[active]
   if(from&&trade(from,from.frames[pos],h,c))afterAction(from)
   else{closePop();say('Frames changed. Choose the exchange again.')}
   break
  }
  default:return false
 }
 $('news').replaceChildren()
 return true
}


const breeder=h=>h.bees>0&&h.queen!==null
function chooseLine(){
 if(!G.winter||G.winter.days!==winterLength)return
 const options=G.hives.filter(breeder)
 panel('Next spring','<div class="banner"><img src="case1.webp" alt=""><span>Carry a line forward</span></div><p>Choose a queen that survived winter. Her daughter will lead the first colony next spring, alongside two new families.</p>'+
 options.map(h=>pickButton('heir:'+h.id,h.name+' · '+stockLabel(h.stock),'Laying '+h.stock.genes[0]+' · Forage '+h.stock.genes[1]+' · Hygiene '+h.stock.genes[4],'hive'+h.id%3)).join('')+
 (!options.length?'<p>No laying queens survived. Begin with a fresh set of queens.</p>':'')+
 btn('heir:fresh','Three new families')+btn('finale','Back to winter results','reset'))
}
function nextSpring(choice){
 const parent=G.hives[choice]
 if(G.winter?.days!==winterLength||choice!=='fresh'&&(!parent||!breeder(parent)))return
 $('winter').hidden=true;$('winter').replaceChildren();$('yard').inert=false
 if(walkMode.on)walkMode.exit()
 const log=G.years||[]
 log.push({kg:G.harvest,n:G.winter.ready,survived:G.hives.filter(h=>h.bees).length,orders:G.claims.length,calls:G.completed,heir:parent?stockLabel(parent.stock):null})
 G=activateYear({...startGame(roll(),parent?.stock),scene:G.scene,still:G.still,music:G.music,light:G.light,years:log});yardPage=0
 const focus=G.hives.find(h=>h.call)
 toolHive=focus.id;save();goHome();flash()
 say(parent?'Year '+(log.length+1)+' · '+G.hives[0].name+' carries '+parent.name+'’s line.':'Welcome to year '+(log.length+1))
}
function almanac(){
 const years=G.years||[]
 panel('Season records','<div class="eyeline"><span>Year '+(1+years.length)+'</span><span>'+today()+' · '+G.day+'/42</span></div>'+
 '<h3>'+kg(G.harvest)+' harvested this year</h3>'+seasonSummary()+
 (years.length?'<p>Best harvest · '+kg(Math.max(...years.map(y=>y.kg)))+'</p>':'<p>Finish winter to choose a surviving colony as a breeder for next spring. Each new year brings different weather, blooms and neighbours.</p>')+
 years.map((y,i)=>'<section class="order"><h3>Year '+(i+1)+' · '+kg(y.kg)+'</h3><span>'+y.n+' ready for winter · '+(y.survived==null?'':y.survived+' survived · ')+y.orders+' orders · '+y.calls+' calls resolved</span><small>'+(y.heir?'Breeder · '+y.heir:'New bloodlines')+'</small></section>').reverse().join('')+btn('journal0','Journal'))
}


function yardStack(h){
 const src='hive'+h.id%3+'.webp',n=boxCount(h)
 return '<span class="tower boxes'+n+'"><img alt="" width="486" draggable="false" src="'+src+'">'+(n===3?'':'<span style="background-image:url('+src+')"></span>')+'</span>'
}
function equipment(h){
 const n=boxCount(h),possible=active<0||work.canExpand(),packed=carriedFor(h)
 const hint=packed&&G.usedBox&&combRestricted(h)?'Check colony health before fitting used comb.':n===1?occupiedFrames(h)+' / 10 frames in use · Aim for 7 before adding another deep.':n===4?'Full stack · 40 frames':!possible?'Close the hive or expose the top box first.':packed?'Box in hand. Ready to install.':!G.supplies?'Deliver honey or scout for supplies.':wantsSuper(h)?'Ready for another ten frames.':'Ten frames of foundation · 1 supply'
 const remove=active===h.id&&n>1?btn('wkbox','Remove top box · '+boxTag(h.boxTags.at(-1))):''
 return '<div class="row"><div><b>'+(n===1?'Single deep':'Two deeps · ')+(n===1?'':n===2?'No supers':n===3?'One super':'Two supers')+'</b><br><small>'+hint+'</small></div>'+(n<4?btn('expand:'+h.id,n===1?'Add deep':'Add super','soft',!possible||!canFitBox(h)):'')+'</div>'+remove
}
// A confirmation applies to one stack and one source of equipment.
function fitting(h){return boxCount(h)+(carriedFor(h)?'held'+G.boxTag:'supply')}
function offerSuper(h){
 const n=boxCount(h)
 panel(n===1?'Add a second deep':'Add a honey super','<div class="eyeline"><span>'+title(h)+'</span><span>'+supply()+'</span></div><div class="row"><img class="tiny" src="hive'+h.id%3+'.webp" alt=""><h3>'+n+(n===1?' box to ':' boxes to ')+(n+1)+' · '+(n+1)*10+' frames</h3></div><p>'+(carriedFor(h)&&G.usedBox?'Reuse '+boxTag(G.boxTag)+' with its ten original slots and existing wax. No supplies will be spent.':n===1?'Add ten frames of foundation above the brood nest. The bees need time, food and enough workers to draw new comb.':'Add ten frames for incoming nectar. More room eases crowding. A second super slows smaller colonies until they reach 24,500 workers.')+'</p><p>'+fmt(h.bees)+' workers · '+kg(total(h,'h'))+' honey</p>'+btn('fit:'+h.id+':'+fitting(h),carriedFor(h)?'Install carried box':'Install · 1 supply','gold',!canFitBox(h)||active>=0&&!work.canExpand())+btn('close','Cancel'))
}
function fitSuper(h,quote){
 if(!h||quote!==fitting(h))return
 if(active>=0&&(h.id!==active||!work.canExpand()))return
 if(!installSuper(h))return
 closePop();save()
 if(active>=0)work.expanded()
 else yard()
 say(h.name+' · '+boxCount(h)+' boxes · '+h.frames.length+' frames')
}

