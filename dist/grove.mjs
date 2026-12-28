import {lap,adapt,summarize} from './grove-perf.mjs'
import {layout,hiveParts,garden,limit,random,entranceCamera,pickHive} from './grove-world.mjs'
import {assets,bakeGround,finishes,sun,floorMap,sky,lakeSurface,seasonArt,seasonLight} from './grove-art.mjs'
import {software,hive} from './grove-canvas.mjs'

let artPromise
async function loadArt(){
 const images=await assets()
 images.base=await bakeGround(images.grass)
 return images
}
export async function createGrove(container,api){
 const baseArt=await (artPromise??=loadArt().catch(error=>{artPromise=null;throw error}))
 if(api.cancelled?.())return {destroy(){}}
 const {sin,cos,hypot}=Math
 let art=seasonArt(baseArt,api.weather)
 const water=lakeSurface(art)
 let watch=-1,baseFov,saved,tilt=.49,orbit=.27,orbitGoal=orbit,tiltGoal=tilt
 let lighting
 const inputs=new AbortController(),listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:inputs.signal})
 const find=id=>container.querySelector('#'+id)
 const launch=find('lakeFly')
 const pick=find('lakePick'),watchBar=find('lakeWatch'),status=find('lakeTraffic')
 const view=find('lakeView'),back=find('lakeSky'),air=find('lakeAir')
 const skyCtx=back.getContext('2d'),airCtx=air.getContext('2d')
 let field=find('lakeField'),renderer,world,wood,light=api.light,quality=0,ratio=.93
 // A pointermove can arrive between an Auto quality decision and its resize.
 // Width and height always describe the last usable viewport.
 let width=1,height=1,resizePending=true,ready=false,paused=false,disposed=false,elapsed=0,then=0,stamp=0,frames=0,fps=0
 const timings=[]
 let p95=0,healthy=0,test=null,report=null
 let look=null
 let contactMap
 const mobile=globalThis.matchMedia?.('(pointer: coarse)').matches
 function tier(){
  if(quality===1||!quality&&ratio<.8)return 'low'
  if(quality===2)return 'high'
  return 'medium'
 }
 function cap(){
  if(quality===1)return gpu?850:640
  if(quality===2)return 1920
  if(quality===3)return 1280
  return gpu?(mobile?1100:1520):1120
 }
 let skyID='',markerID='',trafficKey='',lastRender=0
 const keys=new Set(),rand=random(234)
 const drops=Array.from({length:195},()=>[rand(),rand(),rand()])
 const cam={ink:airCtx,x:0,z:3.4,eye:1.46,yaw:0,pitch:.15,project(x,y,z){
  const dx=x-this.x,dz=z-this.z,fwd=dx*this.sy-dz*this.cy,dy=this.eye-y,d=fwd*this.cp+dy*this.sp
  if(d<.035)return null
  const k=this.F/d
  return [this.w*.5+(dx*this.cy+dz*this.sy)*k,this.h*.5+(dy*this.cp-fwd*this.sp)*k,k,d]
 }}
 function watchInfo(){
  const h=world.hives[watch]
  if(!h)return
  launch.disabled=!h.flights
  status.firstElementChild.textContent=h.name
  const activity=!h.flights?'No flights':h.routes?.length?'Recruiting for '+h.routes.map(r=>r.type==='p'?'pollen':'nectar').join(' + '):h.flights<24?'Light traffic':h.flights<65?'Steady traffic':'Busy entrance'
  status.lastElementChild.textContent=h.cue?h.cue+' · '+activity:activity
  for(const b of pick.children)b.setAttribute('aria-pressed',Number(b.dataset.id)===watch?'true':'false')
 }
 function observe(i){
  clear()
  if(i===watch)return
  if(watch<0)saved={x:cam.x,z:cam.z,eye:1.46,yaw:cam.yaw,pitch:cam.pitch}
  watch=i;watchBar.hidden=i<0;container.classList.toggle('watching',i>=0)
  find('lakeTip').hidden=true
  if(i<0){
   Object.assign(cam,saved)
   cam.fov=baseFov||58;cam.F=cam.h*.5/Math.tan(cam.fov*Math.PI/360)
  }else{
   orbit=orbitGoal=.27;tilt=tiltGoal=.49;watchInfo()
  }
  if(i<0&&api.returnToWorld){api.returnToWorld();return}
  if(!api.still)view.animate([{opacity:.42},{opacity:1}],{duration:310,easing:'ease-out'})
  lastRender=0;markerID=skyID='';resizePending=true
 }
 function refresh(){
  const hives=api.read()
  // Traffic, sound cues and advertised routes change without moving a
  // single board. Preserve the render targets and ground bake on a dance.
  const autumn=api.weather?.season==='Autumn',dry=!!api.weather?.dry
  const signature=JSON.stringify([autumn,dry,hives.map(h=>[h.id,h.name,h.boxes,h.shade,h.screen])])
  if(signature===trafficKey){
   for(const h of hives)Object.assign(world.hives[h.id],h)
   watchInfo()
   return false
  }
  trafficKey=signature
  const stands=layout(hives.length)
  for(const h of hives)Object.assign(h,stands[h.id],hiveParts(h))
  contactMap=null
  if(world&&(world.autumn!==autumn||world.dry!==dry))art=seasonArt(baseArt,api.weather)
  world={...garden(hives),hives,autumn,dry}
  world.targets=[world.shed,...hives]
  // Reuse the same flowers and selected grass clumps beyond the clearing.
  const verge=world.plants.filter(p=>p.type.startsWith('wild')||p.type==='rush'||p.type==='tuft'&&p.k<.86)
    .map(p=>({x:p.x,z:p.z,size:p.h,width:p.w,pic:p.type,texture:art[p.type]}))
  world.vergeGroups=cedarLayout.plantGroups(verge)
  if(!art.wood||art.woodCount<hives.length){
   art.wood=finishes(hives);art.woodCount=hives.length
  }
  wood=art.wood
  markerID=''
  pick.replaceChildren();pick.hidden=hives.length===1
  for(const h of hives){
   const chip=document.createElement('button')
   chip.textContent=h.name;chip.dataset.id=h.id
   chip.setAttribute('aria-label','Watch '+h.name)
   chip.onclick=()=>observe(h.id);pick.append(chip)
  }
  watchInfo()
  return true
 }
 function tint(){
  // WebGL handles its grade in linear space. Keep CSS on the fallback.
  const grade=sun[light].filter+(api.rain?' brightness(.82) saturate(.74)':lighting.cloud?' brightness(.94) saturate(.88)':'')
  view.style.filter=gpu?'':grade
 }
 function relight(){
  const l=lighting=seasonLight(sun[light],api.weather)
  tint()
  container.dataset.time=light
  const ground=gpu?(contactMap??=floorMap(world,art,l,true)):floorMap(world,art,l)
  renderer.setLight(ground,l,api.rain,api.damp)
  skyID='';lastRender=0
 }
 function replaceField(){
  const replacement=field.cloneNode(false)
  field.replaceWith(replacement);field=replacement
 }
 function fallback(){
  renderer?.dispose();replaceField()
  renderer=software(field,world,art,wood);relight();resizePending=true
 }
 let gpu
 async function prepare(){
  refresh()
  let gl
  try{
   gl=field.getContext('webgl2',{antialias:devicePixelRatio<=1.5,alpha:true,powerPreference:'high-performance'})
   if(gl){
    gpu=(await import('./grove-gl.mjs')).gpu
    if(disposed)return
    renderer=gpu(field,gl,world,art,wood)
    listen(field,'webglcontextlost',e=>{e.preventDefault();if(!disposed){gpu=null;fallback()}})
   }else renderer=software(field,world,art,wood)
   relight()
  }catch(error){console.warn('Using canvas for Cedar Lake',error);gpu=null;fallback()}
 }
 function clear(){
  keys.clear();look=null
 }
 function resize(){
  width=container.clientWidth;height=container.clientHeight;resizePending=false
  const density=Math.min(devicePixelRatio||1,quality===2?1.8:1.4)
  const scale=Math.min(density,cap()/Math.max(width,height))*(quality?1:watch>=0?Math.max(.88,ratio):ratio)
  const w=cam.w=Math.max(1,Math.round(width*scale)),h=cam.h=Math.max(1,Math.round(height*scale))
  for(const el of (gpu?[air,back]:[air,back,field])){if(el.width!==w)el.width=w;if(el.height!==h)el.height=h}
  cam.fov=baseFov=cedarLayout.fov(w/h)
  cam.F=h*.5/Math.tan(cam.fov*Math.PI/360)
  skyID=markerID='';lastRender=0
 }
 function orbitCamera(dt){
  const dir=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  if(watch>=0){
   orbitGoal=limit(orbitGoal+dir('ArrowRight','ArrowLeft')*dt,-.86,.86)
   tiltGoal=limit(tiltGoal+dir('ArrowDown','ArrowUp')*dt,.15,.99)
   const follow=api.still?1:1-Math.exp(-dt*18)
   orbit+=(orbitGoal-orbit)*follow;tilt+=(tiltGoal-tilt)*follow
   if(Math.abs(orbitGoal-orbit)<.0002)orbit=orbitGoal
   if(Math.abs(tiltGoal-tilt)<.0002)tilt=tiltGoal
   Object.assign(cam,entranceCamera(world.hives[watch],width/height,orbit,tilt))
   cam.F=cam.h*.5/Math.tan(cam.fov*Math.PI/360)
   cam.sy=sin(cam.yaw);cam.cy=cos(cam.yaw);cam.sp=sin(cam.pitch);cam.cp=cos(cam.pitch)
   return
  }
  cam.sy=sin(cam.yaw);cam.cy=cos(cam.yaw);cam.sp=sin(cam.pitch);cam.cp=cos(cam.pitch)
 }
 function atmosphere(t){
  const {w,h}=cam

  if(watch>=0&&!api.rain)return
  airCtx.fillStyle=api.rain?'#ecf6ff75':'#ffe7989a'
  for(let i=0;i<(api.rain?195:65);i++){
   const [x,y,k]=drops[i]
   const u=((x+t*(api.rain?.12:.013)+.014*sin(k*39+t*.74))%1)*w
   const v=((y+t*(api.rain?1.14:-.012))%1+1)%1*h
   airCtx.beginPath();airCtx.ellipse(u,v,.55+k,api.rain?10:1+k,.12,0,7);airCtx.fill()
  }
 }
 function startTest(seconds){
  if(report||test||watch>=0||paused||disposed||!ready)return
  stopInput()
  const {x,z,eye,yaw,pitch}=cam
  test={origin:{x,z,eye,yaw,pitch},duration:seconds*1000,intervals:[],cpu:[],sky:[],field:[],gpu:[],token:{}}
  healthy=0
  find('lakeProgress').max=seconds*1000
  find('lakeProgress').value=0
  find('lakeSeconds').textContent=seconds+'s'
  container.classList.toggle('testing',true)
  find('lakeTest').hidden=false
 }
 function stopTest(complete=false){
  if(!test)return
  const run=test
  test=null;cam.test=null
  Object.assign(cam,run.origin)
  stopInput()
  markerID=skyID='';lastRender=0;healthy=0
  container.classList.toggle('testing',false)
  find('lakeTest').hidden=true
  if(complete){
   const samples=summarize(run.intervals),cpu=summarize(run.cpu)
   report={average:Math.round(1000*run.intervals.length/(run.previous-run.start)),name:renderer.name,quality,count:world.hives.length,seconds:run.duration/1000,
    start:run.startSize,end:cam.w+' × '+cam.h,frames:run.intervals.length,
    fps:Math.round(1000/samples.median),p95:Math.round(samples.p95),stalls:samples.stalls,
    cpu:cpu.median.toFixed(1),cpu95:cpu.p95.toFixed(1),
    // An interval follows the preceding draw. The final draw has no interval.
    longWork:run.intervals.filter((ms,i)=>ms>100&&run.cpu[i]>100).length,
    sky:summarize(run.sky).median.toFixed(1),field:summarize(run.field).median.toFixed(1),
    gpu:run.gpu.length?summarize(run.gpu).median.toFixed(1):null}
  }
 }
 // The browser composites the three native layers inside the clearing.
 // A blended pass or photo still needs pixels on a single canvas.
 const visitor={ink:airCtx,watch:-1,project:cam.project}
 function drawNear(g,p,w,h,weight,dt){
  if(disposed||!paused||!weight)return
  // Match the live viewport even when the observation canvas is off screen.
  const scale=Math.min(1,cap()/Math.max(w,h))*(quality?1:ratio)
  const nw=Math.max(1,Math.round(w*scale)),nh=Math.max(1,Math.round(h*scale))
  if(nw!==cam.w||nh!==cam.h){
   cam.w=nw;cam.h=nh
   for(const el of (gpu?[air,back]:[air,back,field])){el.width=nw;el.height=nh}
   skyID='';resizePending=true
  }
  elapsed+=dt
  const t=api.still?0:elapsed,fp=p.F/h
  Object.assign(visitor,p,{w:cam.w,h:cam.h,F:fp*cam.h,fov:360/Math.PI*Math.atan(.5/fp),
   // Crossfade opacity must not switch vegetation density or ground resolution.
   economy:tier()==='low'})
  const key=[p.yaw,p.pitch,fp].join()
  const changed=key!==skyID
  if(changed){sky(skyCtx,art,visitor,lighting,api.rain);skyID=key}
  water(skyCtx,visitor,lighting,t,changed,api.rain)
  airCtx.clearRect(0,0,cam.w,cam.h)
  drawField(visitor,t)
  if(!g)return
  if(weight<1){
   // Combine all layers before fading so transparent areas stay transparent.
   const buffer=visitor.blend??=document.createElement('canvas')
   if(buffer.width!==cam.w||buffer.height!==cam.h){buffer.width=cam.w;buffer.height=cam.h}
   const b=buffer.getContext('2d')
   b.drawImage(back,0,0);b.drawImage(field,0,0);b.drawImage(air,0,0)
   g.globalAlpha=weight;g.drawImage(buffer,0,0,w,h);g.globalAlpha=1
  }else{
   g.drawImage(back,0,0,w,h);g.drawImage(field,0,0,w,h);g.drawImage(air,0,0,w,h)
  }
 }
 function drawField(p,t){
  p.tier=tier()
  try{return renderer.render(p,t)}
  catch(err){
   if(!gpu)throw err
   console.warn('Cedar Lake graphics fallback',err);gpu=null;fallback()
   field.width=p.w;field.height=p.h
   renderer.render(p,t)
  }
 }
 function tick(ms){
  if(disposed||paused||!ready)return
  const w=container.clientWidth,h=container.clientHeight
  if(!w||!h){stopInput();return}
  const begin=test?performance.now():0
  if(then&&ms>then)timings.push(ms-then)
  const dt=then?limit((ms-then)/1000,0,.12):.016
  then=ms;elapsed+=dt
  if(resizePending||width!==w||height!==h){
   resize()
  }
  if(test){
   if(test.start===undefined){test.start=ms;test.startSize=cam.w+' × '+cam.h}
   else if(ms>test.previous)test.intervals.push(ms-test.previous)
   test.previous=ms
   const progress=Math.min(test.duration,ms-test.start)
   lap(cam,progress/1000)
   const left=Math.ceil((test.duration-progress)/1000)
   if(test.left!==left){
    test.left=left
    find('lakeSeconds').textContent=left+'s'
   }
   if(test.bar===undefined||progress-test.bar>=100){
    test.bar=progress;find('lakeProgress').value=progress
   }
  }else{
   orbitCamera(dt)
  }
  cam.test=test?.token
  const t=api.still?0:elapsed
  const skyStart=test?performance.now():0
  const sk=[cam.pitch,cam.yaw].join()
  const changed=sk!==skyID
  if(changed){sky(skyCtx,art,cam,lighting,api.rain);skyID=sk}
  cam.watch=watch
  cam.economy=tier()==='low'
  if(watch<0)water(skyCtx,cam,lighting,t,changed,api.rain)
  const fieldStart=test?performance.now():0
  markerID=[cam.x,cam.z,cam.yaw,cam.pitch,cam.eye].join()
  if(!api.still||markerID!==lastRender){
   airCtx.clearRect(0,0,cam.w,cam.h)
   const gpuMs=drawField(cam,t)
   if(test&&Number.isFinite(gpuMs))test.gpu.push(gpuMs)

   lastRender=markerID;atmosphere(t)
  }
  if(test){test.sky.push(fieldStart-skyStart);test.field.push(performance.now()-fieldStart)}
  api.listen(world.hives.map(h=>{
   const x=h.x+.33*sin(h.a)-cam.x,z=h.z+.33*cos(h.a)-cam.z,d=hypot(x,z,.68)
   return {distance:d,right:(x*cam.cy+z*cam.sy)/d,forward:(x*cam.sy-z*cam.cy)/d}
  }))
  frames++
  if(!stamp){stamp=ms;frames=0}
  if(ms-stamp>1800){
   timings.sort((a,b)=>a-b)
   p95=Math.round(timings[Math.ceil(timings.length*.95)-1]||0)
   fps=Math.round(frames*1000/(ms-stamp));stamp=ms;frames=0
   if(!quality&&!api.still){
    const [target,next]=adapt(ratio,healthy,timings,!mobile&&!!gpu)
    healthy=next
    if(target!==ratio){ratio=target;resizePending=true}
   }
   timings.length=0
  }
  if(test){
   test.cpu.push(performance.now()-begin)
   if(ms-test.start>=test.duration-.001)stopTest(true)
  }else if(report){
   const result=report
   report=null
   then=stamp=0;timings.length=0
   api.results?.(result)
  }
 }
 // Walking input lives entirely on the world canvas. This overlay only
 // orbits a selected entrance while the keeper stays at the same location.
 listen(view,'pointerdown',e=>{
  if(watch<0||paused||look||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return
  look={id:e.pointerId,x:e.clientX,y:e.clientY,orbit,tilt};view.setPointerCapture(e.pointerId)
 })
 listen(container,'pointermove',e=>{
  if(paused||watch<0||e.pointerId!==look?.id||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return
  const scale=1.6/Math.max(1,Math.min(width,height))
  orbitGoal=limit(look.orbit-(e.clientX-look.x)*scale,-.86,.86)
  tiltGoal=limit(look.tilt+(e.clientY-look.y)*scale,.15,.99)
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(container,event,e=>{
  if(e.pointerId===look?.id)look=null
 })
 function stopInput(){
  clear();then=stamp=0;timings.length=0
  orbitGoal=orbit;tiltGoal=tilt
 }
 listen(window,'blur',stopInput);listen(document,'visibilitychange',()=>{if(document.hidden)stopTest();stopInput()})
 listen(window,'keydown',e=>{
  if(!ready||paused||api.busy()||e.metaKey||e.ctrlKey)return
  if(report)return
  if(test){if(e.code==='Escape')stopTest();return}
  if(['Escape','KeyH','KeyO'].includes(e.code)&&!e.repeat)return observe(-1)
  if(e.code==='KeyE'&&!e.repeat&&watch>=0)return api.open(watch)
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
 })
 listen(window,'keyup',e=>keys.delete(e.code))

 listen(launch,'click',()=>{if(watch>=0&&world.hives[watch]?.flights)api.depart?.(watch)})
 listen(find('lakeInspect'),'click',()=>api.open(watch))
 listen(find('lakeReturn'),'click',()=>observe(-1))
 await prepare()
 ready=true
 // The first world frame sets the dimensions of the near pass.
 // Defer observation and benchmark drawing until an explicit request.
 return {tick,clear,startTest,stopTest,observe,
  changeLight(){light=(light+1)%sun.length;relight();return sun[light].name},
  get lightName(){return sun[light].name},
  get watching(){return watch>=0},
  get busy(){return !!(test||report||watch>=0)},
  trailView(){return {drawNear,
    capture(g,w,h){
     // WebGL can discard its buffer immediately after presentation.
     if(gpu)drawField(visitor,api.still?0:elapsed)
     g.drawImage(back,0,0,w,h);g.drawImage(field,0,0,w,h);g.drawImage(air,0,0,w,h)
    },get vergeGroups(){return world.vergeGroups},get filter(){return view.style.filter},get light(){return light},get quality(){return quality},
    sample(sorted){
     p95=Math.round(sorted[Math.ceil(sorted.length*.95)-1]||0)
     fps=Math.round(1000/(sorted[Math.ceil(sorted.length*.5)-1]||1000))
     if(!quality&&!api.still)[ratio,healthy]=adapt(ratio,healthy,sorted,!mobile&&!!gpu)
    },
    shrub:()=>art.shrub,
    sky:(g,p)=>sky(g,art,p,lighting,api.rain),
    height:id=>world.hives[id]?.height,
    stand:(g,id,p)=>hive(g,id==='store'?world.shed:world.hives[id],p,wood,lighting),
    pick:(x,y)=>pickHive(visitor,world.targets,x*visitor.w,y*visitor.h)}},

  pause(){paused=true;clear();timings.length=0;resizePending=true},
  resume(rain=api.rain,damp=api.damp,weather=api.weather){
   const weatherChanged=rain!==api.rain||damp!==api.damp||weather?.icon!==api.weather?.icon||weather?.season!==api.weather?.season
   api.weather=weather
   api.rain=rain;api.damp=damp
   if(refresh()){
    renderer.dispose()
    if(gpu){
     try{renderer=gpu(field,field.getContext('webgl2'),world,art,wood)}
     catch{gpu=null;fallback()}
    }else renderer=software(field,world,art,wood)
    relight()
   }else if(weatherChanged)relight()

   markerID=skyID='';lastRender=0
   then=stamp=0;paused=false
  },
  profile(){then=stamp=0;timings.length=0;return {watching:watch>=0,name:renderer.name,fps,p95,quality,w:cam.w,h:cam.h}},
  quality(i){healthy=0;quality=i;resizePending=true;lastRender=0;stamp=0},
  destroy(){disposed=true;inputs.abort();renderer.dispose()}
 }
}
