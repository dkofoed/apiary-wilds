// Height-field renderer. Samples slices perpendicular to the viewing ray,
// keeping only the visible part of each screen column. No per-pixel objects.
const terrain=(()=>{
 const {min,max,abs,floor}=Math
 // Snapshot the terrain silhouette as each slice is painted. Distant
 // foundations are masked by all the ridges in front of their near edge.
 let rows=[],used=0
 function mask(c,rect,d,w,h){
  if(!used||d<3)return true
  let l=0,r=used
  while(l<r){
   const m=(l+r)>>1
   if(rows[m].d<d)l=m+1
   else r=m
  }
  if(!l)return true
  const {line,H}=rows[l-1],sx=w/line.length,sy=h/H
  const a=Math.max(0,Math.floor(rect.left/sx)-2),b=Math.min(line.length-1,Math.ceil(rect.right/sx)+2)
  let hi=0,lo=h
  for(let i=a;i<=b;i++){
   hi=Math.max(hi,line[i]*sy);lo=Math.min(lo,line[i]*sy)
  }
  if(hi+sy<rect.top)return false
  if(lo<rect.bottom){
   c.beginPath();c.moveTo(a*sx,0)
   for(let i=a;i<=b;i++)c.lineTo((i+.5)*sx,(line[i]+1)*sy)
   c.lineTo((b+1)*sx,0);c.closePath();c.clip()
  }
  return true
 }
 let ceiling=new Int32Array(1),pixels
 function terrainMap(field,source,x,z,y,sy,cy,st,ct,focal,w,h){
  const W=field.width,H=field.height,scale=focal*W/w,F=focal*H/h,half=H*.5
  const elev=wilds.height,tone=wilds.pigment
  if(ceiling.length!==W)ceiling=new Int32Array(W)
  ceiling.fill(H);used=0
  if(pixels?.buffer!==field.data.buffer)pixels=new Uint32Array(field.data.buffer)
  pixels.fill(0)
  const bias=y-wilds.ground(x,z)
  const start=max(.07,bias/(st+ct*half/F+.36))
  let previous=start
  const airborne=bias>3
  for(let d=start;d<83;d=d*(airborne?1.017:1.028)+.004){
   const mul=F/d,span=d/scale,du=span*cy,dv=span*sy
   const f=(d-st*bias)/ct
   if(f>85)break
   const sc=mul/ct,offset=half-F*st/ct
   const ox=x+sy*f-du*W*.5,oz=z-cy*f-dv*W*.5
   const fog=max(0,min(1,(90-f)/39))
   const alpha=(floor((.39+.61*fog)*255)<<24)
   const factor=d<6?6:d<18?5:3
   let lastY=0,R=0,G=0,B=0
   for(let j=0;j<W+factor;j+=factor){
    const a=min(W,j)
    let px=ox+a*du,pz=oz+a*dv
    const angle=(elev[((floor(pz*2)&511)<<9)+(floor(px*2)&511)]+bias-y)*st/ct
    px=(px+sy*angle)*2;pz=(pz-cy*angle)*2
    const ix=floor(px),iz=floor(pz),u=px-ix,v=pz-iz,left=ix&511,right=(ix+1)&511,top=(iz&511)<<9,bot=((iz+1)&511)<<9
    const level=(elev[top+left]*(1-u)+elev[top+right]*u)*(1-v)+(elev[bot+left]*(1-u)+elev[bot+right]*u)*v
    const screen=offset+(y-level)*sc
    // Interpolate all four terrain samples on both axes to soften footpaths
    // and lake edges even when the camera is just above the ground.
    const water=level<=.02
    const c0=tone[top+left],c1=tone[top+right],c2=tone[bot+left],c3=tone[bot+right]
    const e=(1-u)*(1-v),f1=u*(1-v),g=(1-u)*v,l=u*v
    const air=min(.62,max(0,(d-14)*.008))
    const r=((c0&255)*e+(c1&255)*f1+(c2&255)*g+(c3&255)*l)*(1-air)+167*air
    const gg=(((c0>>8)&255)*e+((c1>>8)&255)*f1+((c2>>8)&255)*g+((c3>>8)&255)*l)*(1-air)+182*air
    const b=((c0>>16)*e+(c1>>16)*f1+(c2>>16)*g+(c3>>16)*l)*(1-air)+165*air
    if(j){
     let col=j-factor,Y=lastY,delta=(screen-lastY)/(a-col)
     if(col>=W)break
     const width=a-col,dr=(r-R)/width,dg=(gg-G)/width,db=(b-B)/width
     let tx=(px*.5-du*(a-col))*64,tz=(pz*.5-dv*(a-col))*64
     for(;col<a;col++,Y+=delta,tx+=du*64,tz+=dv*64,R+=dr,G+=dg,B+=db){
      let lo=ceiling[col],hi=max(0,Y|0)
      if(hi>=lo)continue
      let pos=hi*W+col
      const length=lo-hi
      const dx=(d-previous)*(sy/ct+(col-W*.5)*cy/scale)*64/length
      const dz=(d-previous)*(-cy/ct+(col-W*.5)*sy/scale)*64/length
      let xx=tx,zz=tz
      for(let row=hi;row<lo;row++){
       const sample=source[((floor(zz)&2047)<<11)+(floor(xx)&2047)]??0x7200
       const grain=((floor(xx*3)*47^floor(zz*3)*393)&15)-7
       let lum=(((sample>>8)&255)-114)*(.54-.39*air)+grain
       if(water){
        const glint=(((floor(xx*.35)*19)^(floor(zz*1.2)*23))&255)
        lum=lum*.38+(glint>246?32:0)
       }
       pixels[pos]=alpha|max(0,min(255,R+lum))|(max(0,min(255,G+lum*.91))<<8)|(max(0,min(255,B+lum*.51))<<16)
       pos+=W;xx-=dx;zz-=dz
      }
      ceiling[col]=hi
     }
    }
    lastY=screen;R=r;G=gg;B=b
   }
   if(d>=2){
    if(rows[used]?.line.length!==W)rows[used]={line:new Int32Array(W)}
    const row=rows[used++]
    row.d=d;row.H=H;row.line.set(ceiling)
   }
   previous=d
  }
 }
 return {paint:terrainMap,mask}
})()

