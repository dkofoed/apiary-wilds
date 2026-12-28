// Optional, tab-local diagnostics. Only count intervals between consecutive
// world frames. A fixed histogram avoids holding a growing list of samples.
const fieldSession=(()=>{
 let run,running=false,previous=null,landscape,inspecting=false
 const heap=()=>performance.memory?.usedJSHeapSize
 function sampleHeap(){
  const bytes=heap()
  if(!Number.isFinite(bytes))return
  const mb=Math.round(bytes/1048576)
  const m=run.memory??={start:mb,peak:mb}
  m.end=mb;m.peak=Math.max(m.peak,mb)
 }
 function pause(){previous=null}
 function start(profile){
  run={bins:new Uint32Array(20001),frames:0,ms:0,stalls:0,max:0,inspections:0,
   backgrounds:0,rotations:0,memory:null,nextSample:60000,
   renderer:profile.name,size:profile.w+' × '+profile.h,quality:profile.quality}
  running=true;inspecting=false;landscape=undefined;pause();sampleHeap()
 }
 function frame(t,w,h){
  if(!running||inspecting||document.hidden||!w||!h)return pause()
  if(landscape!==undefined&&landscape!==(w>h))run.rotations++
  landscape=w>h
  if(previous!==null&&t>previous){
   const dt=t-previous
   run.frames++;run.ms+=dt
   run.bins[Math.min(20000,Math.round(dt*10))]++
   if(dt>100)run.stalls++
   run.max=Math.max(run.max,dt)
   if(run.ms>=run.nextSample){sampleHeap();run.nextSample=run.ms+60000}
  }
  previous=t
 }
 function quantile(q){
  let n=Math.ceil(run.frames*q)
  for(let i=0;i<run.bins.length;i++)if((n-=run.bins[i])<=0)return i/10
 }
 function read(){
  if(!run)return null
  if(running)sampleHeap()
  const {bins,ms,nextSample,...stats}=run
  return {...stats,seconds:Math.floor(ms/1000),fps:run.frames?Math.round(1000/quantile(.5)):null,
   p95:run.frames?quantile(.95):null}
 }
 document.addEventListener('visibilitychange',()=>{
  if(running&&document.hidden)run.backgrounds++
  pause()
 })
 return {start,frame,pause,read,get running(){return running},
  open(){if(running){inspecting=true;pause()}},
  close(){if(running&&inspecting){inspecting=false;run.inspections++;pause()}},
  stop(){if(running)sampleHeap();running=false;pause()}}
})()
