const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const src=['colony','yard-layout','atlas','flight','hike','ecology','hardware','walk']
 .map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
const noop=()=>{},graphics=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(obj,key)=>obj[key]||noop})
const dom={createElement:()=>({getContext:()=>graphics}),addEventListener:noop}
const test=src.replace(' return {warm,get on()', ' return {test:('+verify.toString()+'),warm,get on()')
new Function('assert','document','matchMedia','addEventListener','$','closePop','save',test+';let G,active=-1;walkMode.test()')(
 assert,dom,()=>({matches:false}),noop,noop,noop,noop)
function verify(){
 w=844;h=390;normalF=375
 const horizon=()=>h/2
 const seed=7123
 wilds.initialize(seed,3)
 let runs=0
 for(let n=1;n<=6;n++){
  home=colonyStands(n)
  for(const dt of [.016,.03])for(const a of home){
   G=startGame(seed)
   while(G.hives.length<n)G.hives.push({...structuredClone(G.hives[0]),id:G.hives.length})
   G.hives.length=n
   flying=a.n
   wilds.initialize(seed,3);ecology.reset()
   dock(a)
   assert(atEntrance(a))
   assert(!hike.blocked(X,Z,.065,alt))
   const h=G.hives[flying],flower=wilds.patches[1]
   const fly=target=>{
    navigate(target)
    for(let i=0;i<15/dt&&autoWalk;i++)movePlayer(dt)
    assert(!autoWalk&&readyHere(target),'arrival '+[target.id,n,a.n,dt,X,Z,alt])
   }
   setElevation(96)
   for(let i=0;i<8/dt;i++)movePlayer(dt)
   assert.equal(alt,96)
   assert(!readyHere(a))
   fly(flower)
   assert(forageRun.sample(h,flower,a))
   report()
   assert(!h.scouted,'no dance at the flower')
   if(n>1){
    const wrong=home[(a.n+1)%n]
    dock(wrong)
    assert(!atEntrance(a)&&!readyHere(wrong))
    report()
    assert(!h.scouted,'no dance at a different hive')
   }
   cameraAt(flower.x,flower.z,0,.19,1.62)
   fly(a)
   for(let i=0;i<1/dt;i++)movePlayer(dt)
   const board=project(a.x+.39*sin(a.a),wilds.ground(a.x,a.z)+.344,a.z+.39*cos(a.a))
   assert(board&&Math.abs(board[1]-horizon())<F*.12,'landing board must be framed')
   assert.equal(forageRun.report(h).length,1)
   assert.equal(forageRun.report(h).length,0)
   runs++
  }
 }
 console.log(runs+' canopy flights and correct-board returns passed.')
}
