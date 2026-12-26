const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict')
const src=['colony','season','flight','rounds'].map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
const noop=()=>{},graphics=new Proxy({},{get:(_,k)=>k==='createLinearGradient'?()=>({addColorStop:noop}):noop})
const el={getContext:()=>graphics,classList:{add:noop}}
const context={assert,console,matchMedia:()=>({matches:false}),walkMode:{on:true,flying:-1,onsite:()=>true},
 $:()=>el,document:{createElement:()=>el,querySelector:()=>el},wilds:{pickup:{}},active:-1,btn:noop,icon:noop,
 save:noop,panel:noop,chime:noop,rng:()=>()=>.5}
vm.runInNewContext(src+';let G;('+check.toString()+')()',context)
function check(){
 for(let seed=1;seed<=8;seed++){
  G=startGame(seed)
  const a={id:'local0',name:'Maple & Finch',keeper:'Faye',count:2,x:21,z:-34,kind:'yard'}
  for(let week=0;week<6;week++){
   G.day=week*7+1
   const old=G.supplies,j=keeperRuns.task(a)
   assert.equal(j.type,week%3)
   keeperRuns.invite(a)
   const act=keeperRuns.action
   act('run-help')
   if(j.type===0){
    act('run-bee:'+((j.queen+1)%63))
    assert.equal(G.supplies,old)
    act('run-bee:'+j.queen)
   }else if(j.type===1){
    act('run-count')
    assert.equal(G.supplies,old)
    j.mites.forEach((_,i)=>act('run-mite:'+i))
    act('run-count')
   }else{
    act('run-frame:'+j.frames.indexOf('open'))
    assert.equal(G.supplies,old)
    act('run-frame:'+j.frames.indexOf('sealed'))
   }
   assert.equal(G.supplies,old+1)
   G=JSON.parse(JSON.stringify(G))
   assert.deepEqual(keeperRuns.task(a),j)
   assert.equal(G.exploration.helped[a.id].visits,week+1)
   act('run-help');act('run-bee:'+j.queen)
   assert.equal(G.supplies,old+1)
   const offered=candidates(G.hives[0])
   assert.equal(offered.length,week===0?2:3)
   if(week)assert.deepEqual(offered[2],keeperRuns.breeder(a))
  }
 }
 console.log('48 keeper jobs passed including reloads, incorrect choices, duplicate rewards and breeder lines.')
}
