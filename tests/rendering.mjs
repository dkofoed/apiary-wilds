import assert from 'node:assert/strict'
import * as T from '../dist/vendor/three.module.min.js'
import {surface} from '../dist/grove-materials.mjs'
import {sun} from '../dist/grove-art.mjs'
import {gpu} from '../dist/grove-gl.mjs'
import {garden,hiveParts,layout} from '../dist/grove-world.mjs'
import {adapt} from '../dist/grove-perf.mjs'

for(const kind of ['wood','metal','soil','leaf']){
 const {normal,orm,n}=surface(kind)
 assert.equal(normal.length,n*n*4)
 assert.equal(orm.length,normal.length)
 const roughness=new Set(),water=new Set()
 for(let i=0;i<orm.length;i+=4){
  assert.ok(orm[i]>0)
  assert.equal(orm[i+2]>0,kind==='metal')
  assert.ok(normal[i+2]>128)
  roughness.add(orm[i+1]);water.add(orm[i+3])
 }
 assert.ok(roughness.size>20)
 assert.equal(water.size>1,kind==='soil')
}
assert.deepEqual(adapt(.93,0,Array(60).fill(24),true),[.93-.125,0])

// Check render targets, pass counts, cache invalidation, atlas integrity and
// tier transitions. This double cannot measure GPU time or compile GLSL.
let probe
class Renderer{
 debug={};shadowMap={};capabilities={getMaxAnisotropy:()=>2}
 extensions={has:()=>true}
 constructor(){probe=this}
 setSize(w,h){this.size=[w,h]}
 setRenderTarget(t){this.target=t}
 render(o,c){
  if(!o.isScene){
   assert.equal(o.material.uniforms.detail.value,this.tier==='high'?1:0)
   assert.equal(o.material.uniforms.rain.value,this.rain?1:0)
   assert.equal(o.material.uniforms.focus.value>0,this.tier==='high'&&this.watch)
   if(this.target){
    const scale=this.tier==='high'?2:3
    assert.equal(this.target.width,Math.ceil(this.size[0]/scale))
    assert.equal(this.target.height,Math.ceil(this.size[1]/scale))
   }
   this.effects++
   return
  }
  if(this.tier==='low')assert.equal(this.target,null)
  else assert.ok(this.target.depthTexture?.isDepthTexture)
  const lights=o.children.filter(m=>m.isDirectionalLight)
  assert.equal(lights.length,this.tier==='low'?1:2)
  assert.equal(lights[0].shadow.mapSize.width,{low:768,medium:1024,high:2048}[this.tier])
  assert.equal(o.children.filter(m=>m.isLightProbe).length,1)
  if(this.shadowMap.needsUpdate){
   this.shadowDraws++
   for(const lamp of lights)lamp.shadow.map??=new T.WebGLRenderTarget(1,1)
   this.shadowMap.needsUpdate=false
  }
  const panels=o.children.find(m=>m.geometry?.attributes.tiles)
  assert.equal(panels.count,panels.geometry.attributes.tiles.count)
  assert.equal(panels.count,panels.geometry.attributes.rearTile.count)
  assert.ok(panels.material.isMeshPhysicalMaterial)
  assert.ok(o.children.some(m=>m.material?.anisotropy>0))
  assert.ok(o.children.filter(m=>m.isMesh).length<=20)
  for(const m of o.children.filter(m=>m.material?.normalMap)){
   assert.equal(m.material.roughnessMap,m.material.aoMap)
   assert.equal(m.material.aoMap.colorSpace,T.NoColorSpace)
   const shader={uniforms:{},...T.ShaderLib.physical}
   m.material.onBeforeCompile(shader)
   assert.match(shader.fragmentShader,/float outer=smoothstep/)
   if(m===panels)assert.match(shader.vertexShader,/attribute vec4 tiles; attribute vec2 rearTile;/)
  }
 }
 dispose(){this.disposed=true}
}
const hives=layout(6).map((p,id)=>({...p,id,boxes:3,flights:100,...hiveParts({id,boxes:3})}))
const world={...garden(hives),hives}
const wood=Object.fromEntries([...hives,world.shed].flatMap(h=>h.parts.flatMap(p=>[[p.material,{}],[p.face,{}]])))
const game=gpu({}, {},world,{},wood,Renderer)
const cam={x:0,eye:1.46,z:4,pitch:.2,yaw:0,fov:55,w:811,h:403}
probe.shadowDraws=0
const ground={}
for(const [i,tier] of ['high','low','medium','high'].entries()){
 const rain=i===2
 game.setLight(ground,sun[i],rain)
 Object.assign(probe,{tier,rain,effects:0,watch:i===3})
 Object.assign(cam,{tier,watch:i===3?0:-1,w:811+i})
 for(let j=0;j<2;j++)game.render(cam,j)
 assert.equal(probe.effects,tier==='low'?0:4)
 assert.equal(probe.shadowDraws,i+1)
 assert.equal(probe.target,null)
}
game.dispose()
assert.ok(probe.disposed)
console.log('PBR maps, six-hive batching, weather, shadow caching and all quality transitions passed')
