// Exercise the movement loop without the browser or rendered scene.
const assert=require('node:assert/strict'),path=require('node:path')
const fs=require("fs"),src=['colony','yard-layout','atlas','flight','hike','ecology','hardware','walk'].map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
const graphics=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]||(()=>{})})
const noop=()=>{},panel={style:{},setPointerCapture:noop,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),classList:{remove:noop,toggle:noop}}
const main=new Function('assert','document','matchMedia','addEventListener','beeAudio','$','closePop','innerWidth','innerHeight',src.replace(' return {warm,get on()', 'return {test:('+routes.toString()+'),warm,get on()')+';let G,active=-1;const dialog={open:false},save=()=>{},say=console.log;walkMode.test()')
main(assert,{createElement:()=>({getContext:()=>graphics}),addEventListener:noop},()=>({matches:false}),noop,{step:noop,update:noop},()=>panel,noop,1365,937)
function routes(){
let stalls=0,count=0,stuck=0
for(let s=1;s<9;s++){
G=startGame(s);wilds.initialize(G.seed,3);ecology.reset()
flying=-1;reset()
if(s===1){
  for(const [label,path] of [['Shoreline',[-11,-4,0,-16]],['Rock',[-4.6,1,0,-3]],['Tree',[-6.8,-1,0,-5]]]){
    const q=hike.move(...path)
    assert.equal(q.hit,label)
    assert(!hike.blocked(q.x,q.z))
    assert.equal(hike.move(...path,.06,22).hit,'')
  }
  const deer=wilds.animals.find(a=>a.id==='home-doe'),duck=wilds.animals.find(a=>a.id==='lake-duck')
  ecology.update(.05,deer.x-8,deer.z,1.6,0,false);assert.equal(deer.mode,'listen')
  ecology.update(.05,deer.x,deer.z,96,15,true);assert.notEqual(deer.mode,'flee')
  const from=[deer.x,deer.z]
  ecology.update(.05,...from,1.6,2,false);assert.equal(deer.mode,'flee')
  const rabbit=wilds.animals.find(a=>a.id==='home-rabbit'),fox=wilds.animals.find(a=>a.id==='home-fox')
  fox.x=rabbit.x+1;fox.z=rabbit.z
  ecology.update(.05,...from,1.6,0,false);assert.equal(rabbit.mode,'flee')
  for(let n=0;n<360;n++){
   ecology.update(.05,...from,1.62,0,false)
   assert(wilds.land(duck.x,duck.z)<=0)
   assert(!hike.blocked(deer.x,deer.z,.35))
   assert(!hike.blocked(rabbit.x,rabbit.z,.13))
  }
  assert(Math.hypot(deer.x-from[0],deer.z-from[1])>5)
}
for (const a of wilds.yards.slice(0,4).concat(wilds.patches.slice(0,4),home)){
  reset()
  navigate(a)
  for(let i=0;i<1580&&autoWalk;i++){
    movePlayer(.026)
    assert(!hike.blocked(X,Z),'walked into an obstacle en route to '+a.id)
  }
  count++
  if(autoWalk||!readyHere(a)){console.log(s,a.id,'stalled',dist(a));stalls++}
}
reset();cruise=true
for(let i=0;i<1030;i++)movePlayer(.026)
if(dist(wilds.home)<7||hike.blocked(X,Z))stuck++
flying=0;reset()
setElevation(96);toggleDown()
for(let i=0;i<340;i++)movePlayer(.025)
assert.equal(alt,96);assert.equal(tilt,Math.PI/2)
climb=1
for(let i=0;i<110;i++)movePlayer(.025)
assert.equal(alt,150)
toggleDown();climb=0;setElevation(1.72)
for(let i=0;i<365;i++)movePlayer(.025)
assert.equal(alt,1.72);assert(tilt<.2)
for(const a of wilds.patches.slice(0,4)){
  reset();navigate(a)
  for(let i=0;i<420&&autoWalk;i++)movePlayer(.025)
  count++
  if(autoWalk||!readyHere(a)){console.log('flight',s,a.id,dist(a));stalls++}
}
}
assert.equal(stalls,0);assert.equal(stuck,0)
for(let n=1;n<=6;n++){
 home=colonyStands(n)
 const target=cedarLayout.stands(n)
 for(let i=0;i<n;i++){
  const {x,z,a}=home[i]
  assert.deepEqual({x,z,a},target[i])
 }
 for(let seed=1;seed<=8;seed++){
  wilds.initialize(seed,3);ecology.reset();flying=-1
  cameraAt(0,8.01,0,.1,1.6)
  for(let j=0;j<=20;j++){
   const z=7.8+j*.09,x=cedarLayout.path(z)
   for(const offset of [-1.25,0,1.25])assert.ok(!hike.blocked(x+offset,z))
  }
  // Exercise both directions without handing off keys or replacing the camera.
  on=true;bridge={drawNear(){}}
  keys.add('KeyS');keys.add('ShiftLeft')
  for(let i=0;i<68;i++)movePlayer(.025)
  assert.ok(Z>13&&keys.has('KeyS')&&on)
  keys.delete('KeyS');keys.add('KeyW')
  for(let i=0;i<85;i++)movePlayer(.025)
  assert.ok(Z<8&&keys.has('KeyW')&&on)
  savedSeed=G.seed;savedScene=G.scene;remember()
  const pose=keeper()
  assert.equal(pose.z,Z)
  cameraAt(0,12,1,.22,1.46);restore(keeper())
  assert.equal(Z,pose.z);assert.equal(yaw,pose.yaw)
  G.keeper.x=NaN;assert.equal(keeper(),undefined)
  bridge=null;on=false
 }
}
console.log('48 round trips passed with continuous movement, shared layouts and saved poses')
G=startGame(7123);savedScene=G.scene;savedSeed=G.seed
home=colonyStands(3);wilds.initialize(G.seed,G.scene);ecology.reset()
on=true;flying=-1;bridge={drawNear(){}}
reset()
const dest=wilds.buildings(0,1060).map(o=>o.cabin.yard).filter(q=>q.z>1020).sort((a,b)=>Math.hypot(a.x,a.z-1060)-Math.hypot(b.x,b.z-1060))[0]
assert.ok(dest)
for(const a of [dest,wilds.home]){
 navigate(a)
 for(let i=0;i<24000&&autoWalk;i++){
  movePlayer(.03)
  assert.ok(!hike.blocked(X,Z))
  assert.equal(wilds.tiles,169)
 }
 console.log('Walked to',a.name,'distance left',Math.round(dist(a)),X,Z)
 assert.ok(readyHere(a))
}
const shed=cedarLayout.shed
assert.equal(hike.blocked(shed.x,shed.z).label,'Shed')
assert(!hike.blocked(shed.x,shed.z,.06,5))
for(const count of [1,2,3,4,5,6]){
 home=colonyStands(count)
 reset()
 for(const a of [shed,...home.flatMap(h=>[h,shed])]){
  if(readyHere(a))continue
  navigate(a)
  for(let i=0;i<900&&autoWalk;i++){
   movePlayer(.03)
   assert(!hike.blocked(X,Z))
  }
  assert(readyHere(a)&&!autoWalk,'delivery to '+a.name+' for '+count)
  if(a===shed)assert(dist(a)>2.5&&Math.abs(toward(a))<.15)
 }
}
home=colonyStands(3);reset()
console.log('Guided delivery and shed clearance passed across all six layouts.')
// Walk to the pickup and repeat from the same arrival as fast travel.
for(const site of [null,...wilds.yards.slice(0,10)]){
 wilds.park(site)
 if(site){
  const b=Math.atan2(-site.x,-site.z)
  cameraAt(site.x+Math.sin(b)*5.35,site.z+Math.cos(b)*5.35,-b,.19,1.46)
  assert(readyHere(site)&&Math.abs(toward(site))<.01)
 }else reset()
 const tr=wilds.pickup
 assert(!hike.blocked(X,Z))
 assert.equal(hike.blocked(tr.x,tr.z).label,'Truck')
 assert(!hike.blocked(tr.x,tr.z,.07,5))
 navigate(tr)
 for(let i=0;i<480&&autoWalk;i++){
  movePlayer(.03)
  assert(!hike.blocked(X,Z))
 }
 assert(!autoWalk&&readyHere(tr)&&Math.abs(toward(tr))<.15,'pickup access at '+site?.name)
}
wilds.park();reset()
console.log('Pickup approach, collision, flyover and yard arrival passed.')
// Real input handlers and clock, without rasterization or DOM painting.
let renders=0,samples=0,passedOuter=false,passedInner=false
bridge.sample=times=>{assert.ok(times.length>0);samples++}
render=()=>{renders++};flight=updateHud=quality=()=>{}
can={clientWidth:390,clientHeight:844,setPointerCapture(){}}
c={clearRect(){}}
size=()=>{w=can._W=can.clientWidth;h=can._H=can.clientHeight;F=normalF=h*.8;field={};cache=''}
bind()
const stick=$('stick'),surface=can,ptr=(id,x,y)=>({pointerId:id,clientX:x,clientY:y})
reset()
last=100
stick.onpointerdown(ptr(2,50,100))
can.onpointerdown(ptr(1,130,160))
for(let i=0;i<3000;i++){
 if(i%750===0){
  can.clientWidth=i%1500?844:390;can.clientHeight=i%1500?390:844
 }
 if(i<210)stick.onpointermove(ptr(2,50,i<100?100:0))
 else{
  stick.onpointermove(ptr(2,50+35*Math.sin(i*.028),50+33*Math.cos(i*.028)))
  can.onpointermove(ptr(1,130+245*Math.sin(i*.032),160+146*Math.cos(i*.017)))
 }
 tick(140+i*40,i*.04)
 if(Z>14)passedOuter=true
 if(passedOuter&&Z<8)passedInner=true
 assert.ok(can===surface&&on&&joy.id===2&&look.id===1)
 assert.ok([X,Z,yaw,tilt,F,eye].every(Number.isFinite))
}
assert.ok(passedOuter&&passedInner&&renders>2200&&samples>55)
can.onpointercancel(ptr(1,0,0));stick.onpointercancel(ptr(2,0,0))
assert.ok(!joy&&!look)
console.log('Two-minute dual pointer test passed across the clearing and four viewport configurations')
console.log(count+' routes passed across 8 world seeds.')
}
