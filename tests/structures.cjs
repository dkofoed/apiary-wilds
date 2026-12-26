// Verify actual world positions and drawing commands, including camera clipping.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const src=['colony','yard-layout','atlas','structures','meadow','hardware','pickup','walk'].map(name=>fs.readFileSync(path.join(__dirname,'../dist/'+name+'.js'),'utf8')).join('\n')
const noop=()=>{}
const counts={fills:0,textures:0}
const check=(...nums)=>assert(nums.every(Number.isFinite),'invalid projected coordinate')
const graphics=new Proxy({
 createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
 transform:check,lineTo:check,moveTo:check,drawImage:()=>counts.textures++,fill:()=>counts.fills++
},{get:(obj,key)=>obj[key]||noop})
const test=src.replace(' return {warm,get on()', ' return {test:('+verify.toString()+'),warm,get on()')
new Function('assert','counts','document','addEventListener','matchMedia','rng',test+';let G;walkMode.test()')(
 assert,counts,{createElement:()=>({getContext:()=>graphics}),addEventListener:noop},noop,()=>({matches:false}),()=>()=>.5)
function verify(){
 let sites=0,frames=0
 for(let seed=1;seed<=32;seed++){
  wilds.initialize(seed,3)
  for(const [x,z] of [[0,0],[-4450,8020],[574,-650]]){
   const group=wilds.buildings(x,z)
   assert.equal(new Set(group.map(s=>s.cabin.yard.id)).size,group.length)
   for(const {cabin,hives} of group){
    const yard=cabin.yard,level=wilds.land(yard.x,yard.z)
    assert(level>.59)
    assert.equal(hives.length,yard.count)
    for(const q of [cabin,...hives]){
     const cs=cos(q.a),sn=sin(q.a)
     const a=q===cabin?2.12:.46,b=q===cabin?2:.51
     for(const j of [-a,a])for(const k of [-b,b]){
      const y=wilds.land(q.x+j*cs+k*sn,q.z-j*sn+k*cs)
      assert(Math.abs(y-level)<.00001,'foundation not level at '+yard.id)
     }
    }
    sites++
   }
  }
 }
 G=startGame(7123)
 wilds.initialize(G.seed,3)
 const site=wilds.buildings(0,0)[1]
 for(const offset of [0,15.99,16,42,-78,0]){
  wilds.streamAround(site.cabin.x+offset,site.cabin.z)
  const cabins=wilds.trees.filter(q=>q.yard?.id===site.cabin.yard.id)
  assert.equal(cabins.length,1)
  assert.deepEqual(cabins[0],site.cabin)
  assert.deepEqual(wilds.plots.filter(q=>q.owner.id===site.cabin.yard.id),site.hives)
  assert(Math.abs(wilds.ground(site.cabin.x,site.cabin.z)-wilds.land(site.cabin.x,site.cabin.z))<1e-5)
 }
 w=960;h=624;F=614;flying=0
 view3d=structureView(lc,w,h,vertex)
 pics.lodge={width:524,height:455}
 const material={width:64,height:64}
 // One and then two corners enter the near plane. Visible fragments must survive.
 for(const corners of [1,2,3,4]){
  const v=[[10,10,1],[40,10,1],[40,40,1],[10,40,1]]
  for(let j=0;j<corners;j++)v[j][2]=-.05
  counts.textures=0
  view3d.face(v,material)
  assert.equal(counts.textures>0,corners<4)
 }
 for(const yard of [null,...wilds.yards.slice(0,6)]){
  wilds.park(yard)
  const q=wilds.pickup,level=wilds.land(q.x,q.z)
  for(const u of [-1,1])for(const v of [-2.3,2.3])
   assert(Math.abs(wilds.land(q.x+u*cos(q.a)+v*sin(q.a),q.z-u*sin(q.a)+v*cos(q.a))-level)<.001)
  for(const d of [2,5,20])for(let k=0;k<16;k++){
   yaw=k*PI/8;sy=sin(yaw);cy=cos(yaw)
   X=q.x-d*sy;Z=q.z+d*cy;eye=level+1.46;ct=cos(.15);st=sin(.15)
   counts.fills=0;drawPickup(view3d,q,level,X,Z,eye,d<14)
   assert(counts.fills>0)
  }
 }
 wilds.park()
 for(const {cabin,hives} of wilds.buildings(0,0).slice(0,4)){
  for(const q of [cabin,...hives]){
   const house=q===cabin,level=wilds.land(q.x,q.z),height=house?4.78:hardware.dimensions(q).height
   for(const [d,e] of [[house?3.4:.76,.48],[6,1.6],[9,6],[3,13],[16,15],[30,15.1],[0,34],[0,96],[44,150]]){
    for(let j=0;j<12;j++){
     yaw=j*PI/6
     sy=sin(yaw);cy=cos(yaw)
     X=q.x-d*sy;Z=q.z+d*cy;eye=level+e
     tilt=atan2(e-height*.54,d);ct=cos(tilt);st=sin(tilt)
     objects.length=0;counts.fills=0
     structure(q,house,1)
     assert.equal(objects.length,1)
     counts.fills=0
     drawStructure(objects[0])
     assert(counts.fills>0,'empty structure at '+[q.x,q.z,yaw,d,e])
     frames++
    }
   }
  }
 }
 console.log(sites+' level yards and '+frames+' camera views passed, including clipped corners.')
}
