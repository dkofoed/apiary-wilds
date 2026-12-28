// Walk renderer regression. Preloaded sprites straddle a ridge, so no asset
// request, worker, or network delay can affect the expected visibility.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const src=['colony','yard-layout','atlas','terrain','meadow','structures','hardware','fauna','walk']
 .map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
const noop=()=>{},events=[]
let stack=0
const ctx=new Proxy({
 createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
 createRadialGradient:()=>({addColorStop:noop}),
 save(){stack++},restore(){assert(--stack>=0)},
 clip(){events.push('clip')},drawImage(image){events.push(image)}
},{get:(o,k)=>o[k]??noop})
const code=src.replace(' return {warm,get on()', ' return {probe:('+probe.toString()+'),warm,get on()')
new Function('document','matchMedia','addEventListener','events','assert','balanced',code+';let G={};walkMode.probe()')(
 {createElement:()=>({getContext:()=>ctx}),addEventListener:noop},()=>({matches:false}),noop,events,assert,()=>assert.equal(stack,0))
function probe(){
 wilds.initialize(42,3)
 w=440;h=704;F=535;X=Z=0;alt=1.46;eye=2.46;sy=0;cy=1
 wilds.height.fill(1)
 for(let z=-7;z<=-3;z+=.5)for(let x=-12;x<=12;x+=.5)
  wilds.height[wilds.idx(x,z)]=1+1.02*Math.exp(-((z+5)**2)/1.3)
 const sprite={width:128,height:128},bed={kind:'patch'}
 const goat={x:-1,z:-8,pic:'goat',size:1.17,walk:0,nod:.4,phase:0,alert:0,gaze:0,yaw:1.74,breath:1}
 function paint(a,tag=1){
  events.length=objects.length=taps.length=0
  sortInto(a,tag,0)
  assert.equal(objects.length,1)
  paintObjects(0);balanced()
 }
 for(const pitch of [-.09,.15,.34])for(const moving of [true,false]){
  previewing=moving;quality(moving?.61:1)
  st=sin(pitch);ct=cos(pitch)
  terrain.paint(field,[],X,Z,eye,sy,cy,st,ct,F,w,h)
  usingTerrain=true
  const flower={x:0,z:-9,size:.4,pic:'bloom2',texture:sprite,bed}
  paint(flower)
  assert.deepEqual(events,[],'hidden plants must not draw a shadow or sprite')
  assert.equal(taps.length,0)
  paint({...flower,z:-3})
  assert(events.includes(sprite));assert.equal(taps[0].item,bed)
  paint({...flower,pic:'rocks',size:1.4})
  assert.deepEqual(events,['clip',shadeTile,sprite])
  paint(goat,2)
  assert.equal(events[0],'clip')
  const {row}=taps[0],p=project(goat.x,wilds.ground(goat.x,goat.z),goat.z)
  assert.equal(row.W,field.width)
  const cutoff=(row.line[Math.floor(row.W*p[0]/w)]+1)*h/row.H
  assert(cutoff<p[1]&&cutoff>p[1]-goat.size*p[2],'partial goat silhouette')
  usingTerrain=false
  paint(flower)
  assert(events.includes(sprite),'aerial views must ignore previous terrain masks')
 }
 // Moving backwards across the old home-radius cutoff must leave visible
 // flower clusters intact. At 18 m the ordinary per-plant fade takes over.
 st=0;ct=1
 const stem={x:0,z:15.5,pic:'wild1',size:.4,texture:sprite}
 bridge={vergeGroups:cedarLayout.plantGroups([stem])}
 let last=1
 for(Z of [28.4,28.5,30,33,33.6]){
  objects.length=0;localPlants(0)
  if(Z<33.5){
   assert.equal(objects[0]?.a,stem)
   assert(objects[0].alpha>0&&objects[0].alpha<=last)
   last=objects[0].alpha
  }else assert.equal(objects.length,0)
 }
 Z=0;bridge=null
 // A distant stand behind the crest must not cast a detached shadow.
 st=0;ct=1;cy=-1;eye=3.08;alt=1.46
 view3d=structureView(lc,w,h,vertex)
 usingTerrain=true
 const stand={x:0,z:10,a:0,n:0,boxes:2}
 const level=wilds.land(0,10)
 const ridge=height=>{
  for(let z=4;z<=5;z+=.5)for(let x=-12;x<=12;x+=.5)
   wilds.height[wilds.idx(x,z)]=height
  terrain.paint(field,[],X,Z,eye,sy,cy,st,ct,F,w,h)
  events.length=objects.length=bounds.length=0
  structure(stand,false,1)
  assert.equal(objects.length,1)
  bridge={stand:()=>events.push('stand'),height:()=>1.28}
  drawStructure(objects[0]);balanced()
 }
 wilds.height.fill(level)
 ridge(4)
 assert.deepEqual(events,[],'no shadow behind a ridge')
 assert.equal(bounds.length,0)
 ridge((level+eye)/2+.25)
 assert(events.includes('stand'))
 assert(bounds[0].row,'partially occluded stand must retain its tap mask')
 assert(!visibleAt(bounds[0],w/2,bounds[0].bottom))
 assert(visibleAt(bounds[0],w/2,bounds[0].top))
 usingTerrain=false
 ridge(4)
 assert(events.includes('stand')&&!bounds[0].row)
 cy=1
 // Record actual projected vertices on a cross slope. Each planted hoof
 // should reach the surface, even when moving across a grid-cell boundary.
 for(let z=-10;z<=-6;z+=.5)for(let x=-3;x<=1;x+=.5)
  wilds.height[wilds.idx(x,z)]=1+.32*(x+1)+.23*abs(z+8)
 for(const yaw of [0,.9,2.3]){
  const feet=[Infinity,Infinity,Infinity,Infinity]
  const camera=(x,y,z)=>{
   const dx=x-goat.x,dz=z-goat.z,side=dx*cos(yaw)+dz*sin(yaw),fwd=dx*sin(yaw)-dz*cos(yaw)
   const j=(side>0?1:0)+(fwd>0?2:0)
   feet[j]=min(feet[j],y-wilds.ground(x,z))
   return project(x,y,z)
  }
  fauna.draw(lc,{...goat,yaw},null,camera,wilds.ground(goat.x,goat.z),1)
  for(const foot of feet)assert(abs(foot)<.026,'hoof gap '+foot)
 }
 console.log('Ridge clipping, shadows, tap bounds and four hoof contacts passed.')
}
