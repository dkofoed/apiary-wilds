// Run with node tests/season.cjs. Exercises game rules without a browser.
const fs=require('node:fs')
const vm=require('node:vm')
const {webcrypto:crypto}=require('node:crypto')
const path=require('node:path')
const assert=require('node:assert/strict')
const input=['colony','season'].map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
vm.runInNewContext(input+';('+verify.toString()+')()',{assert,console,crypto,matchMedia:()=>({matches:false})})
function verify(){
 // Use the same global slot as the UI.
 globalThis.G=startGame(2)
 const stock=G.hives[0].stock
 const child=startGame(3,stock)
 assert.equal(child.hives[0].stock.mother,stock.serial)
 assert.equal(new Set(child.hives.map(h=>h.stock.id)).size,3)
 assert.deepEqual(startGame(1),startGame(1))
 for(const h of G.hives){
  const values=stats(h)
  while(boxCount(h)<4){G.supplies++;assert(installSuper(h))}
  assert(!installSuper(h))
  assert.deepEqual(stats(h),values)
  assert.equal(new Set(h.frames.map(f=>f.id)).size,40)
 }
 const before=G.hives.map(stats)
 delete G.seasonVersion
 G.hives.forEach(h=>delete h.stock)
 prepareSeason(G)
 assert.deepEqual(G.hives.map(stats),before)
 const restored=JSON.stringify(G)
 prepareSeason(G)
 assert.equal(JSON.stringify(G),restored)
 nextDay()
 const expected=JSON.stringify(G)
 G=JSON.parse(restored);nextDay();assert.equal(JSON.stringify(G),expected)
 const h=G.hives[0],was=h.workers.slice()
 introduce(h,daughter(h,G.hives[2]),1)
 nextDay()
 assert(h.queen!==null)
 assert.deepEqual(h.workers,was)
 const openings=new Set(),events=new Set()
 for(let seed=1;seed<=100;seed++){
  G=startGame(seed)
  openings.add(calls()[0].call.kind)
  for(;G.day<42;nextDay()){
   for(const x of G.hives){
    if(x.call){
     events.add(x.call.kind)
     assert(cases[x.call.kind])
    }
    if(seed%2&&wantsSuper(x))installSuper(x)
    assert.equal(x.history.length,G.day)
    assert(stats(x).every(Number.isFinite))
    for(const f of x.frames){
     assert.equal(f.b.length,21)
     assert(f.h>=0&&f.n>=0&&f.p>=0&&f.b.every(y=>y>=0))
     assert(brood(f)/cap+(f.h+f.n)/capacity(f)+f.p/2<1.000001)
    }
   }
  }
  nextDay();assert.equal(G.day,42)
 }
 assert.equal(openings.size,6);assert.equal(events.size,12)
 console.log('Season checks passed with '+openings.size+' openings and '+events.size+' event types.')
}
