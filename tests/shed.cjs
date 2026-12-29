// Move equipment through the same shed actions as the player, including reloads.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=['colony','season','journey','field-kit'].map(n=>fs.readFileSync(__dirname+'/../dist/'+n+'.js','utf8')).join('\n')
new Function('assert','matchMedia',src+';let G;'+test.toString().slice('function test(){'.length,-1))(assert,()=>({matches:false}))
function test(){
 const active=-1,grove={on:false},walkMode={on:true,focused:0,atShed:()=>atDoor,puff:()=>puffs++,toShed:()=>routes++}
 const fmt=String,btn=(a,b)=>a+' '+b,icon=()=>'',chime=()=>{},say=()=>{},panel=(t,html)=>{menu=html}
 let atDoor=false,puffs=0,routes=0,saves=0,menu='',checks=0
 const save=()=>saves++
 const action=key=>fieldKit.action('kit-'+key)
 G=activateYear(startGame(25))
 let h=G.hives[0]
 h.alarm=2
 action('stow')
 assert(!G.smokerStored,'must be at the door')
 atDoor=true
 action('stow')
 assert(G.smokerStored,'the smoker should now be on the shed shelf')
 assert.equal(saves,1)
 action('stow');assert.equal(saves,1)
 G=JSON.parse(JSON.stringify(G));prepareSeason(G);h=G.hives[0]
 atDoor=false
 action('smoke')
 assert.equal(routes,1)
 assert.equal(puffs,0)
 assert.equal(fieldKit.smoke(h),0)
 assert.equal(h.alarm,2)
 action('collect');assert(G.smokerStored)
 atDoor=true;action('collect');assert(!G.smokerStored)
 atDoor=false;action('smoke')
 assert.equal(puffs,1);assert.equal(h.alarm,0)
 const end=fieldKit.calmUntil(h)
 assert(end>performance.now())
 atDoor=true;action('stow')
 assert.equal(fieldKit.calmUntil(h),end,'putting away the smoker must not reset existing smoke')
 assert.equal(fieldKit.calmUntil(JSON.parse(JSON.stringify(h))),0)
 G.day++;assert.equal(fieldKit.calmUntil(h),0)
 console.log('Smoker ownership, shed proximity, smoke duration and reload passed.')
 function inventory(){
  const tags=G.hives.flatMap(h=>h.boxTags).concat((G.shedBoxes||[]).map(b=>b.tag))
  if(G.carriedBox)tags.push(G.boxTag)
  const frames=G.hives.flatMap(h=>h.frames).concat(G.boxFrames||[],(G.shedBoxes||[]).flatMap(b=>b.frames))
  assert.equal(tags.length*10,frames.length)
  assert.equal(new Set(tags).size,tags.length)
  assert.equal(new Set(frames.map(f=>f.mark)).size,frames.length)
  for(const h of G.hives){
   assert.equal(h.boxTags.length,boxCount(h))
   assert.equal(new Set(h.frames.map(f=>f.id)).size,h.frames.length)
  }
  return {tags:tags.sort((a,b)=>a-b),frames:frames.map(({id,...f})=>f).sort((a,b)=>a.mark-b.mark)}
 }
 function reload(expected){
  const raw=JSON.stringify(G)
  G=JSON.parse(raw);prepareSeason(G)
  assert.equal(JSON.stringify(G),raw)
  assert.deepEqual(inventory(),expected)
  checks++
 }
 for(let seed=1;seed<=20;seed++){
  G=activateYear(startGame(seed))
  G.supplies=40
  for(const type of ['package','nuc','nuc'])installStock(type,false,seed)
  assert.equal(G.hives.length,6)
  // Simulate a prepaid v26 box without any physical box tags.
  assert(carryBox('deep'))
  const old=G.boxFrames.map(f=>f.mark)
  delete G.nextBox;delete G.boxTag
  for(const h of G.hives)delete h.boxTags
  prepareSeason(G)
  const paid=G.supplies
  assert(installSuper(G.hives[3]))
  assert.equal(G.supplies,paid)
  assert.deepEqual(G.hives[3].frames.slice(-10).map(f=>f.mark),old)
  h=G.hives[3]
  const recipient=G.hives[4]
  assert(installSuper(recipient))
  assert(installSuper(h));assert(installSuper(h))
  G.supplies=0
  // The top super changes depth on the recipient. Keep rack order and wax.
  const f=h.frames.at(-1)
  f.drawn=.67
  ;[h.frames[30],h.frames[39]]=[h.frames[39],h.frames[30]]
  const quote=removalQuote(h),tag=h.boxTags.at(-1)
  const blocked=()=>{
   const raw=JSON.stringify(G)
   assert(!removeBox(h,quote))
   assert.equal(JSON.stringify(G),raw)
  }
  for(const k of ['n','h','p']){f[k]=.0001;blocked();f[k]=0}
  f.b[0]=1;blocked();f.b[0]=0
  h.call={kind:'swarm',frame:f.id};blocked();h.call=null
  h.queen=f.id;blocked();h.queen=null
  h.treat=1;blocked();h.treat=0
  const bees=h.bees;h.bees=0;blocked();h.bees=bees
  const expected=inventory(),stock=h.frames.slice(-10).map(f=>f.mark)
  assert(!removeBox(h,'wrong'))
  assert(removeBox(h,quote));assert(!removeBox(h,quote))
  reload(expected)
  atDoor=false;action('store:'+tag);assert.equal(G.boxTag,tag)
  atDoor=true;action('store:'+tag);action('store:'+tag)
  assert.equal(G.supplies,0);assert.equal(G.shedBoxes.length,1)
  reload(expected)
  action('box:'+tag);action('box:'+tag)
  assert(!takeSpare('deep'))
  assert(!carryBox('super'))
  assert.deepEqual(G.boxFrames.map(f=>f.mark),stock)
  assert.equal(G.boxTag,tag)
  reload(expected)
  const dest=G.hives[4]
  dest.call={kind:'chalk'};assert(!installSuper(dest));dest.call=null
  assert(installSuper(dest));assert.equal(dest.boxTags.at(-1),tag)
  assert.deepEqual(dest.frames.slice(-10).map(f=>f.mark),stock)
  assert.equal(dest.frames[20].drawn,.67)
  assert.equal(G.supplies,0)
  const expansion=G.tallies.expand
  dest.growth=75
  assert(removeBox(dest,removalQuote(dest)))
  assert(installSuper(dest))
  assert.equal(dest.growth,75)
  assert.equal(G.tallies.expand,expansion)
  reload(expected)
  h=G.hives[3]
  for(let i=3;i>=2;i--){
   assert(removeBox(h,removalQuote(h)))
   assert.equal(G.carriedBox,i===2?'deep':'super')
   assert(carryBox('return'))
  }
  assert(!removeBox(h,removalQuote(h)),'keep the bottom deep')
  reload(expected)
  G.supplies=1
  assert(carryBox('super'))
  action('store:'+tag);assert(G.carriedBox,'old receipt')
  const unused=G.boxTag
  action('store:'+unused);action('store:'+unused)
  assert.equal(G.supplies,1)
  reload(expected)
 }
 // Recover a stale counter or duplicated box tag without disturbing frames.
 const frames=inventory().frames
 G.nextBox=1
 G.shedBoxes[0].tag=G.hives[0].boxTags[0]
 prepareSeason(G)
 assert.deepEqual(inventory().frames,frames)
 assert(G.nextBox>Math.max(...inventory().tags))
 console.log(checks+' reloads across 20 six-stand yards passed refunds, reinstallation, protected contents, tags and frame conservation.')
}
