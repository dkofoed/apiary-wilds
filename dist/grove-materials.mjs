import * as T from './vendor/three.module.min.js'
import {random} from './grove-world.mjs'
import {sheet} from './grove-art.mjs'

// Four reusable micro-surfaces. Data is linear, including the packed
// occlusion / roughness / metallic channels. Alpha stores water retention.
const cache=new Map()
export function surface(kind){
 if(cache.has(kind))return cache.get(kind)
 const wood=kind==='wood',metal=kind==='metal',soil=kind==='soil'
 const n=wood||soil?512:metal?256:64
 const orm=new Uint8Array(n*n*4),normal=new Uint8Array(orm.length),height=new Float32Array(n*n)
 const rand=random(5413)
 const grid=Float32Array.from({length:65536},()=>rand())
 const smooth=x=>x*x*(3-2*x)
 const mix=(a,b,t)=>a+t*(b-a)
 function noise(u,v,w,h){
  const x=u*w,y=v*h,a=Math.floor(x),b=Math.floor(y),fx=smooth(x-a),fy=smooth(y-b)
  const i=a&(w-1),j=(a+1)&(w-1),k=(b&(h-1))*256,l=((b+1)&(h-1))*256
  return mix(mix(grid[k+i],grid[k+j],fx),mix(grid[l+i],grid[l+j],fx),fy)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,u=x/n,v=y/n,speck=rand(),cloud=noise(u,v,8,8)
  let relief,rough,water=0
  if(wood){
   const bend=v+.048*noise(u,v,2,4)+.009*noise(u,v,8,8)
   const rings=Math.pow(.5+.5*Math.sin(bend*201.062),5)
   relief=.34*noise(u,bend,8,128)+.29*noise(u,bend,32,256)+.25*rings+.12*speck
   rough=.54+.32*relief
  }else if(metal){
   relief=.58*noise(u,v,8,256)+.26*speck+.16*cloud
   rough=.21+.21*relief+.1*cloud
  }else if(soil){
   relief=.42*noise(u,v,128,128)+.24*noise(u,v,32,32)+.34*speck
   rough=.63+.33*relief
   water=smooth(Math.min(1,Math.max(0,(.58*noise(u,v,4,4)+.29*cloud+.13*noise(u,v,32,32)-.48)*5)))
  }else{
   relief=.32*speck+.5*noise(u,v,16,8)+.18*cloud
   rough=.54+.38*relief
  }
  height[i]=relief
  orm[4*i]=Math.round(255-(1-relief)**2*(metal?20:86))
  orm[4*i+1]=Math.round(255*rough)
  orm[4*i+2]=metal?Math.round(206+46*cloud):0
  orm[4*i+3]=Math.round(255*water)
 }
 const h=(x,y)=>height[(x&(n-1))+(y&(n-1))*n]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(y*n+x),dx=h(x-1,y)-h(x+1,y),dy=h(x,y-1)-h(x,y+1)
  const k=127/Math.hypot(dx,dy,1)
  normal[i]=128+k*dx;normal[i+1]=128+k*dy;normal[i+2]=128+k;normal[i+3]=255
 }
 const data={orm,normal,n}
 cache.set(kind,data);return data
}

export function materials(art,keep,tex,light){
 const layers=new Map()
 function maps(kind){
  if(layers.has(kind))return layers.get(kind)
  const {n,orm,normal}=surface(kind)
  function data(bytes){
   const t=keep(new T.DataTexture(bytes,n,n))
   t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
   t.wrapS=t.wrapT=T.RepeatWrapping
   if(kind==='soil')t.repeat.set(16,16)
   t.needsUpdate=true;return t
  }
  const packed=data(orm),strength={metal:.24,wood:.68,soil:1.25,leaf:.42}[kind]
  const layer={normalMap:data(normal),normalScale:new T.Vector2(strength,strength),
   aoMap:packed,roughnessMap:packed,metalnessMap:packed,metalness:kind==='metal'?1:0,roughness:1}
  layers.set(kind,layer);return layer
 }
 const fine=tex(art.grass)
 fine.wrapS=fine.wrapT=T.RepeatWrapping
 const horizon=tex(art.horizon)
 horizon.wrapS=T.MirroredRepeatWrapping
 function environment(shader){
  Object.assign(shader.uniforms,{groveHorizon:{value:horizon},skyTint:light.skyTint,rain:light.wet,sunDir:light.sunDir})
  shader.fragmentShader=shader.fragmentShader.replace('void main() {',`
   uniform sampler2D groveHorizon;
   uniform vec3 skyTint,sunDir;
   uniform float rain;
   vec3 reflectedSky(vec3 n,float gloss){
    vec3 d=inverseTransformDirection(reflect(-normalize(vViewPosition),n),viewMatrix);
    vec2 st=vec2(.5+atan(d.x,-d.z)/3.141593,.52+.76*d.y);
    vec3 env=textureLod(groveHorizon,clamp(st,vec2(-.5,.05),vec2(1.5,.99)),gloss*6.).rgb;
    return skyTint*(.18+env*1.15+max(d.y,0.)*.46)+
     vec3(1.,.72,.39)*pow(max(dot(d,sunDir),0.),78.)*3.5*(1.-rain);
   }
   void main() {`)
 }
 function board(image,kind,rows=0){
  const metal=kind==='metal'
  const mat=keep(new T.MeshPhysicalMaterial({map:tex(image),...maps(kind),
    anisotropy:metal?.68:0,clearcoat:metal?.14:.035,clearcoatRoughness:metal?.29:.64}))
  return light.bind(mat,kind+(rows?'-atlas'+rows:''),s=>{
   if(rows){
    s.vertexShader='attribute vec4 tiles; attribute vec2 rearTile;\n'+s.vertexShader.replace('#include <uv_vertex>',`
     #include <uv_vertex>
     vMapUv=((normal.z>.99?tiles.zw:(normal.z<-.99?rearTile:tiles.xy))+clamp(uv,.006,.994))*vec2(.25,${1/rows});`)
   }
   s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    vec2 seam=min(vNormalMapUv,1.-vNormalMapUv);
    float wear=1.-smoothstep(.0,.017,min(seam.x,seam.y));
    float grain=texture2D(roughnessMap,vRoughnessMapUv).g;
    diffuseColor.rgb*=1.+(${metal?'.37':'.69'}-grain)*${metal?'1.25':'1.52'};
    diffuseColor.rgb=mix(diffuseColor.rgb,${metal?'vec3(.89,.86,.79)':'vec3(.63,.32,.105)'},wear*.33);
    roughnessFactor=max(.16,roughnessFactor-wear*.15);`)
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 bevel=sign(vNormalMapUv-.5)*(1.-smoothstep(vec2(0.),vec2(.009),seam));
    normal=normalize(normal+tbn*vec3(bevel*.73,0.));`)
   if(metal){
    environment(s)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight+=reflectedSky(normal,roughnessFactor)*diffuseColor.rgb*.77;
     #include <opaque_fragment>`)
   }else{
    // Soft warm edge scattering approximation on exposed cedar fibres.
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight+=wear*vec3(.115,.053,.015)*(1.-abs(dot(normal,normalize(vViewPosition))));
     #include <opaque_fragment>`)
   }
  })
 }
 function terrain(){
  const mat=keep(new T.MeshPhysicalMaterial({...maps('soil'),specularIntensity:.28,clearcoat:0}))
  return light.bind(mat,'meadow',s=>{
   environment(s)
   s.uniforms.fineGrass={value:fine}
   s.fragmentShader='uniform sampler2D fineGrass;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    float puddle=rain*texture2D(roughnessMap,vRoughnessMapUv).a;
    float film=rain*.16+puddle*.84;
    normal=normalize(mix(normal,nonPerturbedNormal,film*.91));
    float grain=texture2D(fineGrass,vMapUv*27.).g;
    float dirt=smoothstep(-.025,.075,diffuseColor.r-diffuseColor.g);
    diffuseColor.rgb*=mix(vec3(.57,.76,.58),vec3(.83,.78,.72),dirt);
    diffuseColor.rgb*=clamp(.38+grain*1.44,.46,1.42)*(1.-film*.49);
    roughnessFactor=mix(roughnessFactor,.095,film);`)
    .replace('#include <opaque_fragment>',`
     if(film>.01){
      float grazing=1.-max(0.,dot(normal,normalize(vViewPosition)));
      outgoingLight+=film*(.115+.72*pow(grazing,4.))*reflectedSky(normal,roughnessFactor);
     }
     #include <opaque_fragment>`)
  })
 }
 function flora(image){
  return keep(new T.MeshStandardMaterial({map:image?tex(image):null,...maps('leaf'),
   side:T.DoubleSide,alphaTest:image?.43:0}))
 }
 function rock(){
  const stone=keep(new T.MeshStandardMaterial({color:0xadb0ab,roughness:.93}))
  return light.bind(stone,'stone',s=>{
   s.uniforms.grit={value:maps('soil').roughnessMap}
   s.uniforms.damp=light.wet
   s.fragmentShader='uniform sampler2D grit; uniform float damp;\n'+s.fragmentShader
    .replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec3 p=cameraPosition-inverseTransformDirection(vViewPosition,viewMatrix)*length(vViewPosition);
     vec2 uvStone=p.xz+vec2(.32,-.64)*p.y;
     vec4 grain=texture2D(grit,uvStone*.74);
     vec3 moss=vec3(.37,.49,.18);
     float lichen=smoothstep(.4,.88,grain.a)*smoothstep(.02,.28,p.y);
     diffuseColor.rgb*=mix(vec3(.97,.93,.87),moss,lichen)*(.46+grain.r*.54)*(1.-damp*.32);
     normal=normalize(normal+mat3(viewMatrix)*vec3(grain.r-.88,grain.g-.8,0.)*.59);
     roughnessFactor=grain.g*(1.-damp*.43);`)
  })
 }
 return {board,terrain,flora,rock}
}

// Use per-instance UV offsets so individually numbered colonies and the
// building share a single wood batch. Keep independent, unscaled detail UVs.
export function boardAtlas(wood,names){
 if(names.size>32)throw Error('Board atlas capacity exceeded')
 const rows=Math.ceil(names.size/4)
 const image=typeof document==='undefined'&&typeof OffscreenCanvas==='undefined'?null:sheet(2048,288*rows)
 const ctx=image?.getContext('2d'),tiles={}
 let i=0
 for(const name of names){
  const x=i%4,y=i>>2
  ctx?.drawImage(wood[name],512*x,288*(rows-1-y),512,288)
  tiles[name]=[x,y];i++
 }
 return {image:image??wood.pine,tiles,rows}
}
