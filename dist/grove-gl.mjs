import {sunlight} from './grove-light.mjs'
import {materials,boardAtlas} from './grove-materials.mjs'
import {post} from './grove-post.mjs'
import {gpuClock} from './grove-perf.mjs'
import * as T from './vendor/three.module.min.js'
import {workers} from './grove-workers.mjs'
import {bank,extent,random} from './grove-world.mjs'

// Each material is drawn as a batch. Transform and flight data are refreshed
// independently so a moving worker never forces a rebuild of the scenery.
export function gpu(canvas,context,world,art,wood,Renderer=T.WebGLRenderer){
 const renderer=new Renderer({canvas,context,alpha:true})
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{
  throw new Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join(' '))
 }
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.027,95)
 const light=sunlight(scene,renderer)
 const resources=new Set(),time={value:0}
 function keep(x){resources.add(x);return x}
 function tex(image){
  const t=keep(new T.CanvasTexture(image))
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  return t
 }
 function batch(geometry,material,items){
  const mesh=new T.InstancedMesh(geometry,material,items.length)
  const q=new T.Object3D()
  items.forEach((p,i)=>{
   q.position.set(p.x,p.y,p.z);q.rotation.set(0,p.a,0)
   q.scale.set(p.w,p.d,p.b);q.updateMatrix()
   mesh.setMatrixAt(i,q.matrix)
  })
  scene.add(mesh);keep(mesh);return mesh
 }
 const clock=gpuClock(context)
 const pbr=materials(art,keep,tex,light)
 const boards=[],metal=[],rim=[],names=new Set()
 for(const h of [...world.hives,world.shed])for(const p of h.parts){
  const ca=Math.cos(h.a),sa=Math.sin(h.a)
  const group=p.material==='metal'?metal:p.material==='rim'?rim:boards
  if(group===boards){names.add(p.material);names.add(p.face);if(p.back)names.add(p.back)}
  group.push({...p,x:h.x+p.x*ca+p.z*sa,z:h.z+p.z*ca-p.x*sa,a:h.a})
 }
 const box=keep(new T.BoxGeometry())
 function solid(geometry,material,items){
  const mesh=batch(geometry,material,items)
  mesh.castShadow=mesh.receiveShadow=true
 }
 const panels=keep(box.clone())
 const {image,tiles,rows}=boardAtlas(wood,names)
 panels.setAttribute('tiles',new T.InstancedBufferAttribute(new Float32Array(
  boards.flatMap(p=>[...tiles[p.material],...tiles[p.face]])),4))
 panels.setAttribute('rearTile',new T.InstancedBufferAttribute(new Float32Array(
  boards.flatMap(p=>tiles[p.back??p.material])),2))
 solid(panels,pbr.board(image,'wood',rows),boards)
 solid(box,pbr.board(wood.metal,'metal'),metal)
 solid(box,pbr.board(wood.rim,'metal'),rim)
 const verts=[],uv=[],idx=[]
 for(let i=0;i<=260;i++){
  const x=(i/130-1)*extent,z=bank(x)
  verts.push(x,0,z,x,0,extent);uv.push(i/260,.5-z/(2*extent),i/260,0)
  const a=2*i
  if(i)idx.push(a-2,a-1,a,a,a-1,a+1)
 }
 const ground=keep(new T.BufferGeometry())
 ground.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 ground.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 ground.setIndex(idx);ground.computeVertexNormals()
 const turf=pbr.terrain(),floor=new T.Mesh(ground,turf)
 floor.receiveShadow=true;scene.add(floor)
 let compose=post(renderer,camera,light,turf,keep)
 function setLight(image,l,rain=false,damp=false){
  light.set(l,rain,damp)
  if(!turf.map){turf.map=tex(image);turf.needsUpdate=true}
  else if(turf.map.image!==image){turf.map.image=image;turf.map.needsUpdate=true}
 }
 const plane=keep(new T.PlaneGeometry().translate(0,.5,0))
 const groups=new Map(),stones=[],trunks=[],foliage=[]
 const stone=keep(new T.IcosahedronGeometry(.55,1))
 const pos=stone.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i)
  pos.setY(i,Math.max(-.37,pos.getY(i)+.07*Math.sin(x*14+z*9)))
 }
 stone.computeVertexNormals()
 for(const p of world.plants){
  if(p.type==='rocks'){
   stones.push({x:p.x,y:p.h*.32,z:p.z,a:p.k,w:p.w,d:p.h,b:p.w*.82});continue
  }
  if(p.type==='fir')trunks.push({x:p.x,y:p.h*.18,z:p.z,a:p.k,w:p.h*.017,d:p.h*.37,b:p.h*.017})
  if(!groups.has(p.type))groups.set(p.type,[])
  const set=groups.get(p.type)
  const copies=p.type==='fir'?3:2
  for(let j=0;j<copies;j++)set.push({x:p.x,y:-.008,z:p.z,a:p.k+Math.PI*j/copies,w:p.w,d:p.h,b:1})
 }
 const boulders=batch(stone,pbr.rock(),stones)
 boulders.receiveShadow=boulders.castShadow=true
 stones.forEach((p,i)=>boulders.setColorAt(i,new T.Color().setHSL(.14+.06*Math.sin(i),.17,.38+.17*Math.cos(p.a))))
 solid(keep(new T.CylinderGeometry(.62,1,1,9)),pbr.board(wood.post,'wood'),trunks)
 const r=random(25981)
 // Actual tapered blades between the flower clumps in the near field.
 const blade=keep(new T.BufferGeometry())
 blade.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.53,.47,.015,-.04,.47,.015,1.15,1,.035],3))
 blade.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,.55,0,.55,.87,1],2))
 blade.setIndex([0,1,2,0,2,3,3,2,4]);blade.computeVertexNormals()
 const blades=[]
 for(let i=0;i<26000;i++){
  const x=r()*16-8,z=r()*15-6
  if(Math.abs(x-1.18*Math.sin(.42*z)+.26)<.74&&z>1.1||world.hives.some(h=>Math.hypot(x-h.x,z-h.z)<.46))continue
  blades.push({x,y:0,z,w:.006+r()*.011,d:.048+r()*.132,b:1,a:r()*6.28})
 }
 groups.set('blade',blades)
 for(const [type,instances] of groups){
  const isBlade=type==='blade',mat=pbr.flora(isBlade?null:art[type])
  if(type==='tuft')mat.alphaTest=.29
  const variant=['tuft','fir','rush','blade'].includes(type)?type:'flower'
  light.bind(mat,'plant-'+variant,shader=>{
   shader.uniforms.sunDir=light.sunDir
   shader.uniforms.groveWet=light.wet
   shader.fragmentShader='uniform vec3 sunDir; uniform float groveWet;\n'+shader.fragmentShader

   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    // Bend the normals upward so intersecting leaf cards catch skylight
    // without exposing their flat, criss-crossed orientation.
    vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
    normal=normalize(normal*.46+up*.84);
    diffuseColor.rgb*=mix(vec3(.27,.38,.32),vec3(.91,.99,.77),vNormalMapUv.y);
    roughnessFactor*=1.-groveWet*.24;`)
    .replace('#include <opaque_fragment>',`
     float backlit=max(0.,dot(normalize(-vViewPosition),mat3(viewMatrix)*sunDir));
     outgoingLight+=diffuseColor.rgb*vec3(1.,.68,.14)*vNormalMapUv.y*pow(backlit,4.)*.55*(1.-groveWet);
     #include <opaque_fragment>`)
   shader.uniforms.groveTime=time
   shader.vertexShader='uniform float groveTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 loc=instanceMatrix[3].xyz;
    float dist=distance(cameraPosition,loc);
    float sway=sin(2.1*groveTime+loc.x*1.7+loc.z*.96);
    ${type==='fir'?'transformed.x*=mix(.09,1.0,smoothstep(.55,2.8,distance(cameraPosition.xz,loc.xz)));':''}
    ${type==='tuft'?'transformed.x*=1.22;transformed.y*=1.+.17*sin(loc.x*12.+loc.z*8.);':''}
    transformed.x+=position.y*position.y*sway*${isBlade?'1.38':type==='fir'?'.006':type==='rush'?'.13':'.06'};
    transformed.y*=1.0-smoothstep(${isBlade?'5.5,8.7':type==='tuft'?'8.5,11.5':'40.0,49.0'},dist);`)
  })
  const mesh=batch(isBlade?blade:plane,mat,instances)
  mesh.receiveShadow=true
  mesh.castShadow=type==='fir'||type==='shrub'
  if(isBlade||type==='tuft')foliage.push({mesh,total:instances.length,isBlade})
  if(isBlade)instances.forEach((p,i)=>mesh.setColorAt(i,new T.Color().setHSL(.18+r()*.072,.58,.12+r()*.21)))
 }
 const updateWorkers=workers(scene,world,keep,light)
 let lastW=0,lastH=0
 function render(cam,t){
  if(lastW!==cam.w||lastH!==cam.h){renderer.setSize(cam.w,cam.h,false);lastW=cam.w;lastH=cam.h}
  camera.aspect=cam.w/cam.h;camera.fov=cam.fov;camera.updateProjectionMatrix()
  camera.position.set(cam.x,cam.eye,cam.z);camera.rotation.set(-cam.pitch,-cam.yaw,0,'YXZ')
  time.value=t
  // These batches are scattered over the yard. Keep plant pairs intact
  // and cap vertex work on slower devices without rebuilding buffers.
  for(const {mesh,total,isBlade} of foliage){
   mesh.count=cam.economy?2*Math.floor(total*(isBlade?.14:.31)):total
  }
  updateWorkers(cam,t)
  const ms=clock?.begin(cam.test)
  const tier=cam.tier??'low'
  light.quality(tier)
  try{
   if(tier!=='low'&&compose){
    try{compose(scene,cam,tier)}
    catch(error){
     console.warn('Disabling HDR effects',error)
     compose=null;renderer.render(scene,camera)
    }
   }else renderer.render(scene,camera)
  }finally{clock?.end()}
  return ms
 }
 return {render,setLight,name:'WebGL2',dispose(){clock?.dispose();for(const o of resources)o.dispose();light.dispose();renderer.dispose()}}
}
