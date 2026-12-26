// Run with node tests/journey.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict'),crypto=require('node:crypto').webcrypto
const src=['colony','season','journey'].map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
vm.runInNewContext(src+';let G;('+verify.toString()+')()',{assert,crypto,console,matchMedia:()=>({matches:false})})
function verify(){
 G=startGame(6)
 const original=G.hives.map(stats),supplies=G.supplies
 activateYear(G)
 assert.equal(calendarDay(1),'Apr 1')
 assert.equal(calendarDay(42),'Oct 23')
 assert.deepEqual(G.hives.map(stats),original)
 assert.equal(activateYear(G).supplies,supplies+4)
 const p=installStock('package',true,3)
 assert.equal(G.hives.length,1)
 assert.equal(boxCount(p),1)
 assert(p.caged&&!total(p,'b')&&p.frames.every(f=>!f.drawn))
 assert(p.bees>=9000&&p.bees<=11000)
 let prev=p.bees
 for(let step=0;step<4;step++){
  nextDay()
  assert(p.bees<prev)
  assert(!p.caged&&p.queen!==null&&total(p,'b')>0)
  prev=p.bees
 }
 assert(p.frames.some(f=>f.b[17]>0))
 assert(p.frames.every(f=>sum(f.b.slice(18))===0))
 const budget=G.supplies,n=installStock('nuc',false,3)
 assert.equal(G.supplies,budget-5)
 assert.equal(n.frames.filter(f=>brood(f)).length,3)
 assert.equal(n.frames.filter(f=>f.drawn).length,5)
 assert.equal(n.born,G.day)
 assert(installSuper(n)&&boxCount(n)===2)
 const save=JSON.stringify(G)
 nextDay()
 const later=JSON.stringify(G)
 G=JSON.parse(save);prepareSeason(G);activateYear(G);nextDay()
 assert.equal(JSON.stringify(G),later)
 G.supplies=50
 while(G.hives.length<6)assert(installStock('package',false,3))
 assert.equal(installStock('nuc',false,3),undefined)
 deadout(G.hives[2],'winter loss')
 assert.equal(installStock('nuc',false,3).id,2)
 assert.equal(G.hives.length,6)
 assert.equal(new Set(G.hives.map(h=>h.name)).size,6)
 // Test a split from a real initial queen cell report.
 for(let seed=1;seed<100;seed++){
  G=activateYear(startGame(seed))
  if(G.hives.some(h=>danger(h)==='swarm'))break
 }
 const h=G.hives.find(h=>danger(h)==='swarm')
 assert(h)
 const balance=xs=>[sum(xs.map(x=>x.bees)),sum(xs.map(x=>x.feed)),...['b','p','h','n'].map(k=>sum(xs.map(x=>total(x,k))))]
 const before=balance([h]),serial=h.stock.serial,expected=G.day+4,cell=h.call.frame
 const child=makeSplit(h)
 assert(child)
 assert.equal(child.stock.serial,serial)
 assert.equal(h.stock.mother,serial)
 assert(h.frames.some(f=>f.id===cell&&brood(f)))
 assert.equal(h.queen,null)
 assert.equal(h.queenDue,expected)
 assert.equal(h.call,null)
 balance([h,child]).forEach((v,i)=>assert(Math.abs(v-before[i])<1e-7))
 assert.equal(child.frames.filter(f=>f.drawn!==0).length,3)
 while(G.day<expected){assert.equal(h.queen,null);nextDay()}
 assert(h.queen!==null)
 for(const kind of ['wasps','bear','skunk','chalk','sac','raid','mites','dearth','loss','stores']){
  G=activateYear(startGame(4))
  const hive=G.hives[0]
  hive.call=null
  if(kind==='loss'){loseQueen(hive);hive.frames.forEach(f=>f.b.fill(0))}
  raise(hive,kind,2)
  const saved=JSON.stringify(G)
  for(let i=1;i<=3;i++){
   G.day=hive.call.due+1
   overdue(hive)
   if(i<3)assert(hive.bees&&hive.call.strike===i)
   else assert(!hive.bees&&hive.reason&&!total(hive,'b'))
  }
  G=JSON.parse(saved)
  const x=G.hives[0]
  if(['wasps','bear','skunk','chalk','sac','raid'].includes(kind)){
   const option=responses(x).find(a=>a[2]===0)
   option[3]();resolve(x,option[0]);assert(!x.call&&x.busy>G.day)
   assert(Math.max(x.cleanUntil,x.guardUntil,x.screen)>G.day)
  }
 }
 const seen=new Set()
 for(let seed=1;seed<=16;seed++){
  G=activateYear(startGame(seed))
  const a=installStock('nuc',true,seed)
  let peak=0
  for(let i=1;i<=41;i++){
   if(a.call){
    const kind=danger(a);seen.add(kind)
    if(kind==='wasps')assert(G.day>=27)
    if(kind==='loss')introduce(a,daughter(a),1)
    if(kind==='mites'){a.treat=3;a.recheck=false}
    if(kind==='swarm')a.growth=6
    responses(a).find(r=>!r[2])?.[3]()
    resolve(a,'care')
   }
   if(wantsSuper(a))installSuper(a)
   if(total(a,'h')+a.feed<3)a.feed+=2
   nextDay()
   peak=Math.max(peak,a.bees)
   for(const f of a.frames){
    assert(f.b.length===21&&f.b.every(v=>Number.isInteger(v)&&v>=0))
    assert(brood(f)/cap+(f.h+f.n)/capacity(f)+f.p/2<=(f.drawn??1)+.0001)
   }
  }
  assert.equal(G.day,42)
  assert.equal(a.history.length,42)
  assert(peak>20000)
 }
 for(const kind of ['wasps','bear','skunk','chalk','sac','swarm'])assert(seen.has(kind),kind)
 G=startGame(550);activateYear(G)
 installStock('package',true,42)
 G.supplies=1
 assert(carryBox('deep'))
 assert.equal(G.supplies,0)
 assert(!carryBox('super'))
 G=JSON.parse(JSON.stringify(G))
 const savedHive=G.hives[0]
 assert(carriedFor(savedHive))
 assert(installSuper(savedHive))
 assert.equal(boxCount(savedHive),2)
 assert.equal(G.supplies,0)
 assert(!G.carriedBox)
 assert(!installSuper(savedHive))
 G.supplies=1
 assert(carryBox('super'))
 assert(carryBox('return'))
 assert(!carryBox('return'))
 assert.equal(G.supplies,1)
 assert(carryBox('super'))
 assert(installSuper(savedHive))
 assert.equal(boxCount(savedHive),3)
 assert(!G.carriedBox)
 assert.equal(G.supplies,0)
 console.log('Equipment reservation, reload, single refund and fitting passed.')
 console.log('Calendar, purchases, split conservation, threats, saved games and 16 full nuc seasons passed.')
}
