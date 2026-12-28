import * as T from './vendor/three.module.min.js'
import {bees} from './grove-world.mjs'

// Merge ellipsoids into one coloured mesh per moving part. Coordinates below
// are millimetres. The worker's head points along positive local Z.
function parts(items,coarse){
 const positions=[],colors=[],indices=[]
 const seed=new T.SphereGeometry(1,coarse?5:8,coarse?3:5),color=new T.Color()
 for(const [tint,x,y,z,w,h,d,roll=0] of items){
  const base=positions.length/3
  color.set(tint)
  const v=seed.attributes.position
  for(let i=0;i<v.count;i++){
   const u=v.getX(i)*w,b=v.getZ(i)*d
   positions.push(.001*(x+u*Math.cos(roll)+b*Math.sin(roll)),.001*(y+v.getY(i)*h),.001*(z+b*Math.cos(roll)-u*Math.sin(roll)))
   const shade=coarse?1:.78+.33*v.getY(i)+.13*Math.sin(i*713)
   colors.push(color.r*shade,color.g*shade,color.b*shade)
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

export function workers(scene,world,keep,light){
 // Reserve the display cap once. Recruitment can increase traffic in place.
 const count=world.hives.reduce((sum,h)=>sum+Math.max(175,h.flights),0)
 if(!count)return ()=>{}
 const dark=0x38210d,gold=0xf9af37
 const body=[[dark,0,.4,6.5,2.78,2.48,2.45],[0xba7525,0,.6,2.2,3.28,3.08,3.61],
 [dark,0,0,-3.98,3.05,2.79,4.55],[gold,0,.08,-2.37,3.15,2.9,1.52],[0xde8912,0,0,-5.32,3,2.74,.79]]
 const wings=[],pollen=[]
 for(const s of [-1,1]){
  body.push([0x130f09,s*2.05,.83,6.84,1.06,1.7,1.53],[dark,s*1.87,1.32,9.1,.23,.22,2.07,.42*s])
  for(let i=-1;i<=1;i++)body.push([dark,s*3.12,-2.39,1+i*4,.42,.61,2.78,s*(1.57-i*.68)])
  pollen.push([0xffc223,s*3.67,-1.65,-3.3,1.72,1.43,2.04])
  wings.push([0xfff2d1,s*4.12,2.44,-1.81,2.45,.34,5.8,-s*.67])
 }
 function layer(items,alpha=1,coarse=false){
  const mat=keep(new T.MeshStandardMaterial({roughness:alpha<1?.22:coarse?.81:.54,metalness:alpha<1?.09:0,vertexColors:true,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1}))
  light.bind(mat,'worker')
  const mesh=keep(new T.InstancedMesh(keep(parts(items,coarse)),mat,count))
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.receiveShadow=!coarse
  mesh.frustumCulled=false;scene.add(mesh)
  return mesh
 }
 const detail=layer(body),baskets=layer(pollen),wing=layer(wings,.61)
 const distant=layer([[dark,0,0,0,5,4,10],[gold,0,0,-2,5.3,4.5,3],[0xffeecc,0,3,0,11,1,4]],1,true)
 // Decals follow walking bees without invalidating the static cascades.
 const contact=keep(new T.InstancedMesh(keep(new T.PlaneGeometry(.017,.026).rotateX(-Math.PI/2)),
  keep(new T.ShaderMaterial({transparent:true,depthWrite:false,
   vertexShader:`varying vec2 st;
    void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;
    void main(){gl_FragColor=vec4(.026,.013,.004,.61*(1.-smoothstep(.035,1.,dot(st,st))));}`
  })),count))
 contact.instanceMatrix.setUsage(T.DynamicDrawUsage)
 contact.frustumCulled=false;scene.add(contact)
 const meshes=[detail,baskets,wing,distant,contact],q=new T.Object3D()
 function add(mesh){
  q.updateMatrix();mesh.setMatrixAt(mesh.count++,q.matrix)
 }
 return function update(cam,t){
  for(const mesh of meshes)mesh.count=0
  const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch)
  const vertical=Math.tan(cam.fov*Math.PI/360),horizontal=vertical*cam.w/cam.h
  const detailRange=cam.economy&&cam.watch<0?1.25:3.3
  for(const h of world.hives)bees(h,t,(x,y,z,j,angle,flying,loaded)=>{
   const dx=x-cam.x,dz=z-cam.z,dy=cam.eye-y
   const f=dx*sy-dz*cy,depth=f*cp+dy*sp
   if(depth<.025||Math.abs(dx*cy+dz*sy)>depth*horizontal+.025||Math.abs(dy*cp-f*sp)>depth*vertical+.025)return
   const d=(x-cam.x)**2+(z-cam.z)**2+(y-cam.eye)**2
   if(d<.0144)return
   q.position.set(x,y,z);q.rotation.set(0,angle,0,'YXZ')
   q.scale.setScalar(1)
   if(d>detailRange){add(distant);return}
   add(detail)
   if(loaded)add(baskets)
   q.scale.x=flying?1.42+.22*Math.sin(t*98+j):.59
   q.rotation.x=flying?.21*Math.sin(t*80+j):0
   add(wing)
   if(!flying){
    q.scale.setScalar(1);q.position.y=.33825
    add(contact)
   }
  })
  for(const mesh of meshes){
   if(!mesh.count)continue
   mesh.instanceMatrix.clearUpdateRanges()
   mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
   mesh.instanceMatrix.needsUpdate=true
  }
 }
}
