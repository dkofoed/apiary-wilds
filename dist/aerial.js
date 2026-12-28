// Sparse outer terrain ring for high flights, with finer samples close to the pilot.
const aerial=(()=>{
 const {min,max,sin,cos,floor,hypot,PI,abs}=Math
 const heights=new Float32Array(256*256),colours=new Uint32Array(256*256)
 const tiles=new Map(),crowns={}
 let centerX,centerZ,frame,woods=[],pending=false,jobs=[]
 function reset(){tiles.clear();centerX=centerZ=null;woods=[];jobs=[]}
 function tile(i,j){
  const x=i*32,z=j*32
  for(let a=x;a<x+32;a+=4)for(let b=z;b<z+32;b+=4){
   const id=(a/4&255)+((b/4&255)<<8)
   const h=wilds.land(a,b)
   heights[id]=max(h,0);colours[id]=wilds.shade(a,b,h)
  }
  return {i,j}
 }
 function far(q){
  const list=[]
  for(let u=0;u<2;u++)for(let v=0;v<2;v++){
   const cell=wilds.farTile(q.i*2+u,q.j*2+v)
   for(const p of cell.plants)if(p.size>=3)list.push({...p,ground:wilds.land(p.x,p.z)})
  }
  return list
 }
 function plan(x,z){
  const X=floor(x/32),Z=floor(z/32)
  if(X===centerX&&Z===centerZ)return
  centerX=X;centerZ=Z;woods=[];jobs=[]
  for(const [k,q] of tiles)if(abs(q.i-X)>14||abs(q.j-Z)>14)tiles.delete(k)
  for(let i=X-14;i<=X+14;i++)for(let j=Z-14;j<=Z+14;j++){
   const key=i+','+j,q=tiles.get(key),trees=abs(i-X)<=8&&abs(j-Z)<=8
   if(!q||trees&&!q.objects)jobs.push({key,i,j,trees})
   else if(trees)woods.push(q)
  }
 }
 function prepare(){
  const {key,i,j,trees}=jobs.pop()
  let q=tiles.get(key)
  if(!q){q=tile(i,j);tiles.set(key,q)}
  if(trees){q.objects=far(q);woods.push(q)}
 }
 // Build the same ring in small idle slices before take-off. Moving or
 // resetting invalidates the pending jobs, never the current world's seed.
 function fill(deadline){
  pending=false
  const until=performance.now()+2
  while(jobs.length){
   prepare()
   if(performance.now()>=until||deadline&&deadline.timeRemaining()<1)break
  }
  schedule()
 }
 function schedule(){
  if(!jobs.length||pending)return
  pending=true
  if(window.requestIdleCallback)window.requestIdleCallback(fill,{timeout:120})
  else setTimeout(fill,24)
 }
 function stage(x,z){
  if(typeof window==='undefined')return
  plan(x,z);schedule()
 }
 function streamView(x,z){
  plan(x,z)
  while(jobs.length)prepare()
 }
 function paint(field,grass,x,z,y,sy,cy,st,ct,focal,w,h){
  streamView(x,z)
  const W=field.width,H=field.height,S=focal*W/w,V=focal*H/h
  if(frame?.buffer!==field.data.buffer)frame=new Uint32Array(field.data.buffer)
  frame.fill(0)
  const high=y>22,stepW=high?4:3,passes=y>38?2:3
  for(let row=H-1;row>=0;row--){
   const v=(row-H*.5)/V,down=st+v*ct,fwd=ct-v*st
   if(down<.001)break
   const inv=1/down,flat=(y-(high?1.8:wilds.ground(x,z)))*inv
   let prevR=0,prevG=0,prevB=0,prevU=0,prevV=0,prevA=0
   for(let col=0;col<W+stepW;col+=stepW){
    const side=(col-W*.5)/S,dx=fwd*sy+side*cy,dz=-fwd*cy+side*sy
    let t=flat,R=0,G=0,B=0,A=0,tx=0,tz=0
    for(let i=0;i<passes;i++){
     const u=x+dx*t,b=z+dz*t,span=max(abs(dx*t),abs(dz*t))
     if(span>435)break
     const near=span<90,k=near?2:.25,mask=near?511:255,stride=mask+1
     const ox=u*k,oz=b*k,ix=floor(ox),iz=floor(oz),a=ox-ix,q=oz-iz
     const base=(iz&mask)*stride,bottom=((iz+1)&mask)*stride
     const j=ix&mask,m=(ix+1)&mask
     const el=near?wilds.height:heights
     const c0=base+j,c1=base+m,c2=bottom+j,c3=bottom+m
     const l=(1-a)*(1-q),r=a*(1-q),s=(1-a)*q,d=a*q
     const level=el[c0]*l+el[c1]*r+el[c2]*s+el[c3]*d
     if(i<passes-1){t=max(.12,(y-level)*inv);continue}
     const map=near?wilds.pigment:colours
     const p=map[c0],e=map[c1],f=map[c2],g=map[c3]
     const light=clamp(1+((el[c1]-el[c0])+(el[c2]-el[c0])*.64)*k*.39,.71,1.26)
     const fog=min(.97,max(0,(t-73)*.00205)),gain=light*(1-fog)
     R=((p&255)*l+(e&255)*r+(f&255)*s+(g&255)*d)*gain+fog*146
     G=((p>>8&255)*l+(e>>8&255)*r+(f>>8&255)*s+(g>>8&255)*d)*gain+fog*170
     B=((p>>16)*l+(e>>16)*r+(f>>16)*s+(g>>16)*d)*gain+fog*177
     A=clamp((432-span)/155,0,1)*255
     tx=u*28;tz=b*28
    }
    if(col&&(A||prevA)){
     const end=min(col,W)
     for(let m=col-stepW;m<end;m++){
      const a=(col-m)/stepW,b=1-a
      const u=floor(prevU*a+tx*b),v=floor(prevV*a+tz*b)
      const grain=grass[((v&2047)<<11)+(u&2047)]??114
      const salt=Math.imul(u,73856093)^Math.imul(v,19349663)
      const fleck=(Math.imul(salt^(salt>>>13),2246822519)>>>28)-7.5
      const water=B>R+58
      const ripple=water&&((Math.imul((u>>3)^Math.imul(v,37337),2246822519)>>>26)>61)?18:0
      const lum=(grain-106)*(water?.17:.39)+fleck*(water?.41:.78)+ripple
      const rr=max(0,min(255,prevR*a+R*b+lum))
      const gg=max(0,min(255,prevG*a+G*b+lum))
      const bb=max(0,min(255,prevB*a+B*b+lum*.69))
      frame[row*W+m]=(rr|0)|(gg<<8)|(bb<<16)|((prevA*a+A*b)<<24)
     }
    }
    prevR=R;prevG=G;prevB=B;prevA=A;prevU=tx;prevV=tz
   }
  }
 }
 function crown(name){
  if(crowns[name])return crowns[name]
  const c=crowns[name]=document.createElement('canvas'),g=c.getContext('2d')
  c.width=c.height=186;g.translate(93,93)
  const pine=name==='fir',pink=name==='cherry',r=rng(pine?200:pink?502:861)
  const palette=pine?['#183a2b','#13442c','#275433','#366636','#629449','#9eaf56']:
   pink?['#55313d','#965361','#b9697e','#e28a91','#ffc6b7','#fff1d8']:['#1f3821','#3e521e','#61702a','#919634','#b5bb52','#dfd46b']
  for(let i=0;i<135;i++){
   const a=i*2.39996,R=72*(1-i/143)*(.8+r()*.33)
   g.save();g.rotate(a)
   const shade=clamp(floor(2.41-1.21*cos(a-.95)+i*.007+r()-.5),1,4)
   if(pine){
    g.strokeStyle=palette[shade-1];g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(R,0);g.stroke()
    for(let j=0;j<24;j++){
     g.lineWidth=1+r()*2;g.strokeStyle=palette[clamp(shade-1+floor(r()*2.18),0,5)]
     g.beginPath();g.moveTo(j*R/25,0);g.lineTo((j+3)*R/25,(j%2?1:-1)*(1-j/26)*(6+12*r()));g.stroke()
    }
   }else{
    const q=g.createRadialGradient(R-5,-3,0,R,0,17)
    q.addColorStop(0,palette[shade]);q.addColorStop(1,palette[shade-1]+'55')
    g.fillStyle=q;g.beginPath();g.arc(R,0,17,0,PI*2);g.fill()
    for(let j=0;j<31;j++){
     g.fillStyle=palette[shade+(r()>.86?1:0)]+'ab'
     g.beginPath();g.arc(R+r()*19-9,r()*19-9,1+r()*3,0,PI*2);g.fill()
    }
   }
   g.restore()
  }
  return c
 }
 function distant(g,x,z,alt,project,img,shadeTile,w,h){
  const a=clamp((alt-13)/10,0,1)
  if(!a)return
  const layer=[]
  for(let q of woods){
   const dx=q.i*32+16-x,dz=q.j*32+16-z
   if(dx*dx+dz*dz>72700)continue
   for(const t of q.objects){
    const d=(t.x-x)**2+(t.z-z)**2
    if(d<74**2||d>244**2)continue
    const p=project(t.x,t.ground,t.z)
    if(!p||p[0]<-30||p[1]<-20||p[0]>w+30||p[1]>h+54)continue
    const dist=Math.sqrt(d),k=clamp((245-dist)/87,0,1)*clamp((dist-74)/14,0,1)*a
    const s=t.size*p[2]
    layer.push({p,t,s,k,dist})
   }
  }
  layer.sort((a,b)=>b.p[3]-a.p[3])
  for(const {p,t,s,k,dist} of layer){
   const xx=p[0],yy=p[1],rate=clamp((alt/dist-.36)*1.39,0,1)
   g.globalAlpha=.71*k;g.drawImage(shadeTile,xx-s*.46,yy-s*.26,s*1.3,s*.64)
   const side=img(t.pic)
   if(rate<1&&side.width){g.globalAlpha=k*(1-rate);g.drawImage(side.thumb||side,xx-s*.39,yy-s,s*.78,s)}
   if(rate>0){g.globalAlpha=k*rate;g.drawImage(crown(t.pic),xx-s*.47,yy-s*.58,s*.94,s*.94)}
  }
  g.globalAlpha=1
 }
 return {paint,reset,crown,distant,stage,get resident(){return tiles.size}}
})()
