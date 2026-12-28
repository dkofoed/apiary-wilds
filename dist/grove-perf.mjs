// A 20 second lap with the same camera transform at each timestamp on any
// device. The corridor west of the stands stays clear for all six yard layouts.
const path=[
 // seconds, x, z, yaw, pitch
 [0,0,5.8,0,.12],[2.6,-2.98,2.1,.74,.27],
 [5,-2.98,-1.6,1.18,.34],[8,-2.98,-6.25,.08,.03],
 [9.5,-2.98,-6.25,-.42,.004],[12,-2.98,-5.8,-3.35,.13],
 [15,-2.98,-1.4,-4.32,.29],[17.4,-2.98,2.1,-5.53,.31],
 [20,0,5.8,-Math.PI*2,.12]
]
export function lap(cam,seconds){
 const t=seconds%20
 let i=1
 while(i<path.length-1&&t>path[i][0])i++
 const a=path[i-1],b=path[i],f=(t-a[0])/(b[0]-a[0]),s=f*f*(3-2*f)
 cam.x=a[1]+(b[1]-a[1])*s;cam.z=a[2]+(b[2]-a[2])*s
 cam.yaw=a[3]+(b[3]-a[3])*s;cam.pitch=a[4]+(b[4]-a[4])*s
 cam.eye=1.46;cam.sy=Math.sin(cam.yaw);cam.cy=Math.cos(cam.yaw)
 cam.sp=Math.sin(cam.pitch);cam.cp=Math.cos(cam.pitch)
}
export function percentile(sorted,p){
 return sorted[Math.max(0,Math.ceil(sorted.length*p)-1)]||0
}

export function summarize(samples){
 const sorted=samples.slice().sort((a,b)=>a-b)
 return {median:percentile(sorted,.5),p95:percentile(sorted,.95),stalls:sorted.filter(t=>t>100).length}
}
// Ignore a lone hitch. Wait for two comfortable windows before increasing load.
export function adapt(ratio,healthy,sorted,desktop=false){
 const n=sorted.length
 if(n<2||percentile(sorted,.5)>(desktop?20:35)||n>=20&&percentile(sorted,.95)>(desktop?27:45))
  return [Math.max(.58,ratio-.125),0]
 if(percentile(sorted,.95)>22||percentile(sorted,.5)>19)return [ratio,0]
 return healthy?[Math.min(1,ratio+.06),0]:[ratio,1]
}

// Only sample during a test. Never wait on the GPU or accumulate queries.
export function gpuClock(gl){
 const ext=gl?.getExtension?.('EXT_disjoint_timer_query_webgl2')
 if(!ext)return
 let q,owner,open=false
 function dispose(){
  if(q)gl.deleteQuery(q)
  q=owner=null
 }
 return {
  begin(token){
   if(owner!==token)dispose()
   if(!token)return
   let ms
   if(q){
    if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return
    if(!gl.getParameter(ext.GPU_DISJOINT_EXT))ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
    dispose()
   }
   owner=token;q=gl.createQuery()
   if(q){gl.beginQuery(ext.TIME_ELAPSED_EXT,q);open=true}
   return ms
  },
  end(){if(open){gl.endQuery(ext.TIME_ELAPSED_EXT);open=false}},
  dispose
 }
}
