// One turn spans five calendar days. Store one census per visit, including
// only the dates when a purchased colony or a split was actually in the yard.
const yardLimit=6,prices={package:3,nuc:5},originNames={package:'Package',nuc:'Five-frame nuc',split:'Split',established:'Established'}
function activateYear(g){
 if(!g.calendar){g.calendar=true;g.supplies+=4}
 for(const h of g.hives){
  h.origin??='established';h.born??=1;h.cleanUntil??=0;h.guardUntil??=0
 }
 return g
}
function makeStock(type,id,r,name,stock){
 const nuc=type==='nuc'
 const h=foundHive({id,bees:range(r,...(nuc?[11500,14500]:[9000,11000])),mite:.3+r()*.95,
  queen:nuc?4:null,feed:2,treat:0,check:0,count:0,visited:0,picked:0,
  frames:Array.from({length:10},(_,i)=>({...emptyFrame(i),drawn:0}))},name,stock,r)
 Object.assign(h,{origin:type,born:G.day,age:range(r,1,6),growth:4,cleanUntil:0,guardUntil:G.fenced?42:0,history:[],queenDay:G.day-30})
 if(nuc){
  for(let i=2;i<=6;i++){
   const f=h.frames[i];f.drawn=1
   if(i===2||i===6){f.h=1.65;f.p=.37}
   else{f.p=.09;f.h=.23;f.b=f.b.map(()=>range(r,145,232))}
  }
 }else if(type==='package'){
  h.queenDue=G.day+1;h.caged=true;h.queenDay=G.day
 }
 stampFrames(G,h.frames);h.boxTags=[G.nextBox++]
 return h
}
function openStand(){
 const dead=G.hives.find(h=>!h.bees)
 return G.hives.length<yardLimit?G.hives.length:dead?.id??-1
}
function newName(r){return shuffle(colonyNames,r).find(n=>!G.hives.some(h=>h.name===n))}
function addToYard(h){
 if(G.hives[h.id]){
  const old=G.hives[h.id]
  note(title(old)+' · Retired stand after colony loss.')
  for(const entry of G.dispatches)if(entry.i===h.id)entry.name??=old.name
 }
 G.hives[h.id]=h
 record(h)
}
function installStock(type,fresh=false,seed=roll()){
 if(!prices[type]||!fresh&&(openStand()<0||G.supplies<prices[type]||G.day===42))return
 if(fresh){
  const previous=G
  G=activateYear({...startGame(seed),scene:previous.scene,light:previous.light,still:previous.still,music:previous.music,years:previous.years})
  G.hives=[];G.nextMark=1;G.nextBox=1;G.log=[];G.supplies=10
 }else G.supplies-=prices[type]
 const id=openStand(),r=stream(G.seed,G.day,908+id+(G.tallies.installed||0)*17)
 const h=makeStock(type,id,r,newName(r),lineage(Math.floor(r()*lines.length),r))
 addToYard(h);tally('installed')
 memo(h,type==='package'?'Installed a package on foundation with a caged queen. Check for eggs next visit.':'Installed five drawn frames, including three of brood, with the laying queen.')
 return h
}
// Leave viable queen cells or young brood behind. Move the old queen and
// real frames with their stores and brood ages into a new single deep.
function division(h){
 if(!h.bees||h.queen===null)return 'Needs a laying queen.'
 if(openStand()<0)return 'All six stands are occupied.'
 if(G.day>32)return 'Too late for a new queen to build up before winter.'
 if(h.treat||h.mite>=3||severe(danger(h)))return 'Resolve health issues and finish mite care first.'
 if(h.bees<16000)return 'Needs at least 16,000 adult bees.'
 if(G.supplies<1)return 'One supply needed for the new stand.'
 const eligible=h.frames.slice(0,20).filter(f=>f.id!==h.call?.frame)
 const byBrood=eligible.filter(f=>brood(f)>400).sort((a,b)=>brood(b)-brood(a))
 if(byBrood.length<3)return 'Needs three brood frames outside the queen cells.'
 const move=byBrood.slice(0,2)
 const food=eligible.filter(f=>!move.includes(f)).sort((a,b)=>b.h-a.h)[0]
 if(!food||food.h<.35)return 'Needs a frame of stores for the split.'
 move.push(food)
 const remaining=h.frames.filter(f=>!move.includes(f))
 if(danger(h)!=='swarm'&&!remaining.some(f=>sum(f.b.slice(0,4))>0))return 'Leave eggs or young larvae for a daughter queen.'
 return {move,workers:Math.round(h.bees*.39),delay:danger(h)==='swarm'?4:5}
}
function makeSplit(h){
 const plan=division(h)
 if(typeof plan==='string')return
 const id=openStand(),r=stream(G.seed,G.day,705+id),child=makeStock('split',id,r,newName(r),h.stock)
 Object.assign(child,{bees:plan.workers,feed:0,queen:4,age:h.age,queenDay:h.queenDay,mite:h.mite,workers:h.workers.slice(),parent:h.name})
 for(const [k,f] of plan.move.entries()){
  const pos=h.frames.indexOf(f)
  h.frames[pos]={...child.frames[k+3],id:f.id}
  child.frames[k+3]={...f,id:k+3}
 }
 child.feed=h.feed*.39;h.feed-=child.feed
 G.supplies--;h.bees-=child.bees
 addToYard(child)
 introduce(h,daughter(h),plan.delay)
 const msg='Split to '+child.name+'. Daughter expected '+calendarDay(h.queenDue)+'.'
 if(['swarm','congestion'].includes(danger(h)))resolve(h,msg)
 else memo(h,msg)
 h.cool=G.day+3
 memo(child,'Started with '+h.name+'’s queen, '+child.bees.toLocaleString()+' adults and three frames.')
 tally('split');tally('homeSplit');record(h)
 return child
}
let yardPage=0,installer=null
function timeline(){
 const stage=G.day<8?'Spring build-up':G.day<15?'Swarm season':G.day<25?'Main flow':G.day<31?'Late summer':'Winter preparation'
 return '<div class="seasonline"><div><b>'+today()+'</b><strong>'+stage+'</strong><small>Day '+(elapsedDays()+1)+' / 365</small></div><div class="rail"><i style="width:'+elapsedDays()/autumnDay*100+'%"></i></div><div class="months">'+['Apr','May','Jun','Jul','Aug','Sep','Oct'].map(x=>'<span>'+x+'</span>').join('')+'</div></div>'
}
function stageOf(h){
 if(!h.bees)return 'Colony lost'
 if(h.caged)return 'Queen in cage'
 if(h.queenDue)return 'Queen developing'
 if(h.queen===null)return 'Queenless'
 if(danger(h)==='swarm')return 'Queen cells'
 if(wantsSuper(h))return 'Ready to expand'
 if(G.day>=31)return ready(h)?'Winter ready':'Winter preparation'
 if(boxCount(h)===1)return total(h,'b')?'Brood building':'Drawing comb'
 return h.bees>=36000?'Peak population':boxCount(h)>=3?'Honey production':'Brood expansion'
}
function calendarPanel(){
 const upcoming=G.day<42?'Next visit · '+calendarDay(G.day+1):'Final visit'
 panel('Season timeline',timeline()+'<small>'+weather(G.day).bloom+' · '+upcoming+'</small>'+
 G.hives.map(h=>pickButton('tools'+h.id,h.name+' · '+stageOf(h),fmt(h.bees)+' adults · '+fmt(total(h,'b'))+' brood · '+kg(total(h,'h'))+' honey','hive'+h.id%3)).join('')+
 '<p>Step one day at a time or advance to the next visit. Winter begins Oct 23 and lasts until Apr 1. Workers take 21 days to emerge. Check stores and look for queen cells before adding boxes or making a split.</p>'+
 btn('journal0','Population history')+btn('forecast','Weather outlook'))
}
function newYearMenu(first=false){
 panel(first?'Start your season':'Start a new season', '<div class="seasonIntro"><b>April to April</b><span>42 field visits · 160 winter days</span></div>'+
 (!first?'<p>Starting a new season replaces this year’s progress when you finish installation or confirm an established yard.</p>':'')+
 stockChoices(true)+pickButton('legacy','Established apiary','Three working colonies with brood, stores and different needs.','hive2')+
 (first?'':btn('close','Keep current season')))
}
function stockChoices(fresh){
 return ['package','nuc'].map(type=>pickButton('setup:'+type+':'+Number(fresh),originNames[type]+(fresh?'':' · '+prices[type]+' supplies'),
 type==='package'?'9–11k workers, a caged queen and bare foundation. Build from scratch.':'11–15k workers with a laying queen, brood and food on five frames.',
 type==='package'?'case1':'case2',!fresh&&(G.supplies<prices[type]||openStand()<0||G.day>=42))).join('')
}
function shop(){
 const id=openStand(),full=id<0
 panel('Add a colony','<div class="eyeline"><span>'+G.hives.filter(h=>h.bees).length+' / 6 stands active</span><span>'+supply()+'</span></div>'+
 (G.day===42?'<p>Season complete. Begin again next spring.</p>':full?'<p>All six stands are occupied.</p>':
 (G.hives[id]?'<p>The empty stand from '+G.hives[id].name+' will be reused.</p>':'')+
 (G.day>30?'<p>Late colonies may have too little time to build winter stores.</p>':'')+
 stockChoices(false)+'<small>Two supplies arrive every third turn. Fill honey orders and scout flowers for more.</small>'+
 '<h3>Split an existing colony</h3>'+G.hives.filter(h=>h.bees).map(h=>{
  const plan=division(h)
  return pickButton('divide:'+h.id,h.name+' · '+fmt(h.bees)+' bees',typeof plan==='string'?plan:'Move the laying queen · 1 supply','',typeof plan==='string')
 }).join(''))+btn('apiary','Back to apiary'))
}
function splitPanel(h){
 const plan=division(h)
 if(typeof plan==='string')return panel('Make a split','<p>'+plan+'</p>'+btn('close','Back'))
 panel('Split '+h.name,'<div class="eyeline"><span>New single deep</span><span>1 supply</span></div>'+
 '<p>Move the laying queen and '+fmt(plan.workers)+' adults with these frames. The parent colony keeps '+fmt(h.bees-plan.workers)+' workers and raises a daughter, expected to lay by '+calendarDay(G.day+plan.delay)+'.</p>'+
 plan.move.map(f=>{const j=h.frames.indexOf(f);return '<div class="row"><b>'+boxName(h,Math.floor(j/10))+' · '+(j%10+1)+'</b><small>'+fmt(brood(f))+' brood · '+kg(f.h)+'</small></div>'}).join('')+
 '<small>The old slots receive new foundation. Check food in both colonies on your next visit.</small>'+btn('split:'+h.id,'Move queen and frames','gold')+btn('close','Cancel'))
}
async function finishInstall(h){
 if(!h)return
 installer=null;$('news').replaceChildren();toolHive=h.id;yardPage=Math.floor(h.id/3);save()
 if(walkMode.on)walkMode.exit()
 if(grove.on)grove.exit()
 goHome();await grove.enter()
 if(!walkMode.on)return
 panel(h.name+' is settled',timeline()+'<div class="row"><b>'+originNames[h.origin]+'</b><b>'+fmt(h.bees)+' workers</b></div><p>'+
 (h.caged?'Your queen is in her cage. The first eggs should appear next visit. Expect the population to dip before the first workers emerge.':h.origin==='split'?'The old queen is here. Check the parent for a laying daughter in a few visits.':'The nuc has eggs, larvae and capped brood. Look for emerging workers and stores on both sides of the nest.')+
 '</p><small>Check the feeder and comb each visit. Add a second deep when seven frames are in use.</small>'+
 btn('inspect'+h.id,'Inspect '+h.name,'gold')+btn('close','Enter the apiary'))
}
function installation(){
 const {type,step,fresh}=installer,nuc=type==='nuc'
 const tasks=nuc?['Open the nuc','Move food frame','Move brood frame','Move queen frame','Move brood frame','Move food frame','Fill empty slots','Fit feeder and close']:['Open the package','Hang queen cage','Shake in workers','Replace the frames','Fit feeder and close']
 const message=nuc?['Open the transport box beside your first deep.','Set the first frame of stores in slot 3.','Keep the brood nest together. Move frame 2 into slot 4.','The queen is on frame 3. Set her in the centre.','Place the next brood frame beside the queen.','Finish the nest with the second food frame.','Complete the box with five frames of new foundation.','Add 2 kg of feed and close up.'][step]:
 ['Remove the feed can and locate the queen cage.','Secure the cage between the centre frames.','Pour the loose workers into the space around their queen.','Ease the remaining frames into position.','Give the colony 2 kg of feed to start drawing comb.'][step]
 const bars=Array.from({length:10},(_,k)=>{
  const moved=nuc&&k>=2&&k<7&&step>k-1
  const full=nuc?step===7:step>=4||k<3||k>=7
  return '<i class="'+(moved?'occupied':full?'foundation':'gap')+'">'+(moved&&k===4||!nuc&&step>=2&&k===4?'<em>Q</em>':'')+'<b>'+(k+1)+'</b></i>'
 }).join('')
 const rand=stream(G.seed,G.day,880)
 const bees=Array.from({length:nuc?Math.max(0,Math.min(5,step-1))*9:step>=3?65:0},(_,i)=>'<img alt="" src="bee0.webp" style="left:'+(nuc?21+rand()*6+Math.floor(i/9)*9.7:21+rand()*56)+'%;top:'+(8+rand()*67)+'%;--a:'+i*77+'deg">').join('')
 panel('Install '+(nuc?'a nuc':'a package'),'<div class="eyeline"><span>Single deep · 10 frames</span><span>Step '+(step+1)+' of '+tasks.length+'</span></div><div class="rack">'+bars+bees+'</div><p>'+message+'</p>'+
 btn('placeStock',tasks[step]+(step===tasks.length-1&&!fresh?' · '+prices[type]+' supplies':''),'gold')+
 btn('cancelStock',fresh?'Back to season choices':'Back to supplier'))
}
function resetPage(){
 if(walkMode.on)walkMode.exit()
 G=activateYear({...startGame(),scene:G.scene,still:G.still,music:G.music,light:G.light,years:G.years})
 $('news').replaceChildren();yardPage=0;toolHive=G.hives.find(h=>h.call).id;save();goHome();grove.enter()
}
function journeyAction(action){
 const [a,b,c]=action.split(':'),h=G.hives[+b]
 switch(a){
  case 'timeline':calendarPanel();break
  case 'startYear':newYearMenu();break
  case 'legacy':panel('Established apiary','<p>Start in April with three established colonies and a fresh field report. This begins a new season.</p>'+btn('confirmLegacy','Begin season','gold')+btn('startYear','Back'));break
  case 'confirmLegacy':resetPage();break
  case 'moreStock':shop();break
  case 'setup':installer={type:b,step:0,fresh:c==='1'};installation();break
  case 'cancelStock':installer.fresh?newYearMenu():shop();installer=null;break
  case 'placeStock':if(++installer.step===(installer.type==='nuc'?8:5))finishInstall(installStock(installer.type,installer.fresh));else installation();break
  case 'divide':splitPanel(h);break
  case 'split':finishInstall(makeSplit(h));break
  case 'row':yardPage=+b;yard();break
  default:return false
 }
 return true
}
