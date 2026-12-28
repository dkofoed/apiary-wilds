// Drive the actual inspection controls, canvas draw commands and save boundary.
// The no-op context records cell colours and brands, not raster output.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['colony','journey','coverage','art','hive-paint','work'].map(n=>fs.readFileSync(__dirname+'/../dist/'+n+'.js','utf8')).join('\n')
const noop=()=>{},colors=[],brands=[],nodes={}
function canvas(id){
 const gradient=()=>({addColorStop:(stop,color)=>{if(id==='wax')colors.push(color)}})
 const g=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
  fillText:text=>{if(id==='stage'&&String(text).startsWith('#'))brands.push(text)}
 },{get:(obj,k)=>obj[k]??noop})
 return {classList:{toggle:noop,add:noop},width:1460,height:693,clientWidth:390,clientHeight:844,
  getContext:()=>g,getBoundingClientRect:()=>({width:370,height:350,left:10,top:120})}
}
const ui={assert,colors,brands,$:id=>nodes[id]??=canvas(id),document:{createElement:()=>canvas()},
 Image:class {},Path2D:class {lineTo(){} closePath(){}},devicePixelRatio:2,addEventListener:noop,
 matchMedia:()=>({matches:false}),fieldKit:{calmUntil:()=>1e9},scenes:[],round:noop,btn:a=>a,icon:noop,
 fmt:String,kg:String,closePop:noop,say:noop}
new Function(...Object.keys(ui),src+';'+check.toString().slice('function check(){'.length,-1))(...Object.values(ui))
function check(){
 let G=activateYear(startGame(5)),active=0,side=0,pos=4,muted=true,zoom=false,move=false,stored,menu
 function save(){stored=JSON.stringify(G)}
 function panel(title,body){menu=title+body}
 function goHome(){work.stop()}
 function doAction(name){
  work.action(name)
  work.tick(performance.now()+2000,1)
 }
 function open(){
  work.start()
  for(let n=1+boxCount(G.hives[0]);n>0;n--)doAction('lift')
  assert($('workHud').innerHTML.includes('wkpull4'))
 }
 const initial=G.hives[0].frames.map(f=>f.mark)
 const mark=frameMark(G.hives[0].frames[4])
 open()
 colors.length=0
 doAction('pull4')
 const face=colors.slice()
 const checkSide=s=>{
  const f=G.hives[0].frames[pos],v=faceContents(f,s),html=$('workHud').innerHTML
  assert(html.includes(mark+' · Slot '+(pos%10+1)+' · Side '+(s?'B':'A')))
  assert(html.includes('Larvae<b>'+v.larvae+'</b>'))
  assert(html.includes('Capped brood<b>'+v.capped+'</b>'))
 }
 checkSide(0)
 doAction('lens')
 assert($('workHud').innerHTML.includes('id="cellReading"'))
 assert($('cellReading').textContent)
 doAction('lens')
 assert(face.length>1000)
 assert.equal(brands.at(-1),mark)
 doAction('flip')
 checkSide(1)
 assert.equal(brands.at(-1),mark)
 doAction('hang')
 work.tick(performance.now()+2500,1) // turn back to side A before hanging
 doAction('pull6')
 doAction('slot4')
 assert.equal(pos,6,'occupied rest slot must stay reserved')
 doAction('lower')
 doAction('rest')
 doAction('swap')
 assert(menu.includes(mark+' in slot 5'))
 doAction('slot5')
 assert.equal(pos,5)
 // Interrupt while still holding the frame. Recreate the stack from JSON.
 work.stop();G=JSON.parse(stored);prepareSeason(G)
 const expected=initial.slice()
 ;[expected[4],expected[5]]=[expected[5],expected[4]]
 assert.deepEqual(G.hives[0].frames.map(f=>f.mark),expected)
 open()
 colors.length=0
 doAction('pull5')
 assert.equal(brands.at(-1),mark)
 assert.deepEqual(colors,face)
 checkSide(0)
 doAction('done')
 for(let i=0;i<8;i++)work.tick(performance.now()+3000,2)
 assert.deepEqual(G.hives[0].frames.map(f=>f.mark),expected)
 console.log('Lift, flip, hang, occupied slot, swap, interrupted reload, matching comb and reassembly passed.')
}
