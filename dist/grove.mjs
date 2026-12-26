import {lap,adapt,summarize} from './grove-perf.mjs'
import {layout,hiveParts,garden,move,limit,random,entranceCamera,pickHive} from './grove-world.mjs'
import {assets,bakeGround,finishes,sun,floorMap,sky,lakeSurface} from './grove-art.mjs'
import {software,hive} from './grove-canvas.mjs'

let artPromise
async function loadArt(){
 const images=await assets()
 images.base=await bakeGround(images.grass)
 return images
}
export async function createGrove(container,api){
 const art=await (artPromise??=loadArt().catch(error=>{artPromise=null;throw error}))
 if(api.cancelled?.())return {destroy(){}}
 const {sin,cos,hypot}=Math
 const water=lakeSurface(art)
 let watch=-1,baseFov,saved,tilt=.49,orbit=.27,orbitGoal=orbit,tiltGoal=tilt
 const inputs=new AbortController(),listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:inputs.signal})
 const find=id=>container.querySelector('#'+id)
 const trail=find('lakeTrail'),launch=find('lakeFly')
 const pick=find('lakePick'),watchBar=find('lakeWatch'),status=find('lakeTraffic')
 const view=find('lakeView'),back=find('lakeSky'),air=find('lakeAir'),stick=find('lakeStick'),lever=stick.firstChild
 const skyCtx=back.getContext('2d'),airCtx=air.getContext('2d')
 let field=find('lakeField'),renderer,world,wood,light=api.light,quality=0,ratio=.93
 // A pointermove can arrive between an Auto quality decision and its resize.
 // Width and height always describe the last usable viewport.
 let width=1,height=1,resizePending=true,ready=false,paused=false,disposed=false,elapsed=0,then=0,stamp=0,frames=0,fps=0
 const timings=[]
 let p95=0,healthy=0,test=null,report=null
 let yaw=0,pitch=.21,vx=0,vz=0,step=0,joy=null,look=null,jx=0,jz=0,focused=-1
 let skyID='',markerID='',trafficKey='',lastRender=0
 const keys=new Set(),labels=[],rand=random(234)
 const drops=Array.from({length:api.rain?195:65},()=>[rand(),rand(),rand()])
 const cam={ink:airCtx,x:0,z:3.4,eye:1.48,yaw,pitch,project(x,y,z){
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
  status.lastElementChild.textContent=!h.flights?'No flights':h.flights<24?'Light traffic':h.flights<65?'Steady traffic':'Busy entrance'
  for(const b of pick.children)b.setAttribute('aria-pressed',Number(b.dataset.id)===watch?'true':'false')
 }
 function observe(i){
  clear()
  if(i===watch)return
  if(watch<0)saved={x:cam.x,z:cam.z,eye:1.46,yaw:cam.yaw,pitch:cam.pitch}
  watch=i;watchBar.hidden=i<0;container.classList.toggle('watching',i>=0)
  find('lakeTip').hidden=true
  if(i<0){
   Object.assign(cam,saved);yaw=cam.yaw;pitch=cam.pitch
   cam.fov=baseFov;cam.F=cam.h*.5/Math.tan(cam.fov*Math.PI/360)
  }else{
   orbit=orbitGoal=.27;tilt=tiltGoal=.49;watchInfo()
  }
  if(!api.still)view.animate([{opacity:.42},{opacity:1}],{duration:310,easing:'ease-out'})
  lastRender=0;markerID=skyID='';resizePending=true
 }
 function closest(){
  if(focused>=0)return focused
  const d=h=>hypot(h.x-cam.x,h.z-cam.z)
  return world.hives.reduce((a,b)=>d(a)<d(b)?a:b).id
 }
 function reset(){
  if(watch>=0)observe(-1)
  clear()
  const aspect=Math.max(1,container.clientWidth)/Math.max(1,container.clientHeight)
  const fov=cedarLayout.fov(aspect)
  const margin=Math.min(.15,52/Math.max(1,container.clientWidth))
  const halfSpan=world.hives.length===1?.44:world.hives.length===2?.87:1.68
  const fit=.22+halfSpan/(aspect*(1-2*margin)*Math.tan(fov*Math.PI/360))
  const distance=world.hives.length===1?2.28:world.hives.length===2?2.93:3.67
  cam.x=0;cam.z=Math.max(distance,Math.min(11,fit))
  cam.pitch=pitch= Math.atan((1.46-.905)/cam.z)
  cam.yaw=yaw=0;cam.eye=1.46
 }
 function refresh(){
  const hives=api.read()
  const signature=JSON.stringify(hives)
  if(signature===trafficKey)return false
  trafficKey=signature
  const stands=layout(hives.length)
  for(const h of hives)Object.assign(h,stands[h.id],hiveParts(h))
  world={...garden(hives),hives}
  if(!art.wood||art.woodCount<hives.length){
   art.wood=finishes(hives);art.woodCount=hives.length
  }
  wood=art.wood
  markerID=''
  for(const l of labels)l.remove()
  labels.length=0;pick.replaceChildren();pick.hidden=hives.length===1
  for(const h of hives){
   const b=document.createElement('button')
   b.className='lakeTag';b.setAttribute('aria-label','Inspect '+h.name+' in 3D yard')
   b.innerHTML='<i class="'+(h.alert?'amber':'')+'"></i><b></b><small></small>'
   b.querySelector('b').textContent=h.name
   b.onclick=()=>api.open(h.id)
   container.append(b);labels.push(b)
   const chip=document.createElement('button')
   chip.textContent=h.name;chip.dataset.id=h.id
   chip.setAttribute('aria-label','Watch '+h.name)
   chip.onclick=()=>observe(h.id);pick.append(chip)
  }
  watchInfo()
  return true
 }
 function relight(){
  const l=sun[light]
  find('lakeLight').querySelector('span').textContent=l.name
  view.style.filter=l.filter+(api.rain?' brightness(.82) saturate(.74)':'')
  container.dataset.time=light
  renderer.setLight(floorMap(world,art,l),l)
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
  keys.clear();look=joy=null;jx=jz=vx=vz=0;lever.style.transform=''
 }
 function resize(){
  width=container.clientWidth;height=container.clientHeight;resizePending=false
  const density=Math.min(devicePixelRatio||1,quality===2?1.8:1.4)
  const cap=quality===2?1920:quality===1?gpu?850:640:gpu?1520:1120
  const scale=Math.min(density,cap/Math.max(width,height))*(quality?1:watch>=0?Math.max(.88,ratio):ratio)
  const w=cam.w=Math.max(1,Math.round(width*scale)),h=cam.h=Math.max(1,Math.round(height*scale))
  for(const el of (gpu?[air,back]:[air,back,field])){if(el.width!==w)el.width=w;if(el.height!==h)el.height=h}
  cam.fov=baseFov=cedarLayout.fov(w/h)
  cam.F=h*.5/Math.tan(cam.fov*Math.PI/360)
  skyID=markerID='';lastRender=0
 }
 function physics(dt){
  const dir=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  if(![yaw,pitch,cam.yaw,cam.pitch,cam.eye,cam.x,cam.z,vx,vz,orbitGoal,tiltGoal].every(Number.isFinite)){
   yaw=pitch=0;orbitGoal=.27;tiltGoal=.49;reset()
  }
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
  yaw+=dir('ArrowRight','ArrowLeft')*dt*1.65
  pitch=limit(pitch+dir('ArrowDown','ArrowUp')*dt*1.18,-.81,1.3)
  const blend=1-Math.exp(-dt*15)
  cam.yaw+=(yaw-cam.yaw)*blend;cam.pitch+=(pitch-cam.pitch)*blend
  if(Math.abs(yaw-cam.yaw)<.00015)cam.yaw=yaw
  if(Math.abs(pitch-cam.pitch)<.00015)cam.pitch=pitch
  cam.sy=sin(cam.yaw);cam.cy=cos(cam.yaw);cam.sp=sin(cam.pitch);cam.cp=cos(cam.pitch)
  const right=dir('KeyD','KeyA')+jx,forward=dir('KeyW','KeyS')-jz
  const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')?3.9:2.18)/Math.max(1,hypot(right,forward))
  vx+=((right*cam.cy+forward*cam.sy)*speed-vx)*blend
  vz+=((right*cam.sy-forward*cam.cy)*speed-vz)*blend
  const x=cam.x,z=cam.z
  if(hypot(vx,vz)>.006)move(cam,dt*vx,dt*vz,world.obstacles)
  const metres=hypot(cam.x-x,cam.z-z),stride=step
  step+=metres
  if(Math.floor(stride/.73)!==Math.floor(step/.73))api.step(hypot(vx,vz))
  const bob=metres&&!api.still?.016*sin(step*8.6)*Math.min(1,hypot(vx,vz)*.56):0
  cam.eye+=(1.46+bob-cam.eye)*blend
  if(!bob&&Math.abs(cam.eye-1.46)<.0002)cam.eye=1.46
 }
 function markerPositions(){
  const id=[cam.x,cam.z,cam.yaw,cam.pitch,cam.eye].join()
  if(id===markerID)return
  markerID=id;focused=-1
  if(watch>=0){focused=watch;return}
  const used=[]
  let closest=Infinity
  for(const h of [...world.hives].sort((a,b)=>hypot(a.x-cam.x,a.z-cam.z)-hypot(b.x-cam.x,b.z-cam.z))){
   const el=labels[h.id],pt=cam.project(h.x,h.height+.08,h.z)
   if(!pt){if(!el.hidden)el.hidden=true;continue}
   const x=pt[0]*width/cam.w,y=pt[1]*height/cam.h,d=hypot(h.x-cam.x,h.z-cam.z)
   const score=Math.abs(x-width/2)+d*4
   if(x>=0&&x<=width&&score<closest&&y<height){focused=h.id;closest=score}
   const inset=width<=730?41:62
   if(x<inset||x>width-inset||y<125||y>height-72||d>12||used.some(p=>Math.abs(p.x-x)<(width<=730?83:119)&&Math.abs(p.y-y)<57)){
    if(!el.hidden)el.hidden=true
    continue
   }
   if(el.hidden)el.hidden=false
   used.push({x,y})
   el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-100%)'
   const distance=d.toFixed(1)+' m'
   if(el.lastChild.textContent!==distance)el.lastChild.textContent=distance
  }
 }
 function atmosphere(t){
  const {w,h}=cam

  if(watch>=0&&!api.rain)return
  airCtx.fillStyle=api.rain?'#ecf6ff75':'#ffe7989a'
  for(const [x,y,k] of drops){
   const u=((x+t*(api.rain?.12:.013)+.014*sin(k*39+t*.74))%1)*w
   const v=((y+t*(api.rain?1.14:-.012))%1+1)%1*h
   airCtx.beginPath();airCtx.ellipse(u,v,.55+k,api.rain?10:1+k,.12,0,7);airCtx.fill()
  }
 }
 function trailPose(){
  return {x:cam.x,z:cam.z,yaw:cam.yaw,pitch:cam.pitch,vx,vz,step,eye:cam.eye,look:look&&{...look},keys:[...keys],joy:joy===null?null:{id:joy,x:jx,z:jz}}
 }
 function arrive(p){
  if(p.home){if(watch<0)reset();return}
  if(watch>=0)observe(-1)
  cam.x=p.x;cam.z=p.z;cam.eye=1.46;cam.yaw=yaw=p.yaw;cam.pitch=pitch=p.pitch
  vx=p.vx||0;vz=p.vz||0;step=p.step??step;cam.eye=p.eye||1.46
  if(p.look){
   try{view.setPointerCapture(p.look.id);look={...p.look,yaw,pitch,orbit,tilt,moved:true}}
   catch{look=null}
  }
  for(const key of p.keys)keys.add(key)
  if(p.joy){
   try{stick.setPointerCapture(p.joy.id);joy=p.joy.id;jx=p.joy.x;jz=p.joy.z}
   catch{joy=null;jx=jz=0}
  }
  markerID=skyID='';lastRender=0
 }
 function startTest(seconds){
  if(report||test||watch>=0||paused||disposed||!ready)return
  stopInput()
  const {x,z,eye,yaw,pitch}=cam
  test={origin:{x,z,eye,yaw,pitch},duration:seconds*1000,intervals:[],cpu:[],gpu:[],token:{}}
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
   const samples=summarize(run.intervals)
   report={average:Math.round(1000*run.intervals.length/(run.previous-run.start)),name:renderer.name,quality,count:world.hives.length,seconds:run.duration/1000,
    start:run.startSize,end:cam.w+' × '+cam.h,frames:run.intervals.length,
    fps:Math.round(1000/samples.median),p95:Math.round(samples.p95),stalls:samples.stalls,
    cpu:summarize(run.cpu).median.toFixed(1),gpu:run.gpu.length?summarize(run.gpu).median.toFixed(1):null}
  }
 }
 // The trail reuses the same renderer and textures while the keeper's
 // camera stays parked. Copy the GPU pass within this frame, before the
 // browser discards its drawing buffer. Keep gameplay and labels untouched.
 const visitor={ink:airCtx,watch:-1,project:cam.project}
 function drawNear(g,p,w,h,weight,dt){
  if(disposed||!paused||!weight)return
  elapsed+=dt
  const t=api.still?0:elapsed,fp=p.F/h
  Object.assign(visitor,p,{w:cam.w,h:cam.h,F:fp*cam.h,fov:360/Math.PI*Math.atan(.5/fp),
   economy:quality===1||(!quality&&ratio<.8)||weight<1})
  const key=[p.yaw,p.pitch,fp].join()
  const changed=key!==skyID
  if(changed){sky(skyCtx,art,visitor,sun[light]);skyID=key}
  water(skyCtx,visitor,sun[light],t,changed)
  airCtx.clearRect(0,0,cam.w,cam.h)
  drawField(visitor,t)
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
   const atStart=cam.x===0&&yaw===0&&Math.abs(pitch-Math.atan(.555/cam.z))<.00001
   resize()
   if(watch<0&&atStart&&!joy&&!look&&!keys.size)reset()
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
   const previous=cam.z,previousX=cam.x
   physics(dt)
   if(watch<0&&api.depart&&cedarLayout.leaving(cam.x,cam.z,previous,previousX)){
    api.depart(-1,trailPose())
    return
   }
  }
  const nearTrail=!test&&watch<0&&cam.z>5.7&&cam.z<9&&cam.cy<-.42&&Math.abs(cam.x-cedarLayout.path(cam.z))<2.2
  if(trail.hidden===nearTrail)trail.hidden=!nearTrail
  cam.test=test?.token
  const t=api.still?0:elapsed
  const sk=[cam.pitch,cam.yaw].join()
  const changed=sk!==skyID
  if(changed){sky(skyCtx,art,cam,sun[light]);skyID=sk}
  cam.watch=watch
  cam.economy=quality===1||(!quality&&ratio<.8)
  if(watch<0)water(skyCtx,cam,sun[light],t,changed)
  markerPositions()
  if(!api.still||markerID!==lastRender){
   airCtx.clearRect(0,0,cam.w,cam.h)
   const gpuMs=drawField(cam,t)
   if(test&&Number.isFinite(gpuMs))test.gpu.push(gpuMs)
   if(watch<0)api.life?.(cam,world.hives,dt,hypot(vx,vz))
   lastRender=markerID;atmosphere(t)
  }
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
   if(!quality&&!api.still&&watch<0){
    const [target,next]=adapt(ratio,healthy,timings)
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
 function tap(x,y){
  if(watch>=0||!ready)return
  if(!width||!height)return
  const id=pickHive(cam,world.hives,x*cam.w/width,y*cam.h/height)
  if(id>=0)api.open(id)
 }
 function drag(e){
  if(!ready||paused||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return
  if(joy===e.pointerId){
   const rect=stick.getBoundingClientRect(),x=e.clientX-rect.left-rect.width*.5,y=e.clientY-rect.top-rect.height*.5
   if(!rect.width||!rect.height)return
   const d=Math.max(rect.width*.34,hypot(x,y))
   const amount=limit((hypot(x,y)/d-.085)/.915,0,1)
   const gain=(.38+.62*amount)*amount/Math.max(.001,hypot(x,y))
   jx=x*gain;jz=y*gain
   lever.style.transform='translate('+jx*rect.width*.31+'px,'+jz*rect.height*.31+'px)'
  }else if(look?.id===e.pointerId){
   if(!look.moved&&hypot(e.clientX-look.x,e.clientY-look.y)<5)return
   look.lastX=e.clientX;look.lastY=e.clientY;look.moved=true
   const scale=1.6/Math.max(1,Math.min(width,height))
   if(watch>=0){
    orbitGoal=limit(look.orbit-(e.clientX-look.x)*scale,-.86,.86)
    tiltGoal=limit(look.tilt+(e.clientY-look.y)*scale,.15,.99)
    return
   }
   const nextYaw=look.yaw-(e.clientX-look.x)*scale
   const nextPitch=look.pitch-(e.clientY-look.y)*scale
   if(Number.isFinite(nextYaw)&&Number.isFinite(nextPitch)){
    yaw=nextYaw
    pitch=limit(nextPitch,-.81,1.3)
   }
  }
 }
 listen(stick,'pointerdown',e=>{
  if(test||report||!ready||paused||joy!==null)return
  joy=e.pointerId;stick.setPointerCapture(joy);drag(e)
 })
 listen(view,'pointerdown',e=>{
  if(test||report||!ready||paused||look||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return
  look={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,orbit,tilt};view.setPointerCapture(e.pointerId)
 })
 listen(container,'pointermove',drag)
 function release(e){
  if(e.pointerId===joy){joy=null;jx=jz=0;lever.style.transform=''}
  if(e.pointerId===look?.id){
   const click=e.type==='pointerup'&&!look.moved&&hypot(e.clientX-look.x,e.clientY-look.y)<7
   look=null;if(click)tap(e.clientX,e.clientY)
  }
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(container,event,release)
 function stopInput(){
  clear();then=stamp=0;timings.length=0
  if(watch<0){yaw=cam.yaw;pitch=cam.pitch}
  else{orbitGoal=orbit;tiltGoal=tilt}
 }
 listen(window,'blur',stopInput);listen(document,'visibilitychange',()=>{if(document.hidden)stopTest();stopInput()})
 listen(window,'keydown',e=>{
  if(!ready||paused||api.busy()||e.metaKey||e.ctrlKey)return
  if(report)return
  if(test){if(e.code==='Escape')stopTest();return}
  if(e.code==='Escape')return watch>=0?observe(-1):api.exit()
  if(e.code==='KeyO'&&!e.repeat)return observe(watch>=0?-1:closest())
  if(e.code==='KeyE'&&!e.repeat&&focused>=0)return api.open(focused)
  if(e.code==='KeyH')return reset()
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
 })
 listen(window,'keyup',e=>keys.delete(e.code))
 listen(find('lakeObserve'),'click',()=>{if(ready)observe(closest())})
 listen(launch,'click',()=>{if(watch>=0&&world.hives[watch]?.flights)api.depart?.(watch)})
 listen(find('lakeInspect'),'click',()=>api.open(watch))
 listen(find('lakeReturn'),'click',()=>observe(-1))
 listen(find('lakeHome'),'click',()=>{if(ready)reset()})
 listen(find('lakeLight'),'click',()=>{if(!ready)return;light=(light+1)%sun.length;relight()})
 await prepare()
 reset();ready=true;tick(performance.now())
 return {tick,clear,startTest,stopTest,trailPose,
  trailView(){return {drawNear,filter:view.style.filter,light,
    sky:(g,p)=>sky(g,art,p,sun[light]),
    height:id=>world.hives[id]?.height,
    stand:(g,id,p)=>hive(g,world.hives[id],p,wood,sun[light]),
    pick:(x,y)=>pickHive(visitor,world.hives,x*visitor.w,y*visitor.h)}},

  pause(){paused=true;clear();timings.length=0},
  resume(arrival){
   if(refresh()){
    renderer.dispose()
    if(gpu){
     try{renderer=gpu(field,field.getContext('webgl2'),world,art,wood)}
     catch{gpu=null;fallback()}
    }else renderer=software(field,world,art,wood)
    relight()
   }
   if(arrival)arrive(arrival)
   markerID=skyID='';lastRender=0
   then=stamp=0;paused=false
  },
  profile(){then=stamp=0;timings.length=0;return {watching:watch>=0,name:renderer.name,fps,p95,quality,w:cam.w,h:cam.h}},
  quality(i){healthy=0;quality=i;resizePending=true;stamp=0},
  destroy(){disposed=true;inputs.abort();renderer.dispose()}
 }
}
