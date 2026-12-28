// Compare a moving view with a fresh renderer at its exact resolution.
// Optional benchmark accepts a previous dist directory for paired runs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const bench=process.argv[2]==='--bench'
const root=bench&&process.argv[3]||path.join(__dirname,'../dist')
const code=['yard-layout','atlas'].map(n=>fs.readFileSync(path.join(root,n+'.js'),'utf8')).join('\n')
let allocations=0
class Tracked extends Int32Array{constructor(n){super(n);allocations++}}
const wilds=new Function('matchMedia',code+';return wilds')(()=>({matches:false}))
const make=new Function('wilds','Int32Array',fs.readFileSync(path.join(root,'terrain.js'),'utf8')+';return terrain')
const create=()=>make(wilds,Tracked)
wilds.initialize(42,4)
const texture=new Uint8Array(2048**2).fill(114)
const fields=(bench?[920,562]:[391,203,318]).map(width=>{
 const height=Math.ceil(width*920/1360)
 return {width,height,data:new Uint8ClampedArray(width*height*4)}
})
function paint(renderer,i,pitch){
 const f=fields[i%fields.length],z=10+(i%16)*.25
 renderer.paint(f,texture,0,z,wilds.ground(0,z)+1.46,0,1,Math.sin(pitch),Math.cos(pitch),880,1360,920)
 return f.data
}
const renderer=create()
if(bench){
 for(const pitch of [.14,.95]){
  const hash=createHash('sha256')
  for(let i=0;i<16;i++)hash.update(paint(renderer,i,pitch))
  allocations=0
  const ms=[]
  for(let i=0;i<64;i++){
   const t=performance.now();paint(renderer,i,pitch);ms.push(performance.now()-t)
  }
  ms.sort((a,b)=>a-b)
  console.log({pitch,hash:hash.digest('hex').slice(0,16),allocations,median:ms[32].toFixed(2),p95:ms[60].toFixed(2)})
 }
}else{
 const mask=r=>[3,9,15,60].map(d=>{
  const row=r.cover(0,1360,0,920,d,1360,920)
  return row&&[row.W,row.H,...row.line.slice(0,row.W)]
 })
 const route=[.14,.95,-.21,.95,.14,-.21]
 for(const [i,pitch] of route.entries()){
  const fresh=create()
  const expected=paint(fresh,i,pitch).slice()
  assert.deepEqual(paint(renderer,i,pitch),expected)
  assert.deepEqual(mask(renderer),mask(fresh))
 }
 allocations=0
 for(const [i,pitch] of route.entries())paint(renderer,i,pitch)
 assert.equal(allocations,0,'warm masks must be reused at every resolution')
 console.log('Terrain pixels and ridge masks matched fresh views after resizing.')
}
