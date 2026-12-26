// Metres, shared by terrain streaming, collisions and the near field.
globalThis.cedarLayout??=Object.freeze({
 stands(count){
  return Array.from({length:count},(_,i)=>{
   const col=i%3-(Math.min(3,count-3*Math.floor(i/3))-1)/2
   return {x:col*1.66+(i>=3&&count!==5?.83:0),z:.22*Math.abs(col)-Math.floor(i/3)*2.24,a:-col*.19}
  })
 },
 path:z=>1.18*Math.sin(.42*z)-.26,
 bank:x=>-8.6-.13*x-.85*Math.sin(x*.56)-.43*Math.sin(x*1.47),
 trees:[[-6.8,-3.4,9],[7.1,-5.4,8.3],[10,-4,12],[-9,2,10],[6,5.6,8],[-6,8,8],[3.1,12,11],[-4.6,14,9],[-11,7.5,11],[10.3,2,9],[11,9,8]],
 rocks:[[-4.6,-1,.64],[4.2,2.2,.59],[-5.8,5,.9],[7,1,1.05],[-3,9,.47],[3.1,-4,.57]],
 landmarks(r,plant){
  const ring=[]
  for(let i=0;i<190;i++){
   const a=(r()-.5)*5.21+Math.PI,d=14+r()*10
   const x=Math.sin(a)*d,z=-Math.cos(a)*d
   if(z<=this.bank(x)+.35)continue
   const h=4+r()*10
   // Reserve walking corridors and keep a gap between full-grown trunks.
   if(z>0&&(Math.abs(x-this.path(z))<1.7||Math.abs(z-4.75+.176*x+1.24*Math.sin(x*.28))<1.7)||
      ring.some(t=>(t.x-x)**2+(t.z-z)**2<2.25**2)){r();continue}
   ring.push({x,z});plant('fir',x,z,h,.54,.56)
  }
  for(const [x,z,h] of this.trees){
   plant('fir',x,z,h,.58,.46)
   plant('shrub',x+.4,z+.4,.89,1.58,.52)
  }
  for(let j=0;j<45;j++){
   const x=r()*26-13,z=this.bank(x)+r()*.63,h=.12+r()**3*.67
   plant('rocks',x,z,h,1.38,h*.61+.12)
  }
  for(const [x,z,h] of this.rocks)plant('rocks',x,z,h,1.42,h*.65+.16)
 },
 fov:aspect=>Math.min(68,Math.max(55,58+(1-aspect)*15)),
 startDistance(count,width,height){
  const aspect=Math.max(1,width)/Math.max(1,height)
  const margin=Math.min(.15,52/Math.max(1,width))
  const span=count===1?.44:count===2?.87:1.68
  const fit=.22+span/(aspect*(1-2*margin)*Math.tan(this.fov(aspect)*Math.PI/360))
  return Math.max(count===1?2.28:count===2?2.93:3.67,Math.min(10,fit))
 },
 // Detail weight affects graphics only. Input stays on the world canvas.
 // A cubic ramp has zero slope at both limits, including in reverse.
 detail(x,z,alt,pitch){
  const u=Math.min(1,Math.max(0,(this.range(x,z)-10)/4,(alt-2.3)/2.8,(pitch-1.12)/.18,(-z-6.1)/2.6))
  return 1-u*u*(3-2*u)
 },
 range(x,z){return Math.hypot(x,Math.max(z,0))}
})
