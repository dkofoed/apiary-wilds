// Exercise the actual confirmation, including a replay after closing the panel.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const src=['colony','season','journey'].map(n=>fs.readFileSync(path.join(__dirname,'../dist/'+n+'.js'),'utf8')).join('\n')
const noop=()=>{}
const ui={active:0,matchMedia:()=>({matches:false}),$:()=>({replaceChildren:noop}),
 work:{canExpand:()=>true,expanded:noop},closePop:noop,save:noop,say:noop,fmt:String,kg:String,
 btn:(key,label,cls,disabled)=>disabled?'':key+' ',panel:(title,body)=>ui.pending=body,assert}
new Function(...Object.keys(ui), 'readPanel',src+';let G;('+check.toString()+')()')(...Object.values(ui),()=>ui.pending)
function check(){
 G=activateYear(startGame(304))
 installStock('nuc',true,304)
 G.supplies=3
 for(const kind of ['deep','super','super']){
  assert(carryBox(kind))
  assert.equal(G.boxFrames?.length,10,'the reserved frames must be present before fitting')
  const marks=G.boxFrames.map(f=>f.mark)
  G=JSON.parse(JSON.stringify(G))
  const h=G.hives[0],n=h.frames.length,paid=G.supplies
  offerSuper(h)
  const action=readPanel().trim().match(/fit:[^ ]+/)?.[0]
  assert(action,'should be able to fit the reserved box even at zero supplies')
  fieldAction(action)
  assert.equal(h.frames.length,n+10)
  assert.equal(G.carriedBox,undefined)
  assert.equal(G.boxFrames,undefined)
  assert.deepEqual(h.frames.slice(n).map(f=>f.mark),marks)
  fieldAction(action)
  assert.equal(h.frames.length,n+10,'stale confirmation installed a second box')
  assert.equal(G.supplies,paid)
 }
 assert.equal(G.supplies,0)
 assert.equal(boxCount(G.hives[0]),4)
}
console.log('Carried deep and supers fitted once, including with zero remaining supplies.')

// Model a tab close at every ownership boundary. The local ID at a stand
// belongs to its slot in the colony, the mark belongs to the actual wood.
new Function('assert','matchMedia',src+';let G;('+checkRack.toString()+')()')(assert,()=>({matches:false}))
function checkRack(){
 function frames(){
  return G.hives.flatMap(h=>h.frames).concat(G.shedFrames||[],G.boxFrames||[],G.carriedFrame||[])
 }
 const marks=()=>frames().map(f=>f.mark).sort((a,b)=>a-b)
 let checks=0,peak=0
 function reload(){
  const before=JSON.stringify(G)
  G=JSON.parse(before);prepareSeason(G);activateYear(G)
  assert.equal(JSON.stringify(G),before)
  assert.equal(new Set(marks()).size,frames().length)
  assert(!G.carriedFrame||!G.carriedBox)
  assert(G.nextMark>Math.max(...marks()))
  checks++
 }
 for(let seed=1;seed<=24;seed++){
  G=activateYear(startGame(seed))
  installStock('package',false,seed)
  G.supplies=20
  installStock('nuc',false,seed)
  installStock('nuc',false,seed+1)
  assert.equal(G.hives.length,6)
  G.supplies=0
  G.carriedBox='deep' // paid before v26
  const installed=marks()
  prepareSeason(G)
  assert.equal(G.supplies,0)
  assert.deepEqual(marks().slice(0,installed.length),installed)
  const reserved=G.boxFrames.map(f=>f.mark)
  reload()
  assert(installSuper(G.hives[3]))
  assert.deepEqual(G.hives[3].frames.slice(10).map(f=>f.mark),reserved)
  assert(!takeSpare('deep'))
  G.supplies=1
  const cost=JSON.stringify(G).length
  assert(takeSpare('deep'))
  assert(!takeSpare('super'));assert(!carryBox('deep'))
  const bought=G.carriedFrame.mark
  const all=marks()
  reload()
  assert(!returnSpare(bought+1))
  const pack=G.hives[3]
  const rejected=i=>{
   const before=JSON.stringify(G)
   assert(!fitSpare(pack,i,spareQuote(pack,i)))
   assert.equal(JSON.stringify(G),before)
  }
  rejected(4) // cage
  for(const key of ['h','n','p']){
   pack.frames[0][key]=.00001;rejected(0);pack.frames[0][key]=0
  }
  for(const kind of ['chalk','sac','swarm']){
   pack.call={kind,frame:kind==='swarm'?0:undefined};rejected(0);pack.call=null
  }
  pack.treat=1;rejected(0);pack.treat=0
  const mites=pack.mite;pack.mite=3;rejected(0);pack.mite=mites
  const bees=pack.bees;pack.bees=0;rejected(0);pack.bees=bees
  const nuc=G.hives[4]
  assert(!fitSpare(nuc,4,spareQuote(nuc,4))) // queen
  assert(!fitSpare(nuc,3,spareQuote(nuc,3))) // brood
  const i=spareSlot(pack),quote=spareQuote(pack,i)
  assert(i>=0&&i!==4)
  const old=pack.frames[i],statsBefore=stats(pack)
  old.drawn=.31
  const original=JSON.stringify(old)
  assert(!fitSpare(nuc,i,quote))
  assert(!fitSpare(pack,i+1,quote))
  assert(fitSpare(pack,i,quote))
  assert(!fitSpare(pack,i,quote))
  assert.equal(pack.frames[i].mark,bought)
  assert.equal(free(pack.frames[i]),1)
  assert.deepEqual(stats(pack),statsBefore)
  assert.equal(JSON.stringify(G.carriedFrame),original)
  reload()
  assert(returnSpare(old.mark));assert(!returnSpare(old.mark))
  assert.equal(G.supplies,0)
  assert.deepEqual(marks(),all)
  reload()
  assert(takeSpare(old.mark));assert(!takeSpare(old.mark))
  assert.equal(JSON.stringify(G.carriedFrame),original)
  assert(returnSpare(old.mark))
  assert.equal(G.supplies,0)
  peak=Math.max(peak,JSON.stringify(G).length-cost)
  G.supplies=1
  assert(takeSpare('super'))
  const refund=G.carriedFrame.mark
  reload()
  assert(returnSpare(refund));assert(!returnSpare(refund))
  assert.equal(G.supplies,1)
  assert(takeSpare('super'))
  const h=G.hives.find(x=>boxCount(x)===3)
  h.mite=1;h.call=null
  assert(!fitSpare(h,0,spareQuote(h,0)))
  assert(!fitSpare(h,20,'stale'))
  const j=spareSlot(h)
  assert(j>=20)
  const scope=marks()
  assert(fitSpare(h,j,spareQuote(h,j)))
  assert(returnSpare(G.carriedFrame.mark))
  assert.deepEqual(marks(),scope)
  const rack=JSON.stringify(G.shedFrames)
  nextDay();reload()
  assert.equal(JSON.stringify(G.shedFrames),rack)
  assert.deepEqual(marks(),scope)
 }
 console.log(checks+' reloads across 24 full yards passed box migration, empty comb, health, stale quotes, rack reuse and refunds. Peak extra save length after first fitting and storage: '+peak)
}

// Compare otherwise identical first visits. Fitting wax provides capacity.
// It must never grant adult bees, food or brood at the point of exchange.
new Function('assert','matchMedia',src+';let G;('+compare.toString()+')()')(assert,()=>({matches:false}))
function compare(){
 const totals=[0,0],drawn=[0,0]
 let improved=0
 for(let seed=1;seed<=24;seed++){
  const broodCounts=[]
  for(let fit=0;fit<=1;fit++){
   G=activateYear(startGame(seed))
   installStock('package',true,seed)
   const h=G.hives[0],i=5
   if(fit){
    const before=stats(h)
    assert(takeSpare('deep'))
    assert(fitSpare(h,i,spareQuote(h,i)))
    assert.deepEqual(stats(h),before)
   }
   nextDay()
   broodCounts.push(total(h,'b'))
   totals[fit]+=broodCounts[fit]
   drawn[fit]+=sum(h.frames.map(f=>f.drawn))
  }
  if(broodCounts[1]>broodCounts[0])improved++
 }
 assert(drawn[1]>drawn[0])
 console.log('24 paired package starts, mean brood after five days:',totals.map(n=>(n/24).toFixed(1)),improved,'with more brood after adding drawn comb.')
}
