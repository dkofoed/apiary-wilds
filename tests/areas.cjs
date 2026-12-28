// Follow individual brood cells through daily ageing, full seasons and saves.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['colony','coverage','season','journey'].map(n=>fs.readFileSync(__dirname+'/../dist/'+n+'.js','utf8')).join('\n')
new Function('assert','matchMedia',src+';let G;('+check.toString()+')()')(assert,()=>({matches:false}))
function check(){
 function audit(f){
  const a=f.areas||[],counts=Array(21).fill(0)
  let end=0
  assert.equal(a.length%3,0)
  for(let i=0;i<a.length;i+=3){
   const [start,size,age]=a.slice(i,i+3)
   assert(start>=end&&size>0&&age>=0&&age<=20)
   counts[age]+=size;end=start+size
  }
  assert.deepEqual(counts,f.b)
  assert(end<=Math.round(cap*(f.drawn??1)))
  const A=faceContents(f,0),B=faceContents(f,1)
  assert.equal(A.drawn+B.drawn,Math.round(cap*(f.drawn??1)))
  for(const k of ['h','n','p'])assert(Math.abs(A[k]+B[k]-f[k])<1e-8)
  for(const face of [A,B]){
   const occupied=face.eggs+face.larvae+face.capped
   assert(occupied<=face.drawn)
   assert(occupied+cap*((face.h+face.n)/capacity(f)+face.p/2)<=face.drawn+1)
  }
 }
 function snapshot(f){
  return [0,1].flatMap(side=>combFace(f,side).map(q=>q.age))
 }
 const f={...emptyFrame(4),drawn:.35,mark:13}
 layBrood(f,517)
 const initial=snapshot(f)
 assert.equal(initial.length,cap)
 assert.equal(initial.filter(x=>x===0).length,517)
 for(let d=0;d<=21;d++){
  if(d){ageBrood(f);layBrood(f,55)}
  f.drawn=Math.min(1,f.drawn+.05)
  const copy=JSON.parse(JSON.stringify(f))
  restoreBrood(copy);audit(copy)
  const cells=snapshot(copy)
  for(let i=0;i<cap;i++)if(initial[i]===0){
   if(d<21)assert.equal(cells[i],d)
   else assert(cells[i]===-1||cells[i]===0)
  }
  const q=combFace(copy,1).find(c=>c.age===d)
  if(d<21)assert.equal(cellReading(combCellAt(combFace(copy,1),q.x,q.y)),(d<3?'Egg':d<9?'Larva':'Capped worker')+' · Day '+(d+1)+' of 21')
 }
 const before=snapshot(f)
 thinBrood(f,7,13);audit(f)
 assert.equal(snapshot(f).filter((x,i)=>x!==before[i]).length,42)
 const legacy={...f,areas:undefined}
 restoreBrood(legacy);audit(legacy)
 const damaged={...f,areas:[0,11,2,4,13,7]}
 restoreBrood(damaged);assert.deepEqual(damaged,legacy)
 let peak=0,visits=0
 for(let seed=1;seed<=6;seed++){
  G=activateYear(startGame(seed))
  const pack=installStock('package',false,seed)
  G.supplies+=10
  const nuc=installStock('nuc',false,seed)
  assert(!pack.frames.some(f=>f.areas))
  assert.equal(nuc.frames.filter(f=>f.areas).length,3)
  for(;;){
   const frames=G.hives.flatMap(h=>h.frames)
   for(const f of frames)audit(f)
   const save=JSON.stringify(G)
   peak=Math.max(peak,save.length)
   const marked=frames.filter(f=>f.areas)
   const sample=marked[G.day%marked.length]
   if(sample){
    const ages=snapshot(sample)
    for(let d=0;d<21;d++)assert.equal(ages.filter(n=>n===d).length,sample.b[d])
   }
   assert.equal(JSON.stringify(G),save,'rendering mutated the colony')
   G=JSON.parse(save);prepareSeason(G)
   assert.equal(JSON.stringify(G),save,'migration moved an occupied cell')
   visits++
   if(G.day===42)break
   nextDay()
  }
 }
 console.log(visits+' visits passed address, age, capacity and reload checks. Peak save length '+peak+'.')
}
