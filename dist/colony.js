const sum = a => a.reduce((x,y)=>x+y,0), brood=f=>sum(f.b), total=(h,k)=>sum(h.frames.map(f=>k==='b'?brood(f):f[k]))
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)), cap=6800
const capacity=f=>f.id>=20?2.55:3.5
// One-time expansion of the original virtual rack. Conserve every age cohort and store.
function expandHive(h){
 if(h.frames.length!==10)return
 const empty=id=>({id,h:0,n:0,p:0,b:Array(21).fill(0)})
 const upper=Array.from({length:10},(_,i)=>empty(10+i))
 const superFrames=Array.from({length:10},(_,i)=>empty(20+i))
 const order=[4,5,3,6,2,7,1,8,0,9]
 let collected=0
 for(const [i,f] of h.frames.entries()){
  const a=upper[i]
  for(let d=0;d<21;d++){a.b[d]=Math.floor(f.b[d]*.38);f.b[d]-=a.b[d]}
  let honey=brood(f)?0:Math.min(f.h*.74,2.4)
  f.h-=honey;collected+=honey
  for(const k of ['h','p','n']){a[k]=f[k]*.46;f[k]-=a[k]}
 }
 for(const i of order){let f=superFrames[i];f.h=Math.min(2.38,collected);collected-=f.h}
 // Also handle old saves where every frame held stores.
 for(const f of upper){const add=Math.min(Math.max(0,collected),free(f)*3.5);f.h+=add;collected-=add}
 h.frames.push(...upper,...superFrames)
}
function free(f){return Math.max(0,(f.drawn??1)-brood(f)/cap-(f.h+f.n)/capacity(f)-f.p/2)}

// Each season has a persistent roll. Independent daily streams keep a check,
// a UI action or reloading a tab from changing tomorrow's weather or bees.
function stream(seed,day=0,channel=0){
 let s=seed^Math.imul(day+5,0x85ebca6b)^Math.imul(channel+11,0xc2b2ae35)
 return ()=>{
  s=(s+0x6D2B79F5)|0
  let t=Math.imul(s^s>>>15,1|s)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return ((t^t>>>14)>>>0)/4294967296
 }
}
function roll(){return crypto.getRandomValues(new Uint32Array(1))[0]}
function shuffle(items,r){
 const a=items.slice()
 for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const range=(r,a,b)=>Math.round(a+(b-a)*r())
const mid=[4,5,3,6,2,7,1,8,0,9],nest=mid.flatMap(i=>[i,i+10]),sup=[...mid.map(i=>20+i),...mid.map(i=>30+i)],center=nest.concat(sup),edges=sup.concat(nest.slice().reverse())
const stats=h=>[h.bees,total(h,'b'),total(h,'h'),total(h,'p'),total(h,'n')]
const title=h=>'Hive '+(h.id+1)+' · '+h.name
// Game breeder lines. The values are fictional, not breed ratings.
const lines=[
 ['Italian',84,78,40,76,53,56,36],
 ['Carniolan',82,60,80,80,55,85,87],
 ['Buckfast',76,81,63,78,63,38,54],
 ['Russian',45,60,81,40,85,60,73],
 ['Caucasian',49,77,61,85,49,38,68],
 ['Coastal mix',60,64,69,54,69,58,84],
 ['Prairie mix',69,74,54,48,72,44,50]
]
const traits=['Laying drive','Foraging','Thrift','Gentleness','Hygiene','Swarm drive','Cool flight']
const colonyNames=['Juniper','Poppy','Briar','Dahlia','Clover','Maple','Thistle','Iris','Willow','Wren','Cedar','Aster','Piper','Hazel','Goldie','Fern','Holly','Ivy','Mabel','Rose','Myrtle','Linden','Flora','Sage','Pearl','Violet','Aspen']
function lineage(id,r,mother){
 const genes=lines[id].slice(1).map((v,i)=>clamp(Math.round((mother?mother.genes[i]*.64+v*.36:v)+range(r,-16,16)),12,98))
 return {id,genes,serial:range(r,100,999),mother:mother?.serial||null}
}
const stockLabel=q=>lines[q.id][0]+' '+q.serial
function seasonWeather(seed){
 const r=stream(seed,0,27),heat=range(r,16,24),gap=range(r,24,32)
 const times=[0,range(r,7,10),range(r,13,16),range(r,21,23),range(r,30,35)]
 const flora=['Willow','Apple blossom','Blackberry','Fireweed','Goldenrod']
 let rain=false,temp=18
 return Array.from({length:42},(_,i)=>{
  const day=i+1,stage=Math.floor(i/14),hot=day>=heat&&day<heat+3,dry=day>=gap&&day<gap+4
  const bloom=times.filter(x=>day>=x).length-1
  rain=day!==1&&!hot&&!dry&&r()<(rain?.46:[.25,.11,.29][stage])
  const cloud=day>1&&!hot&&!rain&&r()<.32
  temp=hot?range(r,31,36):Math.round(.36*temp+.64*([19,25,16][stage]+range(r,-5,5)-(rain?5:cloud?2:0)))
  const flow=(rain?.048:cloud?.67:hot?.6:1)*(dry?.12:[.82,1.22,1.6,1.35,.73][bloom])*(.83+r()*.38)
  return {season:['Spring','Summer','Autumn'][stage],temp,flow,icon:rain?'rain':cloud?'cloud':'sun',desc:rain?'Rain':cloud?'Cloudy':hot?'Heat':dry?'Dry':'Sunny',bloom:dry?'Nectar dearth':flora[bloom],dry}
 })
}
const weather=d=>G.forecast[clamp(d-1,0,41)]
// The 6,800 worker cells in a deep have a fixed address in the order wax
// is drawn. Alternate small patches between faces. A prefix of that order
// always describes the same cells, even as the comb grows around them.
function faceExtent(f,end,side){
 const first=(f.mark&1)===side,part=end%200
 return (end-part)/2+(first?Math.min(part,100):Math.max(0,part-100))
}
// Compact [first cell, count, age] runs in address order. The census f.b
// remains authoritative. Migration uses the oldest cohorts first and never
// consumes a random number from the simulation.
function restoreBrood(f){
 if(!brood(f)){delete f.areas;return}
 const a=f.areas
 if(Array.isArray(a)&&a.length%3===0){
  const left=f.b.slice()
  let end=0,valid=true
  for(let i=0;i<a.length;i+=3){
   const start=a[i],count=a[i+1],age=a[i+2]
   if(!Number.isInteger(start)||start<end||!Number.isInteger(count)||count<1||
      !Number.isInteger(age)||age<0||age>=21||(left[age]-=count)<0){valid=false;break}
   end=start+count
  }
  if(valid&&end<=Math.round((f.drawn??1)*cap)&&!left.some(Boolean))return
 }
 f.areas=[]
 let start=0
 for(let d=20;d>=0;d--)if(f.b[d]){
  f.areas.push(start,f.b[d],d);start+=f.b[d]
 }
}
function thinBrood(f,age,count){
 let remove=f.b[age]-count
 if(!remove)return
 f.b[age]=count
 const a=f.areas
 if(!a)return
 for(let i=a.length-3;i>=0&&remove;i-=3)if(a[i+2]===age){
  const cut=Math.min(remove,a[i+1])
  remove-=cut;a[i+1]-=cut
  if(!a[i+1])a.splice(i,3)
 }
 if(!a.length)delete f.areas
}
function ageBrood(f){
 const emerged=f.b.pop()
 f.b.unshift(0)
 const a=f.areas
 if(a){
  let k=0
  for(let i=0;i<a.length;i+=3)if(a[i+2]<20){
   a[k++]=a[i];a[k++]=a[i+1];a[k++]=a[i+2]+1
  }
  a.length=k
  if(!k)delete f.areas
 }
 return emerged
}
function layBrood(f,count){
 if(!count)return
 // The caller has already reserved free drawn cells, excluding stores.
 // Refill gaps left by emergence and losses before expanding the nest.
 const a=f.areas??=[]
 f.b[0]+=count
 let start=0
 for(let i=0;i<a.length&&count;i+=3){
  const n=Math.min(count,a[i]-start)
  if(n){a.splice(i,0,start,n,0);i+=3;count-=n}
  start=a[i]+a[i+1]
 }
 if(count)a.push(start,count,0)
}

function emptyFrame(id){return {id,h:0,p:0,n:0,b:Array(21).fill(0)}}
function take(h,key,amount,order){
 for(const j of order){let f=h.frames[j];if(!f)continue;let q=Math.min(amount,f[key]);f[key]-=q;amount-=q;if(amount<.00001)break}
 return amount
}
function put(h,key,amount,order,limit=Infinity){
 for(const j of order){
  let f=h.frames[j];if(!f)continue;let unit=key==='p'?2:capacity(f),q=Math.min(amount,free(f)*unit,limit)
  f[key]+=q;amount-=q;if(amount<.00001)break
 }
 return amount
}
function foundHive(h,name,queen,r){
 Object.assign(h,{name,stock:queen,workers:queen.genes.slice(),age:range(r,2,26),queenDay:-50,
  growth:range(r,15,46),alarm:0,call:null,resolved:0,cool:0,shade:0,screen:0,insulated:0,returns:0,queenDue:0,
  focus:range(r,2,7),busy:0,drift:r(),lastFlight:0,loss:0,swarms:0,
  activity:0,breakUntil:0})
 return h
}
function initialHive(i,r,name,q,role,bad){
 const h=foundHive({id:i,bees:range(r,...[[15600,20000],[21100,25700],[27000,31800]][role]),mite:bad?3.1+r()*1.4:.38+r()*1.74,
  queen:4,feed:0,treat:0,check:0,count:0,visited:0,picked:0,frames:Array.from({length:role===0?20:30},(_,j)=>emptyFrame(j))},name,q,r)
 const strong=h.bees/24000
 h.growth+=role*10
 const width=range(r,3,5),split=.22+r()*.3
 for(let d=0;d<21;d++){
  let eggs=Math.round((760+5*q.genes[0])*strong*(.85+.31*r())*(.94+.12*Math.sin(h.drift*10+d/4)))
  const row=mid.slice(0,width*2).flatMap(j=>[j,j+10])
  const weights=row.map(j=>(j>=10?split:1-split)*Math.exp(-Math.abs(j%10-4.5)*.44)*(.59+r()*.82))
  const norm=sum(weights)
  row.forEach((j,k)=>{
   const f=h.frames[j];f.b[d]=Math.min(Math.floor(eggs*weights[k]/norm),Math.floor(free(f)*cap*.6))
  })
 }
 h.queen=mid[range(r,0,4)]+(r()<split?10:0)
 put(h,'p',.72+r()*1.62,[2,7,13,16,4,17,5,12,14,15],.22+r()*.19)
 const reserve=5.6+r()*4.2+role*2.1
 put(h,'h',reserve,[0,9,10,19,1,8,11,18,2,7,12,17].concat(nest),1.78+r()*.86)
 put(h,'h',r()*1.6+(role===2?2.2:0),sup,2.26)
 put(h,'n',.48+r()*1.56,shuffle(edges,r),.25)
 h.history=[stats(h)]
 return h
}
function startGame(seed=roll(),legacy=null){
 const r=stream(seed),q=shuffle(lines.map((_,i)=>i),r),names=shuffle(colonyNames,r),roles=shuffle([0,1,2],r),bad=range(r,0,2)
 const opening=shuffle(['mites','mites','mites','stores',legacy?'mites':'loss','swarm','congestion','dearth'],r)[0]
 if(legacy){
  const id=q.indexOf(legacy.id)
  ;[q[0],q[id]]=[q[id],q[0]]
 }
 const hives=roles.map((role,i)=>initialHive(i,r,names[i],lineage(q[i],r,i===0?legacy:null),role,opening==='mites'&&i===bad))
 const game={day:1,harvest:0,scene:3,still:matchMedia('(prefers-reduced-motion: reduce)').matches,log:[],hives,seed}
 prepareSeason(game)
 const h=hives[opening==='swarm'||opening==='congestion'?roles.indexOf(2):opening==='stores'?roles.indexOf(0):bad]
 if(opening==='stores')take(h,'h',total(h,'h')-3.65,edges)
 if(opening==='swarm')h.growth=95
 if(opening==='congestion')h.growth=81
 if(opening==='loss'){
  h.queen=null;h.loss=1
  for(const f of h.frames)thinBrood(f,0,0)
 }
 if(opening==='dearth')take(h,'p',total(h,'p')-.26,nest)
 h.call={kind:opening,since:1,due:opening==='mites'?5:4}
 if(opening==='swarm')h.call.frame=h.frames.slice(0,20).sort((a,b)=>brood(b)-brood(a))[0].id
 h.lastCase=opening;h.history[0]=stats(h)
 game.log.push([1,title(h)+' · '+concern[opening]+'. Check your inbox for details.'])
 if(legacy)game.log.push([1,title(hives[0])+' · A daughter of '+stockLabel(legacy)+' is laying this spring.'])
 return game
}
// id is local to a hive and links its queen and field reports to a comb.
// A permanent mark travels with the actual frame, including between colonies.
function stampFrames(game,frames){
 for(const f of frames){f.mark??=game.nextMark++;restoreBrood(f)}
}
function restoreMarks(game){
 // Old reservations only recorded the box size. Allocate contents once,
 // without spending another supply or changing any installed frame marks.
 if(game.carriedBox&&!game.boxFrames)game.boxFrames=foundationSet(game,game.carriedBox)
 const frames=game.hives.flatMap(h=>h.frames)
 if(game.boxFrames)frames.push(...game.boxFrames)
 for(const box of game.shedBoxes||[])frames.push(...box.frames)
 if(game.carriedFrame)frames.push(game.carriedFrame)
 if(game.shedFrames)frames.push(...game.shedFrames)
 game.nextMark=Math.max(1,game.nextMark||1,...frames.map(f=>Number.isSafeInteger(f.mark)?f.mark+1:1))
 const used=new Set()
 for(const f of frames){
  if(!Number.isSafeInteger(f.mark)||f.mark<1||used.has(f.mark))f.mark=game.nextMark++
  used.add(f.mark);restoreBrood(f)
 }
 // Box tags are independent of the frames. A frame may be replaced later.
 const rack=game.shedBoxes||[],tags=new Set()
 const known=game.hives.flatMap(h=>h.boxTags||[]).concat(game.boxTag,rack.map(b=>b.tag))
 game.nextBox=Math.max(1,game.nextBox||1,...known.filter(Number.isSafeInteger).map(n=>n+1))
 function claim(n){
  if(!Number.isSafeInteger(n)||n<1||tags.has(n))n=game.nextBox++
  tags.add(n);return n
 }
 for(const h of game.hives)h.boxTags=Array.from({length:boxCount(h)},(_,i)=>claim(h.boxTags?.[i]))
 if(game.carriedBox)game.boxTag=claim(game.boxTag)
 for(const b of rack)b.tag=claim(b.tag)
}
function frameMark(f){return '#'+String(f.mark).padStart(3,'0')}
function prepareSeason(game){
 if(game.seasonVersion===5)return restoreMarks(game)
 game.seed??=roll()
 const r=stream(game.seed,3,72),ids=shuffle(lines.map((_,i)=>i),r),names=shuffle(colonyNames,r)
 game.forecast=seasonWeather(game.seed)
 game.hives.forEach((h,i)=>{
  expandHive(h)
  if(!h.stock){
   foundHive(h,names[i],lineage(ids[i],r),r)
   const kind=!h.bees?'':h.queen===null?'loss':h.mite>=2.96&&!h.treat?'mites':total(h,'h')<4?'stores':''
   if(kind&&game.day<=40){h.call={kind,since:game.day,due:Math.min(game.day+3,42)};h.lastCase=kind}
  }
 })
 restoreMarks(game)
 Object.assign(game,{seasonVersion:5,supplies:3,completed:0,delivered:0,claims:[],dispatches:[],tallies:{},orders:shuffle(['tea','market','bakery'],r)})
}
function note(msg){G.log.unshift([eventDate(),msg])}
function memo(h,msg){
 note(title(h)+' · '+msg)
 G.dispatches.unshift({day:eventDate(),i:h.id,msg})
 G.dispatches.length=Math.min(12,G.dispatches.length)
}
function record(h){h.history[G.day-1]=stats(h)}
const tally=k=>G.tallies[k]=(G.tallies[k]||0)+1
const danger=h=>h.call?.kind
const concern={chalk:'Chalkbrood',sac:'Sacbrood',skunk:'Skunk raid',bear:'Bear damage',mites:'Check Varroa',swarm:'Queen cells',loss:'Queen missing',raid:'Robbing',heat:'Bearding',dearth:'Low pollen',storm:'Storm damage',flow:'Nectar rush',cold:'Cold snap',wasps:'Wasps at entrance',stores:'Low stores',fall:'Brood slowing',congestion:'Brood nest full'}
function issue(h){
 if(!h.bees)return 'Colony lost'
 if(h.call)return concern[danger(h)]
 if(h.queenDue)return h.caged?'Queen in cage':'Queen developing'
 if(total(h,'h')+h.feed<(boxCount(h)===1?1.3:5))return 'Low stores'
 if(h.treat)return 'Mite care underway'
 if(h.queen===null)return h.queenDue?'Queen developing':'Queen missing'
 if(h.recheck)return 'Recheck Varroa'
 if(h.mite>=2.85)return h.check&&h.count>=9?'High Varroa':'Check Varroa'
 if(total(h,'p')<.3)return 'Low pollen'
 if(h.growth>77)return 'Swarm risk'
 if(wantsSuper(h))return 'Ready to expand'
 if(sum(h.frames.map(free))<.45)return 'Short on space'
 return ''
}
function tone(h){
 if(!h.bees)return 0
 return clamp((92-h.workers[3])*.012+(h.queen===null&&!h.caged?.72:0)+h.alarm*.27+(weather(G.day).icon==='rain'?.4:0)+(['raid','wasps','skunk','bear'].includes(danger(h))?1.55:0),0,2.9)
}
function recruitment(h){
 if(!h.bees||!h.scouted)return 0
 let strength=0
 for(const key of ['n','p']){
  const route=h.scouted[key]
  if(route&&route.from<=G.day&&G.day<=route.until)
   strength+=route.amount/(key==='n'?.26:.095)
 }
 return Math.min(.58,strength*.21)
}
function traffic(h){
 if(!h.bees)return 0
 const w=weather(G.day)
 return clamp((h.bees/26000)*(.52+h.workers[1]/118)*(.32+.64*w.flow)*(w.icon==='rain'?.31:1)*(G.light==='dusk'?.28:1)*(1+recruitment(h))+(danger(h)==='raid'?.7:0),.06,2.2)
}
function raise(h,kind,days){
 if(h.call||!h.bees||G.day>40)return
 h.call={kind,since:G.day,due:Math.min(42,G.day+days)}
 if(kind==='swarm')h.call.frame=h.frames.slice(0,20).sort((a,b)=>brood(b)-brood(a))[0].id
 h.lastCase=kind
 memo(h,concern[kind]+' · Respond by '+calendarDay(h.call.due)+'.')
}
function resolve(h,text,credit=true){
 if(h.call&&credit){G.completed++;h.resolved++}
 h.call=null;h.cool=G.day+3
 memo(h,text)
}
function introduce(h,stock,delay){
 h.caged=false
 h.stock=stock;h.age=0;h.queenDay=G.day;h.queen=delay?null:h.frames[mid[0]].id;h.queenDue=delay?G.day+delay:0
 h.growth=8;h.alarm=0;h.sighted=false;h.loss=0
}
function daughter(h,donor=h){
 const q=donor.stock,r=stream(G.seed,G.day,70+h.id)
 return lineage(q.id,r,q)
}
function youngBrood(h){return sum(h.frames.map(f=>sum(f.b.slice(0,5))))}
function loseQueen(h){
 h.queen=null;h.queenDue=0;h.loss=G.day;h.sighted=false;h.growth=0
}
// Visit numbers remain the unit for existing prices, reports and history.
// A fractional date is used only for display and dated journal entries.
const visitDays=5,lastVisit=42,autumnDay=(lastVisit-1)*visitDays,yearDays=365
const dateFormat=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
const dateAt=offset=>dateFormat.format(Date.UTC(2025,3,1+offset))
const calendarDay=day=>G.calendar?dateAt(Math.round((day-1)*visitDays)):'day '+day
const daysToVisit=()=>G.day>=lastVisit?0:visitDays-(G.visitStep||0)
const elapsedDays=()=>G.winter?autumnDay+G.winter.days:(G.day-1)*visitDays+(G.visitStep||0)
const today=()=>G.calendar?dateAt(elapsedDays()):calendarDay(G.day)
let advancingDate
const eventDate=()=>advancingDate??(G.day+(G.visitStep||0)/visitDays)
const rounds=days=>G.calendar?Math.ceil(days/5):days
const severe=kind=>['bear','skunk','sac','chalk','wasps','raid','mites','loss','stores','dearth'].includes(kind)
function deadout(h,why){
 h.bees=0;loseQueen(h);h.call=null;h.treat=0;h.caged=false;h.reason=why
 for(const f of h.frames){f.b.fill(0);delete f.areas}
 memo(h,'Colony lost · '+why+'.');record(h)
}
function overdue(h){
 const kind=danger(h)
 if(!kind||G.day<=h.call.due)return
 if(G.calendar&&severe(kind)&&!(kind==='loss'&&youngBrood(h))){
  const strike=h.call.strike=(h.call.strike||0)+1
  if(strike>=3)return deadout(h,concern[kind]+' left unresolved')
  h.bees=Math.round(h.bees*(['skunk','bear','wasps','raid'].includes(kind)?.74:.84))
  if(['bear','wasps','raid'].includes(kind))take(h,'h',1.8,edges)
  if(kind==='mites')h.mite=Math.min(12,h.mite*1.12)
  h.call.due=Math.min(42,G.day+1)
  memo(h,concern[kind]+' · '+(strike===2?'Last chance before collapse.':'Workers lost. The threat is getting worse.'))
  return
 }
 let text
 switch(kind){
  case 'swarm':{
   const lost=Math.round(h.bees*.42)
   h.bees-=lost;h.swarms++;take(h,'h',1.2,center)
   introduce(h,daughter(h),rounds(range(stream(G.seed,G.day,h.id),14,21))+Number(!!G.calendar))
   text=lost.toLocaleString()+' bees swarmed with their queen. A daughter may start laying on '+calendarDay(h.queenDue)+'.';break}
  case 'loss':
   if(youngBrood(h)){introduce(h,daughter(h),rounds(23)+Number(!!G.calendar));text='The bees started an emergency queen. Laying pauses until '+calendarDay(h.queenDue)+'.'}
   else text='No young larvae remain. A new queen is needed.'
   break
  case 'mites':h.mite=Math.min(12,h.mite*1.16);text='Mite pressure climbed. Sample and start care in Tools.';break
  case 'heat':h.bees=Math.round(h.bees*.95);h.breakUntil=G.day+1;text='Comb overheated. Brood rearing paused for two turns.';break
  case 'raid':case 'wasps':take(h,'h',kind==='raid'?3.1:1.6,edges);h.bees=Math.round(h.bees*.945);h.mite=Math.min(12,h.mite+.41);text='Fighting at the entrance cost workers and stores.';break
  case 'storm':case 'cold':for(let f of h.frames)for(let i=0;i<9;i++)thinBrood(f,i,Math.floor(f.b[i]*.7));text='Chilled brood left gaps in the young larvae.';break
  case 'dearth':case 'stores':h.breakUntil=G.day+2;text='The colony cut back on brood for three turns.';break
  case 'congestion':h.growth=Math.min(100,h.growth+17);text='The brood nest tightened. Swarm pressure increased.';break
  default:text='The short bloom ended without extra forage.'
 }
 resolve(h,text,false)
}
function dailyCall(h,w,r){
 if(h.call||!h.bees||G.day>40)return
 if(h.queen===null&&!h.queenDue&&(!h.loss||G.calendar)){h.loss=G.day;return raise(h,'loss',3)}
 if(total(h,'h')+h.feed<(boxCount(h)===1?1.2:3)&&(G.calendar||h.lastCase!=='stores'))return raise(h,'stores',2)
 if(h.queen!==null&&h.growth>=92&&G.day<=30&&h.bees>17500)return raise(h,'swarm',G.calendar?1:3)
 if(G.calendar){
  if(!h.treat&&h.mite>=2.96)return raise(h,'mites',2)
  if(h.cool<=G.day&&G.day>2&&G.day<39){
   const risks=[]
   if(total(h,'b')>2000&&h.cleanUntil<G.day){
    if(G.day<20||w.icon==='rain')risks.push('chalk')
    if(G.day<28)risks.push('sac')
   }
   if(h.guardUntil<G.day)risks.push('skunk','bear')
   if(G.day>=27&&h.screen<G.day)risks.push('wasps','wasps','wasps','wasps')
   const chance=.043+(G.day>=27?.048:0)+(100-h.workers[4])*.00047
   if(risks.length&&r()<chance)return raise(h,risks[Math.floor(r()*risks.length)],2)
  }
  if(wantsSuper(h)&&boxCount(h)===1&&h.lastCase!=='congestion'&&h.cool<=G.day)return raise(h,'congestion',3)
 }
 if(h.cool>G.day||h.lastEvent===G.day||G.hives.filter(f=>f.call).length>=2)return
 if(h.queen!==null&&G.day>5&&G.day<37&&r()<.001+Math.max(0,h.age-13)*.0012+h.mite*.00065){
  loseQueen(h);return raise(h,'loss',3)
 }
 if(!h.treat&&!h.recheck&&h.mite>=2.96&&h.lastCase!=='mites')return raise(h,'mites',3)
 const choice=[]
 if(w.icon==='rain'){choice.push('storm');if(h.insulated<G.day&&h.bees<27000)choice.push('cold')}
 if(w.temp>=29&&h.shade<G.day)choice.push('heat','heat')
 if(w.flow>1.02)choice.push('flow')
 if((h.growth>62||wantsSuper(h))&&(!G.calendar||h.bees>13000)&&G.day<28&&h.queen!==null)choice.push('congestion')
 if((w.dry||G.day>29||h.feed)&&h.screen<G.day)choice.push('raid')
 if(G.day>29&&h.screen<G.day)choice.push('wasps')
 if(total(h,'p')<.46||w.dry)choice.push('dearth')
 if((r()<.165||G.day===2&&!G.completed)&&choice.length){
  const event=shuffle(choice,r).find(k=>k!==h.lastCase)
  if(event)raise(h,event,event==='raid'||event==='heat'?1:2)
 }
}
// Brood moves one age band every day. New workers gradually take on the
// replacement queen's characteristics as her offspring start emerging.
function evolve(h,w,step=0){
 if(!h.bees){if(!step)record(h);return}
 if(!step)overdue(h)
 if(!h.bees)return
 const r=stream(G.seed,G.day,10+h.id+step*100)
 if(h.queenDue&&G.day>=h.queenDue&&(!G.calendar||step>=(h.caged?2:4))){
  h.queenDue=0;h.caged=false;h.queenDay=G.day;h.queen=h.frames[4].id
  memo(h,'The new queen is laying. Look for fresh eggs in the brood nest.')
 }
 const condition=danger(h)
 const sick=['chalk','sac'].includes(condition)
 const attack=['skunk','bear','wasps','raid'].includes(condition)
 const a=h.bees,young=total(h,'b'),s=h.workers,lay=h.stock.genes[0]
 const weatherFactor=w.temp<18?.62+s[6]/174:w.temp>=30&&h.shade<G.day?.68:1
 const collect=(G.calendar?(attack?.51:1)*(G.day>=33?.84:1.02):1)*w.flow*weatherFactor*(boxCount(h)===4&&a<24500?.87:1)*clamp(a/25000,.09,1.85)*(.49+s[1]/124)*clamp(1-(h.mite-1)*.062,.34,1)*
  (h.screen>=G.day?.92:1)*(h.busy>=G.day?.68:1)*(h.returns>=G.day?1.38:1)*(.86+.29*r())*(1-h.alarm*.044)
 let need=(.07+a/156000+young/174000)*(1.29-s[2]*.0043)*(w.temp<16&&h.insulated<G.day?1.16:1)
 if(G.calendar){
  let wax=clamp(a/26000,.24,1.4)*(h.feed>0?.4:.23)*clamp(w.flow+.3,.5,1.45)
  if(h.feed||total(h,'h')>.24||collect>.18){
   for(const j of center){
    const f=h.frames[j]
    if(!f||f.drawn==null||f.drawn>=1)continue
    const inc=Math.min(wax,1-f.drawn)
    f.drawn+=inc;wax-=inc;need+=inc*.08
    if(wax<=0)break
   }
  }
 }
 const used=Math.min(h.feed,need);h.feed-=used
 const hungry=take(h,'h',need-used,center)>.0001
 const lowP=take(h,'p',young*.0000048,center)>.0001
 let emerge=0
 for(const [i,f] of h.frames.entries()){
  const ripe=f.n*(w.icon==='rain'?.32:.55+s[1]*.0016);f.n-=ripe;f.h+=ripe
  if(sick){const d=condition==='sac'?7:10;thinBrood(f,d,Math.round(f.b[d]*.38))}
  emerge+=Math.round(ageBrood(f)*(Math.abs(i%10-4.5)>3?.68:.97))
  if(hungry||lowP)for(let d=1;d<8;d++)thinBrood(f,d,Math.floor(f.b[d]*(hungry?.79:.92)))
 }
 const dead=(G.calendar?(G.day>31?.016:.023)+(attack?.022:0):.0255)+.001*r()+Math.max(0,h.mite-1.9)*.009+(hungry?.12:0)
 h.bees=Math.round(a*(1-dead)+emerge*clamp(1-h.mite*.033,.32,1))
 if(h.bees<3000)return deadout(h,hungry?'Starvation':condition?concern[condition]:h.queen===null?'Queen failure':h.mite>=3?'Varroa':'Too few workers')
 if(h.queen!==null&&G.day-h.queenDay>=rounds(21))for(let i=0;i<s.length;i++)s[i]+=(h.stock.genes[i]-s[i])*clamp(emerge/h.bees,0,.15)
 if(h.treat&&step===0){h.mite*=.46+.09*r();h.treat--;if(!h.treat){h.recheck=true;h.lastCase='';memo(h,'Mite care finished. Check again to measure the change.')}}
 else if(!h.treat)h.mite=Math.min(12,h.mite*(1+(.017+young/750000)*(1.56-s[4]/94)*(G.calendar?.48:1))+r()*(G.calendar?.003:.015))
 let laid=0
 if(h.queen!==null&&G.day>h.breakUntil){
  const season=G.calendar?(G.day>36?.24:G.day>31?.5:G.day>27?.82:G.day<10?.89:1.06):w.season==='Autumn'?.46:w.season==='Spring'?.94:1
  let eggs=Math.floor(season*(640+lay*11.2)*clamp(h.bees/(G.calendar?14200:21200),.24,1.18)*clamp(total(h,'p')/.66,.15,1)*(hungry?.07:1)*clamp(1-(h.age-12)*.014,.68,1)*(.9+.21*r()))
  const top=r()<.39?10:0,c=clamp(h.focus+range(r,-2,2),2,7)
  h.focus=c
  const rank=nest.filter(j=>h.frames[j]).map(j=>({j,d:Math.abs(j%10-c)+Math.abs(Math.floor(j/10)-top/10)*2.4+r()*2})).sort((a,b)=>a.d-b.d)
  for(let {j} of rank){
   const f=h.frames[j],n=Math.min(eggs,Math.floor(free(f)*cap),range(r,159,362))
   if(n&&!laid)h.queen=f.id
   layBrood(f,n);laid+=n;eggs-=n;if(!eggs)break
  }
 }
 // Each day's collection resolves when the calendar advances.
 const bonus=k=>{
  const f=h.scouted?.[k]
  if(!f||G.day<=f.from||G.day>f.until+1)return 0
  return f.amount*(w.icon==='rain'?.28:1)*clamp(h.bees/15000,.2,1)
 }
 const nectar=collect*.92
 const pollen=Math.min(.185*collect,Math.max(0,2.56-total(h,'p')))
 const pollenFrames=[2,17,7,12,3,16,6,13,4,15]
 put(h,'p',pollen,pollenFrames,.074)
 const food=Math.min(collect*.92,Math.max(0,10-total(h,'h'))*.37)
 put(h,'n',food,nest.slice().reverse(),.28)
 put(h,'n',nectar-food,edges,.92)
 // Store the extra forage only where comb is still available.
 const p=Math.min(bonus('p'),Math.max(0,2.8-total(h,'p'))),n=bonus('n')
 const scoutP=p?Math.max(0,p-put(h,'p',p,pollenFrames,.085)):0
 const scoutN=n?Math.max(0,n-put(h,'n',n,edges,.3)):0
 if(h.scouted){
  if(!step||h.scoutReturn?.day!==G.day)h.scoutReturn={day:G.day,p:0,n:0,active:bonus('p')+bonus('n')>0}
  h.scoutReturn.p+=scoutP;h.scoutReturn.n+=scoutN
 }
 const pressure=(boxCount(h)===1?3.1:boxCount(h)===2?1.35:boxCount(h)===4?-1.3:0)+(h.bees-21000)/5700+young/19000+s[5]/25-3.5+(w.flow>1?.9:0)
 h.growth=clamp(h.growth+(h.queen===null||G.day>29?-9:(pressure+1.4*(r()-.5))*(G.calendar?.42:1)),0,100)
 h.lastFlight=(step?h.lastFlight:0)+nectar+scoutN;h.activity=(step?h.activity:0)+laid
 if(G.calendar&&step<4)return
 if(h.queen!==null&&G.day>h.queenDay&&(G.day-h.queenDay)%rounds(30)===0)h.age++
 h.alarm=Math.max(0,h.alarm-1.5)
 dailyCall(h,weather(G.day),r)
 record(h)
}
// One tick for the entire yard. Use the original target visit and substep
// for seeded draws, including when a save resumes between two visits.
function calendarTick(){
 if(G.winter)return winterTick()
 if(G.day>=lastVisit)return false
 const step=G.visitStep||0,visit=G.day+1,w=weather(G.day)
 const finish=!G.calendar||step===visitDays-1
 advancingDate=finish?visit:G.day+(step+1)/visitDays
 G.day=visit
 try{
  if(!step&&G.calendar)G.visitWorkers=G.hives.map(h=>h.bees)
  if(finish&&G.calendar&&visit%3===1){G.supplies+=2;note('Equipment delivery · +2 supplies.')}
  for(const h of shuffle(G.hives,stream(G.seed,visit,38))){
   evolve(h,w,step)
   if(finish&&G.calendar&&G.visitWorkers[h.id]<20000&&h.bees>=20000)memo(h,'20,000 workers · Check the brood nest for space.')
  }
 }finally{
  advancingDate=undefined
  if(finish){delete G.visitStep;delete G.visitWorkers}
  else{G.day--;G.visitStep=step+1}
 }
 return true
}
function nextDay(){
 if(G.winter||G.day>=lastVisit)return
 const n=G.calendar?daysToVisit():1
 for(let i=0;i<n;i++)calendarTick()
}
// A deliberate single visit can pass a deadline. Longer jumps always
// stop on a new report, a deadline, a lost colony or a pending mite check.
const fieldHold=()=>G.hives.some(h=>h.call?.due<=G.day||h.recheck&&h.bees)
const visitSpan=()=>daysToVisit()+(daysToVisit()===1?' day':' days')
function advanceField(days){
 const start=elapsedDays()
 if(G.winter||!Number.isInteger(days)||days<1||days>autumnDay)return 0
 const fast=days>daysToVisit()
 if(fast&&fieldHold())return 0
 const seen=G.hives.map(h=>[h.call,h.recheck,!!h.bees])
 for(let i=0;i<days&&calendarTick();i++){
  if(fast&&G.hives.some((h,j)=>h.call!==seen[j][0]||h.call?.due<=G.day||
   h.bees&&h.recheck&&!seen[j][1]||!h.bees&&seen[j][2]))break
 }
 return elapsedDays()-start
}
function ready(h){return h.bees>=12000&&total(h,'h')>=10&&h.mite<3&&h.queen!==null&&!severe(danger(h))}
function canPick(h,f){return !!f&&!!h.bees&&!h.treat&&h.queen!==f.id&&!brood(f)&&f.h>=(f.id>=20?2:2.5)&&total(h,'h')-f.h>=5}
function pick(h,f){
 if(!canPick(h,f))return
 const amount=f.h;h.picked+=amount;G.harvest+=amount;f.h=0
 if(danger(h)==='congestion'||danger(h)==='flow')resolve(h,'A harvested frame opened up space for nectar.')
 h.growth=Math.max(0,h.growth-6)
 memo(h,'Harvested '+amount.toFixed(1)+' kg of honey.');record(h)
}


function boxCount(h){return h.frames.length/10}
function boxName(h,i){return ['Lower brood box','Upper brood box',boxCount(h)===4?'Lower super':'Honey super','Upper super'][i]}
function wantsSuper(h){
 if(!h.bees||boxCount(h)>=4||G.day>31)return false
 if(boxCount(h)===1)return occupiedFrames(h)>=7||h.bees>=15500
 return boxCount(h)===2?h.bees>=19500&&total(h,'h')>=8:h.bees>=25500&&sum(h.frames.slice(20).map(f=>f.h+f.n))>=11
}
function occupiedFrames(h){return h.frames.slice(0,10).filter(f=>(f.drawn??1)>.72&&((f.drawn??1)-free(f))>.22).length}
// Away from a colony the local id only identifies the frame depth.
// Permanent marks are allocated on checkout, before walking to the hive.
function foundationSet(game,kind){
 const base=kind==='deep'?10:20
 return Array.from({length:10},(_,i)=>({...emptyFrame(base+i),drawn:game.calendar?.08:1}))
}
const frameDepth=f=>f.id<20?'deep':'super'
const frameSize=f=>f.id<20?'Deep':'Super'
const drawnLabel=f=>f.drawn===0?'Foundation':Math.round(100*(f.drawn??1))+'% drawn'
function takeSpare(kind){
 if(G.carriedBox||G.carriedFrame)return false
 if(kind==='deep'||kind==='super'){
  if(G.supplies<1)return false
  const f={...emptyFrame(kind==='deep'?0:20),drawn:1}
  stampFrames(G,[f])
  G.supplies--;G.carriedFrame=f;G.frameReceipt=f.mark
 }else{
  const i=G.shedFrames?.findIndex(f=>f.mark===kind)??-1
  if(i<0)return false
  G.carriedFrame=G.shedFrames.splice(i,1)[0]
 }
 return true
}
function returnSpare(mark){
 const f=G.carriedFrame
 if(!f||mark!==f.mark)return false
 if(G.frameReceipt===mark)G.supplies++
 else (G.shedFrames??=[]).push(f)
 delete G.carriedFrame;delete G.frameReceipt
 return true
}
function combRestricted(h){return h.treat||h.mite>=3||['chalk','sac'].includes(danger(h))}
function spareBlock(h,f){
 const spare=G.carriedFrame
 if(!spare||!h||!f||!h.frames.includes(f))return 'Select a frame first.'
 if(frameDepth(spare)!==frameDepth(f))return 'Choose a '+frameDepth(spare)+' frame of the same size.'
 if(!h.bees)return 'Leave equipment from a lost colony in place.'
 if(combRestricted(h))return 'Check the colony’s health and finish mite care before moving comb.'
 if(f.id===h.queen||h.caged&&f.id===4||f.id===h.call?.frame)return 'Leave the queen, cage and queen cells in place.'
 if(brood(f))return 'Leave developing brood in the hive.'
 if(f.h||f.n||f.p)return 'Choose a frame without honey, nectar or pollen.'
 return ''
}
function spareSlot(h){
 // A partially drawn frame benefits most. Break ties near the centre.
 let best=-1
 for(const i of center){
  const f=h.frames[i]
  if(f&&!spareBlock(h,f)&&(best<0||(f.drawn??1)<(h.frames[best].drawn??1)))best=i
 }
 return best
}
function spareQuote(h,i){return [h.id,i,h.frames[i].mark,G.carriedFrame.mark].join('-')}
function fitSpare(h,i,quote){
 const f=h?.frames[i]
 if(!G.hives.includes(h)||!Number.isInteger(i)||spareBlock(h,f)||quote!==spareQuote(h,i))return false
 const spare=G.carriedFrame
 // One exchange. No free slot or duplicate object can reach the save.
 spare.id=f.id;h.frames[i]=spare;G.carriedFrame=f
 delete G.frameReceipt
 memo(h,'Fitted '+frameMark(spare)+' in '+boxName(h,Math.floor(i/10)).toLowerCase()+', slot '+(i%10+1)+'. Carrying '+frameMark(f)+'.')
 return true
}
const boxTag=n=>'B'+String(n).padStart(2,'0')
function carriedFor(h){
 return G.carriedBox===(boxCount(h)===1?'deep':'super')
}
function clearBox(){
 delete G.carriedBox;delete G.boxFrames;delete G.boxTag;delete G.usedBox
}
function carryBox(kind){
 if(kind==='return'){
  if(!G.carriedBox)return false
  if(G.usedBox)(G.shedBoxes??=[]).push({tag:G.boxTag,kind:G.carriedBox,frames:G.boxFrames})
  else G.supplies++
  clearBox()
  return true
 }
 if(G.carriedBox||G.carriedFrame)return false
 if(Number.isInteger(kind)){
  const i=G.shedBoxes?.findIndex(b=>b.tag===kind)??-1
  if(i<0)return false
  const [box]=G.shedBoxes.splice(i,1)
  G.carriedBox=box.kind;G.boxFrames=box.frames;G.boxTag=box.tag;G.usedBox=true
  return true
 }
 if(!['deep','super'].includes(kind)||G.supplies<1)return false
 G.boxFrames=foundationSet(G,kind);stampFrames(G,G.boxFrames)
 G.supplies--;G.carriedBox=kind;G.boxTag=G.nextBox++
 return true
}
function removalBlock(h){
 if(boxCount(h)<2)return 'The bottom deep stays on the stand.'
 if(G.carriedBox||G.carriedFrame)return 'Return your equipment to the shed first.'
 if(!h.bees||combRestricted(h))return 'Keep this stack in place until the colony is healthy.'
 for(const [j,f] of h.frames.slice(-10).entries()){
  const slot='Slot '+(j+1)+' · '+frameMark(f)
  if(f.id===h.queen||h.caged&&f.id===4||f.id===h.call?.frame)return slot+' holds the queen, her cage or queen cells.'
  if(brood(f))return slot+' contains developing brood.'
  if(f.h||f.n||f.p)return slot+' still holds food.'
 }
 return ''
}
function removalQuote(h){
 return [h.id,h.boxTags.at(-1),...h.frames.slice(-10).map(f=>f.mark)].join('-')
}
function removeBox(h,quote){
 if(!G.hives.includes(h)||removalBlock(h)||quote!==removalQuote(h))return false
 const n=boxCount(h)
 // Restoring recently removed space cannot be farmed for swarm relief.
 h.maxBoxes=Math.max(h.maxBoxes||0,n)
 G.carriedBox=n===2?'deep':'super'
 G.boxTag=h.boxTags.pop();G.boxFrames=h.frames.splice(-10);G.usedBox=true
 memo(h,'Removed empty '+boxTag(G.boxTag)+' with all ten frames.')
 return true
}
function canFitBox(h){
 if(!h.bees||boxCount(h)>=4)return false
 return carriedFor(h)?!G.usedBox||!combRestricted(h):G.supplies>0
}
function installSuper(h){
 if(!canFitBox(h))return false
 const base=h.frames.length,packed=carriedFor(h)
 const frames=packed?G.boxFrames:foundationSet(G,base===10?'deep':'super')
 if(!frames||frames.length!==10)return false
 const tag=packed?G.boxTag:G.nextBox++
 if(packed)clearBox()
 else G.supplies--
 stampFrames(G,frames)
 frames.forEach((f,i)=>{f.id=base+i;h.frames.push(f)})
 h.boxTags.push(tag)
 if(boxCount(h)>(h.maxBoxes||0)){
  h.growth=Math.max(0,h.growth-21)
  tally('expand')
 }
 const msg='Fitted '+boxTag(tag)+(base===10?' as a second deep brood box.':' as a honey super.')
 if(danger(h)==='congestion')resolve(h,msg)
 else memo(h,msg)
 record(h);return true
}
