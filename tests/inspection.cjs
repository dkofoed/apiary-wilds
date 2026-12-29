// Drive the actual inspection controls, canvas draw commands and save boundary.
// The no-op context records cell colours and brands, not raster output.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['colony','journey','coverage','art','hive-paint','work'].map(n=>fs.readFileSync(__dirname+'/../dist/'+n+'.js','utf8')).join('\n')
const noop=()=>{},colors=[],brands=[],nodes={},pointers={smoke:1e9}
function canvas(id){
 const gradient=()=>({addColorStop:(stop,color)=>{if(id==='wax')colors.push(color)}})
 const g=new Proxy({
  isPointInPath(poly,x,y){
   if(poly.slot===pointers.slot)return true
   return false
  },createLinearGradient:gradient,createRadialGradient:gradient,
  fillText:text=>{if(id==='stage'&&String(text).startsWith('#'))brands.push(text)}
 },{get:(obj,k)=>obj[k]??noop})
 return {style:{},setPointerCapture:noop,classList:{toggle:noop,add:noop},width:1460,height:693,clientWidth:390,clientHeight:844,
  getContext:()=>g,getBoundingClientRect:()=>({width:370,height:350,left:10,top:120})}
}
const ui={assert,colors,brands,pointers,$:id=>nodes[id]??=canvas(id),document:{createElement:()=>canvas()},
 Image:class {},Path2D:class {lineTo(){} closePath(){}},devicePixelRatio:2,addEventListener:noop,
 matchMedia:()=>({matches:false}),fieldKit:{calmUntil:()=>pointers.smoke,frameCard:f=>String(f.mark)},scenes:[],round:noop,btn:a=>a,icon:noop,
 fmt:String,kg:String,closePop:noop,say:noop}
// Tag the actual projected hit shapes to drive the real pointer handlers.
const stage=src.replace('targets.push({poly,act})','poly.slot=act;targets.push({poly,act})')
 .replace('return {exterior,start','return {barX,state:()=>({rest,top,heat,held,closed:!canvas}),exterior,start')
new Function(...Object.keys(ui),stage+';'+check.toString().slice('function check(){'.length,-1))(...Object.values(ui))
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
 // Pointer cancellation must not change the saved colony or the rest.
 const h=G.hives[0]
 pointers.smoke=0;G.still=true
 work.start();work.tick(performance.now(),1);doAction('lift')
 function drag(slot,dy,cancel=false){
  const stage=$('stage'),down={pointerId:7,clientX:170,clientY:330,button:0}
  pointers.slot=slot
  stage.onpointerdown(down)
  stage.onpointermove({...down,clientY:down.clientY+dy})
  stage[cancel?'onpointercancel':'onpointerup'](down)
  work.tick(performance.now(),1)
 }
 const beforeRestore=work.state()
 drag('restore',-110,true)
 assert.deepEqual(work.state(),beforeRestore,'cancelled box replacement')
 work.stop();work.start();work.tick(performance.now(),1)
 const beforeLid=work.state()
 drag('lift',-110,true)
 assert.deepEqual(work.state(),beforeLid,'cancelled lid lift')
 drag('lift',-180)
 assert.equal(work.state().top,beforeLid.top-1)
 assert(work.state().heat>beforeLid.heat,'a completed lift should disturb the hive')
 work.stop();work.start(4);work.tick(performance.now(),1);doAction('lower')
 const alarm=h.alarm
 drag('pull6',-125,true)
 assert.equal(h.alarm,alarm,'cancelled lift disturbed the colony')
 assert($('workHud').innerHTML.includes('wkspace'),'no room-making action')
 // Spreading is a temporary change of pose, never a reorder of f.id.
 let pairs=0
 for(let r=0;r<10;r++)for(let j=0;j<10;j++)if(j!==r){
  pairs++
  for(let step=0;step<=20;step++){
   let previous=-20
   const x=work.barX(j,r,j,step/20)
   for(let i=0;i<10;i++)if(i!==r){
    const u=work.barX(i,r,j,step/20)
    assert(u>=-16.201&&u<=16.201)
    assert(u-previous>=3.5999,'top bars collided')
    if(step===20&&i!==j)assert(Math.abs(x-u)>5.3999,'not enough room at full spread')
    previous=u
   }
  }
 }
 assert.equal(pairs,90)
 const identity=()=>JSON.stringify(h.frames)
 const untouched=identity()
 h.queen=h.frames[0].id;h.call={kind:'swarm',frame:h.frames[9].id}
 doAction('space')
 assert.equal(work.state().rest,null,'must not choose queen or queen cells')
 h.call=null
 doAction('space')
 assert.equal(work.state().rest,9)
 assert(!work.canExpand())
 const gapAlarm=h.alarm
 doAction('restore')
 assert.equal(work.state().top,0,'box moved while frame was hanging')
 drag('rest',-150,true)
 assert.equal(work.state().rest,9)
 assert.equal(h.alarm,gapAlarm)
 drag('pull3',-150)
 assert(work.state().held)
 assert.equal(pos,3)
 assert(h.alarm>gapAlarm&&h.alarm-alarm<alarm,'making room should reduce handling alarm')
 doAction('slot9')
 assert.equal(pos,3)
 drag('held',150,true)
 assert(work.state().held)
 drag('held',150)
 assert(!work.state().held)
 const handled=h.alarm
 doAction('space')
 assert.equal(work.state().rest,null)
 assert.equal(h.alarm,handled)
 assert.equal(identity(),untouched)
 // Interrupted return from the hanger must keep all ten physical marks.
 doAction('space')
 G.still=false;work.action('space');work.tick(performance.now()+514,1)
 assert.equal(typeof work.state().rest,'number')
 work.stop();G=JSON.parse(stored);prepareSeason(G)
 assert.equal(JSON.stringify(G.hives[0].frames),untouched)
 // Exercise every depth, a caged package, a nuc and an empty stand.
 G.still=true;G.supplies=30
 pointers.smoke=1e9
 const pack=installStock('package',false,9)
 ;[pack.frames[0],pack.frames[4]]=[pack.frames[4],pack.frames[0]]
 installStock('nuc',false,9)
 const lost=installStock('nuc',false,9)
 deadout(lost,'test')
 while(boxCount(G.hives[0])<4)assert(installSuper(G.hives[0]))
 assert.equal(G.hives.length,6)
 let boxes=0
 for(const colony of G.hives){
  active=colony.id
  const frames=JSON.stringify(colony.frames)
  work.start();doAction('lift');doAction('lift')
  for(let k=boxCount(colony)-1;k>=0;k--){
   assert.equal(work.state().top,k)
   doAction('space')
   const r=work.state().rest
   assert(r===k*10||r===k*10+9)
   if(colony===pack)assert.equal(r,9,'leave the queen cage in place')
   doAction('pull4')
   assert(work.state().held)
   if(k){doAction('lower');doAction('space');doAction('lift')}
   boxes++
  }
  doAction('flip');doAction('done')
  for(let i=0;i<10;i++)work.tick(performance.now(),1)
  assert(work.state().closed)
  assert.equal(JSON.stringify(colony.frames),frames)
 }
 // Fit a spare while another frame is still parked. Reload before closing.
 active=pack.id
 assert(takeSpare('deep'))
 const incoming=G.carriedFrame.mark
 work.start();doAction('lift');doAction('lift');doAction('space')
 const parked=work.state().rest
 assert.equal(parked,9)
 doAction('pull0');doAction('swap')
 assert(!menu.includes('wkfit:'),'an occupied cage cannot go on the rack')
 doAction('lower');doAction('pull5');doAction('flip');doAction('swap')
 const outgoing=pack.frames[5].mark
 const command=menu.match(/wk(fit:[0-9-]+)/)?.[1]
 assert(command)
 doAction(command)
 assert.equal(pack.frames[5].mark,incoming)
 assert.equal(brands.at(-1),frameMark(pack.frames[5]))
 assert.equal(work.state().rest,parked)
 assert.equal(G.carriedFrame.mark,outgoing)
 const committed=stored
 doAction(command)
 assert.equal(JSON.stringify(G),committed,'replayed fitting')
 work.stop();G=JSON.parse(stored);prepareSeason(G)
 assert.equal(G.hives[active].frames[5].mark,incoming)
 assert.equal(G.carriedFrame.mark,outgoing)
 assert(returnSpare(outgoing))
 assert.equal(G.shedFrames[0].mark,outgoing)
 // An interrupted lift leaves the entire old stack. A completed lift
 // commits the box, ten marks and new top together before the hive closes.
 const home=G.hives[active]
 assert(installSuper(home))
 home.mite=1;home.call=null;G.still=false
 const marks=home.frames.slice(-10).map(f=>f.mark),tag=home.boxTags.at(-1)
 save()
 const beforeLift=stored
 work.start();doAction('box')
 assert(!menu.includes('wkpack:'))
 doAction('lift');doAction('lift');doAction('space');doAction('box')
 assert(!menu.includes('wkpack:'))
 doAction('space');doAction('pull4');doAction('box')
 assert(!menu.includes('wkpack:'))
 doAction('lower');doAction('box')
 const packAction=menu.match(/wk(pack:[0-9-]+)/)?.[1]
 assert(packAction)
 work.action(packAction)
 work.tick(performance.now()+121,1)
 assert.equal(stored,beforeLift)
 assert.equal(home.frames.length,20)
 work.stop();G=JSON.parse(stored);prepareSeason(G)
 assert(!G.carriedBox)
 work.start();doAction('lift');doAction('lift');doAction('box')
 doAction(packAction)
 assert.equal(work.state().top,0)
 assert.equal(G.hives[active].frames.length,10)
 assert.equal(G.boxTag,tag)
 doAction(packAction)
 work.stop();G=JSON.parse(stored);prepareSeason(G)
 assert.deepEqual(G.boxFrames.map(f=>f.mark),marks)
 assert.equal(G.hives[active].frames.length,10)
 console.log('Covered, hanging, held, in-flight and completed box removal passed.')
 console.log('Fitting on side B with an occupied rest, stale action and interruption passed.')
 console.log(pairs+' spacing pairs and '+boxes+' boxes passed cancellation, clearance and reassembly checks.')
 console.log('Lift, flip, hang, occupied slot, swap, interrupted reload, matching comb and reassembly passed.')
}
