// Exercise the movement loop without the browser or rendered scene.
const assert=require('node:assert/strict'),path=require('node:path')
const fs=require("fs"),src=['colony','yard-layout','atlas','flight','hike','ecology','hardware','walk'].map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
const graphics=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]||(()=>{})})
const noop=()=>{},panel={style:{}}
const main=new Function('assert','document','matchMedia','addEventListener','beeAudio','$','closePop','innerWidth','innerHeight',src.replace(' return {warm,get on()', 'return {test:('+routes.toString()+'),warm,get on()')+';let G,active=-1;const save=()=>{};walkMode.test()')
main(assert,{createElement:()=>({getContext:()=>graphics}),addEventListener:noop},()=>({matches:false}),noop,{step:noop},()=>panel,noop,1365,937)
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
  let arrival
  bridge={back(p){arrival=p}}
  on=true
  can={clientWidth:320,clientHeight:540,_W:320,_H:540}
  field={};last=10
  keys.add('KeyW')
  tick(110,0)
  assert.ok(arrival&&arrival.z<8&&arrival.z>7.5)
  assert.ok(arrival.keys.includes('KeyW'))
  assert.equal(bridge,null)
  assert.equal(on,false)
 }
}
console.log('48 forest trail returns passed with shared hive layouts and movement input')
console.log(count+' routes passed across 8 world seeds.')
}
