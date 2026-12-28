import assert from 'node:assert/strict'
import {layout,hiveParts,garden,move,bees,bank,pickHive,entranceCamera} from '../dist/grove-world.mjs'
import {gpu} from '../dist/grove-gl.mjs'

// Exercise the actual Three.js scene graph, including instanced meshes and
// camera resize. A renderer double leaves GPU shader tests for real devices.
let sizes=[],draws=0,cleaned=false
class RenderProbe{
 debug={}
 shadowMap={}
 capabilities={getMaxAnisotropy:()=>4}
 setSize(w,h){sizes.push([w,h])}
 render(scene,camera){
  scene.updateMatrixWorld()
  assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
  let blades=0
  scene.traverse(o=>{
   if(!o.isMesh)return
   assert.ok([o.material].flat().every(m=>m?.isMaterial))
   if(o.isInstancedMesh){
    assert.ok(o.instanceMatrix.array.every(Number.isFinite))
    if(o.instanceMatrix.count>20000){blades++;assert.equal(o.count>20000,draws!==1)}
   }
   o.geometry.computeBoundingSphere()
   assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
  })
  assert.equal(blades,1)
  draws++
 }
 dispose(){cleaned=true}
}
for(let n=1;n<=6;n++){
 const hives=layout(n).map((p,id)=>({...p,id,boxes:1+(id+n)%4,shade:id%2,screen:n%2,flights:id*20}))
 for(const h of hives){
  Object.assign(h,hiveParts(h))
  const feet=h.parts.filter(p=>p.material==='post')
  assert.equal(feet.length,4)
  assert.ok(feet.every(p=>Math.abs(p.y-p.d/2)<1e-7))
  assert.equal(h.parts.filter(p=>p.material.startsWith('side')).length,h.boxes)
  assert.ok(Math.abs(Math.max(...h.parts.map(p=>p.y+p.d/2))-h.height)<1e-6)
  assert.ok(h.parts.some(p=>p.material==='landing'&&p.z+p.b/2>.45&&Math.abs(p.y+p.d/2-.338)<1e-7))
  for(const other of hives)if(other!==h)assert.ok(Math.hypot(h.x-other.x,h.z-other.z)>1.3)
  for(const t of [0,4.5,200]){
   let count=0
   bees(h,t,(x,y,z)=>{count++;assert.ok([x,y,z].every(Number.isFinite)&&y>0)})
   assert.equal(count,h.flights)
  }
 }
 const world={hives,...garden(hives)}
 const shed=world.shed,c=Math.cos(shed.a),s=Math.sin(shed.a)
 const door={x:shed.x+3*s,z:shed.z+3*c,w:1000,h:800,eye:1.46,sy:-s,cy:c,sp:0,cp:1,F:690}
 assert.equal(pickHive(door,[...hives,shed],500,400),'store')
 const ray=(y,d)=>cedarLayout.hides(door.x,door.z,y,shed.x+d*s,shed.z+d*c,.5)
 assert(ray(1.46,-6))
 assert(!ray(1.46,2))
 assert(!ray(12,-6))
 const p={x:hives[0].x,z:3}
 move(p,0,-6,world.obstacles)
 assert.ok(p.z>=hives[0].z+.629)
 for(const o of world.obstacles){
  const q={x:o.x,z:o.z+o.r+.1}
  move(q,0,-4,[o])
  assert.ok(Math.hypot(q.x-o.x,q.z-o.z)>=o.r-1e-6)
 }
 for(let x=-11;x<=11;x++){
  const q={x,z:4}
  move(q,0,-40,[])
  assert.ok(q.z>=bank(x)+.519)
 }
 if(n===6||n===1){
  const wood=Object.fromEntries([...hives,world.shed].flatMap(h=>h.parts.flatMap(p=>[[p.material,{}],[p.face,{}]])))
  const g=gpu({width:390,height:844},{},world,{},wood,RenderProbe)
  g.setLight({},{dx:.7,dz:.3,cast:'#ffeece'})
  for(const [w,h] of [[390,844],[390,844],[1400,900]])g.render({x:0,eye:1.46,z:4,pitch:.2,yaw:0,fov:55,w,h,economy:draws===1,watch:-1},1)
  assert.deepEqual(sizes,[[390,844],[1400,900]])
  assert.equal(draws,3)
  g.dispose();assert.ok(cleaned)
  sizes=[];draws=0;cleaned=false
 }
}
console.log('Cedar Lake passed • six layouts, hive stacks, flight paths, collisions and Three.js scene structure')

for(const h of layout(6).map((p,id)=>({...p,id,boxes:2,screen:id%2,flights:94}))){
 Object.assign(h,hiveParts(h))
 const seen=new Set()
 const ca=Math.cos(h.a),sa=Math.sin(h.a)
 for(let t=0;t<12;t+=.1){
  bees(h,t,(x,y,z,j,heading,flying,loaded)=>{
   const lateral=(x-h.x)*ca-(z-h.z)*sa,front=(x-h.x)*sa+(z-h.z)*ca
   assert.ok(Number.isFinite(heading))
   if(flying){seen.add('flying');return}
   assert.ok(front>=.297&&front<.475)
   assert.ok(Math.abs(lateral)<(h.screen?.087:.172))
   assert.ok(Math.abs(y-.344)<1e-8)
   if(Math.cos(heading-h.a)>0){seen.add('depart');assert.equal(loaded,false)}
   else if(loaded)seen.add('pollen')
   else seen.add('return')
  })
 }
 assert.equal(seen.size,4)
 for(const aspect of [390/844,1.6,812/375]){
  for(const angle of [-.86,.27,.86]){
   const cam=entranceCamera(h,aspect,angle)
   const {yaw,pitch}=cam
   Object.assign(cam,{w:1000*aspect,h:1000,F:500/Math.tan(cam.fov*Math.PI/360),
    cy:Math.cos(yaw),sy:Math.sin(yaw),cp:Math.cos(pitch),sp:Math.sin(pitch)})
   assert.equal(pickHive(cam,[h],cam.w/2,500),h.id)
   assert.equal(pickHive(cam,[{...h,id:100,z:h.z-3},h],cam.w/2,500),h.id)
  }
 }
}
console.log('Entrances passed • worker landings, pollen returns, screens, rotated cameras and nearest-hit selection')

for(const type of ['n','p']){
 const h={...layout(3)[0],id:0,flights:40,routes:[{type,bearing:90}]}
 let cargo=0
 for(let t=0;t<12;t+=.1)bees(h,t,(x,y,z,j,heading,flying,loaded)=>{
  if(!(j%2)||flying)return
  if(Math.cos(heading-h.a)<0){assert.equal(loaded,type==='p');cargo++}
  else assert(!loaded)
 })
 assert(cargo>0)
}
