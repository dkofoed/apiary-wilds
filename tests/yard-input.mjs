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
let trip,transfers=0,stress=true
const game=await createGrove(root,{
 depart:(id,pose)=>{
  trip={id,pose};game.pause()
  if(stress){
   // Simulate the trail camera for one frame, then walk back into the yard.
   transfers++
   assert.ok(cedarLayout.range(pose.x,pose.z)>=9)
   const route=game.trailView(),g=context()
   route.drawNear(g,{...pose,F:360,sy:Math.sin(pose.yaw),cy:Math.cos(pose.yaw),
    sp:Math.sin(pose.pitch),cp:Math.cos(pose.pitch)},844,390,1,.04)
   game.resume({...pose,x:0,z:7.96})
   game.tick(ms+.1)
  }
 },
 results:r=>report=r,read:()=>Array.from({length:4},(_,id)=>({id,name:'Colony '+id,boxes:3,flights:75})),
 light:0,rain:false,still:false,busy:()=>false,open:noop,exit:noop,step(){steps++},
 listen(points){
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
// First Auto downshift comes after 1.8 s. Drag while a resize is pending.
surfaces=0
pointer(view,'down',1,185,230)
pointer(stick,'down',2,77,523)
for(let i=0;i<53;i++){
 frame(40)
 pointer(root,'move',1,182-i*2,230+i*.34)
}
pointer(root,'up',2,77,523)
pointer(root,'up',1,78,248)
assert.ok(steps>0)
assert.notEqual(latest[0].distance,first[0].distance)
console.log('Auto drag and walking passed', {frames,steps,peak,surfaces})
assert.ok(surfaces<=8,'motion should only resize buffers on quality or viewport changes')
assert.ok(surfaces>0,'test must cross an automatic resolution change')

// Two minutes of simulated movement, turning with a second finger during
// quality changes, rotation and drags back through the camera horizon.
const before=frames,initialSteps=steps
pointer(view,'down',1,190,260)
pointer(stick,'down',2,55,515)
for(let i=0;i<3000;i++){
 if(i%750===0){
  const portrait=i%1500===0
  root.clientWidth=portrait?390:844
  root.clientHeight=portrait?844:390
 }
 if(i%375===0)game.quality([1,0,2,0][(i/375)%4])
 pointer(root,'move',2,55+29*Math.sin(i*.028),545-30*Math.cos(i*.028))
 pointer(root,'move',1,190+245*Math.sin(i*.032),260+146*Math.cos(i*.017))
 frame(40)
}
stress=false
assert.ok(transfers>0)
assert.equal(frames-before,3000)
assert.ok(steps>initialSteps+50)
console.log('120 seconds of simulated walking passed',{frames,steps})
send(window,'blur')
frame(16)
const stopped=latest
frame(48)
assert.deepEqual(latest,stopped)
const click=id=>send(root.querySelector('#'+id),'click',{})
click('lakeObserve')
frame(16)
pointer(view,'down',3,150,180)
game.quality(1)
pointer(root,'move',3,215,180)
frame(40)
pointer(root,'up',3,215,180)
click('lakeReturn')
frame(40)
assert.deepEqual(latest,stopped)
root.clientHeight=0
frame(40)
root.clientHeight=390
frame(40)
send(window,'keydown',{code:'KeyS'})
for(let i=0;i<12;i++)frame(30)
send(window,'keyup',{code:'KeyS'})
assert.notDeepEqual(latest,stopped)
console.log('Focus loss, Observe, horizontal drag, hidden viewport and keyboard recovery passed')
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
for(let i=0;i<=600;i++)frame(200)
frame(30)
assert.equal(report.stalls,600)
assert.equal(report.seconds,120)
frame(30)
assert.deepEqual(latest,origin)
console.log('Both walk durations, cancellation, frame statistics and return to original pose passed')
click('lakeObserve')
frame(32)
click('lakeFly')
assert.ok(trip.id>=0&&trip.id<4)
game.resume({home:true})
click('lakeReturn')
click('lakeHome')
trip=null
send(window,'keydown',{code:'KeyS'})
for(let i=0;i<140&&!trip;i++)frame(32)
assert.equal(trip.id,-1)
assert.ok(trip.pose.keys.includes('KeyS')&&trip.pose.z>=9)
assert.ok(trip.pose.vz>0)
game.resume({...trip.pose,z:7.97,vz:-2.1,keys:['KeyW']})
send(window,'keyup',{code:'KeyS'})
frame(32);frame(32)
assert.ok(game.trailPose().z<7.97)
console.log('Passed departure from an entrance, walking through the gate and return with held controls')
game.destroy()
