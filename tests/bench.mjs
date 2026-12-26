// Fixed-work comparison of JavaScript costs only. Canvas drawing calls are
// counted, not rasterized. Use the in-game walk to measure delivered FPS.
import assert from 'node:assert/strict'
import {lap,percentile} from '../dist/grove-perf.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const base=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('../dist/',import.meta.url)
const mod=name=>import(new URL('grove-'+name+'.mjs',base))
const {garden,hiveParts,layout,bank}=await mod('world')
const {software}=await mod('canvas'),{lakeSurface,sun}=await mod('art')
let draws=0,allocations=0
const noop=()=>{}
const ctx=new Proxy({canvas:{width:844,height:390},drawImage:()=>draws++,
 createImageData:(w,h)=>{allocations++;return {data:new Uint8ClampedArray(w*h*4)}},
 getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(145)})
},{get:(o,k)=>o[k]??noop})
const sheet=()=>({width:512,height:512,getContext:()=>ctx})
globalThis.document={createElement:sheet}
const hives=layout(6).map((p,id)=>({...p,id,flights:100,boxes:3,...hiveParts({id,boxes:3})}))
const world={...garden(hives),hives}
const cam={w:844,h:390,F:375,watch:-1,ink:ctx,project(x,y,z){
 const dx=x-this.x,dz=z-this.z,fwd=dx*this.sy-dz*this.cy,dy=this.eye-y,d=fwd*this.cp+dy*this.sp
 if(d<.035)return null
 const k=this.F/d
 return [this.w*.5+(dx*this.cy+dz*this.sy)*k,this.h*.5+(dy*this.cp-fwd*this.sp)*k,k,d]
}}
const art={grass:sheet(),small:{},horizon:{...sheet(),width:2172}}
const water=lakeSurface(art),renderer=software(sheet(),world,art,new Proxy({},{get:()=>board}))
const board={...sheet(),baseColor:'#714f3b'}
renderer.setLight({...sheet(),width:1536},sun[0])
let samples=[],costs=[],liquid=[]
for(let i=-60;i<600;i++){
 const t=(600+i)%600/30
 lap(cam,t)
 assert.ok(cam.z>=bank(cam.x)+.52&&world.obstacles.every(o=>Math.hypot(cam.x-o.x,cam.z-o.z)>=o.r),'lap intersected obstacle at '+t)
 if(!i){allocations=draws=0}
 const start=performance.now()
 water(ctx,cam,sun[0],t,true)
 const sky=performance.now()
 renderer.render(cam,t)
 const end=performance.now()
 if(i>=0){samples.push(end-start);costs.push(end-sky);liquid.push(sky-start)}
}
const stats=a=>{a.sort((a,b)=>a-b);return [.5,.95].map(p=>+percentile(a,p).toFixed(2))}
console.log({totalMs:stats(samples),sceneryMs:stats(costs),waterMs:stats(liquid),draws,allocations})
renderer.dispose()
