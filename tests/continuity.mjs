import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bank,layout,garden} from '../dist/grove-world.mjs'
const source=['colony','yard-layout','atlas','hike','hardware'].map(name=>readFileSync(new URL('../dist/'+name+'.js',import.meta.url),'utf8')).join('\n')
function atlas(){
 const pending=[]
 const result=new Function('window','matchMedia',source+';return {wilds,hike} ')({requestIdleCallback:f=>pending.push(f)},()=>({matches:false}))
 result.flush=()=>{while(pending.length)pending.shift()({timeRemaining:()=>8})}
 return result
}
const sim=atlas(),ref=atlas()
const {wilds,hike}=sim
const {cedarLayout:c}=globalThis
const start=()=>{for(const env of [sim,ref])env.wilds.initialize(983,3)}
start()
wilds.stage(0,0);sim.flush()
assert.equal(wilds.staged,196)
wilds.streamAround(0,0)
assert.equal(wilds.tiles,169)
assert.equal(wilds.staged,27)
hike.refresh(layout(4))
const expected=garden([]).obstacles
for(const o of expected){
 const found=wilds.trees.find(a=>a.x===o.x&&a.z===o.z)
 assert.equal(found?.solid,o.r)
 assert.ok(hike.blocked(o.x,o.z))
}
for(let x=-12;x<=12;x+=.25){
 assert.ok(wilds.land(x,bank(x)-.4)<0)
 assert.ok(wilds.land(x,bank(x)+.7)>0)
}
for(const p of wilds.patches.slice(0,4))assert.ok(wilds.land(p.x,p.z)>.35)
for(let n=1;n<=6;n++)for(const [w,h] of [[390,844],[844,390],[1440,900]]){
 const d=c.startDistance(n,w,h)
 assert.ok(!hike.blocked(0,d))
 assert.equal(c.detail(0,d,1.46,.15),1)
}
for(let i=0;i<=90;i++){
 const a=i*Math.PI/180
 for(const d of [7.99,8,9,9.48])assert.equal(c.detail(d*Math.sin(a),d*Math.cos(a),1.46,.1),1)
}
assert.equal(c.detail(0,11,96,Math.PI/2),0)
let previous=1
for(let z=9;z<=15;z+=.02){
 const f=c.detail(0,z,1.46,.12)
 assert.ok(f<=previous&&previous-f<.008);previous=f
}
for(let i=0;i<36;i++){
 const x=i===19?8021:Math.round(i*10-95),z=i===19?-4460:Math.round(35*Math.sin(i*.3))
 wilds.streamAround(x,z);wilds.stage(x,z);sim.flush()
 assert.equal(wilds.tiles,169)
 assert.ok(wilds.staged<=27)
 for(const t of wilds.near){
  assert(t.groups,'Idle staging should include visible foliage')
  const original=wilds.detail(t),items=t.groups.flatMap(g=>g.items)
  assert.equal(items.length,original.length)
  assert.deepEqual(new Set(items),new Set(original))
  for(const g of t.groups)for(const a of g.items)assert(Math.hypot(a.x-g.x,a.z-g.z)<3)
 }
 ref.wilds.streamAround(x,z)
 for(let a=-82;a<=82;a+=6)for(let b=-82;b<=82;b+=6){
  assert.equal(wilds.ground(x+a,z+b),ref.wilds.ground(x+a,z+b))
  const idx=wilds.idx(x+a,z+b)
  assert.equal(wilds.pigment[idx],ref.wilds.pigment[idx])
 }
}
console.log('Shared shoreline, '+expected.length+' solid landmarks, camera continuity and bounded terrain staging passed')
