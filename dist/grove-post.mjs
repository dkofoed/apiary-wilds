import * as T from './vendor/three.module.min.js'

// A transparent HDR layer above the game's separate 2D lake and panorama.
// One reduced light buffer and one resolve. No second scene or normal pass.
const vertexShader=`
 varying vec2 st;
 void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`
const shared=`
 varying vec2 st;
 uniform sampler2D beauty,depthTex;
 uniform vec2 pixel;
 uniform mat4 invProjection,world;
 uniform float detail;
 float depth(vec2 p){return texture2D(depthTex,p).x;}
 vec3 viewAt(vec2 p,float z){
  vec4 v=invProjection*vec4(p*2.-1.,z*2.-1.,1.);
  return v.xyz/v.w;
 }
 vec3 pointAt(vec2 p){return viewAt(p,depth(p));}
 float jitter(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`
const lighting=shared+`
 #include <packing>
 uniform sampler2D innerMap,outerMap;
 uniform mat4 innerMatrix,outerMatrix;
 uniform vec3 sunDir,key;
 uniform float strength;
 float visible(vec3 p){
  vec3 q=(innerMatrix*vec4(p,1.)).xyz;
  if(max(abs(q.x-.5),abs(q.y-.5))<.49)
   return step(q.z-.0003,unpackRGBAToDepth(texture2D(innerMap,q.xy)));
  q=(outerMatrix*vec4(p,1.)).xyz;
  if(max(abs(q.x-.5),abs(q.y-.5))>.5)return 1.;
  return step(q.z-.0006,unpackRGBAToDepth(texture2D(outerMap,q.xy)));
 }
 void main(){
  vec3 v=pointAt(st);
  float noise=jitter(gl_FragCoord.xy);
  // Depth-based SSAO, rejecting distant layers across silhouettes.
  float ao=0.;
  vec3 bloom=vec3(0.);
  const int count=8;
  vec2 dir=vec2(cos(6.28*noise),sin(6.28*noise));
  float radius=clamp(.042/max(-v.z,.15),pixel.y*3.,pixel.y*19.);
  for(int i=0;i<count;i++){
   float r=(float(i)+.5)/float(count);
   vec2 d=dir*r;
   float dz=pointAt(st+vec2(pixel.x/pixel.y,1.)*d*radius).z-v.z;
   ao+=smoothstep(.012,.075,dz)*(1.-smoothstep(.095,.33,dz));
   vec3 c=texture2D(beauty,st+d*pixel*14.).rgb;
   bloom+=min(vec3(3.),max(c-vec3(.83),vec3(0.)));
   dir=mat2(-.737,.676,-.676,-.737)*dir;
  }
  // Integrate sunlight up to the first visible surface. Static shadow maps
  // include the alpha-tested fir silhouettes, overhangs and roofs.
  vec3 ray=mat3(world)*normalize(v);
  float len=min(length(v),23.);
  float phase=pow(max(0.,dot(ray,sunDir)),5.);
  float scatter=0.;
  if(phase>.01 && strength>.001){
   float steps=mix(7.,14.,detail);
   for(int i=0;i<14;i++){
    if(float(i)>=steps)break;
    vec3 p=world[3].xyz+ray*((float(i)+noise)*len/steps);
    scatter+=visible(p)/steps;
   }
  }
  vec3 rays=key*phase*strength*scatter*(1.-exp(-len*.115));
  gl_FragColor=vec4(bloom*(.115/float(count))+rays,1.-ao*(.65/float(count)));
 }`

const resolve=shared+`
 uniform sampler2D lightingTex,soil;
 uniform mat4 projection;
 uniform float rain,focus;
 float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
 vec3 reflection(vec3 v,vec3 p,vec3 c){
  if(detail<.5 || rain<.01 || abs(p.y)>.004 || -v.z>13.)return c;
  vec2 uv=(.5+vec2(p.x,-p.z)/52.)*16.;
  float water=texture2D(soil,uv).a;
  if(water<.08)return c;
  // March only from puddles on the static y=0 plane. Misses keep the
  // prefiltered panorama already contributed by the material.
  vec3 up=vec3(world[0].y,world[1].y,world[2].y);
  vec3 ray=reflect(normalize(v),up);
  for(int i=1;i<=15;i++){
   float d=float(i)*.042+float(i*i)*.026;
   vec3 q=v+ray*d;
   vec4 clip=projection*vec4(q,1.);
   vec2 hit=clip.xy/clip.w*.5+.5;
   vec2 edge=min(hit,1.-hit);
   if(clip.w<=0. || min(edge.x,edge.y)<=0.)break;
   float delta=pointAt(hit).z-q.z;
   if(delta>0. && delta<.08+.12*d){
    float fresnel=pow(1.-clamp(dot(up,-normalize(v)),0.,1.),3.);
    float k=rain*water*(.23+.55*fresnel)*smoothstep(.0,.09,min(edge.x,edge.y));
    return mix(c,texture2D(beauty,hit).rgb,k);
   }
  }
  return c;
 }
 void main(){
  vec4 src=texture2D(beauty,st);
  if(src.a<.001){
   // Light in the air in front of the separate panorama. Premultiply the
   // veil here, keeping open sky transparent when looking away from the sun.
   vec3 air=texture2D(lightingTex,st).rgb;
   float opacity=clamp(max(air.r,max(air.g,air.b))*.92,0.,.24);
   gl_FragColor=vec4(vec3(1.,.86,.65)*opacity,opacity);
   return;
  }
  vec3 v=pointAt(st);
  vec4 fx=texture2D(lightingTex,st);
  vec3 c=src.rgb/src.a;
  // Directional edge filtering in linear space, preserving small bee detail.
  vec4 north=texture2D(beauty,st+vec2(0.,pixel.y)),south=texture2D(beauty,st-vec2(0.,pixel.y));
  vec4 east=texture2D(beauty,st+vec2(pixel.x,0.)),west=texture2D(beauty,st-vec2(pixel.x,0.));
  vec2 grad=vec2(luma(north.rgb-south.rgb),luma(west.rgb-east.rgb));
  if(dot(grad,grad)>.003){
   vec2 offset=normalize(grad)*pixel*.66;
   vec4 pair=texture2D(beauty,st-offset)+texture2D(beauty,st+offset);
   c=mix(c,pair.rgb/max(pair.a,.001),.55);
  }
  if(focus>0. && -v.z>focus){
   float blur=smoothstep(focus,focus*2.6,-v.z);
   vec4 ring=texture2D(beauty,st+pixel*1.65)+texture2D(beauty,st-pixel*1.65)
    +texture2D(beauty,st+pixel*vec2(-1.65,1.65))+texture2D(beauty,st+pixel*vec2(1.65,-1.65));
   c=mix(c,ring.rgb/max(.01,ring.a),blur*.68);
  }
  c=reflection(v,(world*vec4(v,1.)).xyz,c)*fx.a+fx.rgb;
  c*=mix(vec3(.973,1.012,1.035),vec3(1.044,1.003,.957),smoothstep(.08,.85,luma(c)));
  gl_FragColor=vec4(c,src.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb*=src.a;
 }`

export function post(renderer,camera,light,turf,keep){
 if(!renderer.setRenderTarget||!renderer.extensions?.has('EXT_color_buffer_float'))return null
 const depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const hdr=keep(new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture}))
 const fx=keep(new T.WebGLRenderTarget(1,1,{depthBuffer:false}))
 const [near,far]=light.lights
 const uniforms={}
 for(const [k,value] of Object.entries({
  beauty:hdr.texture,depthTex:depthTexture,lightingTex:fx.texture,soil:turf.roughnessMap,
  pixel:new T.Vector2(),projection:camera.projectionMatrix,invProjection:camera.projectionMatrixInverse,
  world:camera.matrixWorld,innerMap:null,outerMap:null,innerMatrix:near.shadow.matrix,outerMatrix:far.shadow.matrix,
  key:near.color,strength:0,detail:0,focus:0
 }))uniforms[k]={value}
 uniforms.rain=light.wet;uniforms.sunDir=light.sunDir
 const geo=keep(new T.BufferGeometry())
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 function pass(fragmentShader,toneMapped){
  const mat=keep(new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,depthTest:false,toneMapped}))
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false
  return mesh
 }
 const scatter=pass(lighting,false),final=pass(resolve,true),screen=new T.OrthographicCamera()
 return function draw(scene,cam,tier){
  const high=tier==='high',div=high?2:3
  hdr.setSize(cam.w,cam.h);fx.setSize(Math.ceil(cam.w/div),Math.ceil(cam.h/div))
  uniforms.pixel.value.set(1/cam.w,1/cam.h)
  uniforms.detail.value=high?1:0
  uniforms.focus.value=high&&cam.watch>=0?Math.max(.75,cam.eye+.26):0
  uniforms.strength.value=light.shafts
  try{
   renderer.setRenderTarget(hdr);renderer.render(scene,camera)
   uniforms.innerMap.value=near.shadow.map.texture
   uniforms.outerMap.value=far.shadow.map.texture
   renderer.setRenderTarget(fx);renderer.render(scatter,screen)
   renderer.setRenderTarget(null);renderer.render(final,screen)
  }finally{renderer.setRenderTarget(null)}
 }
}
