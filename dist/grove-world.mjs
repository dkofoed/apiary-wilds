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
 box(0,.316,.074,.526,.022,.802,'landing','rail')
 box(0,.338,-.004,.493,.032,.605,'black')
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
 // Colonies of rushes follow the bank and leave the centre sightline open.
 for(let k=0;k<21;k++){
  const centre=r()*24-12
  if(Math.abs(centre)<2.8)continue
  for(let n=0;n<9;n++){
   const x=centre+(r()-.5)*1.45
   plant('rush',x,bank(x)+.025+r()*.39,.22+r()*.53,.68)
  }
 }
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
  const h=.063+r()*.148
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
// A worker walks out along the landing board, climbs into the flight lane,
// loops back, lands and crosses the threshold. Local +Z points out of the box.
const {sin,cos,atan2}=Math
export function bees(h,t,emit){
 const ca=cos(h.a),sa=sin(h.a),width=h.screen?.066:.145
 for(let j=0;j<h.flights;j++){
  const seed=h.id*419+j*19.7
  const k=(t*(.124+.027*cos(seed))+j*.61803399+h.id*.137)%1
  const returning=k>.5,phase=Math.min(k,1-k)
  const walk=Math.min(1,phase/.135),air=Math.max(0,(phase-.135)/.365)
  const arc=air*Math.PI*.5,u=sin(arc),speed=u*u*(2-u)
  const lane=.83*sin(seed*1.3)
  const offset=width*sin(seed*2.51)
  const distance=2.3+1.14*cos(seed*.31)
  const bend=sin(2*arc)*u*(returning?-.44:.44)
  const drift=.007*sin(13*walk+seed)+.013*sin(seed)*walk
  const dx=offset+drift+speed*(sin(lane)*distance+.17*sin(4*t+seed))+bend
  const dz=.298+walk*(.116+.026*sin(seed*4))+speed*(cos(lane)*distance+.103*cos(5*t+seed))
  const y=.344+u*(.97+.63*sin(seed*3.1)+.109*sin(5*t+seed))
  const angle=h.a+(returning?Math.PI:0)+lane*u+.24*sin(12*walk+seed)*(1-u)
  emit(h.x+dx*ca+dz*sa,y,h.z+dz*ca-dx*sa,j,angle,air>0,returning&&j%3===0)
 }
}
export function entranceCamera(h,aspect,azimuth=.27,elevation=.49){
 const angle=h.a+azimuth
 const fov=limit(44/Math.sqrt(aspect),31,64)
 const distance=Math.max(.38,Math.min(.82,.31/(aspect*Math.tan(fov*Math.PI/360))))
 return {x:h.x+.39*sin(h.a)+sin(angle)*distance*cos(elevation),
         z:h.z+.39*cos(h.a)+cos(angle)*distance*cos(elevation),
         eye:.346+sin(elevation)*distance,yaw:-angle,pitch:elevation,fov}
}
// Slab intersection in the local coordinates of each wooden part. Used by
// both renderers so an overlapping back row cannot steal a tap.
export function pickHive(cam,hives,x,y){
 const u=(x-cam.w*.5)/cam.F,v=(y-cam.h*.5)/cam.F
 const forward=cam.cp-v*cam.sp
 const dx=cam.cy*u+cam.sy*forward,dy=-cam.sp-v*cam.cp,dz=cam.sy*u-cam.cy*forward
 let nearest=Infinity,result=-1
 for(const h of hives){
  const a=cos(h.a),b=sin(h.a)
  const X=cam.x-h.x,Z=cam.z-h.z
  const origin=[X*a-Z*b,cam.eye,X*b+Z*a],dirs=[dx*a-dz*b,dy,dx*b+dz*a]
  for(const p of h.parts){
   let near=.027,far=nearest
   const pos=[p.x,p.y,p.z],size=[p.w,p.d,p.b]
   for(let i=0;i<3;i++){
    const q=pos[i]-origin[i],r=size[i]*.5
    if(Math.abs(dirs[i])<1e-8){if(Math.abs(q)>r)far=-1;continue}
    const l=(q-r)/dirs[i],m=(q+r)/dirs[i]
    near=Math.max(near,Math.min(l,m));far=Math.min(far,Math.max(l,m))
   }
   if(near<=far&&near<nearest){nearest=near;result=h.id}
  }
 }
 return result
}
