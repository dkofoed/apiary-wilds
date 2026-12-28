// Verify growth, brood and store placement on both faces at both depths.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['colony','coverage'].map(n=>fs.readFileSync(__dirname+'/../dist/'+n+'.js','utf8')).join('\n')
new Function('assert',src+';('+check.toString()+')()')(assert)
function check(){
 for(const id of [4,24])for(let mark=1;mark<=8;mark++)for(const side of [0,1]){
  const f={...emptyFrame(id),mark,drawn:0}
  const cells=()=>combFace(f,side)
  assert(cells().every(q=>q.t==='foundation'))
  f.drawn=.58
  const bare=cells().map(q=>q.t)
  assert(cells().some(q=>q.t==='empty'))
  assert(cells().filter(q=>q.d<.2).every(q=>q.t==='empty'))
  assert(cells().filter(q=>q.d>.6).every(q=>q.t==='foundation'))
  if(id<20){f.b.fill(75);restoreBrood(f)}
  f.h=.37;f.n=.13;f.p=.05
  const painted=cells()
  assert(painted.every((q,i)=>(q.t==='foundation')===(bare[i]==='foundation')))
  const face=painted.map(q=>q.t)
  const shown=faceContents(f,side)
  const counts={egg:shown.eggs,larva:shown.larvae,brood:shown.capped,honey:shown.h*2*face.length/capacity(f),
   nectar:shown.n*2*face.length/capacity(f),pollen:shown.p*face.length,foundation:(1-shown.drawn*2/cap)*face.length}
  for(const [key,n] of Object.entries(counts)){
   assert(Math.abs(face.filter(t=>t===key).length-n)<=1,key)
  }
  const both=face.concat(combFace(f,1-side).map(q=>q.t))
  const number=t=>both.filter(k=>k===t).length
  assert.deepEqual(['egg','larva','brood'].map(number),id<20?[225,450,900]:[0,0,0])
  for(const [k,fraction] of Object.entries({honey:.37/capacity(f),nectar:.13/capacity(f),pollen:.05/2,foundation:.42}))
   assert(Math.abs(number(k)-fraction*both.length)<=2,k)
  const mean=kind=>{const a=painted.filter(q=>q.t===kind);return sum(a.map(q=>q.y))/a.length}
  assert(mean('honey')<mean(id<20?'brood':'empty'))
  f.drawn=.92
  assert(cells().every((q,i)=>q.t!=='foundation'||bare[i]==='foundation'))
  for(let j=1;j<=7;j++)combFace({...f,mark:mark+j},side)
  assert.deepEqual(combFace({...f,drawn:.58},side).map(q=>q.t),face)
 }
 console.log('32 comb faces passed centre growth, cohort counts, honey arc and cache eviction.')
 if(process.argv.includes('--bench')){
  const f={...emptyFrame(4),mark:17,b:Array(21).fill(75),h:.37,n:.13,p:.05,drawn:.58}
  restoreBrood(f)
  for(const cold of [true,false]){
   const times=[]
   for(let i=0;i<115;i++){
    if(cold)f.mark=i+1
    else f.mark=17
    const t=performance.now()
    combFace(f,i%2)
    if(i>=15)times.push(performance.now()-t)
   }
   times.sort((a,b)=>a-b)
   console.log(cold?'new comb':'repeat flip',{median:times[49],p95:times[94]})
  }
 }
}
