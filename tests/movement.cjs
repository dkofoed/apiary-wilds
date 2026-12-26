// Exercise the movement loop without the browser or rendered scene.
const assert=require('node:assert/strict'),path=require('node:path')
const fs=require("fs"),src=['colony','atlas','flight','walk'].map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
const graphics=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]||(()=>{})})
const noop=()=>{}
const main=new Function('assert','document','matchMedia','addEventListener','beeAudio','$','closePop','innerWidth','innerHeight',src.replace(' return {warm,get on()', 'return {test:('+routes.toString()+'),warm,get on()')+';let G;walkMode.test()')
main(assert,{createElement:()=>({getContext:()=>graphics}),addEventListener:noop},()=>({matches:false}),noop,{step:noop},noop,noop,1365,937)
function routes(){
let stalls=0,count=0,stuck=0
for(let s=1;s<9;s++){
G=startGame(s);wilds.initialize(G.seed,3)
flying=-1;reset()
for (const a of wilds.yards.slice(0,4).concat(wilds.patches.slice(0,4),home)){
  reset()
  navigate(a)
  for(let i=0;i<1580&&autoWalk;i++)movePlayer(.026)
  count++
  if(autoWalk||!readyHere(a)){console.log(s,a.id,'stalled',dist(a));stalls++}
}
reset();cruise=true
for(let i=0;i<1030;i++)movePlayer(.026)
if(dist(wilds.home)<80)stuck++
flying=0;reset()
for(const a of wilds.patches.slice(0,4)){
  reset();navigate(a)
  for(let i=0;i<420&&autoWalk;i++)movePlayer(.025)
  count++
  if(autoWalk||!readyHere(a)){console.log('flight',s,a.id,dist(a));stalls++}
}
}
assert.equal(stalls,0);assert.equal(stuck,0)
console.log(count+' routes passed across 8 world seeds.')
}
