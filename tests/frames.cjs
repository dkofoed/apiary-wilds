// Save upgrades and transfers preserve physical frame marks independently
// of each colony's local queen references and the current rack order.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['colony','season','journey'].map(n=>fs.readFileSync(__dirname+'/../dist/'+n+'.js','utf8')).join('\n')
new Function('assert','matchMedia','fmt',src+';let G;('+check.toString()+')()')(assert,()=>({matches:false}),String)
function check(){
 const all=()=>G.hives.flatMap(h=>h.frames)
 const inventory=()=>all().map(({id,...frame})=>frame).sort((a,b)=>a.mark-b.mark)
 function audit(){
  const before=JSON.stringify(G)
  G=JSON.parse(before);prepareSeason(G);activateYear(G)
  assert.equal(JSON.stringify(G),before)
  assert(all().every(f=>Number.isSafeInteger(f.mark)&&f.mark>0))
  assert.equal(new Set(all().map(f=>f.mark)).size,all().length)
  for(const h of G.hives){
   assert.equal(new Set(h.frames.map(f=>f.id)).size,h.frames.length)
   if(h.queen!=null)assert(h.frames.some(f=>f.id===h.queen))
   assert(h.frames.every((f,i)=>(i<20)===(f.id<20)))
  }
 }
 for(let seed=1;seed<=28;seed++){
  G=activateYear(startGame(seed))
  const totals=G.hives.map(stats)
  for(const f of all())delete f.mark
  delete G.nextMark
  prepareSeason(G)
  assert.deepEqual(G.hives.map(stats),totals)
  audit()
  const [h,x]=G.hives
  h.mite=x.mite=1
  h.call=x.call=null
  const f=h.frames.find(q=>swapSlot(h,q,x)>=0)
  assert(f)
  const j=swapSlot(h,f,x),i=h.frames.indexOf(f),other=x.frames[j]
  const before=JSON.stringify(inventory())
  const queens=G.hives.map(y=>y.frames.find(q=>q.id===y.queen)?.mark)
  assert.equal(swapSlot(h,{...f},x),-1,'stale frame reference')
  const quote=exchangeKey(f,other)
  assert(trade(h,f,x,quote))
  assert(!trade(h,f,x,quote))
  assert(!trade(h,h.frames[i],x,quote))
  assert.equal(G.tallies.trade,1)
  assert.equal(x.frames[j].mark,f.mark)
  assert.equal(h.frames[i].mark,other.mark)
  audit()
  assert.equal(JSON.stringify(inventory()),before)
  assert.deepEqual(G.hives.map(y=>y.frames.find(q=>q.id===y.queen)?.mark),queens)
  G.supplies=20
  const parent=G.hives.find(y=>typeof division(y)!=='string')
  assert(parent)
  const moved=division(parent).move.map(f=>f.mark)
  const previous=inventory()
  const child=makeSplit(parent)
  assert.deepEqual(child.frames.slice(3,6).map(f=>f.mark),moved)
  assert.deepEqual(inventory().slice(0,previous.length),previous)
  assert(installSuper(child))
  installStock('package',false,seed);installStock('nuc',false,seed)
  audit()
  const retired=G.hives[4].frames.map(f=>f.mark)
  deadout(G.hives[4],'winter loss')
  installStock('package',false,seed)
  assert(all().every(f=>!retired.includes(f.mark)))
  audit()
 }
 console.log('28 yards passed mark migration, exact exchanges, splits, expansion, restocking and reload.')
}
