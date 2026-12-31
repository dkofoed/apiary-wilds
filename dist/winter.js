// The 42nd visit is October 23. Keep its history and goals intact while
// the same frames, workers and queens advance to the following April 1.
// Climate and consumption rates are game balance parameters.
const winterLength=yearDays-autumnDay
function winterWeather(day){
 const r=stream(G.seed,day,907)
 const front=stream(G.seed,Math.floor(day/5),903)()
 const thaw=Math.abs(day-71)/88
 const temp=Math.round(4+8*thaw*thaw+(front-.5)*12+(r()-.5)*5)
 const wet=r()<(front<.36?.68:.38)
 const snow=wet&&temp<=1
 const bloom=day>=133&&temp>=10&&!wet
 return {temp,wet,snow,bloom,desc:snow?'Snow':wet?'Rain':bloom?'Willow bloom':temp<0?'Frost':'Clear'}
}
function startWinter(){
 if(G.day!==lastVisit||G.winter)return false
 G.winter={days:0,ready:G.hives.filter(ready).length,colonies:G.hives.map(h=>({
  start:h.bees,initial:total(h,'h')+h.feed,used:0,fed:0,hungry:0,
  wrap:h.insulated>=G.day,centre:h.queen==null?4:h.frames.findIndex(f=>f.id===h.queen)%10,
  risk:h.call&&severe(h.call.kind)?h.call.kind:null
 }))}
 return true
}
// A maximum of four box counts, ten positions and four temperature bands.
// Cache only slot indices. Quantities always come from the current frames.
const winterSlots=new Map()
function winterReach(h,c,w){
 // A cold cluster can climb to stores above it, but cannot freely
 // cross cold, empty comb. On mild days it can move to another seam.
 const radius=w.temp>=7?9:w.temp>=2?3:h.bees>=11000?2:1
 const key=h.frames.length*100+c.centre*10+radius
 let slots=winterSlots.get(key)
 if(!slots){
  const distance=i=>Math.abs(i%10-c.centre)
  slots=Object.freeze(h.frames.map((_,i)=>i).filter(i=>distance(i)<=radius)
   .sort((a,b)=>distance(a)-distance(b)||a-b))
  winterSlots.set(key,slots)
 }
 let food=h.feed
 for(const i of slots)food+=h.frames[i].h
 return {slots,radius,food}
}
function winterWarning(h,c,w){
 if(!h.bees||G.winter.days===winterLength)return ''
 if(c.hungry&&h.feed===0)return 'Cluster starving'
 const reach=winterReach(h,c,w)
 if(reach.food<.35)return total(h,'h')+h.feed>=.35?'Stores out of reach':'Emergency feed needed'
 if(total(h,'h')+h.feed<2)return 'Low stores'
 if(!c.wrap&&w.temp<1&&h.bees<12000)return 'Small cluster in frost'
 return ''
}
function winterLoss(h,c,reason){
 c.lost=G.winter.days;c.lastSize=h.bees
 h.reason=reason;h.bees=0;h.queen=null;h.queenDue=0;h.call=null;h.caged=false
 for(const f of h.frames){f.b.fill(0);delete f.areas}
}
function winterColony(h,c,w,day){
 if(!h.bees)return
 const workers=h.bees,broodCount=total(h,'b')
 const cold=Math.max(0,7-w.temp)*(c.wrap?.55:1)
 const need=(.031+workers*.0000024+broodCount*.000004+cold*.0027)*(1.23-h.workers[2]*.003)
 const feed=Math.min(need,h.feed);h.feed-=feed
 const {slots}=winterReach(h,c,w)
 const first=slots.find(i=>h.frames[i].h>0)
 if(first!=null&&w.temp>=7)c.centre=first%10
 const deficit=take(h,'h',need-feed,slots)
 c.used+=need-deficit
 c.hungry=deficit>.0001?c.hungry+1:0
 if(c.hungry>=3)return winterLoss(h,c,total(h,'h')>.35?'Cold isolated the cluster from its stores':'Food ran out')
 let emerged=0
 for(const f of h.frames){
  emerged+=ageBrood(f)
  const ripe=f.n*.22;f.n-=ripe;f.h+=ripe
 }
 if(h.treat&&day%5===0){h.mite*=.5;h.treat--}
 if(h.queenDue&&day>=(h.queenDue-lastVisit)*visitDays){
  h.queenDue=0;h.caged=false;h.queen=h.frames[4].id
 }
 const mites=Math.max(0,h.mite-1.5)*.0021
 const chilling=cold*Math.max(0,1-workers/12500)*.002
 const stress=c.risk&&day<=35&&c.risk!=='mites'?.006:0
 const mortality=.0038+mites+chilling+stress+(c.hungry?.13:0)+(h.queen===null?.006:0)
 h.bees=Math.round(workers*(1-mortality)+emerged*.91)
 if(h.bees<3000)return winterLoss(h,c,c.hungry?'Starvation':mites>.004?'High mite pressure':h.queen===null?'Queenless decline':chilling>.004?'Cluster too small to stay warm':'Too few surviving workers')
 if(day%30===0&&h.queen!==null)h.age++
 if(w.bloom){
  const gain=Math.min(1,h.bees/17000)
  put(h,'p',.045*gain,nest);put(h,'n',.09*gain,center)
 }
 // Late-winter brood rearing depends on surviving nurses and pollen.
 take(h,'p',broodCount*.000002,nest)
 if(day>=110&&h.queen!==null&&!c.hungry&&total(h,'p')>.015){
  let eggs=Math.floor((day-109)*9*clamp(h.bees/13000,.25,1)*clamp(total(h,'p')/.35,.1,1))
  for(const j of nest){
   const f=h.frames[j]
   if(!f)continue
   const n=Math.min(eggs,Math.floor(free(f)*cap))
   layBrood(f,n);eggs-=n
   if(!eggs)break
  }
 }
}
function winterTick(){
 const win=G.winter
 if(!win||win.days>=winterLength)return false
 const day=++win.days,w=winterWeather(day)
 for(const h of G.hives)winterColony(h,win.colonies[h.id],w,day)
 return true
}
function winterCare(id,action,day){
 const win=G.winter,h=G.hives[id]
 if(!win||win.days!==day||day>=winterLength||!h?.bees||G.supplies<1)return false
 const c=win.colonies[id]
 if(action==='wrap'&&!c.wrap)c.wrap=true
 else if(action==='feed'&&c.lastFeed!==day){h.feed+=2;c.fed+=2;c.lastFeed=day}
 else return false
 G.supplies--
 return true
}
function advanceWinter(days){
 const win=G.winter
 if(!win||!Number.isInteger(days)||days<1||days>winterLength)return 0
 const start=win.days
 const alerts=()=>{
  const w=winterWeather(win.days)
  return G.hives.map(h=>h.bees?winterWarning(h,win.colonies[h.id],w):'Lost')
 }
 let before=alerts()
 for(let i=0;i<days&&calendarTick();i++){
  const after=alerts()
  if(after.some((s,j)=>s&&s!==before[j]))break
  before=after
  if(G.hives.some(h=>h.bees&&win.colonies[h.id].hungry))break
 }
 return win.days-start
}
