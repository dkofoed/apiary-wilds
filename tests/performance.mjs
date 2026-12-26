import assert from 'node:assert/strict'
import {adapt,lap,summarize,gpuClock} from '../dist/grove-perf.mjs'
import {layout,garden,bank} from '../dist/grove-world.mjs'
import {bakeGround} from '../dist/grove-art.mjs'
for(let n=1;n<=6;n++){
 const {obstacles}=garden(layout(n)),cam={}
 for(let i=0;i<=1200;i++){
  lap(cam,i/60)
  assert.ok(cam.z>=bank(cam.x)+.52)
  for(const o of obstacles)assert.ok(Math.hypot(cam.x-o.x,cam.z-o.z)>=o.r)
 }
 assert.equal(cam.x,0)
 assert.equal(cam.z,5.8)
}
const smooth=Array(100).fill(16)
assert.deepEqual(adapt(.8,0,smooth),[.8,1])
assert.deepEqual(adapt(.8,1,smooth),[.8+.06,0])
assert.deepEqual(adapt(.8,0,[...smooth,350]),[.8,1])
assert.deepEqual(adapt(.8,1,Array(45).fill(40)),[.8-.125,0])
assert.deepEqual(adapt(.58,1,[...smooth,...Array(10).fill(72)]),[.58,0])
assert.deepEqual(summarize([100,350,10,16,16]),{median:16,p95:350,stalls:1})
assert.equal(gpuClock({}),undefined)
let pending=0,open=false,ready=false,disjoint=false
const gpu=gpuClock({
 getExtension:()=>({TIME_ELAPSED_EXT:0,GPU_DISJOINT_EXT:1}),
 QUERY_RESULT_AVAILABLE:2,QUERY_RESULT:3,
 createQuery(){assert.equal(pending++,0);return {}},
 beginQuery(){assert.equal(open,false);open=true},
 endQuery(){assert.equal(open,true);open=false},
 getQueryParameter(q,k){if(k===2)return ready;assert.ok(ready&&!disjoint);return 6800000},
 getParameter(){return disjoint},deleteQuery(){assert.equal(pending--,1)}
})
const token={}
for(let i=0;i<10;i++){assert.equal(gpu.begin(token),undefined);gpu.end()}
ready=true;assert.equal(gpu.begin(token),6.8);gpu.end()
disjoint=true;assert.equal(gpu.begin(token),undefined);gpu.end()
gpu.dispose();assert.equal(pending,0)
let closed=0,killed=0
globalThis.OffscreenCanvas=class{
 constructor(w,h){this.width=w;this.height=h}
 getContext(){return new Proxy({},{get:()=>()=>{}})}
}
globalThis.createImageBitmap=async()=>({close(){closed++}})
globalThis.Worker=class{
 postMessage(){this.onmessage({data:null})}
 terminate(){killed++}
}
assert.ok(await bakeGround({}) instanceof OffscreenCanvas)
assert.equal(closed,1);assert.equal(killed,1)
console.log('Performance checks passed • safe laps, frame timings, resolution, nonblocking GPU timers and worker fallback')
