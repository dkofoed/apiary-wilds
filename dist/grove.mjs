import {layout,hiveParts,garden,move,limit,random} from './grove-world.mjs'
import {assets,finishes,sun,floorMap,sky} from './grove-art.mjs'
import {software} from './grove-canvas.mjs'

let art
export async function createGrove(container,api){
 art??=await assets()
 const {sin,cos,hypot}=Math
 const inputs=new AbortController(),listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:inputs.signal})
 const find=id=>container.querySelector('#'+id)
 const view=find('lakeView'),back=find('lakeSky'),air=find('lakeAir'),stick=find('lakeStick'),lever=stick.firstChild
 const skyCtx=back.getContext('2d'),airCtx=air.getContext('2d')
 let field=find('lakeField'),renderer,world,wood,light=api.light,quality=0,ratio=.93
 let width,height,ready=false,paused=false,disposed=false,elapsed=0,then=0,stamp=0,frames=0,fps=0
 let yaw=0,pitch=.21,vx=0,vz=0,step=0,joy=null,look=null,jx=0,jz=0,focused=-1
 let skyID='',markerID='',trafficKey='',lastRender=0
 const keys=new Set(),labels=[],rand=random(234)
 const drops=Array.from({length:api.rain?195:65},()=>[rand(),rand(),rand()])
 const cam={x:0,z:3.4,eye:1.48,yaw,pitch,project(x,y,z){
  const dx=x-this.x,dz=z-this.z,fwd=dx*this.sy-dz*this.cy,dy=this.eye-y,d=fwd*this.cp+dy*this.sp
  if(d<.035)return null
  const k=this.F/d
  return [this.w*.5+(dx*this.cy+dz*this.sy)*k,this.h*.5+(dy*this.cp-fwd*this.sp)*k,k,d]
 }}
 function reset(){
  clear()
  const aspect=container.clientWidth/container.clientHeight
  const fov=limit(58+(1-aspect)*15,55,68)
  const margin=Math.min(.15,52/container.clientWidth)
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
  world={...garden(hives),hives};wood=finishes(hives)
  markerID=''
  for(const l of labels)l.remove()
  labels.length=0
  for(const h of hives){
   const b=document.createElement('button')
   b.className='lakeTag';b.setAttribute('aria-label','Inspect '+h.name+' in 3D yard')
   b.innerHTML='<i class="'+(h.alert?'amber':'')+'"></i><b></b><small></small>'
   b.querySelector('b').textContent=h.name
   b.onclick=()=>api.open(h.id)
   container.append(b);labels.push(b)
  }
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
  renderer=software(field,world,art,wood);relight();width=0
 }
 let gpu
 async function prepare(){
  refresh()
  let gl
  try{
   gl=field.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'})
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
  width=container.clientWidth;height=container.clientHeight
  const density=Math.min(devicePixelRatio||1,quality===2?1.8:1.4)
  const cap=quality===2?1920:quality===1?850:gpu?1720:1350
  const scale=Math.min(density,cap/Math.max(width,height))*(quality?1:ratio)
  const w=cam.w=Math.max(1,Math.round(width*scale)),h=cam.h=Math.max(1,Math.round(height*scale))
  for(const el of (gpu?[air,back]:[air,back,field])){el.width=w;el.height=h}
  cam.fov=limit(58+(1-w/h)*15,55,68)
  cam.F=h*.5/Math.tan(cam.fov*Math.PI/360)
  skyID=markerID='';lastRender=0
 }
 function physics(dt){
  const dir=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  yaw+=dir('ArrowRight','ArrowLeft')*dt*1.65
  pitch=limit(pitch+dir('ArrowDown','ArrowUp')*dt*1.18,-.81,1.3)
  const blend=1-Math.exp(-dt*15)
  cam.yaw+=(yaw-cam.yaw)*blend;cam.pitch+=(pitch-cam.pitch)*blend
  if(Math.abs(yaw-cam.yaw)<.00015)cam.yaw=yaw
  if(Math.abs(pitch-cam.pitch)<.00015)cam.pitch=pitch
  cam.sy=sin(cam.yaw);cam.cy=cos(cam.yaw);cam.sp=sin(cam.pitch);cam.cp=cos(cam.pitch)
  const right=dir('KeyD','KeyA')+jx,forward=dir('KeyW','KeyS')-jz
  const speed=(keys.has('ShiftLeft')?3.9:2.18)/Math.max(1,hypot(right,forward))
  vx+=((right*cam.cy+forward*cam.sy)*speed-vx)*blend
  vz+=((right*cam.sy-forward*cam.cy)*speed-vz)*blend
  const x=cam.x,z=cam.z
  if(hypot(vx,vz)>.006)move(cam,dt*vx,dt*vz,world.obstacles)
  const metres=hypot(cam.x-x,cam.z-z),stride=step
  step+=metres
  if(Math.floor(stride/.73)!==Math.floor(step/.73))api.step(hypot(vx,vz))
  cam.eye=1.46+(metres&&!api.still?.019*sin(step*8.6):0)
 }
 function markerPositions(){
  const id=[cam.x,cam.z,cam.yaw,cam.pitch,cam.eye].join()
  if(id===markerID)return
  markerID=id;focused=-1
  const used=[]
  let closest=Infinity
  for(const h of [...world.hives].sort((a,b)=>hypot(a.x-cam.x,a.z-cam.z)-hypot(b.x-cam.x,b.z-cam.z))){
   const el=labels[h.id],pt=cam.project(h.x,h.height+.08,h.z)
   el.hidden=true
   if(!pt)continue
   const x=pt[0]*width/cam.w,y=pt[1]*height/cam.h,d=hypot(h.x-cam.x,h.z-cam.z)
   const score=Math.abs(x-width/2)+d*4
   if(x>=0&&x<=width&&score<closest&&y<height){focused=h.id;closest=score}
   const inset=width<=730?41:62
   if(x<inset||x>width-inset||y<125||y>height-72||d>12||used.some(p=>Math.abs(p.x-x)<(width<=730?83:119)&&Math.abs(p.y-y)<57))continue
   el.hidden=false;used.push({x,y});el.style.left=x+'px';el.style.top=y+'px'
   el.lastChild.textContent=d.toFixed(1)+' m'
  }
 }
 function atmosphere(t){
  const {w,h}=cam
  airCtx.clearRect(0,0,w,h)
  airCtx.fillStyle=api.rain?'#ecf6ff75':'#ffe7989a'
  for(const [x,y,k] of drops){
   const u=((x+t*(api.rain?.12:.013)+.014*sin(k*39+t*.74))%1)*w
   const v=((y+t*(api.rain?1.14:-.012))%1+1)%1*h
   airCtx.beginPath();airCtx.ellipse(u,v,.55+k,api.rain?10:1+k,.12,0,7);airCtx.fill()
  }
 }
 function tick(ms){
  if(disposed||paused||!ready||!container.clientWidth)return
  const dt=then?limit((ms-then)/1000,0,.12):.016
  then=ms;elapsed+=dt
  if(width!==container.clientWidth||height!==container.clientHeight){
   const atStart=cam.x===0&&yaw===0&&Math.abs(pitch-Math.atan(.555/cam.z))<.00001
   resize()
   if(atStart&&!joy&&!look&&!keys.size)reset()
  }
  physics(dt)
  const t=api.still?0:elapsed
  const sk=[cam.pitch,cam.yaw].join()
  if(sk!==skyID){sky(skyCtx,art,cam,sun[light],t);skyID=sk}
  markerPositions()
  if(!api.still||markerID!==lastRender){
   try{renderer.render(cam,t)}catch(err){
    if(!gpu)throw err
    console.warn('Cedar Lake graphics fallback',err);gpu=null;fallback();renderer.render(cam,t)
   }
   lastRender=markerID;atmosphere(t)
  }
  api.listen(world.hives.map(h=>{
   const x=h.x-cam.x,z=h.z+.33-cam.z,d=hypot(x,z,.68)
   return {distance:d,right:(x*cam.cy+z*cam.sy)/d,forward:(x*cam.sy-z*cam.cy)/d}
  }))
  frames++
  if(!stamp){stamp=ms;frames=0}
  if(ms-stamp>1800){
   fps=Math.round(frames*1000/(ms-stamp));stamp=ms;frames=0
   if(!quality&&!api.still){
    const target=limit(ratio+(fps<27?-.125:fps>52?.06:0),.58,1)
    if(Math.abs(target-ratio)>.03){ratio=target;width=0}
   }
  }
 }
 function tap(x,y){
  for(const h of world.hives){
   const q=cam.project(h.x,h.height*.52,h.z)
   if(!q)continue
   if(Math.abs(q[0]-x*cam.w/width)<q[2]*.36&&Math.abs(q[1]-y*cam.h/height)<q[2]*h.height*.63)return api.open(h.id)
  }
 }
 function drag(e){
  if(joy===e.pointerId){
   const rect=stick.getBoundingClientRect(),x=e.clientX-rect.left-rect.width*.5,y=e.clientY-rect.top-rect.height*.5
   const d=Math.max(rect.width*.34,hypot(x,y));jx=x/d;jz=y/d
   lever.style.transform='translate('+jx*rect.width*.31+'px,'+jz*rect.height*.31+'px)'
  }else if(look?.id===e.pointerId){
   const scale=1.6/Math.min(width,height)
   yaw=look.yaw-(e.clientX-look.x)*scale
   pitch=limit(look.pitch-(e.clientY-look.y)*scale,-.81,1.3)
  }
 }
 listen(stick,'pointerdown',e=>{joy=e.pointerId;stick.setPointerCapture(joy);drag(e)})
 listen(view,'pointerdown',e=>{
  if(look)return
  look={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};view.setPointerCapture(e.pointerId)
 })
 listen(container,'pointermove',drag)
 function release(e){
  if(e.pointerId===joy){joy=null;jx=jz=0;lever.style.transform=''}
  if(e.pointerId===look?.id){
   const click=e.type==='pointerup'&&hypot(e.clientX-look.x,e.clientY-look.y)<7
   look=null;if(click)tap(e.clientX,e.clientY)
  }
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(container,event,release)
 listen(window,'blur',clear);listen(document,'visibilitychange',clear)
 listen(window,'keydown',e=>{
  if(paused||api.busy()||e.metaKey||e.ctrlKey)return
  if(e.code==='Escape')return api.exit()
  if(e.code==='KeyE'&&focused>=0)return api.open(focused)
  if(e.code==='KeyH')return reset()
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
 })
 listen(window,'keyup',e=>keys.delete(e.code))
 listen(find('lakeHome'),'click',reset)
 listen(find('lakeLight'),'click',()=>{light=(light+1)%sun.length;relight()})
 await prepare()
 reset();ready=true;tick(performance.now())
 return {tick,clear,
  pause(){paused=true;clear()},
  resume(){
   if(refresh()){
    renderer.dispose()
    if(gpu){
     try{renderer=gpu(field,field.getContext('webgl2'),world,art,wood)}
     catch{gpu=null;fallback()}
    }else renderer=software(field,world,art,wood)
    relight()
   }
   then=stamp=0;paused=false
  },
  profile(){return {name:renderer.name,fps,quality,w:cam.w,h:cam.h}},
  quality(i){quality=i;width=0;stamp=0},
  destroy(){disposed=true;inputs.abort();renderer.dispose()}
 }
}
