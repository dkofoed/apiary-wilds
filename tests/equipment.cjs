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
  G=JSON.parse(JSON.stringify(G))
  const h=G.hives[0],n=h.frames.length,paid=G.supplies
  offerSuper(h)
  const action=readPanel().trim().match(/fit:[^ ]+/)?.[0]
  assert(action,'should be able to fit the reserved box even at zero supplies')
  fieldAction(action)
  assert.equal(h.frames.length,n+10)
  assert.equal(G.carriedBox,undefined)
  fieldAction(action)
  assert.equal(h.frames.length,n+10,'stale confirmation installed a second box')
  assert.equal(G.supplies,paid)
 }
 assert.equal(G.supplies,0)
 assert.equal(boxCount(G.hives[0]),4)
}
console.log('Carried deep and supers fitted once, including with zero remaining supplies.')
