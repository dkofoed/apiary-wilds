import * as T from './vendor/three.module.min.js'
import {bees} from './grove-world.mjs'

// Merge ellipsoids into one coloured mesh per moving part. Coordinates below
// are millimetres. The worker's head points along positive local Z.
function parts(items){
 const positions=[],colors=[],indices=[]
 const seed=new T.SphereGeometry(1,8,5),color=new T.Color()
 for(const [tint,x,y,z,w,h,d,roll=0] of items){
  const base=positions.length/3
  color.set(tint)
  const v=seed.attributes.position
  for(let i=0;i<v.count;i++){
   const u=v.getX(i)*w,b=v.getZ(i)*d
   positions.push(.001*(x+u*Math.cos(roll)+b*Math.sin(roll)),.001*(y+v.getY(i)*h),.001*(z+b*Math.cos(roll)-u*Math.sin(roll)))
   colors.push(color.r,color.g,color.b)
  }
  for(const index of seed.index.array)indices.push(base+index)
 }
 seed.dispose()
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}

export function workers(scene,world,keep){
 const count=world.hives.reduce((sum,h)=>sum+h.flights,0)
 if(!count)return ()=>{}
 const dark=0x251708,gold=0xe79820
 const body=[[dark,0,.4,6.5,2.78,2.48,2.45],[0x8c5718,0,.6,2.2,3.28,3.08,3.61],
 [dark,0,0,-3.98,3.05,2.79,4.55],[gold,0,.08,-2.37,3.15,2.9,1.52],[0xde8912,0,0,-5.32,3,2.74,.79]]
 const wings=[],pollen=[]
 for(const s of [-1,1]){
  body.push([0x130f09,s*2.05,.83,6.84,1.06,1.7,1.53],[dark,s*1.87,1.32,9.1,.23,.22,2.07,.42*s])
  for(let i=-1;i<=1;i++)body.push([dark,s*3.12,-2.39,1+i*4,.42,.61,2.78,s*(1.57-i*.68)])
  pollen.push([0xffc223,s*3.67,-1.65,-3.3,1.72,1.43,2.04])
  wings.push([0xfff2d1,s*4.12,2.44,-1.81,2.45,.34,5.8,-s*.67])
 }
 function layer(items,alpha=1){
  const mat=keep(new T.MeshLambertMaterial({vertexColors:true,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1}))
  const mesh=keep(new T.InstancedMesh(keep(parts(items)),mat,count))
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false;scene.add(mesh)
  return mesh
 }
 const detail=layer(body),baskets=layer(pollen),wing=layer(wings,.61)
 const distant=layer([[dark,0,0,0,5,4,10],[gold,0,0,-2,5.3,4.5,3],[0xffeecc,0,3,0,11,1,4]])
 const meshes=[detail,baskets,wing,distant],q=new T.Object3D()
 function add(mesh){
  q.updateMatrix();mesh.setMatrixAt(mesh.count++,q.matrix)
 }
 return function update(cam,t){
  for(const mesh of meshes)mesh.count=0
  for(const h of world.hives)bees(h,t,(x,y,z,j,angle,flying,loaded)=>{
   const d=(x-cam.x)**2+(z-cam.z)**2+(y-cam.eye)**2
   if(d<.0144)return
   q.position.set(x,y,z);q.rotation.set(0,angle,0,'YXZ')
   q.scale.setScalar(1)
   if(d>3.3){add(distant);return}
   add(detail)
   if(loaded)add(baskets)
   q.scale.x=flying?1.42+.22*Math.sin(t*98+j):.59
   q.rotation.x=flying?.21*Math.sin(t*80+j):0
   add(wing)
  })
  for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true
 }
}
