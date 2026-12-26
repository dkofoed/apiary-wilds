// Run with node tests/world.cjs. No browser or external dependencies.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {webcrypto}=require('node:crypto')
const src=['colony','yard-layout','atlas','terrain','flight','aerial','hardware'].map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
// No-op canvas for the procedural wing illustration.
const graphics=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]||(()=>{})})
const test=new Function('assert','document','matchMedia','crypto','save',src+'\nlet G;('+verify.toString()+')()')
test(assert,{createElement:()=>({getContext:()=>graphics})},()=>({matches:false}),webcrypto,()=>{})
function verify(){
 G=startGame(7123)
 wilds.initialize(G.seed,G.scene)
 const point=(x,z)=>{
  wilds.streamAround(x,z)
  assert.equal(wilds.tiles,169)
  assert.ok(Number.isFinite(wilds.ground(x,z)))
  assert.ok(wilds.ground(x,z)>=0)
  assert.ok(wilds.patches.length&&wilds.animals.length&&wilds.yards.length)
  return JSON.stringify([wilds.ground(x,z),wilds.yards,wilds.animals,wilds.patches,wilds.trees])
 }
 const initial=point(.5,-.66)
 const distant=point(-4446.5,8023.55)
 for(let i=-100;i<=100;i++)point(i*16+3,66*Math.sin(i*.12)+i*7)
 assert.equal(point(-4446.5,8023.55),distant,'distant world changed on re-entry')
 assert.equal(point(.5,-.66),initial,'home changed on re-entry')
 assert.equal(wilds.yards.filter(a=>a.id.startsWith('local')).length,4)
 for(let i=0;i<4;i++)assert(wilds.land(wilds.yards[i].x,wilds.yards[i].z)>0)
 const W=360,H=240,field={width:W,height:H,data:new Uint8ClampedArray(W*H*4)},tile=new Uint8Array(2048*2048).fill(0x75)
 assert.equal(new Set(wilds.yards.slice(0,4).map(hardware.label)).size,4)
 for(const pitch of [1.12,Math.PI/2]){
  aerial.paint(field,tile,0,0,151.62,0,1,Math.sin(pitch),Math.cos(pitch),262,W,H)
  for(let k=3;k<field.data.length;k+=4)assert(field.data[k]>0,'gap in aerial terrain')
 }
 for(const [a,b,alt] of [[0,.11,1.52],[-1,.29,.38],[1,-.2,4],[.63,1.08,19]]){
  terrain.paint(field,tile,0,0,1.62+alt,Math.sin(a),Math.cos(a),Math.sin(b),Math.cos(b),245,W,H)
  assert(field.data[(W*H-1)*4+3]>0,'ground missing below camera')
 }
 forageRun.cargo(1)
 const baseline=JSON.stringify(G),origin=cedarLayout.stands(G.hives.length)[0]
 const [lavender,sunflowers]=wilds.patches
 for(let n=1;n<=6;n++){
  for(const stand of cedarLayout.stands(n)){
   G=JSON.parse(baseline)
   for(const target of [lavender,sunflowers]){
    assert.ok(forageRun.sample(G.hives[0],target,stand))
    const load=forageRun.cargo(0).loads.at(-1)
    const angle=load.bearing*Math.PI/180
    assert.ok(Math.hypot(target.x-stand.x-Math.sin(angle)*load.metres,target.z-stand.z+Math.cos(angle)*load.metres)<.6)
   }
  }
 }
 G=JSON.parse(baseline)
 const h=G.hives[0]
 assert(forageRun.sample(h,lavender,origin))
 assert(!forageRun.sample(h,lavender,origin))
 assert(forageRun.sample(h,sunflowers,origin))
 assert(!G.hives[0].scouted)
 G=JSON.parse(JSON.stringify(G))
 assert.equal(forageRun.cargo(0).loads.length,2)
 assert.equal(forageRun.cargo(1).loads.length,0)
 assert.equal(forageRun.report(G.hives[1]).length,0)
 const reports=forageRun.report(G.hives[0])
 assert.equal(reports.length,2)
 for(const [i,target] of [lavender,sunflowers].entries()){
  const dx=target.x-origin.x,dz=target.z-origin.z
  assert.equal(reports[i].metres,Math.round(Math.hypot(dx,dz)))
  assert.equal(reports[i].bearing,Math.round(Math.atan2(dx,-dz)*180/Math.PI+360)%360)
 }
 assert.equal(forageRun.report(G.hives[0]).length,0)
 assert(!forageRun.canSample(G.hives[0],sunflowers))
 assert(forageRun.canSample(G.hives[1],sunflowers))
 const scouted=JSON.stringify(G)
 const next=start=>{
  G=JSON.parse(start)
  const records=[]
  for(let i=0;i<4;i++){nextDay(); records.push(JSON.parse(JSON.stringify(G.hives)))}
  return records
 }
 const normal=next(baseline),extra=next(scouted)
 for(let k=0;k<4;k++){
  assert.deepEqual(normal[k].slice(1),extra[k].slice(1),'other colonies affected by scouting')
  const {p,n}=extra[k][0].scoutReturn
  if(k<3){assert(p>0&&n>0);assert(p<=sunflowers.amount&&n<=lavender.amount)}
  else assert.equal(p+n,0)
 }
 for(const resource of ['p','n']){
  const increase=total(extra[0][0],resource)-total(normal[0][0],resource)
  assert(Math.abs(increase-extra[0][0].scoutReturn[resource])<.00001)
  assert(increase>0)
 }
 assert(forageRun.canSample(G.hives[0],sunflowers))
 forageRun.sample(G.hives[0],sunflowers,origin);nextDay()
 assert.equal(forageRun.cargo(0).loads.length,0)
 console.log('World checks passed. Stable terrain across 201 positions, 169 resident cells, accurate home bearings, cargo save, colony-specific store increases and route expiry.')
}
