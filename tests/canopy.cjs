// Aerial launch must produce the same terrain pixels with or without idle time.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const src=['colony','yard-layout','atlas','aerial'].map(k=>fs.readFileSync(path.join(__dirname,'../dist/'+k+'.js'),'utf8')).join('\n')
const queue=[]
const {wilds,aerial}=new Function('window','matchMedia',src+';return {wilds,aerial}')({requestIdleCallback:f=>queue.push(f)},()=>({matches:false}))
const flush=()=>{while(queue.length)queue.shift()({timeRemaining:()=>4})}
const seed=7123
wilds.initialize(seed,3)
const key=p=>p.x+','+p.z
for(const x of [-.001,.001,15.999,16.001]){
 wilds.streamAround(x,0)
 const active=new Set([...wilds.trees,...(wilds.fringe||[])].map(key))
 for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
  for(const p of wilds.farTile(i,j).plants){
   const d=Math.hypot(p.x-x,p.z)
   if(d>60&&d<88)assert(active.has(key(p)),'missing at '+d.toFixed(1)+' m across the tile edge')
  }
 }
}
function paint(x,z){
 wilds.streamAround(x,z)
 const field={width:320,height:188,data:new Uint8ClampedArray(320*188*4)}
 aerial.paint(field,[],x,z,41,0,1,.8,.6,244,320,188)
 return field.data
}
for(const [x,z] of [[0,0],[15,-12],[32,12],[-1000,823]]){
 aerial.reset()
 const cold=paint(x,z)
 aerial.reset()
 aerial.stage(x,z)
 flush()
 assert.equal(aerial.resident,841)
 assert.deepEqual(paint(x,z),cold)
 aerial.stage(x+1016,z-1090)
 aerial.reset()
 flush()
 assert.equal(aerial.resident,0)
 assert.deepEqual(paint(x,z),cold)
}
console.log('Canopy coverage to 88 m, staged aerial pixels and cancelled launch passed.')

if(process.argv.includes('--bench')){
 const w=600,h=410,field={width:w,height:h,data:new Uint8ClampedArray(w*h*4)}
 const tex=new Uint8Array(2048*2048)
 const cold=[],staged=[],prep=[],warm=[]
 function measure(fn,list){
  const t=performance.now();fn();list.push(performance.now()-t)
 }
 const draw=()=>aerial.paint(field,tex,0,0,30,0,1,.84,.54,411,w,h)
 for(let n=0;n<11;n++){
  for(const idle of [!!(n%2),!(n%2)]){
   aerial.reset();wilds.initialize(seed,3);wilds.streamAround(0,0);flush()
   if(idle)measure(()=>{aerial.stage(0,0);flush()},prep)
   measure(draw,idle?staged:cold)
   measure(draw,warm)
  }
 }
 const median=a=>+a.sort((a,b)=>a-b)[a.length>>1].toFixed(2)
 console.log({coldMs:median(cold),stagingMs:median(prep),stagedMs:median(staged),warmMs:median(warm)})
}
