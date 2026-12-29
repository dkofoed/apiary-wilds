// Exercise real pointer listeners and the render loop with a no-op drawing
// surface. Reject invalid transforms before a broken panorama loop can hang.
import assert from 'node:assert/strict'
import {createGrove} from '../dist/grove.mjs'
import {setMaxListeners} from 'node:events'
setMaxListeners(0)
const noop=()=>{}, gradient=()=>({addColorStop:noop})
let tiles=0,draws=0,surfaces=0,peak=0
function buffer(w,h){return {data:new Uint8ClampedArray(w*h*4)}}
function context(){
 return new Proxy({
  createImageData:buffer,getImageData:(x,y,w,h)=>buffer(w,h),
  createLinearGradient:gradient,createRadialGradient:gradient,
  translate(x,y){
   assert.ok(Number.isFinite(x)&&Number.isFinite(y),'camera generated a non-finite panorama offset')
  },
  drawImage(img){
   draws++
   if(img.height===1090)assert.ok(++tiles<=12,'excess panorama tiling')
  }
 },{get:(obj,k)=>obj[k]??noop})
}
class Node extends EventTarget{
 style={};dataset={};children=[];classList={toggle:noop}
 firstChild={style:{}};firstElementChild={};lastElementChild={};lastChild={}
 elements=new Map()
 setPointerCapture(){} setAttribute(){} animate(){} remove(){}
 append(n){this.children.push(n)}
 replaceChildren(){this.children=[]}
 querySelector(key){
  if(!this.elements.has(key))this.elements.set(key,new Node())
  return this.elements.get(key)
 }
 getBoundingClientRect(){return {left:10,top:500,width:90,height:90}}
 getContext(type){if(type==='webgl2')return null;this.ctx??=context();this.ctx.canvas=this;return this.ctx}
 set width(w){surfaces++;this.w=w}
 get width(){return this.w}
 set height(h){surfaces++;this.h=h}
 get height(){return this.h}
}
globalThis.Image=class{width=2172;height=724;decode(){}}
globalThis.window=new Node()
globalThis.document=Object.assign(new Node(),{createElement:()=>new Node()})
globalThis.devicePixelRatio=2
const root=Object.assign(new Node(),{clientWidth:390,clientHeight:844})
const view=root.querySelector('#lakeView'),stick=root.querySelector('#lakeStick')
const send=(node,type,props)=>node.dispatchEvent(Object.assign(new Event(type),props))
const pointer=(node,type,id,x,y)=>send(node,'pointer'+type,{pointerId:id,clientX:x,clientY:y})
let frames=0,steps=0,first,latest,report
let trip,traffic=75,clock=0,drawCost=0
const game=await createGrove(root,{
 depart:id=>trip=id,
 results:r=>report=r,read:()=>Array.from({length:4},(_,id)=>({id,name:'Colony '+id,boxes:3,flights:traffic})),
 light:0,rain:false,still:false,busy:()=>false,open:noop,exit:noop,step(){steps++},
 listen(points){
  clock+=drawCost
  frames++;first??=points;latest=points
  for(const p of points)assert.ok(Object.values(p).every(Number.isFinite),'invalid player pose')
 }
})
let ms=performance.now()
function frame(dt){
 tiles=draws=0
 game.tick(ms+=dt)
 peak=Math.max(peak,draws)
}
// The world draws this pass on demand, independently of the observation camera.
game.pause()
const detail=game.trailView(),world=context()
const pose={x:0,z:4,eye:1.46,yaw:0,pitch:.1,sy:0,cy:1,sp:Math.sin(.1),cp:Math.cos(.1),F:350}
surfaces=0
for(let i=0;i<45;i++){
 tiles=0
 detail.drawNear(world,pose,390,844,1,.03)
}
assert.ok(surfaces<=8)
tiles=0
detail.drawNear(null,pose,390,844,1,.03)
detail.capture(world,390,844)
// Hold the quality setting fixed while crossing the first blend pixel.
game.quality(2)
const seam=z=>{
 tiles=draws=0
 const weight=cedarLayout.detail(0,z,1.46,.1)
 detail.drawNear(world,{...pose,z,F:880},1360,920,weight,0)
 // The crossfade copies three layers into one extra composite.
 return draws-(weight<1?4:3)
}
seam(9.9998)
surfaces=0
const before=seam(9.9999),outside=seam(10.0001),after=seam(9.9999)
assert.ok(before>100)
assert.equal(surfaces,2,'only the blend surface may resize')
assert.equal(before,outside)
assert.equal(after,outside)
surfaces=0
seam(10.0001);seam(9.9999)
assert.equal(surfaces,0,'recrossing must reuse blend and ground surfaces')
game.quality(0)
tiles=0
detail.sample(Array(50).fill(41))
detail.drawNear(world,pose,844,390,.61,.03)
const p=game.profile()
assert.equal(p.p95,41);assert.ok(p.w>p.h)
surfaces=0
traffic=112
game.resume()
assert.equal(surfaces,0,'recruitment must not rebuild static surfaces')
frame(20)
const stopped=latest
const click=id=>send(root.querySelector('#'+id),'click',{})
game.observe(2);frame(16)
pointer(view,'down',3,150,180)
game.quality(1)
pointer(root,'move',3,215,180);frame(40)
pointer(root,'up',3,215,180)
assert.notDeepEqual(latest,stopped)
click('lakeFly');assert.equal(trip,2)
click('lakeReturn');frame(40)
assert.deepEqual(latest,stopped)
root.clientHeight=0
frame(40)
root.clientHeight=390
frame(40)
assert.deepEqual(latest,stopped)
console.log('Near detail, quality adjustment, rotation, observation, flight selection and hidden viewport passed')
send(window,'blur')
frame(30)
const origin=latest
game.startTest(20)
for(let i=0;i<=200;i++)frame(100)
frame(30)
assert.equal(report.average,10)
assert.equal(report.fps,10);assert.equal(report.p95,100);assert.equal(report.frames,200)
frame(30)
assert.deepEqual(latest,origin)
report=null
game.startTest(120);frame(50);frame(500)
assert.notDeepEqual(latest,origin)
send(window,'keydown',{code:'Escape'})
frame(30)
assert.deepEqual(latest,origin)
assert.equal(report,null)
game.startTest(120)
// Pair each interval with the preceding draw. Host scheduling can interrupt
// even a no-op canvas, so script both clocks for this accounting check.
// The slow first draw counts. The slow final draw has no following interval.
Object.defineProperty(performance,'now',{value:()=>clock,configurable:true})
try{
 for(let i=0;i<=600;i++){
  clock=i*200
  drawCost=i===0||i===600?120:3
  frame(200)
 }
}finally{
 delete performance.now
 drawCost=0
}
frame(30)
assert.equal(report.stalls,600)
assert.equal(report.longWork,1)
assert.equal(+report.cpu,3)
for(const key of ['sky','field','cpu','cpu95'])assert.ok(Number.isFinite(+report[key]))
assert.ok(+report.cpu95>=+report.cpu)
assert.equal(report.seconds,120)
frame(30)
assert.deepEqual(latest,origin)
console.log('Both walk durations, cancellation, frame statistics and return to original pose passed')
// Visit changes can reuse the same world without keeping stale weather.
for(const w of [{season:'Summer',icon:'sun',dry:true},{season:'Autumn',icon:'cloud'},{season:'Autumn',icon:'rain'},{season:'Spring',icon:'sun'}]){
 game.pause()
 game.resume(w.icon==='rain',false,w)
 frame(20)
 assert.equal(view.style.filter.includes('brightness'),w.icon!=='sun')
}
game.destroy()
