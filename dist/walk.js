const walkMode=(()=>{
 const {sin,cos,atan2,hypot,PI}=Math,tau=PI*2
 const home=[{x:-1.92,z:.1,a:.17},{x:0,z:-.32,a:0},{x:1.92,z:.1,a:-.17}]
 home.forEach((q,i)=>{q.n=i;q.id='h'+i;q.kind='hive'})
 const pics={},plants=[],objects=[],bounds=[],labels=[],keys=new Set()
 const layer=document.createElement('canvas'),lc=layer.getContext('2d',{alpha:false,willReadFrequently:true}),floor=document.createElement('canvas'),fc=floor.getContext('2d',{willReadFrequently:true})
 let on=false,can,c,w,h,F,X,Z,eye,yaw,tilt,sy,cy,st,ct,grass,field,cache='',last=0,joy,look,tip=0,gait=0,moving=0
 let vx=0,vz=0,trail=[],tufts=[],goal=null,target=null,autoWalk=false,above=1.52,alt=1.52
 let flying=-1,firstPerson=false,vertical=0,bank=0,speedNow=0,wantedYaw=0,wantedPitch=0,cruise=false
 let taps=[],collected=null,visited=null,radarTime=-1,recall=null,climb=0
 const dist=a=>hypot(a.x-X,a.z-Z),delta=a=>atan2(sin(a),cos(a))
 const rangeText=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
 const angleTo=a=>atan2(a.x-X,Z-a.z)
 const nearestSet=list=>list.slice().sort(wilds.byDistance(X,Z))
 const toward=a=>delta(angleTo(a)-yaw)
 const comp=a=>['N','NE','E','SE','S','SW','W','NW'][Math.round(a*4/PI+8)%8]
 const homeBase=()=>flying<0?wilds.home:home[flying]
 let lastPaint=0,savedSeed,savedScene
 const assets=['panorama','pilot','grass','oak','fir','cherry','lodge','rocks','shrub','wild0','wild1','wild2','bloom0','bloom1','bloom2','doe','fox','elk','goat','rabbit','duck']
 const landscape=['fir','oak','cherry','rocks','shrub','lodge']
 const shadeTile=document.createElement('canvas')
 shadeTile.width=shadeTile.height=96
 const sh=shadeTile.getContext('2d'),sg=sh.createRadialGradient(48,48,6,48,48,48)
 sg.addColorStop(0,'#181e07');sg.addColorStop(1,'#181e0700')
 sh.fillStyle=sg;sh.fillRect(0,0,96,96)
 function img(name){
  if(!pics[name]){
   const a=pics[name]=new Image()
   a.onload=()=>{cache='';if(name==='grass')groundTile(a)
    if(name.startsWith('wild')){
     const image=document.createElement('canvas'),u=image.getContext('2d')
     image.width=image.height=420;u.drawImage(a,0,0,420,420)
     u.globalCompositeOperation='destination-in'
     for(let i=0;i<3;i++)u.drawImage(a,0,0,420,420)
     const fade=u.createLinearGradient(0,330,0,420);fade.addColorStop(0,'black');fade.addColorStop(1,'transparent')
     u.fillStyle=fade;u.fillRect(0,0,420,420)
     const thumb=image.thumb=document.createElement('canvas')
     thumb.width=thumb.height=107
     thumb.getContext('2d').drawImage(image,0,0,107,107)
     pics[name]=image
    }
    if(a.width>216&&!['grass','panorama','pilot'].includes(name)&&!name.startsWith('wild')){
     const m=a.thumb=document.createElement('canvas')
     m.width=142;m.height=Math.round(142*a.height/a.width)
     m.getContext('2d').drawImage(a,0,0,m.width,m.height)
    }
   }
   a.src=name+'.webp'
  }
  return pics[name]
 }
 function groundTile(a){grass=growMeadow(a,home,plants)}
 function grow(){
  const r=rng(197)
  tufts=Array.from({length:5},(_,k)=>grassClump(k))
  const plant=(x,z,id,size)=>plants.push({x,z,id,size})
  // Drifts grow around the path, and along the water's edge.
  for(let i=0;i<153;i++){
   const a=r()*tau,d=1.72+r()*10,x=sin(a)*d,z=cos(a)*d,id=r()<.41?0:r()<.6?1:2
   for(let j=0;j<5;j++){
    let u=x+r()*.89,v=z+r()*.89
    if(home.some(q=>hypot(q.x-u,q.z-v)<.66)||(v>0&&Math.abs(u-.33*sin(v))<.9))continue
    const flowers=j>1&&d>2.5&&r()<.68
    plant(u,v,flowers?id:3+Math.floor(r()*5),(.24+r()*.49)*(flowers?1:1.35)*(d<3?.65:1))
   }
  }
  for(let i=0;i<380;i++){
   const x=(r()-.5)*10,z=(r()-.5)*10
   if(z>1&&Math.abs(x-.33*sin(z))<.62||home.some(q=>hypot(q.x-x,q.z-z)<.41))continue
   plant(x,z,3+i%5,.23+r()*.42)
  }
  for(let q of home)for(let j=0;j<40;j++){
   let a=r()*tau,d=.32+r()*.29
   plant(q.x+sin(a)*d,q.z+cos(a)*d,3+j%5,.17+r()*.28)
  }
 }
 let previewing=false,stable=0,dynamic=1,ticks=0,slow=0,frameId=''
 function quality(ratio){
  const a=Math.round(w*ratio),b=Math.round(h*ratio)
  if(layer.width!==a||layer.height!==b){
   layer.width=a;layer.height=b;lc.setTransform(a/w,0,0,b/h,0,0)
  }
  const k=Math.min(1,920*ratio/w,740*ratio/h)
  const fw=Math.ceil(k*w),fh=Math.ceil(k*h)
  if(floor.width!==fw||floor.height!==fh||!field){
   floor.width=fw;floor.height=fh;field=fc.createImageData(fw,fh)
  }
 }
 function size(){
  can._W=can.clientWidth;can._H=can.clientHeight
  const ratio=Math.min(devicePixelRatio||1,1.7,1620/Math.max(can._W,can._H))
  w=can.width=Math.round(can._W*ratio);h=can.height=Math.round(can._H*ratio)
  F=Math.max(.635*w,Math.min(.764*h,1.23*w))
  quality(1);cache='';frameId=''
 }
 function project(x,y,z){
  const dx=x-X,dz=z-Z,fwd=dx*sy-dz*cy,b=eye-y,d=fwd*ct+b*st
  if(d<.09)return null
  const k=F/d
  return [w*.5+(dx*cy+dz*sy)*k,h*.5+(b*ct-fwd*st)*k,k,d]
 }
 function listener(q){
  const x=q.x+.24*sin(q.a)-X,z=q.z+.24*cos(q.a)-Z,d=Math.max(.01,hypot(x,z,eye-1.94))
  return {distance:d,right:(x*cy+z*sy)/d,forward:(x*sy-z*cy)/d}
 }

 function sky(t){
  const base=h*.5-F*Math.tan(tilt),A=img('panorama'),coast=G.scene===1
  const vertical=Math.min(1.52,1/(ct*ct))
  const wide=F*PI,tall=wide/3*vertical,y=base-.786*tall
  const sky=lc.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#084479');sky.addColorStop(.57,'#67b2cc');sky.addColorStop(1,'#768657')
  lc.fillStyle=sky;lc.fillRect(0,0,w,h)
  if(A.naturalWidth){
   // Alternating strips join on the last texel, including at due south.
   for(let j=-2;j<=2;j++){
    const x=w/2+((j-.35)*PI-yaw)*F
    if(x+wide<0||x>w)continue
    lc.save()
    lc.translate(x+(j%2?wide:0),y)
    if(j%2)lc.scale(-1,1)
    if(y>0)lc.drawImage(A,0,0,A.width,2,0,-y-1,wide+1,y+1)
    lc.drawImage(A,0,0,wide+1,tall)
    lc.restore()
   }
  }
  if(coast||G.scene===2){
   const scene=img(scenes[G.scene])
   if(scene.naturalWidth){
    const left=w/2+(-1.06-yaw)*F
    if(left<w&&left+2.12*F>0){
     lc.globalAlpha=clamp(1-Math.abs(yaw)*1.96,0,1)
     lc.drawImage(scene,left,base-.718*F*vertical,2.12*F,1.19*F*vertical)
     lc.globalAlpha=1
    }
   }
  }
  if(grass){
   terrain.paint(field,grass,X,Z,eye,sy,cy,st,ct,F,w,h)
   fc.putImageData(field,0,0)
   lc.drawImage(floor,0,0,w,h)
  }
 }
 function shadow(p,r,a){
  if(!p||p[1]<0||p[1]>h+80)return
  const u=r*p[2],v=u*clamp((alt+.5)/p[3],.09,.92)
  lc.globalAlpha=a;lc.drawImage(shadeTile,p[0]-u,p[1]-v,u*2,v*2);lc.globalAlpha=1
 }
 function sortInto(a,tag,t){
  const plant=tag===0,big=tag===1,animal=tag===2,box=tag===3
  const r=box?.8:a.size
  let x=a.x,z=a.z,dist2=(x-X)**2+(z-Z)**2
  const limit=plant?18:big&&a.bed?31:animal?42:box?52:76
  if(dist2>limit*limit)return
  let phase=0,dir=a.flip,ground
  if(animal){
   phase=t*.58+a.x*31+a.z*12
   const swim=a.pic==='duck'
   const offset=(swim?1.65:.19)*sin(phase)
   x+=offset;z+=cos(.71*phase)*.18
   if(swim&&wilds.land(x,z)>0){x=a.x;z=a.z}
   dir=swim?cos(phase)<0:a.dir<0
  }
  const dx=x-X,dz=z-Z,fw=dx*sy-dz*cy,side=dx*cy+dz*sy
  if(fw< -r&&alt<2||Math.abs(side)>Math.max(0,fw)*w/(2*F)+r+alt*st+1)return
  ground=wilds.ground(x,z)
  if(!box&&!animal&&ground<.04)return
  if(animal&&a.pic==='rabbit')ground+=.12*Math.max(0,sin(phase*4))**7
  const p=project(x,ground,z)
  if(!p||p[0]<-p[2]*r*1.4||p[0]>w+p[2]*r*1.4)return
  if(plant&&(p[3]<.25||p[1]>h+p[2]*r*1.3||p[1]<-3))return
  if(box){
   const count=a.boxes||boxCount(G.hives[a.n]),ht=.013*(68.8+(count-2)*17)
   const center=project(x,ground+ht*.5,z),label=project(x,ground+ht+.14,z)
   if(!center||!label)return
   const ratio=can._W/w,xp=center[0]*ratio,yp=(label[1]-label[2]*.17*st)*ratio-6
   if(!a.owner&&flying<0&&dist2<108){
    const el=labels[a.n]
    if(yp>118&&yp<can._H-75&&xp>Math.min(44,.118*can._W)&&xp<can._W-Math.min(44,.118*can._W)){
     el.style.left=xp+'px';el.style.top=yp+'px';el.hidden=false
    }
   }
   bounds.push({i:a.n,dist:Math.sqrt(dist2),x:center[0],width:center[2]*.44,top:label[1],bottom:p[1]+p[2]*.29*st,owner:a.owner})
   shadow(p,.72,.84)
   objects.push({box:a,ground,p})
   return
  }
  if(p[1]<-10)return
  const pic=a.pic||((a.id>2)?'tuft'+(a.id-3):'wild'+a.id)
  const tex=pic.startsWith('tuft')?tufts[+pic[4]]:img(pic)
  if(!tex?.width)return
  const high=animal||big?r:pic.startsWith('tuft')&&a.id!=null?r*.38:r*.91
  const nearby=Math.sqrt(dist2)
  let base=p[1],height=high*p[2],width=height*(tex.width/tex.height)
  if(big||animal){
   const head=project(x,ground+high,z)
   if(head)height=clamp(base-head[1],height*.43,height*1.3)
   if(big&&alt>high)width*=1-st*.14
  }
  if(base-height>h+4||height<2.8||p[0]+width*.54<0||p[0]-width*.54>w)return
  if(previewing&&plant&&height<7) return
  const far=clamp((limit-nearby)/(limit*.33),0,1)
  const alpha=far*clamp((nearby-(big&&high>2?.91:.18))/.6,0,1)
  if(alpha<.03)return
  if(!plant||height>35)shadow(p,Math.min(4,r*.58),(.36+(big?.38:.15))*alpha)
  objects.push({a,p,tex:height<(previewing?211:121)&&tex.thumb?tex.thumb:tex,base,height,width,alpha,dir,animal,phase})
 }
 function render(t){
  sky(t)
  objects.length=0;bounds.length=0;taps=[]
  labels.forEach(m=>m.hidden=true)
  if(X*X+Z*Z<810)for(const a of plants)sortInto(a,0,t)
  for(const tile of wilds.near){
   if((tile.i*16+8-X)**2+(tile.j*16+8-Z)**2>870)continue
   for(const a of wilds.detail(tile))sortInto(a,0,t)
  }
  for(const a of trail)sortInto(a,0,t)
  for(const a of wilds.trees)sortInto(a,1,t)
  for(const a of wilds.animals)sortInto(a,2,t)
  for(const a of wilds.plots)sortInto(a,3,t)
  for(const a of home)sortInto(a,3,t)
  objects.sort((a,b)=>b.p[3]-a.p[3])
  for(let o of objects){
   const {a,p,tex,height,width,base,dir,alpha,animal}=o
   if(o.box){
    const q=o.box
    if(p[3]>15){
     const frame=img('hive'+q.n),H=p[2]*1.12
     if(frame.width)lc.drawImage(frame,p[0]-H*.27,p[1]-H,H*.54,H)
    }else walkHive(lc,q,q.n,(x,y,z)=>project(x,y+o.ground,z),X,Z,work.exterior(q.n))
    continue
   }
   const x=p[0],y=base-height+(animal?0:height*.012)
   if(alpha<1)lc.globalAlpha=alpha
   if(dir){
    lc.save();lc.translate(x,0);lc.scale(-1,1)
    lc.drawImage(tex,-width*.5,y,width,height);lc.restore()
   }else lc.drawImage(tex,x-width*.5,y,width,height)
   if(alpha<1)lc.globalAlpha=1
   if(animal||a.bed||a.yard)taps.push({x,y,w:width,h:height,item:a.bed||a.yard||a})
  }
  const g=lc.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#0d251e2e');g.addColorStop(.22,'#12271200');g.addColorStop(.72,'#14251600');g.addColorStop(1,'#11221162')
  lc.fillStyle=g;lc.fillRect(0,0,w,h)
  if(weather(G.day).icon==='rain'){lc.fillStyle='#24395140';lc.fillRect(0,0,w,h)}
  const sun=Math.abs(delta(yaw+.79))
  if(sun<1.1&&G.light!=='dusk'&&weather(G.day).icon==='sun'){
   const x=w*.5-F*(yaw+.79),y=h*.5-F*(.46+Math.tan(tilt))
   const light=lc.createRadialGradient(x,y,0,x,y,F*.83)
   light.addColorStop(0,'#fff6c996');light.addColorStop(.42,'#f8b75526');light.addColorStop(1,'#ffcf7400')
   lc.fillStyle=light;lc.fillRect(0,0,w,h)
  }
 }

 function boat(t){
  // The tip of the canoe comes into view as the crossing gets deeper.
  const size=Math.min(h*.35,w*.32)
  c.save()
  c.translate(w*.5,h+size*(1-afloat)*1.4)
  c.rotate(.021*sin(1.83*t))
  c.scale(size,size)
  c.translate(0,Math.max(-.42,-tilt*.65)+.01*sin(3*t))
  const hull=(inset,colour)=>{
   c.beginPath();c.moveTo(0,-.69+inset)
   c.quadraticCurveTo(.27,-.29,.49-inset,.3);c.lineTo(-.49+inset,.3)
   c.quadraticCurveTo(-.27,-.29,0,-.69+inset)
   c.fillStyle=colour;c.fill()
  }
  hull(0,'#521a0c');hull(.026,'#ffd484');hull(.09,'#802c18');hull(.12,'#b94e2c')
  c.fillStyle='#f6c481';c.fillRect(-.19,-.241,.38,.046)
  c.lineWidth=.012;c.strokeStyle='#66280d';c.strokeRect(-.19,-.241,.38,.046)
  c.restore()
 }
 function flight(t){
  if(flying<0&&afloat>.02)boat(t)
  const wet=weather(G.day).icon==='rain'
  for(const q of home.concat(wilds.plots)){
   if(dist(q)>13)continue
   const i=q.n,count=q.owner?9:Math.ceil(traffic(G.hives[i])*36)
   const base=wilds.ground(q.x,q.z)
   for(let j=0;j<count;j++){
    const k=i*63+j,u=(t*(.12+.038*sin(k))+.616*k)%1,r=sin(u*PI),a=k*77
    let x=q.x+.29*sin(q.a)+.093*sin(a)+r*(1.43*cos(a)+.12*cos(7*t+k))
    let z=q.z+.37*cos(q.a)+r*(.68+sin(a)*1.42+.09*sin(5*t+k))
    let y=.167+r*(.84+.57*sin(k*44)+.085*cos(t*6+k))
    if(hypot(x-q.x,z-q.z)<.37&&y<1.14+.221*(boxCount(G.hives[i])-3))continue
    const p=project(x,y+base,z)
    if(!p||p[3]<.23||p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue
    if(bounds.some(b=>b.dist+.18<p[3]&&Math.abs(p[0]-b.x)<b.width*.81&&p[1]>b.top+25&&p[1]<b.bottom-20))continue
    const s=clamp(p[2]*.009,.9,11)
    c.save();c.translate(p[0],p[1]);c.rotate(sin(t*4+k)*.54)
    if(s>3.4&&flightPic.naturalWidth){if(cos(a)*cos(u*PI)<0)c.scale(-1,1);c.drawImage(flightPic,-1.9*s,-2.1*s,3.8*s,4*s);c.restore();continue}
    c.fillStyle='#3e230b';c.beginPath();c.ellipse(0,0,s*1.16,s*.69,0,0,tau);c.fill()
    c.fillStyle='#ffa914';c.fillRect(-s*.4,-s*.55,s*.63,s*1.1)
    c.fillStyle='#fff9d9ca';c.beginPath();c.ellipse(-s*.22,-s*.83,s,.58*s,t*47+k,0,tau);c.fill();c.restore()
   }
  }
  if(G.light==='dusk'&&!wet){
   c.save();c.shadowColor='#fff071';c.shadowBlur=9
   for(let i=0;i<85;i++){
    const p=project(X+7*sin(i*1.3)+sin(t+i)*.21,eye+.67*cos(i*3.36+t*.55),Z+6*cos(i*7.2)+cos(i+t)*.18)
    if(!p||p[3]<.5||p[0]<0||p[0]>w)continue
    c.fillStyle='#ffed84';c.globalAlpha=.51+.48*sin(t*1.7+i)
    c.beginPath();c.arc(p[0],p[1],clamp(p[2]*.008,1,4),0,tau);c.fill()
   }
   c.restore()
  }
  if(wet)for(let i=0;i<164;i++){c.fillStyle='#f4fbff75';c.fillRect((i*718+t*135)%w,(i*86+t*712)%h,1,13)}
 }

 function movePlayer(dt){
  const key=n=>keys.has(n)?1:0,bee=flying>=0
  let right=key('KeyD')-key('KeyA')+(joy?.right||0),forward=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+(joy?.fwd||0)
  let rise=climb+key('Space')+key('KeyR')-key('KeyF')-key('KeyC')
  const turn=key('ArrowRight')-key('ArrowLeft'),boost=key('ShiftLeft')||key('ShiftRight')
  wantedYaw+=turn*dt*1.97
  if(!bee)wantedPitch+=(key('KeyF')-key('KeyR'))*dt
  if(cruise)forward=1
  const topSpeed=bee?(boost?13.5:autoWalk?8.6:7.25):(autoWalk||boost?4.4:cruise?3.9:2.7)
  if(autoWalk&&target){
   const d=dist(target),v=tail(target),turnBy=toward(target)
   wantedYaw=yaw+turnBy
   if(bee){
    const targetAlt=target.kind==='animal'?1.18:target.kind==='yard'?2.4:1.27
    const wanted=d>13?Math.min(6,1+(d-6)*.34):targetAlt+clamp((d-5)/7,0,1)*2.3
    rise=clamp((wanted-alt)*.91,-1,1)
   }
   wantedPitch=clamp(atan2(alt-(target.kind==='hive'?.56:target.kind==='home'?.6:.72),Math.max(1,d)),.08,.82)
   if(d<v+.24&&Math.abs(turnBy)<.075&&(!bee||alt<2.75)){
    autoWalk=false;forward=0;vx=vz=0
   }else forward=Math.max(0,Math.cos(turnBy)*1.7-.7)*clamp((d-v)*2.7/topSpeed,0,1)
  }
  if(bee&&!autoWalk&&rise>0&&!look&&alt>2.8)wantedPitch=Math.max(wantedPitch,Math.min(.43,.051*(alt-2.8)))
  wantedPitch=clamp(wantedPitch,bee?-.48:-.33,bee?1.14:1.05)
  const turnVel=delta(wantedYaw-yaw)
  yaw=delta(yaw+turnVel*(1-Math.exp(-dt*(autoWalk?6.7:23))))
  if(Math.abs(turnVel)<.00018)yaw=delta(wantedYaw)
  tilt+=(wantedPitch-tilt)*(1-Math.exp(-dt*15))
  if(Math.abs(wantedPitch-tilt)<.00018)tilt=wantedPitch
  cy=cos(yaw);sy=sin(yaw);ct=cos(tilt);st=sin(tilt)
  const factor=topSpeed/Math.max(1,hypot(right,forward))
  const lag=1-Math.exp(-dt*(bee?8:16))
  vx+=(factor*(right*cy+forward*sy)-vx)*lag;vz+=(factor*(right*sy-forward*cy)-vz)*lag
  speedNow=hypot(vx,vz)
  if(speedNow<.008)vx=vz=speedNow=0
  let x=X+dt*vx,z=Z+dt*vz
  if(!bee){
   for(const q of home.concat(wilds.plots)){
    const dx=x-q.x,dz=z-q.z,d=hypot(dx,dz)
    if(d>1.03)continue
    if((autoWalk||cruise)&&target!==q){
     const shift=(dx*cy+dz*sy<0?-1:1)*dt*topSpeed
     x+=cy*shift;z+=sy*shift
    }
    if(d<.8){const p=hypot(x-q.x,z-q.z)||1;x=q.x+.8*(x-q.x)/p;z=q.z+.8*(z-q.z)/p}
   }
  }
  for(const a of wilds.trees){
   if(!landscape.includes(a.pic)||a.size<2||(bee&&a.size<alt))continue
   const r=a.pic==='lodge'?2.5:.38
   const dx=x-a.x,dz=z-a.z
   if(Math.abs(dx)>r+.09||Math.abs(dz)>r+.09)continue
   const d=hypot(dx,dz)
   if((autoWalk||cruise)&&d<r+.07){
    const k=(dx*cy+dz*sy<0?-1:1)*dt*topSpeed
    x+=cy*k;z+=sy*k
   }
   if(d<r){const d2=hypot(x-a.x,z-a.z)||1;x=a.x+(x-a.x)*r/d2;z=a.z+(z-a.z)*r/d2}
  }
  const walked=hypot(x-X,z-Z);X=x;Z=z
  if(wilds.streamAround(X,Z)){cache='';radarTime=-2}
  if(bee){
   bank+=(clamp(turnVel*2.2+right*.57,-1,1)-bank)*(1-Math.exp(-dt*7))
   vertical+=(clamp(rise,-1,1)*4.2-vertical)*(1-Math.exp(-dt*10))
   if(Math.abs(vertical)<.003)vertical=0
   alt=clamp(alt+vertical*dt,.38,19)
  }else{
   if(walked>.0002){
    const g=gait;gait+=walked*4
    if(Math.floor(g/PI)!==Math.floor(gait/PI)&&afloat<.2)beeAudio.step()
    moving=1
   }else moving=Math.max(0,moving-dt*5)
   alt=1.52+(G.still?0:moving*.022*sin(gait*2))
  }
  const surface=wilds.ground(X,Z)
  afloat+=(Number(!bee&&surface<.03)-afloat)*(1-Math.exp(-dt*5))
  above+=(surface-above)*(1-Math.exp(-dt*17))
  if(Math.abs(above-surface)<.001)above=surface
  eye=Math.max(surface+.31,above+alt)
  forageRun.data().best=Math.max(forageRun.data().best,Math.round(dist(wilds.home)))
 }
 function tail(a){
  return a.kind==='yard'?Math.max(5.25,1.3*a.count):a.kind==='animal'?3.7:a.kind==='patch'?1.9:a.kind==='home'?2.5:1.74
 }
 function readyHere(a){
  const d=dist(a)
  return d<tail(a)+.85&&(flying<0||alt<(a.kind==='yard'?4:2.9))
 }
 function cameraAt(x,z,angle,pitch,height){
  clear();cache=frameId='';X=x;Z=z;yaw=wantedYaw=angle;tilt=wantedPitch=pitch;alt=height;vertical=bank=afloat=0
  wilds.streamAround(X,Z)
  above=wilds.ground(X,Z);eye=above+alt
  radarTime=-2
 }
 function chooseGoal(){
  if(flying>=0){
   const h=G.hives[flying],pack=forageRun.cargo(flying)
   if(pack.loads.length)return home[flying]
   const patch=nearestSet(wilds.patches).find(p=>forageRun.canSample(h,p))
   if(patch)return patch
  }
  return nearestSet(wilds.yards).find(a=>!forageRun.data().yards[a.id])||nearestSet(wilds.yards)[0]
 }
 function reset(){
  cameraAt(0,innerWidth<innerHeight?6.55:4.7,0,.108,flying<0?1.52:1.68)
  goal=chooseGoal()
 }
 function travel(){
  if(dialog.open)closePop()
  onTrail=false
  if(flying>=0){
   const a=home[flying]
   cameraAt(a.x,a.z+1.85,0,.29,1.03)
   goal=forageRun.cargo(flying).loads.length?a:chooseGoal()
  }else reset()
  $('walk').animate([{opacity:.23},{opacity:1}],{duration:G.still?0:300})
  chime(396,.18);tip=0
  if(flying>=0&&forageRun.cargo(flying).loads.length)deliverPanel()
  else say('Back at the home apiary')
 }
 function cancelCourse(){autoWalk=cruise=false;target=null}
 function clear(){
  joy=look=null;keys.clear();cancelCourse();vx=vz=climb=vertical=speedNow=0
  if($('lever'))$('lever').style.transform=''
 }
 function navigate(point,go=true){
  clear();goal=point;tip=0;closePop()
  onTrail=goal.kind==='trail'
  if(go){
   if(readyHere(goal))return interact(goal)
   target=point;autoWalk=true
  }
 }
 function interact(a){
  clear();tip=0
  switch(a.kind){
   case 'hive':
    if(flying>=0){
     if(forageRun.cargo(flying).loads.length)return deliverPanel()
     return mapPanel('blooms')
    }
    return inspect(a.n)
   case 'home':
    if(flying>=0&&forageRun.cargo(flying).loads.length)return deliverPanel()
    return flying<0?exit():mapPanel('blooms')
   case 'yard':return neighbour(a)
   case 'animal':return spotAnimal(a)
   case 'patch':return source(a)
   case 'trail':
    flagPatch(a)
    return findTrail()
  }
 }
 function findTrail(){
  const a=nearestSet(trail).find(p=>!marks().includes(p.id))
  onTrail=!!a;goal=a||chooseGoal();radarTime=-3
 }
 function toggleTrail(){
  clear()
  if(onTrail){onTrail=false;goal=chooseGoal();return}
  if(marks().length===3)return say(trailWeek()<5?'Trail complete · New bloom on day '+(8+7*trailWeek()):'All patches mapped this week')
  findTrail();tip=0;say('Map three patches to earn a supply and boost forage.')
 }
 function approach(i){navigate(flying<0?home[i]:home[flying])}
 function activate(){
  if(autoWalk||cruise){clear();return}
  if(!goal)goal=chooseGoal()
  if(readyHere(goal))return interact(goal)
  navigate(goal)
 }


 let afloat=0
 let onTrail=false,options=[],mapTab='yards',lastHUD=0
 const material=p=>p.type==='n'?'Nectar':'Pollen'
 const place=()=>dist(wilds.home)<16?names[G.scene]:wilds.places[wilds.region(X,Z)]
 const textAt=(id,s)=>{const element=$(id);if(element.textContent!==s)element.textContent=s}
 function compass(board,expanded=false){
  const u=board.getContext('2d'),W=board.width,H=board.height,r=H*.5
  const span=expanded?clamp(Math.max(...options.map(a=>Math.max(Math.abs(a.z-Z),Math.abs(a.x-X)*H/W)))*2.35,46,228):96
  const hotspots=[]
  const zx=expanded?0:sy,zz=expanded?1:cy,scale=H/span
  u.clearRect(0,0,W,H)
  u.save();u.translate(W*.5,r)
  if(!expanded){u.beginPath();u.arc(0,0,r,0,tau);u.clip()}
  const step=expanded?4:6
  for(let a=-W/2;a<W/2;a+=step)for(let b=-r;b<r;b+=step){
   const x=X+(a*zz-b*zx)/scale,z=Z+(a*zx+b*zz)/scale,v=wilds.land(x,z)
   u.fillStyle=v<=0?'#77b4b9':v<.35?'#ede0ad':v>4.1?'#7a9267':v>2.3?'#a1ae76':'#c4c889'
   u.fillRect(a,b,step,step)
  }
  u.strokeStyle='#47381038';u.lineWidth=1
  for(let i=1;i<4;i++){
   u.beginPath();u.arc(0,0,i*r/3,0,tau);u.stroke()
  }
  const dot=(item,color,size,pin=false)=>{
   const dx=item.x-X,dz=item.z-Z
   const distPx=hypot(dx,dz)*scale
   if(!pin&&distPx>(expanded?W*.5:r-4))return
   let x=(dx*zz+dz*zx)*scale,y=(dz*zz-dx*zx)*scale
   const edge=expanded?Math.max(Math.abs(x)/(W*.5-16),Math.abs(y)/(r-16)):distPx/(r-14)
   if(edge>1){if(!pin)return;x/=edge;y/=edge}
   const numbered=expanded&&options.includes(item)
   if(numbered){
    const ox=x,oy=y
    for(let i=0;i<40&&(hypot(x,y)<37||hotspots.some(a=>hypot(x-a.x,y-a.y)<36));i++){
     x=clamp(ox+cos(i*2.4)*10*Math.sqrt(i+1),16-W*.5,W*.5-16)
     y=clamp(oy+sin(i*2.4)*10*Math.sqrt(i+1),16-r,r-16)
    }
    if(ox!==x||oy!==y){
     u.beginPath();u.moveTo(ox,oy);u.lineTo(x,y);u.lineWidth=2;u.strokeStyle='#773f28';u.stroke()
    }
    hotspots.push({item,x,y})
   }
   u.beginPath();u.arc(x,y,size,0,tau);u.fillStyle=color;u.fill()
   u.lineWidth=2;u.strokeStyle='#fff2cd';u.stroke()
   if(numbered){
    u.fillStyle='#fff8dd';u.font='bold 17px Jost';u.textAlign='center';u.fillText(options.indexOf(item)+1,x,y+6)
   }
  }
  if(!expanded){
   for(const q of wilds.patches)dot(q,'#ef9d32',4)
   for(const q of wilds.yards)dot(q,'#803730',7)
  }
  dot(homeBase(),'#c2401f',9,true)
  if(expanded){
   options.forEach(q=>dot(q,'#712e1b',16,true))
   board.onclick=e=>{
    const rect=board.getBoundingClientRect()
    const x=W*((e.clientX-rect.left)/rect.width-.5),y=H*((e.clientY-rect.top)/rect.height-.5)
    const selected=hotspots.sort((a,b)=>hypot(x-a.x,y-a.y)-hypot(x-b.x,y-b.y))[0]
    if(selected&&hypot(x-selected.x,y-selected.y)<30)navigate(selected.item)
   }
  }else if(goal)dot(goal,'#ffc52b',8,true)
  u.save();if(expanded)u.rotate(yaw)
  u.beginPath();u.moveTo(0,-16);u.lineTo(-10,11);u.lineTo(0,6);u.lineTo(10,11);u.closePath()
  u.fillStyle='#24382f';u.strokeStyle='#fff6cf';u.lineWidth=3;u.fill();u.stroke();u.restore()
  u.fillStyle='#3d3024';u.textAlign='center';u.font='bold 20px Jost'
  u.fillText('N',expanded?W/2-21:(r-15)*sy,expanded?24-r:-(r-15)*cy+7)
  u.restore()
 }
 function updateHud(ms,t){
  const bee=flying>=0,base=homeBase(),pack=bee?forageRun.cargo(flying):null
  if(!autoWalk&&!onTrail&&(!goal||dist(goal)>94&&goal!==base&&ms-lastHUD>72))goal=chooseGoal()
  if(ms-lastHUD>72||!lastHUD){
   if(!autoWalk&&!cruise&&!onTrail&&speedNow>.06){
    // A player steering freely should get the same prompts as a guided trip.
    const near=(a)=>readyHere(a)&&Math.abs(toward(a))<.88
    const local=bee&&pack.loads.length&&near(base)?base:
      wilds.patches.find(p=>near(p)&&(!bee||forageRun.canSample(G.hives[flying],p)))||
      wilds.yards.find(near)||wilds.animals.find(near)||(!bee&&home.find(near))
    if(local)goal=local
   }
   lastHUD=ms
   $('headingHome').style.transform='rotate('+toward(base)+'rad)'
   textAt('distanceHome','Home · '+rangeText(dist(base)))
   textAt('region',place())
   textAt('telemetry',bee?base.name+'  ·  '+alt.toFixed(1)+' m up'+(pack.loads.length?'  ·  '+pack.loads.map(material).join(' + '):''):comp(yaw)+'  ·  '+(afloat>.4?'Canoeing':speedNow>3?'Running':'On foot'))
   $('expGuide').hidden=!goal||cruise
   if(goal){
    const ready=readyHere(goal),to=(bee?'Fly':'Walk')+' to '
    const verb=autoWalk?'Stop':ready?({yard:'Visit',animal:'Observe',hive:bee?pack.loads.length?'Report to':'Find flowers':'Inspect',patch:bee?'Sample':'Examine',trail:'Map',home:'Enter'})[goal.kind]:to
    const label=autoWalk?'Stop · '+goal.name:verb+(ready?' ':'')+(ready&&bee&&goal.kind==='hive'&&!pack.loads.length?'':goal.name)
    textAt('routeName',label.trim())
    textAt('toGoal',ready&&!autoWalk?'›':rangeText(dist(goal)))
    $('wayArrow').style.transform='rotate('+toward(goal)+'rad)'
    $('wayArrow').hidden=ready||autoWalk
   }
   textAt('cruiseKey',cruise?'Stop':bee?'Cruise':'Auto walk')
   $('cruiseKey').classList.toggle('engaged',cruise)
   $('walkTip').hidden=ms>tip||autoWalk||cruise
  }
  if(ms-radarTime>180||radarTime<0){radarTime=ms;compass($('radar'))}
  if(goal&&!cruise&&goal.kind!=='hive'&&dist(goal)<70&&!readyHere(goal)){
   const p=project(goal.x,Math.max(0,wilds.land(goal.x,goal.z))+(goal.kind==='yard'?2.2:1.55),goal.z)
   if(p&&p[1]>h*.12&&p[1]<h*.79){
    const s=clamp(w/can._W,1,1.6)
    c.save();c.translate(p[0],p[1]+3*sin(t*3));c.scale(s,s)
    c.beginPath();c.moveTo(0,0);c.lineTo(-8,-10);c.lineTo(0,-20);c.lineTo(8,-10);c.closePath()
    c.lineWidth=2;c.strokeStyle='#532d1a';c.fillStyle='#ffcf54';c.fill();c.stroke();c.restore()
   }
  }
 }

 function tick(ms,t){
  if(!on||active>=0)return
  if(!can.clientWidth||!can.clientHeight)return
  if(!can._W||!field||can.clientWidth!==can._W||can.clientHeight!==can._H)size()
  const elapsed=clamp((ms-last)*.001,0,.32),steps=Math.max(1,Math.ceil(elapsed/.03))
  last=ms
  for(let i=0;i<steps;i++)movePlayer(elapsed/steps)
  const id=[X,Z,eye,yaw,tilt].map(v=>v.toFixed(5)).join()
  if(cache!==id){
   if(frameId&&frameId!==id){
    if(!previewing){previewing=true;quality(dynamic)}
    // Measure a group of moving frames, ignoring the first texture upload.
    if(ticks++>2){
     slow+=elapsed
     if(ticks===12){
      const ms=slow*1000/9,desired=ms>55?.56:ms>30?Math.min(dynamic,.69):ms<19?Math.min(1,dynamic+.1):dynamic
      if(dynamic!==desired){dynamic=desired;quality(dynamic)}
      ticks=0;slow=0
     }
    }
   }
   stable=ms;render(t);lastPaint=ms;cache=frameId=id
  }else if(previewing&&ms-stable>95){
   quality(1);previewing=false;render(t);lastPaint=ms;ticks=0;slow=0
  }
  if(!G.still&&!previewing&&ms-lastPaint>190&&objects.some(o=>o.animal)){render(t);lastPaint=ms}
  c.clearRect(0,0,w,h);flight(t)
  beeAudio.update(home.map(listener))
  if(flying>=0&&firstPerson)scent(t)
  if(flying>=0)forageRun.pilot(c,img('pilot'),t,w,h,bank,speedNow,vertical,firstPerson)
  updateHud(ms,t)
 }

 function launchPanel(){
  clear()
  panel('Fly as a forager','<p>Choose your colony. Scout flowers, then fly home and dance to share their location. Each colony can learn one nectar and one pollen route per day.</p>'+
   G.hives.map(h=>{
    const pack=forageRun.cargo(h.id),found=pack.loads.map(material)
    const active=Object.values(h.scouted||{}).filter(a=>a.until>=G.day)
    const line=found.length?'Ready to report · '+found.join(' + '):active.length?'Working '+active.map(a=>a.name+' to day '+a.until).join(' · '):h.bees.toLocaleString()+' bees · Scout a new route'
    return pickButton('exp-launch-'+h.id,title(h),h.bees?line:'Colony lost','hive'+h.id,!h.bees)
   }).join(''))
 }
 function specimen(p,caption){
  return '<div class="specimen"><img src="'+p.pic+'.webp" alt=""><div><b>'+p.name+'</b><small>'+caption+'</small></div></div>'
 }
 function source(p){
  visited=p
  let can=flying>=0&&forageRun.canSample(G.hives[flying],p)
  const info=material(p)+' · Up to '+Math.round(p.amount*1000)+' g each day'
  panel('In bloom',specimen(p,info)+(flying<0?'<p>Come back as a forager to give your colony the location.</p>'+btn('exp-track','Fly here as a bee','gold'):
   can?'<p>Carry this location back to '+home[flying].name+'. Recruited workers can visit for three days, depending on the weather and available comb.</p>'+btn('exp-sample','Sample '+material(p).toLowerCase(),'gold'):
   '<p>Your colony already has a '+material(p).toLowerCase()+' location for today.</p>')+btn('exp-blooms','Other flowers'))
 }
 function sample(){
  const h=G.hives[flying]
  if(!visited||!forageRun.sample(h,visited,home[flying]))return closePop()
  const p=visited
  goal=home[flying];chime(740,.25)
  const other=nearestSet(wilds.patches).find(a=>forageRun.canSample(h,a))
  collected=other
  panel('Location learned',specimen(p,material(p)+' · '+h.name)+'<p>Return to the landing board and dance for your sisters before the end of the day.</p>'+
   btn('exp-return','Fly home · '+rangeText(dist(goal)),'gold')+
   (other?btn('exp-next','Also find '+material(other).toLowerCase()+' · '+rangeText(dist(other))):'')+btn('walkHome','Fast travel home'))
 }
 function deliverPanel(){
  const h=G.hives[flying],bag=forageRun.cargo(flying)
  panel('Back at '+h.name,bag.loads.map(a=>specimen(a,material(a)+' · '+a.metres+' m · Bearing '+a.bearing+'°')).join('')+
   '<p>Waggle to share direction and distance. Your colony will send workers out on the next three daily flights.</p>'+btn('exp-report','Waggle dance','gold')+btn('exp-blooms','Keep scouting'))
 }
 function report(){
  const h=G.hives[flying],found=forageRun.report(h)
  if(!found.length)return closePop()
  chime(830,.4)
  goal=chooseGoal()
  const next=goal?.kind==='patch'
  panel('Dance complete','<div class="waggle"><img src="bee0.webp" alt=""></div><p><b>'+h.name+'</b> has learned the way to '+found.map(s=>s.name.toLowerCase()).join(' and ')+'. Use Next Day to see the effect in your colony. The routes are recorded in the journal.</p>'+
   btn('exp-overview','Back to the apiary','gold')+(next?btn('exp-return','Scout '+material(goal).toLowerCase()):btn('fly','Fly for another colony'))+btn('close','Explore'))
 }
 function neighbour(a){
  const d=forageRun.data(),fresh=!d.yards[a.id]
  if(fresh&&flying<0){
   d.yards[a.id]=a.name
   const count=Object.keys(d.yards).length,bonus=count===1||count%3===0
   if(bonus)G.supplies++
   note('Met '+a.keeper+' at '+a.name+(bonus?' · +1 supply.':'.'));save()
  }
  const count=Object.keys(d.yards).length
  const message=flying>=0?'Landmarks help you find your way home. Visit on foot to meet the keeper.':fresh?(count===1||count%3===0?a.keeper+' gave you a spare supply.':'Reach '+(3+count-count%3)+' apiaries for your next supply.'):'You have met '+a.keeper+' already. Try a new yard to earn supplies.'
  const nearest=nearestSet(wilds.patches)[0]
  collected=nearest
  panel(a.name,specimen({name:a.keeper+'’s apiary',pic:'lodge'},a.count+' colonies · '+rangeText(hypot(a.x,a.z))+' from home')+
   '<p>'+message+'</p><p><b>Local tip</b> · '+nearest.name+' are blooming '+rangeText(dist(nearest))+' '+comp(angleTo(nearest))+' of here.</p>'+
   btn('exp-next','Find '+nearest.name.toLowerCase(),'gold')+btn('exp-yards','Next apiary')+btn('close','Stay here'))
  if(flying<0)goal=chooseGoal()
 }
 function spotAnimal(a){
  const d=forageRun.data(),fresh=!d.animals[a.pic]
  if(fresh){
   d.animals[a.pic]=G.day
   const complete=Object.keys(d.animals).length===6
   if(complete)G.supplies+=2
   note(a.name+' spotted near '+place()+(complete?' · All six species · +2 supplies.':'.'));save()
  }
  const seen=Object.keys(d.animals).length
  panel('Wildlife journal',specimen(a,'First spotted on day '+d.animals[a.pic])+
   '<p>'+seen+' of 6 species seen. '+(seen<6?'Spot all six to earn two supplies. Look for goats in the high country and mallards on the lake.':'Collection complete · Two supplies earned.')+'</p>'+
   '<div class="sightings">'+Object.entries(wilds.wildlife).map(([k,n])=>'<img class="'+(d.animals[k]?'seen':'')+'" src="'+k+'.webp" alt="'+n+'" title="'+n+'">').join('')+'</div>'+
   btn('exp-animals','Look for more','gold')+btn('close','Keep exploring'))
  goal=chooseGoal()
 }
 function mapPanel(tab){
  clear();tip=0
  const d=forageRun.data(),bee=flying>=0
  mapTab=tab|| (bee?'blooms':'yards')
  const ago=bee?forageRun.cargo(flying):null,seen=new Set()
  const list=nearestSet(({blooms:wilds.patches,yards:wilds.yards,animals:wilds.animals})[mapTab])
  const scored=a=>a.kind==='patch'?bee&&!forageRun.canSample(G.hives[flying],a):a.kind==='animal'?!!d.animals[a.pic]:!!d.yards[a.id]
  if(mapTab!=='yards')list.sort((a,b)=>Number(scored(a))-Number(scored(b)))
  options=list.filter(a=>!seen.has(a.name)&&seen.add(a.name)).slice(0,6)
  panel('Field map','<div class="eyeline"><span>'+place()+'</span><span>'+rangeText(dist(homeBase()))+' from home</span></div><canvas aria-label="Local map facing north" width="720" height="284" id="chart"></canvas>'+
   '<div class="mapTabs">'+[['yards','Apiaries'],['blooms','Flowers'],['animals','Wildlife']].map(([k,s])=>btn('exp-'+k,s,k===mapTab?'gold':'soft')).join('')+'</div>'+
   (ago?.loads.length?btn('exp-deliver','Return with '+ago.loads.map(material).join(' + '),'gold'):'')+
   '<div class="expList">'+options.map((a,i)=>{
    const detail=a.kind==='yard'?a.keeper+' · '+a.count+' colonies'+(scored(a)?' · Visited':''):a.kind==='animal'?scored(a)?'Seen on day '+d.animals[a.pic]:'New sighting':material(a)+(scored(a)?' · Already scouted today':' · '+Math.round(a.amount*1000)+' g/day')
    return pickButton('exp-dest-'+i,(i+1)+'. '+a.name+' · '+rangeText(dist(a))+' '+comp(angleTo(a)),detail,a.pic||'lodge')
   }).join('')+'</div>'+
   (bee?'':btn('exp-trail',(onTrail?'Leave':'Weekly')+' forage trail · '+marks().length+' / 3'))+btn('walkHome','Fast travel home')+
   '<p>'+Object.keys(d.yards).length+(Object.keys(d.yards).length===1?' apiary':' apiaries')+' visited · '+Object.keys(d.animals).length+' / 6 animals · '+d.reports+' routes reported · Furthest from home '+rangeText(d.best)+'</p>')
  compass($('chart'),true)
 }
 // Nectar and pollen trails use distinct colours in first person.
 function scent(t){
  c.save()
  for(const a of wilds.patches){
   const d=dist(a)
   if(d>28||!forageRun.canSample(G.hives[flying],a))continue
   const colour=a.type==='p'?'#ffd851':'#76ffed'
   c.globalAlpha=clamp((28-d)/14,0,.96)
   for(let i=0;i<14;i++){
    const rise=(i*.613+t*.52)%1,angle=t*1.9+i*2.4
    const p=project(a.x+.45*cos(angle),wilds.ground(a.x,a.z)+.72+rise*1.08,a.z+.45*sin(angle))
    if(!p||p[1]<0||p[1]>h||p[0]<0||p[0]>w)continue
    c.save();c.fillStyle=colour;c.globalAlpha*=sin(PI*rise);c.shadowBlur=6;c.shadowColor=colour
    c.beginPath();c.arc(p[0],p[1],clamp(p[2]*.016,1.9,5.4),0,tau);c.fill();c.restore()
   }
  }
  c.restore()
 }
 function switchView(){
  firstPerson=!firstPerson
  textAt('switchView',firstPerson?'Chase view':'Bee eyes')
  say(firstPerson?'Turquoise · Nectar     Gold · Pollen':'Chase camera')
 }
 function action(a){
  if(a==='fly'){recall=null;launchPanel();return true}
  if(!a.startsWith('exp-'))return false
  const id=Number(a.slice(-1))
  switch(a.slice(4).split('-')[0]){
   case 'launch':closePop();enter(id);if(recall)navigate(recall);recall=null;break
   case 'track':recall=visited;launchPanel();break
   case 'walk':enter();break
   case 'guide':activate();break
   case 'cruise':{const start=!cruise;clear();cruise=start;tip=0;break}
   case 'view':switchView();break
   case 'map':mapPanel();break
   case 'yards':case 'blooms':case 'animals':mapPanel(a.slice(4));break
   case 'dest':navigate(options[id]);break
   case 'trail':closePop();toggleTrail();break
   case 'sample':sample();break
   case 'next':navigate(collected);break
   case 'return':navigate(goal);break
   case 'deliver':navigate(home[flying]);break
   case 'report':report();break
   case 'overview':closePop();exit();break
  }
  return true
 }

 function bind(){
  for(const k of [1,-1]){
   const b=$(k>0?'ascend':'descend')
   if(!b)continue
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);autoWalk=false;climb=k;tip=0}
   b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{if(climb===k)climb=0}
  }
  const stick=$('stick')
  function steer(e){
   if(e.pointerId!==joy?.id)return
   const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,r=b.width*.35,m=Math.max(r,hypot(x,y))
   joy.right=x/m;joy.fwd=-y/m
   $('lever').style.transform='translate('+x*r/m+'px,'+y*r/m+'px)'
  }
  stick.onpointerdown=e=>{cancelCourse();tip=0;stick.setPointerCapture(e.pointerId);joy={id:e.pointerId};steer(e)}
  stick.onpointermove=steer
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(e.pointerId===joy?.id){joy=null;$('lever').style.transform=''}}
  can.onpointerdown=e=>{
   if(look)return
   tip=0;can.setPointerCapture(e.pointerId)
   look={x:e.clientX,y:e.clientY,a:yaw,b:tilt,id:e.pointerId,moved:false}
  }
  can.onpointermove=e=>{
   if(e.pointerId!==look?.id)return
   const x=e.clientX-look.x,y=e.clientY-look.y
   if(hypot(x,y)<4&&!look.moved)return
   look.moved=true;autoWalk=false
   wantedYaw=look.a-x*2.45/Math.max(420,can.clientWidth);wantedPitch=look.b-y*1.44/can.clientHeight
  }
  can.onpointerup=e=>{
   if(e.pointerId!==look?.id)return
   const tap=!look.moved;look=null
   if(tap){
    const x=e.clientX*w/can.clientWidth,y=e.clientY*h/can.clientHeight
    const b=bounds.slice().sort((a,b)=>a.dist-b.dist).find(v=>Math.abs(v.x-x)<v.width&&v.top<y&&v.bottom>y)
    if(b)return b.owner?navigate(b.owner):approach(b.i)
    const a=taps.slice().reverse().find(v=>v.h>8&&Math.abs(v.x-x)<v.w*.48+7&&v.y-6<y&&v.y+v.h+6>y)
    if(a)navigate(a.item)
    else if(goal&&readyHere(goal)&&Math.abs(x-w/2)<w*.22&&Math.abs(y-h/2)<h*.24)interact(goal)
   }
  }
  can.onpointercancel=can.onlostpointercapture=e=>{if(e.pointerId===look?.id)look=null}

 }
 addEventListener('keydown',e=>{
  if(!on||active>=0||dialog.open||e.altKey||e.ctrlKey||e.metaKey)return
  if(['KeyW','KeyS','KeyA','KeyD','KeyR','KeyF','KeyC','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();tip=0
   if(!['KeyR','KeyF','KeyC','Space','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight'].includes(e.code))cancelCourse()
   else if(!e.shiftKey)autoWalk=false
   keys.add(e.code);return
  }
  if(e.repeat)return
  if(e.code==='Escape')return exit()
  if(e.code==='KeyE')return activate()
  if(e.code==='KeyH')return travel()
  if(e.code==='KeyM')return mapPanel()
  if(e.code==='KeyV'&&flying>=0)switchView()
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',clear)
 document.addEventListener('visibilitychange',()=>{clear();last=performance.now()})
 function soundIcon(){$('walkSound').innerHTML=round('audio',muted?'mute':'sound',muted?'Enable sound':'Mute sound')}
 function resume(){
  labels.forEach((m,i)=>{const warning=!!issue(G.hives[i]),dot=m.firstChild;dot.classList.toggle('warn',warning);dot.textContent=warning?'!':''})
  $('walk').hidden=false;$('walk').inert=false;$('yard').inert=true
  soundIcon();last=performance.now();cache=''
 }
 function pause(){clear();$('walk').hidden=true;$('walk').inert=true}
 function enter(id=-1){
  if(!soundChosen&&muted)toggleSound(false)
  if(dialog.open)closePop()
  const bee=id>=0
  on=true;last=performance.now();tip=last+6800;lastHUD=0;flying=id;firstPerson=false
  const view=$('walk')
  const pointer='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 21 22 12 17 3 22Z" fill="currentColor"/></svg>'
  view.setAttribute('aria-label',bee?'Fly as a forager':'Explore Honeyvale')
  view.innerHTML='<canvas id="walkCanvas" aria-label="Drag to turn and look around"></canvas>'+
   '<div class="skyHud"><button class="glass returnHome" data-act="walkHome" aria-label="Fast travel home" title="Fast travel home (H)"><i id="headingHome">'+pointer+'</i><span><b id="distanceHome"></b><small>Fast travel</small></span></button>'+
   '<div class="expLocation"><b id="region"></b><small id="telemetry"></small></div>'+
   '<div class="skyActions">'+btn(bee?'exp-walk':'fly',bee?'Walk':'Fly','glass switchMode')+round('photo','camera','Take a postcard')+'<span id="walkSound"></span>'+round('walkHelp','help','Exploring Honeyvale')+round('walkExit','close','Back to apiary overview')+'</div></div>'+
   '<div id="stick" aria-label="Drag to steer"><div id="lever"></div></div>'+
   '<button data-act="exp-map" class="glass radarBtn" title="Field map (M)" aria-label="Field map"><canvas width="200" height="200" id="radar"></canvas><b>Map</b></button>'+
   '<div class="routeBar"><div id="walkTip" class="glass"><span class="desktopKeys">WASD to move · Drag to look · '+(bee?'R / F up & down':'Tap a hive to approach')+'</span><span class="touchKeys">Move with the stick · Drag to look around</span></div>'+
   '<button id="expGuide" class="gold" data-act="exp-guide"><i id="wayArrow">'+pointer+'</i><span id="routeName"></span><b id="toGoal"></b></button>'+
   '<div class="travelKeys"><button id="cruiseKey" class="glass" data-act="exp-cruise"></button>'+(bee?'<button id="switchView" class="glass" data-act="exp-view">Bee eyes</button>':'<button class="glass" data-act="exp-trail">Forage trail</button>')+'</div></div>'+
   (bee?'<div class="altitude"><button id="ascend" class="glass" aria-label="Fly up" title="Fly up (R)">'+icon('down')+'</button><button id="descend" class="glass" aria-label="Fly down" title="Fly down (F)">'+icon('down')+'</button></div>':'')
  can=$('walkCanvas');c=can.getContext('2d')
  layer.id='walkBase';view.prepend(layer)
  dynamic=Math.min(1,1080/Math.max(innerWidth,innerHeight));previewing=false;frameId=''
  labels.length=0
  home.forEach((q,i)=>{
   q.name=G.hives[i].name
   const m=document.createElement('button');m.className='glass marker';m.onclick=()=>approach(i);m.hidden=true
   m.innerHTML='<span class="signal '+(issue(G.hives[i])?'warn">!':'">')+'</span>'+q.name
   view.appendChild(m);labels.push(m)
  })
  warm();img(scenes[G.scene])
  if(savedSeed!==G.seed||savedScene!==G.scene){
   savedSeed=G.seed;savedScene=G.scene
   wilds.initialize(G.seed,G.scene)
  }
  trail=wildTrail().map(p=>({...p,name:patchNames[p.id],kind:'trail'}));onTrail=false
  bind();resume()
  if(bee){
   const a=home[id];forageRun.data().sorties++
   cameraAt(a.x,a.z+.4,0,.104,1.75)
   goal=chooseGoal()
   if(goal===a)cameraAt(a.x,a.z+2.12,0,.26,1.25)
   else wantedYaw=yaw=angleTo(goal)
  }else reset()
  tick(last,0)
 }
 function exit(){pause();save();on=false;flying=-1;$('walk').innerHTML='';$('yard').inert=false;yard()}
 function help(){
  clear()
  panel('Exploring Honeyvale','<p>Drag the scenery to look around. You’ll take a canoe when a trail crosses water. Steer with the stick, or switch on Auto walk or Cruise to keep going. The landscape continues in every direction.</p>'+
   '<p>Tap the map to choose a destination. Gold marks your target, orange marks blooms and red marks apiaries. Tap Home for instant travel. Tap a hive to approach it and again to inspect.</p>'+
   '<p>Fly from one of your colonies. Hold the arrows to climb or dive. Switch to Bee eyes to see turquoise sparks for nectar and gold for pollen. Sample flowers near the ground and return home to perform a waggle dance. Unreported locations expire overnight.</p>'+
   '<p>On foot, finish the weekly forage trail for extra forage and a supply. Meet other keepers and spot all six animals to earn more.</p>'+
   '<p><b>Keyboard</b> · WASD to move, Shift for speed, arrows to turn, R and F to rise and descend, V to change flight view, E for the route action, M for the map, H for home and Esc to leave.</p>'+btn('close','Keep exploring','gold'))
 }
 function warm(){
  if(!plants.length)grow()
  assets.forEach(img)
 }
 return {warm,get on(){return on},get flying(){return flying},get pace(){return Math.min(1,speedNow/9)},action,enter,exit,pause,resume,tick,reset:travel,help,soundIcon}
})()

