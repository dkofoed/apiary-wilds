// Daily stepping, resumable visits, and a complete year under the same seed.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['colony','season','journey','winter'].map(name=>fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8')).join('\n')
new Function('assert','matchMedia',src+';let G;('+check.toString()+')()')(assert,()=>({matches:false}))
function check(){
 G=activateYear(startGame(3))
 const before=JSON.stringify(G)
 assert.equal(typeof calendarTick,'function','no one-day clock')
 calendarTick()
 assert.equal(today(),'Apr 2')
 assert.equal(G.day,1)
 assert.equal(daysToVisit(),4)
 const partial=JSON.stringify(G)
 G=JSON.parse(partial);prepareSeason(G);activateYear(G)
 assert.equal(JSON.stringify(G),partial)
 nextDay()
 const full=JSON.stringify(G)
 G=JSON.parse(before);nextDay()
 assert.equal(JSON.stringify(G),full)
 assert.equal(today(),'Apr 6')
 assert.equal(startWinter(),false)
 const reload=()=>{G=JSON.parse(JSON.stringify(G));prepareSeason(G);activateYear(G)}
 G=JSON.parse(before)
 const due=Math.min(...calls().map(h=>h.call.due))
 assert(advanceField(autumnDay)<=5*(due-1))
 assert.equal(G.day<=due,true)
 G.hives[0].recheck=true
 assert.equal(advanceField(autumnDay),0)
 G.hives[0].recheck=false
 G.hives[0].call={kind:'mites',due:G.day+1}
 assert.equal(advanceField(autumnDay),5)
 assert.equal(advanceField(autumnDay),0)
 const runWinter=(pace,care=false)=>{
  let turns=0
  while(G.winter.days<winterLength){
   if(care)for(const h of G.hives){
    const c=G.winter.colonies[h.id]
    if(h.bees&&(winterReach(h,c,winterWeather(G.winter.days)).food<.35||total(h,'h')+h.feed<2))winterCare(h.id,'feed',G.winter.days)
   }
   assert(advanceWinter(pace)>0)
   if(++turns===3)reload()
   assert(turns<=winterLength)
  }
  assert.equal(elapsedDays(),365)
  assert.equal(today(),'Apr 1')
  assert.equal(advanceWinter(1),0)
  assert.equal(winterCare(0,'feed',160),false)
  return JSON.stringify(G)
 }
 // Exercise a living colony throughout the year, with the same care
 // decisions on visit boundaries, including a reload during mite care.
 const managed=(seed,daily)=>{
  G=activateYear(startGame(seed));installStock('nuc',true,seed)
  for(let visit=1;visit<=42;visit++){
   const h=G.hives[0]
   if(h.call){
    if(danger(h)==='loss')introduce(h,daughter(h),1)
    if(danger(h)==='mites'){h.treat=3;h.recheck=false}
    responses(h).find(r=>!r[2])?.[3]()
    resolve(h,'care')
   }
   if(wantsSuper(h))installSuper(h)
   if(h.feed+total(h,'h')<3)h.feed+=2
   if(visit===42)break
   if(daily){
    for(let i=0;i<5;i++){
     assert.equal(advanceField(1),1)
     if(i===1&&(h.treat||visit%7===0))reload()
    }
   }else nextDay()
  }
  assert(startWinter())
  return runWinter(daily?1:160,true)
 }
 let lived=0,saved=0,managedAlive=0
 for(let seed=1;seed<=8;seed++){
  const one=managed(seed,true)
  assert.equal(managed(seed,false)===one,true,'managed year '+seed)
  managedAlive+=Number(breeder(G.hives[0]))
  G=activateYear(startGame(seed));G.supplies=25
  for(const type of ['nuc','package','nuc'])installStock(type,false,seed)
  assert.equal(G.hives.length,6)
  const six=JSON.stringify(G)
  for(let i=1;i<42;i++)nextDay()
  assert.equal(today(),'Oct 23')
  const autumn=JSON.stringify(G)
  G=JSON.parse(six)
  for(let i=1;i<=205;i++){
   assert.equal(advanceField(1),1)
   if(i%23===0)reload()
  }
  assert.equal(JSON.stringify(G)===autumn,true,'visit replay '+seed)
  G=JSON.parse(six)
  while(G.day<42)if(!advanceField(autumnDay))nextDay()
  assert.equal(JSON.stringify(G)===autumn,true,'report replay '+seed)
  assert(startWinter());assert(!startWinter())
  const final=runWinter(1)
  G=JSON.parse(autumn);startWinter()
  assert.equal(runWinter(160)===final,true)
  // Matched fall colonies with limited stores and ample emergency supplies.
  G=activateYear(startGame(seed));G.day=42;G.supplies=40
  for(const h of G.hives){
   h.call=null;h.mite=1;h.bees=16000;h.queen=4
   for(const f of h.frames){f.n=f.h=0;f.b.fill(0);delete f.areas}
   for(const i of [0,4,5,9])h.frames[i].h=1.6
  }
  startWinter()
  const snap=JSON.stringify(G),marks=G.hives.flatMap(h=>h.frames.map(f=>f.mark))
  assert.equal(winterReach(G.hives[0],G.winter.colonies[0],{temp:-4}).food,3.2)
  assert.equal(winterReach(G.hives[0],G.winter.colonies[0],{temp:8}).food,6.4)
  const unattended=runWinter(1)
  lived+=G.hives.filter(h=>h.bees).length
  G=JSON.parse(snap)
  assert.equal(runWinter(7)===unattended,true)
  G=JSON.parse(snap)
  const cared=runWinter(1,true)
  saved+=G.hives.filter(h=>h.bees).length
  assert.deepEqual(G.hives.flatMap(h=>h.frames.map(f=>f.mark)),marks)
  for(const h of G.hives){
   const c=G.winter.colonies[h.id]
   assert(h.frames.every(f=>f.h>=0&&f.p>=0&&f.b.every(v=>v>=0)))
   assert(total(h,'h')+total(h,'n')+h.feed+c.used>=c.initial+c.fed-1e-8)
  }
  G=JSON.parse(snap)
  assert.equal(runWinter(160,true)===cared,true,'alert replay '+seed)
  G=JSON.parse(snap)
  assert(winterCare(0,'wrap',0));assert(!winterCare(0,'wrap',0))
  assert(winterCare(0,'feed',0));assert(!winterCare(0,'feed',0))
  assert.equal(G.supplies,38)
  const jump=advanceWinter(160)
  assert(jump>0&&jump<160)
  assert(!winterCare(0,'feed',0))
  G.supplies=0
  assert(!winterCare(0,'feed',jump))
 }
 assert(managedAlive>0)
 console.log('Managed nuc year replays, queenright in spring:',managedAlive,'of 8')
 assert(saved>lived)
 console.log('8 six-stand year replays. Limited-store winter survivors out of 24: unattended',lived,'with responsive feeding',saved)
}
