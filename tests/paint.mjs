// All six hives must retain the same painted faces when opening the hive.
// Record baked shapes and labels without rasterizing an image.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {finishes} from '../dist/grove-art.mjs'
import {hiveParts} from '../dist/grove-world.mjs'
const noop=()=>{}
class Tile {
 constructor(){
  this.labels=[];this.joints=[]
  this.g=new Proxy({
   createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
   fillText:t=>this.labels.push(t),arc:(x,y,r)=>{if(x<32&&r>3)this.joints.push(y)}
  },{get:(o,k)=>o[k]??noop})
 }
 getContext(){return this.g}
}
globalThis.document={createElement:()=>new Tile()}
const work=new Function('Image','rng',readFileSync(new URL('../dist/work.js',import.meta.url),'utf8')+';return work')(class {},()=>()=>.5)
const yard=finishes(Array.from({length:6},(_,id)=>({id})))
const paints=new Set()
for(let id=0;id<6;id++){
 const panels=work.exterior(id)
 assert.ok(panels.wall[0]===yard['front'+id],'inspection must use stand '+(id+1)+' front')
 assert.deepEqual(panels.wall[0].labels,['0'+(id+1)])
 paints.add(panels.wall[0].baseColor)
 for(const part of hiveParts({id,boxes:4}).parts.filter(p=>p.material==='side'+id)){
  assert.equal(part.back,'paint'+id)
  assert.equal(yard[part.back].labels.length,0)
  assert.ok(panels.side[0]===yard[part.material])
  assert.ok(panels.wall.includes(yard[part.face]))
  const ends=yard[part.face].joints,sides=panels.side[0].joints
  assert.equal(ends.length,4)
  assert.equal(sides.length,4)
  assert.equal(new Set([...ends,...sides].map(y=>Math.floor(y/36))).size,8)
 }
}
assert.equal(paints.size,6)
console.log('All six inspections retain their yard finish, front plaque and interlocking joint pattern.')
