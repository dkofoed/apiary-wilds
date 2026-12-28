import * as T from './vendor/three.module.min.js'

// Linear irradiance, ground bounce and fog by the four sky presets.
// The open sky is cool even when the low sun turns the cedar orange.
const presets={
 Morning: [4.7,0xffda98,0xbadcff,0xffc280,1.16,0xb4c9cc,.029,.28],
 Daylight:[3.5,0xfff6e6,0xcce5ff,0xddd3a0,1.58,0xbfd8e7,.022,.045],
 Sunset:  [5.6,0xffb16a,0xb3caff,0xffad68,1.03,0xe9b799,.034,.32],
 Dusk:    [.73,0xabcaff,0x96b7fa,0xb29988,.59,0x657993,.041,.018]
}

// Two nested, fixed light frusta cover the stands and surrounding forest.
// Cross-fade on the inner map border. Both lights represent the SAME sun.
const split=T.ShaderChunk.lights_fragment_begin.replace(
 'getDirectionalLightInfo( directionalLight, directLight );',`
 getDirectionalLightInfo( directionalLight, directLight );
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 2
  {
   vec2 edge=abs(vDirectionalShadowCoord[0].xy-.5);
   float outer=smoothstep(.42,.495,max(edge.x,edge.y));
   directLight.color *= UNROLLED_LOOP_INDEX == 0 ? 1.0-outer : outer;
   directLight.visible = directLight.visible && any(greaterThan(directLight.color,vec3(0.0)));
  }
 #endif`)

export function sunlight(scene,renderer){
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.06
 const hemi=new T.HemisphereLight(),probe=new T.LightProbe()
 scene.add(hemi,probe)
 scene.fog=new T.FogExp2()
 const lights=[new T.DirectionalLight(),new T.DirectionalLight()]
 const wet={value:0},sunDir={value:new T.Vector3()},skyTint={value:new T.Color()}
 let scattering=0
 let current
 function quality(tier){
  if(current===tier)return
  current=tier
  const sizes=tier==='high'?[2048,1024]:tier==='medium'?[1024,512]:[768]
  lights.forEach((lamp,i)=>{
   const s=lamp.shadow,n=sizes[i],radius=i?25:sizes.length===1?12:6
   if(!n||s.mapSize.x!==n){s.dispose();s.map=null}
   if(!n){scene.remove(lamp);return}
   if(!lamp.parent)scene.add(lamp)
   lamp.castShadow=true
   Object.assign(s.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.1,far:84})
   s.camera.updateProjectionMatrix()
   s.mapSize.set(n,n);s.bias=i?-.00032:-.00009;s.normalBias=i?.018:.003
  })
  renderer.shadowMap.needsUpdate=true
 }
 function set(light,rain,damp){
  const [power,key,sky,soil,fill,haze,density,shafts]=presets[light.name]||presets.Morning
  wet.value=rain?1:damp?.65:0
  const dir=sunDir.value.set(Math.sin(light.az??-.53),light.alt??.312,-Math.cos(light.az??-.53)).normalize()
  for(const lamp of lights){
   lamp.position.copy(dir).multiplyScalar(42)
   lamp.color.set(key);lamp.intensity=power*(rain?.29:light.cloud?.54:1)
  }
  hemi.color.set(sky);hemi.groundColor.set(soil);hemi.intensity=fill
  skyTint.value.copy(hemi.color).multiplyScalar(fill*.89)
  scene.fog.color.set(haze).lerp(hemi.color,rain?.55:0)
  scene.fog.density=density*(rain?1.46:light.cloud?1.18:1)
  scattering=shafts*(rain?.18:light.cloud?.31:1)
  // Low-order diffuse sky/ground probe. The sunlit clearing bounces warm
  // light onto the fronts of the boxes, opposite the direct light.
  const c=probe.sh.coefficients
  c[0].set(.87,.83,.75)
  c[1].set(-.11,.06,.26)
  c[2].set(.38,.21,.085).multiplyScalar(-dir.z)
  c[3].set(.38,.21,.085).multiplyScalar(-dir.x)
  probe.intensity=fill*(rain?.51:.79)
  renderer.shadowMap.needsUpdate=true
 }
 function bind(mat,kind,patch){
  mat.customProgramCacheKey=()=>kind
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',split)
   patch?.(shader)
  }
  return mat
 }
 return {wet,sunDir,skyTint,lights,get shafts(){return scattering},bind,set,quality,dispose(){for(const lamp of lights)lamp.shadow.dispose()}}
}
