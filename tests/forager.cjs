// Play a two-source sortie against an identical yard with no scout report.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const src=['colony','yard-layout','atlas','flight'].map(n=>fs.readFileSync(path.join(__dirname,'../dist/'+n+'.js'),'utf8')).join('\n')
const noop=()=>{},ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})
new Function('assert','document','matchMedia','save',src+';let G;('+verify.toString()+')()')(
 assert,{createElement:()=>({getContext:()=>ctx})},()=>({matches:false}),noop)
function verify(){
 G=startGame(7123)
 wilds.initialize(G.seed,3);wilds.streamAround(0,0)
 const [nectar,pollen]=wilds.patches,origin=cedarLayout.stands(3)[0]
 const h=G.hives[0],before=traffic(h),wind=forageRun.wind()
 assert.deepEqual(wind,forageRun.wind())
 const to=sign=>({x:origin.x+wind.x*sign*20,z:origin.z+wind.z*sign*20})
 assert(forageRun.cost(origin,to(1),0)<forageRun.cost(origin,to(-1),0))
 assert(forageRun.cost(origin,to(1),0)<forageRun.cost(origin,to(1),1))
 assert(!forageRun.sample(h,{...nectar,x:2000},origin))
 assert.equal(forageRun.cargo(0).loads.length,0)
 const control=JSON.stringify(G)
 assert(forageRun.sample(h,nectar,origin))
 const energy=forageRun.reserve(h,origin)
 assert(energy>0&&energy<100)
 assert(forageRun.sample(h,pollen,origin))
 assert(forageRun.reserve(h,origin)<energy)
 assert.equal(traffic(h),before)
 const saved=JSON.stringify(G)
 G=JSON.parse(saved)
 assert.equal(forageRun.report(G.hives[0]).length,2)
 assert(traffic(G.hives[0])>before)
 assert.equal(forageRun.reserve(G.hives[0],origin),100)
 const delivered=JSON.stringify(G)
 G=JSON.parse(delivered)
 assert.equal(forageRun.report(G.hives[0]).length,0)
 assert.equal(JSON.stringify(G),delivered)
 const replay=s=>{
  G=JSON.parse(s)
  G.calendar=true
  nextDay()
  return G.hives
 }
 const base=replay(control),plus=replay(delivered)
 assert.deepEqual(plus,replay(delivered))
 assert.deepEqual(plus.slice(1),base.slice(1))
 assert(plus[0].scoutReturn.n>0&&plus[0].scoutReturn.p>0)
 assert.match(forageRun.receipts(plus[0]),/g nectar and .*g pollen/)
 assert.equal(forageRun.receipts(plus[1]),'')
 const copy=JSON.stringify(G)
 plus[0].scoutReturn.n=plus[0].scoutReturn.p=0
 assert.match(forageRun.receipts(plus[0]),/no stores/)
 G=JSON.parse(copy)
 for(let i=0;i<2;i++)nextDay()
 assert.equal(recruitment(G.hives[0]),0)
 G=JSON.parse(saved)
 G.day=41
 assert(forageRun.sample(G.hives[0],nectar,origin))
 forageRun.report(G.hives[0])
 assert.match(forageRun.summary(G.hives[0]),/1 visit left/)
 G.day=42
 assert(forageRun.sample(G.hives[0],nectar,origin))
 forageRun.report(G.hives[0])
 assert.equal(forageRun.summary(G.hives[0]),'')
 assert.equal(recruitment(G.hives[0]),0)
 G=JSON.parse(saved)
 const legacy=G.hives[0]
 delete legacy.trip.spent
 assert(Number.isFinite(forageRun.reserve(legacy,origin)))
 legacy.bees=0
 assert(!forageRun.report(legacy).length)
 assert(!forageRun.canSample(legacy,pollen))
 assert.equal(traffic(legacy),0)
 console.log('Wind, load, range, calendar recruitment, colony isolation, reload and expiry passed.')
}
