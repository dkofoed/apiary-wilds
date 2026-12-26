// World coordinates are metres. Both renderers and the player use this layout.
export const limit=(v,a,b)=>Math.max(a,Math.min(b,v))
export function random(seed){
 return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
}
export const bank=x=>-8.6-.13*x-.85*Math.sin(x*.56)-.43*Math.sin(x*1.47)
export const path=z=>1.18*Math.sin(.42*z)-.26
export const extent=26
export function hiveParts(h){
 const parts=[]
 function box(x,y,z,w,d,b,material,face=material){
  parts.push({x,y:y+d/2,z,w,d,b,material,face})
 }
 for(const i of [-1,1]){
  for(const j of [-1,1])box(i*.208,0,j*.232,.072,.29,.072,'post')
  box(i*.215,.19,.035,.064,.1,.71,'rail')
 }
 box(0,.282,0,.538,.035,.66,'rail')
 box(0,.316,.074,.526,.022,.802,'pine')
 box(0,.338,0,.493,.032,.62,'black')
 const gap=h.screen?.085:.172
 for(const sign of [-1,1])box(sign*(.255+gap)/2,.338,0,.255-gap,.032,.641,'pine')
 let y=.37
 for(let k=0;k<h.boxes;k++){
  const d=k<2?.289:.20
  box(0,y,0,.504,.008,.626,'black')
  box(0,y+.008,0,.514,d-.008,.635,'side'+h.id,k?'paint'+h.id:'front'+h.id)
  y+=d
 }
 box(0,y,0,.537,.026,.659,'rail')
 box(0,y+.026,0,.553,.062,.685,'pine')
 box(0,y+.062,0,.585,.047,.713,'metal')
 box(0,y+.109,0,.594,.01,.719,'rim')
 if(h.shade)box(0,y+.12,0,.76,.025,.87,'pine')
 return {parts,height:y+(h.shade?.145:.119)}
}
export function layout(count){
 return Array.from({length:count},(_,i)=>{
  const col=i%3-(Math.min(3,count-3*Math.floor(i/3))-1)/2
  return {x:col*1.66+(i>=3&&count!==5?.83:0),z:.22*Math.abs(col)-Math.floor(i/3)*2.24,a:-col*.19}
 })
}
export function garden(hives){
 const r=random(50893),obstacles=hives.map(({x,z})=>({x,z,r:.63})),plants=[]
 function plant(type,x,z,h,ratio=1,radius=0){
  if(radius)obstacles.push({x,z,r:radius})
  plants.push({type,x,z,h,w:h*ratio,k:r()*6.28})
 }
 for(let i=0;i<190;i++){
  const a=(r()-.5)*5.21+Math.PI,d=14+r()*10
  const x=Math.sin(a)*d,z=-Math.cos(a)*d
  if(z>bank(x)+.35)plant('fir',x,z,4+r()*10,.54)
 }
 for(const [x,z,h] of [[-6.8,-3.4,9],[7.1,-5.4,8.3],[10,-4,12],[-9,2,10],[6,5.6,8],[-6,8,8],[3.1,12,11],[-4.6,14,9],[-11,7.5,11],[10.3,2,9],[11,9,8]]){
  plant('fir',x,z,h,.58,.46)
  plant('shrub',x+.4,z+.4,.89,1.58,.52)
 }
 for(let j=0;j<45;j++){
  const x=r()*26-13,z=bank(x)+r()*.63,h=.12+r()**3*.67
  plant('rocks',x,z,h,1.38,h*.61+.12)
 }
 for(const [x,z,h] of [[-4.6,-1,.64],[4.2,2.2,.59],[-5.8,5,.9],[7,1,1.05],[-3,9,.47],[3.1,-4,.57]])plant('rocks',x,z,h,1.42,h*.65+.16)
 for(let i=0;i<4200;i++){
  const x=(r()-.5)*27,z=r()*26-10
  if(z<bank(x)+.12||hives.some(p=>Math.hypot(x-p.x,z-p.z)<.51))continue
  const dist=Math.abs(x-path(z)),cut=dist<.55&&z>1.1
  if(cut&&r()<.96)continue
  const verge=dist<1.4&&z>1.1,near=Math.abs(x)<2.3&&z<1&&z>-2.8
  const flower=!cut&&!near&&r()<(verge?.48:.13)
  const color=Math.floor(30+Math.sin(x*1.7)*3+Math.sin(z*2)+r()*.8)%3
  const h=(flower?.16+r()*.25:.095+r()*.17)*(near?.57:cut?.36:1)
  plant(flower?'wild'+color:'tuft',x,z,h,flower?1:1.68)
 }
 for(let i=0;i<1200;i++){
  const x=r()*12-6,z=r()*10-4
  if((Math.abs(x-path(z))<.54&&z>1.1)||hives.some(p=>Math.hypot(x-p.x,z-p.z)<.49))continue
  const h=.09+r()*.14
  plant('tuft',x,z,h,1.95)
 }
 return {obstacles,plants}
}
export function move(p,dx,dz,obstacles){
 // Sliding on the tangent keeps glancing collisions smooth even on slow frames.
 const steps=Math.ceil(Math.hypot(dx,dz)/.09)
 for(let j=0;j<steps;j++){
  let x=p.x+dx/steps,z=p.z+dz/steps
  for(const o of obstacles){
   const a=x-o.x,b=z-o.z,d=Math.hypot(a,b)
   if(d<o.r&&d>0){x=o.x+a*o.r/d;z=o.z+b*o.r/d}
  }
  x=limit(x,-11.5,11.5);z=limit(z,bank(x)+.52,13.5)
  if(!obstacles.some(o=>(x-o.x)**2+(z-o.z)**2<o.r**2-1e-6)){p.x=x;p.z=z}
 }
}
export function bees(h,t,emit){
 for(let j=0;j<h.flights;j++){
  const s=h.id*417+j*17.78,k=(t*(.18+.047*Math.cos(s))+s*.817)%1
  const u=Math.sin(k*Math.PI),a=1.65*Math.sin(s)+h.a
  const d=(1.95+1.28*Math.sin(s*3.5))*u
  const dx=Math.sin(a)*d+.14*Math.sin(s*14)+.21*u*Math.sin(s+5*t)
  const dz=Math.cos(a)*d+.38+.22*u*Math.sin(s*1.6+t)
  emit(h.x+dx,.353+u*(.94+.71*Math.sin(s*2)+.18*Math.cos(t*3+s)),h.z+dz,j)
 }
}
