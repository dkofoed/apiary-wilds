const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict')
const code=['colony','journey','coverage'].map(file=>fs.readFileSync(path.join(__dirname,'../dist/'+file+'.js'),'utf8')).join('\n')
vm.runInNewContext(code+';let G;('+verify.toString()+')()',{assert,console,matchMedia:()=>({matches:false})})
function verify(){
 const counts=(h,activity=1)=>frameCoverage(h).map((v,i)=>visibleWorkers(v,i<20?693:447,activity))
 for(let seed=1;seed<=40;seed++){
  G=activateYear(startGame(seed))
  const p=installStock('package',true,seed),n=installStock('nuc',false,seed)
  const smoked=counts(p,.47),bare=counts(p),nuc=counts(n)
  assert(Math.min(...smoked)>=17)
  assert(smoked[4]>=98&&smoked[4]<bare[4])
  assert(smoked[3]>smoked[1]&&smoked[5]>smoked[7])
  assert(nuc[4]>nuc[2]&&nuc[2]>nuc[0])
  const workers=placeWorkers(smoked[4],1460,693,stream(seed),null,true,false)
  assert.equal(workers.length,smoked[4])
  assert(workers.every(b=>Math.abs(b.x-730)>=131||b.y<=115||b.y>=545))
  ;[p.frames[4],p.frames[7]]=[p.frames[7],p.frames[4]]
  assert(counts(p)[7]>counts(p)[4])
  n.bees=48000
  const peak=counts(n,1.55)[4],queen={x:835,y:346}
  const group=placeWorkers(peak,1460,693,stream(seed),queen,false,true)
  assert(peak>nuc[4]&&group.length===peak)
  assert(group.every(b=>Math.hypot(b.x-queen.x,b.y-queen.y)>=82))
  assert(group.every(b=>b.y<=503||((b.x<=356||b.x>=528)&&Math.abs(b.x-1065)>=51)))
  installSuper(n);installSuper(n)
  assert(counts(n)[24]<counts(n)[4])
  n.bees=0
  assert(counts(n).every(v=>v===0))
 }
 console.log('40 colony pairs passed coverage, smoke, frame swaps, queen and swarm cell clearance, peak summer and deadout checks.')
}
