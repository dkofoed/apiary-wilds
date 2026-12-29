const walkMode=(()=>{
 const {sin,cos,atan2,hypot,PI,max,min,abs}=Math,tau=PI*2
 function colonyStands(count){
  return cedarLayout.stands(count).map((q,n)=>({...q,n,id:'h'+n,kind:'hive'}))
 }
 let home=colonyStands(3),bridge=null,nearWeight=0,nearLast=0,stride=0
 let suspended=false,focus=-1,lastSave=0,profileStart=0
 const intervals=[]
 function keeper(){
  const p=G.keeper
  if(p?.seed===G.seed&&p.scene===G.scene&&[p.x,p.z,p.pitch,p.yaw].every(Number.isFinite)&&
   abs(p.x)<1e7&&abs(p.z)<1e7&&abs(p.yaw)<=PI+.01&&p.pitch>=-.81&&p.pitch<=1.3)return p
 }
 function remember(){
  if(!on||flying>=0||savedSeed!==G.seed||savedScene!==G.scene||!Number.isFinite(X))return
  const old=keeper()
  if(old&&old.x===X&&old.z===Z&&old.yaw===yaw&&old.pitch===tilt)return
  G.keeper={seed:G.seed,scene:G.scene,x:X,z:Z,yaw,pitch:tilt}
  save()
 }
 function restore(p){
  if(!p)return reset()
  cameraAt(p.x,p.z,p.yaw,p.pitch,1.46)
  if(hike.blocked(X,Z))return reset()
  goal=wilds.yards.find(readyHere)||chooseGoal()
 }
 let vergeGroups=[]
 const pics={},plants=[],objects=[],bounds=[],labels=[],keys=new Set()
 const layer=document.createElement('canvas'),lc=layer.getContext('2d'),floor=document.createElement('canvas'),fc=floor.getContext('2d',{willReadFrequently:true})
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
 // Local +Z faces the landing board, even for the rotated outer stands.
 function doorstep(a){
  return {x:a.x+.86*sin(a.a),z:a.z+.86*cos(a.a)}
 }
 function atEntrance(a){
  return a===home[flying]&&dist(doorstep(a))<.32&&alt<.71
 }
 function dock(a){
  const door=doorstep(a)
  cameraAt(door.x,door.z,-a.a,.46,.56)
 }
 const homeBase=()=>flying<0?wilds.home:home[flying]
 let lastPaint=0,savedSeed,savedScene
 const assets=['panorama','pilot','grass','oak','fir','cherry','lodge','rocks','shrub','wild0','wild1','wild2','bloom0','bloom1','bloom2','doe','fox','elk','goat','rabbit','duck']
 let view3d,estates=[],loadedTrees,usingTerrain=false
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
 async function groundTile(a){
  grass=await prepareMeadow(a)
  cache=''
 }
 function grow(){
  const r=rng(197)
  tufts=Array.from({length:5},(_,k)=>grassClump(k))
  const plant=(x,z,id,size)=>plants.push({x,z,id,size})
  // Drifts grow around the path, and along the water's edge.
  for(let i=0;i<153;i++){
   const a=r()*tau,d=1.72+r()*10,x=sin(a)*d,z=cos(a)*d,id=r()<.41?0:r()<.6?1:2
   for(let j=0;j<5;j++){
    let u=x+r()*.89,v=z+r()*.89
    if(home.some(q=>hypot(q.x-u,q.z-v)<.66)||(v>0&&Math.abs(u-cedarLayout.path(v))<.9))continue
    const flowers=j>1&&d>2.5&&r()<.68
    plant(u,v,flowers?id:3+Math.floor(r()*5),(.24+r()*.49)*(flowers?1:1.35)*(d<3?.65:1))
   }
  }
  for(let i=0;i<380;i++){
   const x=(r()-.5)*10,z=(r()-.5)*10
   if(z>1&&Math.abs(x-cedarLayout.path(z))<.62||home.some(q=>hypot(q.x-x,q.z-z)<.68))continue
   plant(x,z,3+i%5,.23+r()*.42)
  }
  for(let q of home)for(let j=0;j<40;j++){
   let a=r()*tau,d=.52+r()*.26
   if(cos(a)<.45)plant(q.x+sin(a)*d,q.z+cos(a)*d,3+j%5,.13+r()*.17)
  }
  vergeGroups=cedarLayout.plantGroups(plants)
 }
 let previewing=false,stable=0,dynamic=1,ticks=0,slow=0,frameId=''
 function quality(ratio){
  const mode=bridge?.quality
  if(mode===1)ratio=min(ratio,850/max(w,h))
  if(mode===2)ratio=1
  const a=max(1,Math.round(w*ratio)),b=max(1,Math.round(h*ratio))
  if(layer.width!==a||layer.height!==b){
   layer.width=a;layer.height=b;lc.setTransform(a/w,0,0,b/h,0,0)
  }
  const limit=previewing&&alt>13?.86:1
  const k=Math.min(1,920*ratio*limit/w,740*ratio*limit/h)
  const fw=Math.ceil(k*w),fh=Math.ceil(k*h)
  if(nearWeight===1&&field&&previewing)return
  if(floor.width!==fw||floor.height!==fh||!field){
   floor.width=fw;floor.height=fh;field=fc.createImageData(fw,fh)
  }
 }
 function size(){
  can._W=can.clientWidth;can._H=can.clientHeight
  const ratio=Math.min(devicePixelRatio||1,1.7,1620/Math.max(can._W,can._H))
  w=can.width=Math.round(can._W*ratio);h=can.height=Math.round(can._H*ratio)
  F=normalF=h*.5/Math.tan(cedarLayout.fov(w/h)*PI/360)
  view3d=structureView(lc,w,h,vertex)
  quality(1);cache='';frameId=''
 }
 function vertex(x,y,z){
  const dx=x-X,dz=z-Z,fwd=dx*sy-dz*cy,b=eye-y,d=fwd*ct+b*st
  return [w*.5*d+(dx*cy+dz*sy)*F,h*.5*d+(b*ct-fwd*st)*F,d]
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

 function sky(t,reuse){
  if(bridge?.sky&&tilt<1.28){
   bridge.sky(lc,{w,h,F,pitch:tilt,yaw})
  }else{
  const base=h*.5-F*Math.tan(min(tilt,1.27))+F*min(.41,alt*.00246),A=img('panorama'),coast=G.scene===1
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
  }
  {
   if(!reuse){
    const surface=alt>13||tilt>1.17?aerial:terrain
    usingTerrain=surface===terrain
    surface.paint(field,grass||[],X,Z,eye,sy,cy,st,ct,F,w,h)
    fc.putImageData(field,0,0)
   }
   lc.drawImage(floor,0,0,w,h)
   const conditions=weather(G.day)
   if(conditions.dry||conditions.season==='Autumn'){
    lc.fillStyle=conditions.dry?'#dca3501c':'#bf762516'
    lc.fillRect(0,0,w,h)
   }
   if(alt>13)aerial.distant(lc,X,Z,alt,project,img,shadeTile,w,h)
  }
 }
 function shadow(p,r,a){
  if(!p||p[1]<0||p[1]>h+80)return
  const u=r*p[2],v=u*clamp((alt+.5)/p[3],.09,.92)
  lc.globalAlpha=a;lc.drawImage(shadeTile,p[0]-u,p[1]-v,u*2,v*2);lc.globalAlpha=1
 }
 function sortInto(a,tag,t){
  const plant=tag===0,big=tag===1,animal=tag===2
  const r=a.size
  let x=a.x,z=a.z,dist2=(x-X)**2+(z-Z)**2
  const climbWeight=clamp((alt-9)/4,0,1)
  const limit=plant?18:big&&a.bed?31:animal?42:76+12*climbWeight
  if(dist2>limit*limit)return
  if(animal||a.bed||a.patch){
   if(nearWeight&&behindStand(a,X,Z,alt,home,bridge.height))return
   if(cedarLayout.hides(X,Z,alt,x,z,r*.45,.13))return
  }
  let phase=0,dir=a.flip,ground
  const dx=x-X,dz=z-Z,fw=dx*sy-dz*cy,side=dx*cy+dz*sy
  if(fw< -r&&alt<2||Math.abs(side)>Math.max(0,fw)*w/(2*F)+r+alt*st*1.25+1)return
  ground=wilds.ground(x,z)
  if(!animal&&ground<.04)return

  const p=project(x,ground,z)
  if(!p||p[0]<-p[2]*r*1.4||p[0]>w+p[2]*r*1.4)return
  if(animal){
   if(p[1]<-20||p[1]-p[2]*r*1.2>h||alt>40)return
   const height=max(14,p[2]*r),width=height*(a.pic==='fox'?2.5:1.1)
   objects.push({a,p,ground,base:p[1],width,height,animal:true})
   return
  }
  if(plant&&(p[3]<.25||p[1]>h+p[2]*r*1.3||p[1]<-3))return
  if(p[1]<-10)return
  const nearby=Math.sqrt(dist2)
  const band=limit*.33+(14-limit*.33)*climbWeight
  const fade=clamp((limit-nearby)/band,0,1)
  if(big&&r>=3&&alt>r*.78){
   const top=clamp(((eye-ground)/max(1,nearby)-.46)*1.33,0,1)*clamp((alt/r-.78)/.22,0,1)
   if(top>0){
    const cap=project(x,ground+r*.64,z)
    if(cap){
     const span=cap[2]*r*(a.pic==='fir'?.78:1.04)
     shadow(project(x+r*.28,ground,z+r*.14),r*.81,.88*fade*top)
     objects.push({a,crown:true,p:cap,tex:aerial.crown(a.pic),base:cap[1]+span*.49,height:span,width:span,alpha:top*fade,dir:false})
    }
    if(top>.99)return
    phase=top
   }
  }
  const pic=a.pic||((a.id>2)?'tuft'+(a.id-3):'wild'+a.id)
  const tex=a.texture||(pic==='shrub'&&bridge?.shrub?.())||(pic.startsWith('tuft')?tufts[+pic[4]]:img(pic))
  if(!tex?.width)return
  const high=animal||big||a.texture?r:pic.startsWith('tuft')&&a.id!=null?r*.38:r*.91
  let base=p[1],height=high*p[2],width=a.width?a.width*p[2]:height*(tex.width/tex.height)
  if(big||animal){
   const head=project(x,ground+high,z)
   if(head)height=clamp(base-head[1],height*.43,height*1.3)
   if(big&&alt>high)width*=1-st*.14
  }
  if(base-height>h+4||height<2.8||p[0]+width*.54<0||p[0]-width*.54>w)return
  const detail=plant?clamp((height-2.8)/4.2,0,1):1
  const far=fade*(1-phase)
  // Close foliage is much wider than the physical trunk. Thin out
  // branches near the lens without changing the collision radius.
  const clearance=big&&high>3&&alt<3?clamp((nearby-.55)/min(2.6,high*.26),0,1):1
  const alpha=detail*clearance*far*(big&&high>2?1:clamp((nearby+max(0,alt-2)-.17)/.41,0,1))
  if(alpha<.03)return
  // Anchor the visible stem, trunk or stone, accounting for transparent
  // margins and the soft fade along the bottom of the wildflower artwork.
  const inset=pic.startsWith('tuft')||pic.startsWith('wild')?.09:
   pic==='rocks'?.05:pic==='oak'?.045:pic.startsWith('bloom')?.045:.029
  base+=height*inset
  objects.push({a,p,tex:height<(previewing?211:121)&&tex.thumb?tex.thumb:tex,base,height,width,alpha,dir,plant})
 }
 // Camera-space clipping and tap bounds come from the entire volume,
 // independently of whether the feet, centre or name tag are on screen.
 function structure(q,cabin,fade){
  const dist=hypot(q.x-X,q.z-Z)
  const ground=wilds.land(q.x,q.z)
  const truck=q.kind==='truck'
  const shed=q.kind==='shed'
  const dim=truck?{width:3.45,height:q.height}:shed?{width:3.7,height:q.height}:cabin?{width:1,height:4.8}:{...hardware.dimensions(q)}
  const hx=truck?1.24:cabin?2.37:.35*dim.width,hz=truck?2.37:cabin?2.46:.425*dim.width
  if(bridge?.height&&!q.owner&&!cabin&&!shed&&!truck)dim.height=bridge.height(q.n)
  const rect=view3d.extent(q,ground,hx,hz,dim.height)
  if(!rect)return
  const depth=vertex(q.x,ground,q.z)[2],d=max(.07,depth-st*dim.height*.5)
  const p=project(q.x,ground,q.z)
  const radius=hypot(hx,hz)
  const front=depth-radius*ct-max(0,st)*dim.height
  objects.push({q,cabin,rect,dist,ground,fade,front,foot:p,radius,span:dim.width,p:[0,0,F/d,d]})
 }
 function visibleAt({row},x,y){
  return !row||y<=(row.line[clamp(Math.floor(x*row.W/w),0,row.W-1)]+1)*h/row.H
 }
 function drawStructure(o){
  const {q,cabin,rect,ground,fade,dist,foot,radius,span}=o
  const row=nearWeight<1&&usingTerrain?terrain.cover(rect.left,rect.right,rect.top,rect.bottom,o.front,w,h):null
  if(row===false)return
  lc.save()
  // Keep the contact patch, geometry and hit tests behind the same ridge.
  const reach=cabin?4.3:.78*span
  if(row){
   const pad=foot?reach*foot[2]:0
   terrain.clip(lc,row,rect.left-pad,rect.right+pad,w,h)
  }
  if(foot&&foot[3]>radius*.65&&dist<63)shadow(foot,reach,.9*fade)
  if(q.kind!=='truck'&&dist<30&&eye>ground&&fade===1)baseShadow(view3d,q,ground,cabin?2.12:.28*span,cabin?2:.36*span)
  lc.globalAlpha=fade
  const x=(rect.left+rect.right)*.5,width=rect.right-rect.left
  if(q.kind==='truck'){
   // The native clearing is already painted. Keep nearer stands in front.
   if(nearWeight&&dist>3){
    for(const a of [...home,cedarLayout.shed]){
     const shed=a.kind==='shed'
     if(hypot(a.x-X,a.z-Z)>=dist-.75)continue
     const d=shed?1.22:.28
     const b=view3d.extent(a,1.62,d,shed?1:.36,shed?a.height:bridge.height(a.n))
     if(!b||b.right<rect.left||b.left>rect.right)continue
     lc.beginPath();lc.rect(0,0,w,h);lc.rect(b.left,b.top,b.right-b.left,b.bottom-b.top);lc.clip('evenodd')
    }
   }
   drawPickup(view3d,q,ground,X,Z,eye,dist<14)
   taps.push({row,x,y:rect.top,w:width,h:rect.bottom-rect.top,item:q})
  }else if(q.kind==='shed'){
   if(bridge?.stand)bridge.stand(lc,q.id,{w,h,x:X,z:Z,eye:eye-ground,project:(x,y,z)=>project(x,ground+y,z)})
   else drawCabin(view3d,q,ground,X,Z,eye,img('lodge'))
   taps.push({row,x,y:rect.top,w:width,h:rect.bottom-rect.top,item:q})
  }else if(cabin){
   drawCabin(view3d,q,ground,X,Z,eye,img('lodge'))
   taps.push({row,x,y:rect.top,w:width,h:rect.bottom-rect.top,item:q.yard})
  }else{
   const compact=o.p[2]<34
   if(bridge?.stand&&!q.owner&&!compact){
    bridge.stand(lc,q.n,{w,h,x:X,z:Z,eye:eye-ground,project:(x,y,z)=>project(x,ground+y,z)})
   }else{
    const material=compact?hardware.simple(q):q.owner?hardware.materials(q):work.exterior(q.n)
    walkHive(view3d,q,q.n,ground,X,Z,material,eye-ground,compact)
   }
   bounds.push({row,i:q.n,dist,x,width:width*.5,top:rect.top,bottom:rect.bottom,owner:q.owner})
  }
  lc.restore()
 }
 function structures(){
  if(loadedTrees!==wilds.trees){loadedTrees=wilds.trees;estates=wilds.buildings(X,Z)}
  const far=76+168*clamp((alt-13)/15,0,1)
  const visibility=q=>clamp((far-hypot(q.x-X,q.z-Z))/min(48,far*.19),0,1)
  for(const site of estates){
   const fade=visibility(site.cabin.yard)
   if(!fade)continue
   // Reject distant groups before projecting their individual footprints.
   const a=site.cabin.yard,dx=a.x-X,dz=a.z-Z
   const depth=(dx*sy-dz*cy)*ct+(eye-wilds.land(a.x,a.z))*st
   if(depth< -10||abs(dx*cy+dz*sy)>(depth+10)*w/(2*F)+9)continue
   structure(site.cabin,true,fade)
   for(const q of site.hives)structure(q,false,fade)
  }
  const vehicle=visibility(wilds.pickup)
  if(vehicle)structure(wilds.pickup,false,vehicle)
  const shedFade=visibility(cedarLayout.shed)
  if(shedFade)structure(cedarLayout.shed,false,shedFade)
  const fade=visibility(wilds.home)
  if(fade)for(const q of home)structure(q,false,fade)
 }
 function markers(){
  const selected=new Set()
  focus=-1
  const used=[]
  if(flying>=0||watch||dist(wilds.home)>12){
   for(const m of labels)if(!m.hidden)m.hidden=true
   return
  }
  let best=Infinity
  for(const a of nearestSet(home)){
   const d=dist(a),p=project(a.x,wilds.ground(a.x,a.z)+(bridge?.height(a.n)??1.28)+.08,a.z)
   if(!p||d>10.4||cedarLayout.hides(X,Z,alt,a.x,a.z,1))continue
   const ww=can._W,hh=can._H,x=p[0]*ww/w,y=p[1]*hh/h-10
   if(x< -70||x>ww+70)continue
   const score=abs(x-ww*.5)+d*5
   if(score<best&&x>0&&x<ww&&y<hh){best=score;focus=a.n}
   const gap=ww<730?86:125
   if(x<gap*.5||x>ww-gap*.5||y<(hh<510?90:125)||y>hh-78||used.some(v=>abs(x-v.x)<gap&&abs(y-v.y)<54))continue
   used.push({x,y})
   const el=labels[a.n];selected.add(el)
   el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';el.hidden=false
   const metres=d.toFixed(1)+' m'
   if(el.lastChild.textContent!==metres)el.lastChild.textContent=metres
  }
  for(const m of labels)if(!selected.has(m)&&!m.hidden)m.hidden=true
 }
 function localPlants(t){
  // A clump near the outer edge can still be in view 30 m from home.
  // Cull its 4 m cell against the 18 m fade radius plus the half diagonal.
  for(const group of bridge?.vergeGroups??vergeGroups){
   if((group.x-X)**2+(group.z-Z)**2>21*21)continue
   for(const a of group.items)sortInto(a,0,t)
  }
 }
 function render(t,idle=false){
  const direct=nearWeight===1&&!!bridge?.direct
  bridge?.direct?.(direct)
  if(direct)lc.clearRect(0,0,w,h)
  if(nearWeight<1)sky(t,idle)
  objects.length=0;bounds.length=0;taps=[]

  if(nearWeight<1){
   if(alt<30)localPlants(t)
   if(alt<30)for(const tile of wilds.near){
    if((tile.i*16+8-X)**2+(tile.j*16+8-Z)**2>870)continue
    for(const group of wilds.detailGroups(tile)){
     const dx=group.x-X,dz=group.z-Z
     // Every point is within sqrt(8) metres of the group centre.
     if(dx*dx+dz*dz>21*21)continue
     const forward=dx*sy-dz*cy
     if(forward< -4&&alt<2)continue
     if(abs(dx*cy+dz*sy)>max(0,forward+3)*w/(2*F)+5.2+alt*st*1.25)continue
     for(const a of group.items){
      if(bridge&&abs(a.x)<13.5&&a.z> -10&&a.z<16)continue
      sortInto(a,0,t)
     }
    }
   }
   for(const a of wilds.trees)if(!a.yard&&!a.bed)sortInto(a,1,t)
   for(const a of wilds.fringe)sortInto(a,1,t)
   structures()
  }
  // Draw the interactive flowers and fauna once, over the shared clearing.
  if(nearWeight){
   if(objects.length){paintObjects(t);objects.length=0}
   const now=performance.now()
   bridge.drawNear(direct?null:lc,{x:X,z:Z,eye:max(.3,eye-1.62),yaw,pitch:tilt,sy,cy,sp:st,cp:ct,F},w,h,nearWeight,
    nearLast?min(.12,(now-nearLast)*.001):0)
   nearLast=now
  }
  if(nearWeight===1&&dist(wilds.pickup)<65)structure(wilds.pickup,false,1)
  for(const a of trail)sortInto(a,0,t)
  for(const a of wilds.trees)if(a.bed)sortInto(a,1,t)
  for(const a of wilds.animals)sortInto(a,2,t)
  paintObjects(t)
  finishLandscape();if(!idle)markers()
 }
 function paintObjects(t){
  objects.sort((a,b)=>b.p[3]-a.p[3])
  for(const o of objects){
   if(o.q){drawStructure(o);continue}
   const {a,p,height,width,base,animal}=o
   let row
   if(nearWeight<1&&usingTerrain&&!o.crown){
    // Test the near edge of the footprint. A goat can extend well beyond
    // its tap box, especially when its head is down.
    const half=animal?max(width,height):width*.5
    const front=p[3]-ct*(animal?a.size*.48:min(.32,width/p[2]*.16))
    row=terrain.cover(p[0]-half,p[0]+half,base-height*(animal?1.45:1),base+(animal?height*.35:0),front,w,h)
    if(row===false)continue
    if(row){
     lc.save()
     terrain.clip(lc,row,p[0]-half,p[0]+half,w,h)
    }
   }
   paintObject(o,t,row)
   if(row)lc.restore()
  }
 }
 function paintObject(o,t,row){
  const {a,p,tex,height,width,base,dir,alpha,animal}=o
  const x=p[0],y=base-height
  // Keep contact shadows in the same depth order and clip as their owner.
  if(animal){
   shadow(p,a.size*.66,.67)
   if(a.pic==='duck')for(let j=0;j<3;j++){
    const wave=(t*.48+j*.333)%1
    lc.beginPath();lc.ellipse(x,p[1],p[2]*(.18+wave*.6),p[2]*(.18+wave*.6)*clamp((eye-o.ground)/p[3],.06,.96),0,0,tau)
    lc.lineWidth=max(1,p[2]*.008);lc.strokeStyle='rgba(238,255,250,'+(.7*(1-wave))+')';lc.stroke()
   }
   fauna.draw(lc,a,p,project,o.ground,layer.width/w)
  }else{
   if(!o.crown&&(!o.plant||height>35))shadow(p,min(4,a.size*.58,width/p[2]*.67),(o.plant?.51:.74)*alpha)
   if(alpha<1)lc.globalAlpha=alpha
   if(dir){
    lc.save();lc.translate(x,0);lc.scale(-1,1)
    lc.drawImage(tex,-width*.5,y,width,height);lc.restore()
   }else lc.drawImage(tex,x-width*.5,y,width,height)
   if(alpha<1)lc.globalAlpha=1
  }
  if(animal||a.bed||a.yard)taps.push({x,y,w:width,h:height,item:a.bed||a.yard||a,row})
 }
 function finishLandscape(){
  const g=lc.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#0d251e2e');g.addColorStop(.22,'#12271200');g.addColorStop(.72,'#14251600');g.addColorStop(1,'#11221162')
  lc.fillStyle=g;lc.fillRect(0,0,w,h)
  if(bridge?.sky){
   // Ease the distant 2D terrain into the same light as the near 3D pass.
   if(!bridge.filter&&nearWeight<1){
    const wash=weather(G.day).icon==='rain'?'#53789261':[null,null,'#ee8b3938','#0b1d49a1'][bridge.light]
    if(wash){lc.globalAlpha=1-nearWeight;lc.fillStyle=wash;lc.fillRect(0,0,w,h);lc.globalAlpha=1}
   }
   return
  }
  if(weather(G.day).icon==='rain'){lc.fillStyle='#24395140';lc.fillRect(0,0,w,h)}
  const sun=Math.abs(delta(yaw+.79))
  if(tilt<.74&&sun<1.1&&G.light!=='dusk'&&weather(G.day).icon==='sun'){
   const x=w*.5-F*(yaw+.79),y=h*.5-F*(.46+Math.tan(tilt))
   const light=lc.createRadialGradient(x,y,0,x,y,F*.83)
   light.addColorStop(0,'#fff6c996');light.addColorStop(.42,'#f8b75526');light.addColorStop(1,'#ffcf7400')
   lc.fillStyle=light;lc.fillRect(0,0,w,h)
  }
 }

 function flight(t){

  const wet=weather(G.day).icon==='rain'
  if(alt<19)for(const q of home.concat(wilds.plots)){
   if(nearWeight&&!q.owner)continue
   if(dist(q)>13||cedarLayout.hides(X,Z,alt,q.x,q.z,.58))continue
   const i=q.n,count=q.owner?9:Math.ceil(traffic(G.hives[i])*36)
   const base=wilds.ground(q.x,q.z)
   for(let j=0;j<count;j++){
    const k=i*63+j,u=(t*(.12+.038*sin(k))+.616*k)%1,r=sin(u*PI),a=k*77
    let x=q.x+.29*sin(q.a)+.093*sin(a)+r*(1.43*cos(a)+.12*cos(7*t+k))
    let z=q.z+.37*cos(q.a)+r*(.68+sin(a)*1.42+.09*sin(5*t+k))
    let y=.167+r*(.84+.57*sin(k*44)+.085*cos(t*6+k))
    if(hypot(x-q.x,z-q.z)<.37&&y<1.14+.221*((q.boxes||boxCount(G.hives[i]))-3))continue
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
  if((bridge?bridge.light===3:G.light==='dusk')&&!wet){
   c.save();c.shadowColor='#fff071';c.shadowBlur=9
   for(let i=0;i<85;i++){
    const p=project(X+7*sin(i*1.3)+sin(t+i)*.21,eye+.67*cos(i*3.36+t*.55),Z+6*cos(i*7.2)+cos(i+t)*.18)
    if(!p||p[3]<.5||p[0]<0||p[0]>w)continue
    c.fillStyle='#ffed84';c.globalAlpha=.51+.48*sin(t*1.7+i)
    c.beginPath();c.arc(p[0],p[1],clamp(p[2]*.008,1,4),0,tau);c.fill()
   }
   c.restore()
  }
  if(wet){
   const wind=forageRun.wind(),drift=(wind.x*cy+wind.z*sy)*54
   c.fillStyle='#f4fbff75'
   for(let i=0;i<164;i++)c.fillRect(((i*718+t*drift)%w+w)%w,(i*86+t*712)%h,1,13)
  }
 }

 const ceiling=150
 let route=[],stall=0,repaths=0,soar=null,lookDown=false,priorPitch=0,watch=null,lensPower=1,notice='',noticeUntil=0,normalF=1
 function setElevation(m){autoWalk=false;soar=clamp(m,.48,ceiling);tip=0}
 function toggleDown(){
  if(lookDown){lookDown=false;wantedPitch=min(.16,priorPitch)}
  else{priorPitch=wantedPitch;lookDown=true;wantedPitch=PI/2}
 }
 function planWalk(){
  const segment=dist(target)>57
  const point=segment?{x:X+sin(angleTo(target))*48,z:Z-cos(angleTo(target))*48}:target
  if(segment){
   for(let j=0;j<68&&hike.blocked(point.x,point.z,.52);j++){
    const k=angleTo(target)+.043*j*(j%2?1:-1)
    point.x=X+sin(k)*46;point.z=Z-cos(k)*46
   }
  }
  // Meet the door from the front even when routing from behind the shed.
  if(!segment&&target.kind==='truck'){
   route=hike.plan({x:X,z:Z},target.door,.39)||[]
  }else if(!segment&&target.kind==='shed'){
   const porch={x:target.x+3.28*sin(target.a),z:target.z+3.28*cos(target.a)}
   route=hike.plan({x:X,z:Z},porch,.35)||[]
  }else route=hike.plan({x:X,z:Z},point,segment?.6:tail(target))||[]
  stall=0
  if(!route.length&&!readyHere(target)){
   cancelCourse();say('No dry route here. Try another approach or fly.')
   return false
  }
  radarTime=-1
  return true
 }
 function scan(a){
  clear();watch=a;goal=a;tip=0;cache=''
  $('watchBar').hidden=false;$('walk').classList.add('watching')
 }
 function leaveWatch(){
  if(!watch)return
  watch=null;cache=''
  if($('watchBar'))$('watchBar').hidden=true
  $('walk').classList.remove('watching')
 }
 function movePlayer(dt){
  const key=n=>keys.has(n)?1:0,bee=flying>=0
  let right=key('KeyD')-key('KeyA')+(joy?.right||0),forward=key('KeyW')-key('KeyS')+(bee?key('ArrowUp')-key('ArrowDown'):0)+(joy?.fwd||0)
  if(!bee)wantedPitch+=(key('ArrowDown')-key('ArrowUp'))*dt*1.18
  let rise=climb+key('Space')+key('KeyR')-key('KeyF')-key('KeyC')
  const turn=key('ArrowRight')-key('ArrowLeft'),boost=key('ShiftLeft')||key('ShiftRight')
  wantedYaw+=turn*dt*(bee?1.93:1.65)
  if(!bee)wantedPitch+=(key('KeyF')-key('KeyR'))*dt
  if(cruise){
   forward=1
   if(!bee)for(let d=.58;d<2.3;d+=.3){
    const q=hike.blocked(X+sy*d,Z-cy*d,.39)
    if(!q||q.label==='Shoreline')continue
    right=((q.x-X)*cy+(q.z-Z)*sy>0?-1:1)*1.36;break
   }
  }
  const fast=boost||joy?.sprint
  let topSpeed=bee?(fast?12:autoWalk?8.6:6.9)+min(22,alt*.17):(fast?3.9:autoWalk?3.8:cruise?2.65:2.18)
  if(bee&&(right||forward||autoWalk)){
   const breeze=forageRun.wind(),loads=forageRun.cargo(flying).loads.length
   const direction=autoWalk&&target?angleTo(target):yaw+atan2(right,forward)
   const along=sin(direction)*breeze.x-cos(direction)*breeze.z
   topSpeed=topSpeed*(1-.075*loads)+along
  }
  if(watch){
   wantedYaw=yaw+toward(watch)
   wantedPitch=atan2(eye-wilds.ground(watch.x,watch.z)-watch.size*.52,max(.2,dist(watch)))
   forward=right=rise=0
  }
  const zoom=watch?clamp(dist(watch)*.43/watch.size,1.1,6.8):1
  lensPower+=(zoom-lensPower)*(1-Math.exp(-dt*7))
  if(abs(zoom-lensPower)<.0008)lensPower=zoom
  F=normalF*lensPower
  if(autoWalk&&target){
   const d=dist(target),v=tail(target)
   if(bee){
    if(target.kind==='hive'){
     // Clear the neighbouring lids before descending into the front lane.
     const door=doorstep(target),gap=dist(door),turnBy=toward(door)
     soar=.56+clamp((gap-.12)*3,0,12)
     wantedYaw=gap>.43?yaw+turnBy:-target.a
     wantedPitch=gap>.43?.44:clamp(atan2(alt-.34,.46),.42,1.05)
     const approach=clamp(gap*3/topSpeed,0,1)
     forward=cos(turnBy)*approach;right=sin(turnBy)*approach
     if(atEntrance(target)&&gap<.06&&alt<.59){
      wantedPitch=.46;vertical=0
      cancelCourse();forward=right=vx=vz=0
     }
    }else{
     const targetAlt=target.kind==='animal'?1.85:target.kind==='yard'?2.4:1.27
     soar=targetAlt+clamp((d-4)*.63,0,11.5)
     const turnBy=toward(target)
     wantedYaw=yaw+turnBy
     wantedPitch=clamp(atan2(eye-wilds.land(target.x,target.z)-.68,max(1,d)),.07,1.47)
     if(d<v+.22&&abs(turnBy)<.095&&alt<2.68){
      cancelCourse();forward=0;vx=vz=0
     }else forward=max(0,cos(turnBy)*1.7-.7)*clamp((d-v)*2.7/topSpeed,0,1)
    }
   }else{
    if(route.length&&dist(route[0])<(route.length===1?.14:.27))route.shift()
    if(!route.length&&!readyHere(target)&&!planWalk())return
    const next=route[0]||target,turnBy=toward(next),closing=route.length===0
    wantedYaw=yaw+turnBy
    const head=target.kind==='animal'?target.size*.55:target.kind==='hive'?.63:target.kind==='shed'?1.35:target.kind==='truck'?1.05:.88
    const pitch=atan2(eye-wilds.land(target.x,target.z)-head,max(.1,d))
    wantedPitch=clamp(target.kind!=='ground'&&d<v+2.5?pitch:.113,-.23,.76)
    if(closing&&abs(turnBy)<.095){
     const waypoint=target.kind==='ground'
     cancelCourse();vx=vz=0;forward=0
     if(waypoint)goal=chooseGoal()
    }else{
     const rate=closing?0:clamp(dist(next)*3.6/topSpeed,0,1)*clamp(1.4-abs(turnBy)*.57,.11,1)
     forward=cos(turnBy)*rate;right=sin(turnBy)*rate
    }
   }
  }
  if(bee&&!autoWalk&&!watch){
   if(rise!==0)soar=null
   if(!lookDown&&!look&&rise>0&&alt>2.7)wantedPitch=max(wantedPitch,min(1.01,.09+alt*.018))
   if(!lookDown&&!look&&(rise<0||soar!==null&&soar<alt-1)&&alt<12)wantedPitch=min(wantedPitch,.16+alt*.089)
  }
  wantedPitch=clamp(wantedPitch,bee?-.67:-.81,bee?PI/2:1.3)
  const turnVel=delta(wantedYaw-yaw)
  yaw=delta(yaw+turnVel*(1-Math.exp(-dt*(watch?8:autoWalk?6.8:26))))
  if(abs(turnVel)<.00015)yaw=delta(wantedYaw)
  tilt+=(wantedPitch-tilt)*(1-Math.exp(-dt*(look?24:bee?6:10)))
  if(abs(wantedPitch-tilt)<.00014)tilt=wantedPitch
  cy=cos(yaw);sy=sin(yaw);ct=cos(tilt);st=sin(tilt)
  const mag=hypot(right,forward),factor=topSpeed/max(1,mag)
  const lag=1-Math.exp(-dt*(autoWalk&&!bee?24:bee?8:mag?11:17))
  vx+=(factor*(right*cy+forward*sy)-vx)*lag;vz+=(factor*(right*sy-forward*cy)-vz)*lag
  if(bee){
   bank+=(clamp(turnVel*2.2+right*.57,-1,1)-bank)*(1-Math.exp(-dt*7))
   const up=soar!==null?clamp((soar-alt)*2.34,-28,25):clamp(rise,-1,1)*min(25,4.8+alt*.61)
   vertical+=(up-vertical)*(1-Math.exp(-dt*12))
   if(abs(vertical)<.004)vertical=0
   const next=clamp(alt+vertical*dt,.42,ceiling)
   const low=hike.blocked(X,Z,.065,next)
   alt=low?max(next,low.h+.12):next
   if(soar!==null&&!autoWalk&&abs(alt-soar)<.03&&!low){alt=soar;vertical=0;soar=null}
   if(alt===ceiling||alt===.42)vertical=0
  }
  speedNow=hypot(vx,vz)
  if(speedNow<.009)vx=vz=speedNow=0
  let mul=1
  if(!bee&&speedNow){
   const dx=.58*vx/speedNow,dz=.58*vz/speedNow
   const grade=(wilds.ground(X+dx,Z+dz)-wilds.ground(X,Z))/.58
   mul=clamp(1-max(0,grade)*.83-max(0,-grade-.23)*.44,.52,1)
  }
  const step=hike.move(X,Z,vx*dt*mul,vz*dt*mul,bee?.065:.29,bee?alt:0)
  const walked=hypot(step.x-X,step.z-Z)
  if(step.hit&&speedNow>.25&&walked<speedNow*dt*.65){
   if(bee&&autoWalk){soar=13;alt=min(ceiling,alt+7*dt)}
   else if(!autoWalk){
    notice=step.hit==='Shoreline'?'Water ahead · Follow the shore':bee?'Climb to clear the '+step.hit.toLowerCase():step.hit+' ahead · Steer around'
    noticeUntil=performance.now()+1290;tip=0
    if(cruise){cruise=false;vx=vz=0}
   }
  }
  if(!bee&&autoWalk&&route.length){
   if(walked<.003&&speedNow>.31)stall+=dt
   else stall=0
   if(stall>.54){
    if(++repaths>2){clear();say('Trail blocked · Try a different approach')}
    else planWalk()
   }
  }
  X=step.x;Z=step.z
  if(wilds.streamAround(X,Z)){
   hike.refresh(home);ecology.sync();cache='';radarTime=-2
   if(autoWalk&&!bee&&target&&route.length&&dist(route[0])>12)planWalk()
  }
  if(!bee){
   stride+=walked
   if(walked>.0002){
    const g=gait;gait+=walked*(speedNow>3?3.28:4.35)
    if(Math.floor(g/PI)!==Math.floor(gait/PI))beeAudio.step(wilds.path(X,Z)<1,speedNow)
    moving+=min(1,dt*8)*(1-moving)
   }else moving=max(0,moving-dt*6)
   alt=1.46+(G.still?0:.016*sin(stride*8.6)*min(1,speedNow*.56))
  }
  const surface=wilds.ground(X,Z)
  above+=(surface-above)*(1-Math.exp(-dt*(bee?4.5:12)))
  if(abs(above-surface)<.001)above=surface
  eye=max(surface+.28,above+alt)
  if(!G.still)ecology.update(dt,X,Z,alt,speedNow,bee)
  forageRun.data().best=max(forageRun.data().best,Math.round(dist(wilds.home)))
 }
 function tail(a){
  return a.kind==='truck'?4.7:a.kind==='shed'?3.35:a.kind==='yard'?Math.max(5.25,1.3*a.count):a.kind==='animal'?ecology.range(a):a.kind==='ground'?.5:a.kind==='patch'?1.9:a.kind==='home'?2.5:1.74
 }
 function readyHere(a){
  if(flying>=0&&a.kind==='hive')return atEntrance(a)
  const d=dist(a)
  if(a.kind==='shed'&&(X-a.x)*sin(a.a)+(Z-a.z)*cos(a.a)<d*.58)return false
  return d<tail(a)+.85&&(flying<0||alt<(a.kind==='yard'?4:2.9))
 }
 function cameraAt(x,z,angle,pitch,height){
  clear();cache=frameId='';X=x;Z=z;yaw=wantedYaw=angle;tilt=wantedPitch=pitch;alt=height;vertical=bank=0;noticeUntil=0;lookDown=false;lensPower=1
  wilds.streamAround(X,Z);hike.refresh(home);ecology.sync()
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
  const z=cedarLayout.startDistance(home.length,innerWidth,innerHeight)
  cameraAt(0,z,0,Math.atan(.555/z),flying<0?1.46:1.68)
  goal=chooseGoal()
 }
 function travel(){
  if(dialog.open)closePop()
  onTrail=false
  if(flying>=0&&!forageRun.cargo(flying).loads.length){
   return enter()
  }
  if(flying>=0){
   const a=home[flying]
   dock(a)
   goal=forageRun.cargo(flying).loads.length?a:chooseGoal()
  }else{wilds.park();delete forageRun.data().parked;reset();remember();save()}
  $('walk').animate([{opacity:.23},{opacity:1}],{duration:G.still?0:300})
  chime(396,.18);tip=0
  if(flying>=0&&forageRun.cargo(flying).loads.length)deliverPanel()
  else say('Back at the home apiary')
 }
 function cancelCourse(steer=false){if(!steer||autoWalk)soar=null;autoWalk=cruise=false;target=null;route=[]}
 function clear(){
  joy=look=null;keys.clear();leaveWatch();cancelCourse();vx=vz=climb=vertical=speedNow=0
  if($('lever'))$('lever').style.transform=''
 }
 function navigate(point,go=true){
  clear();goal=point;tip=0;closePop()
  onTrail=goal.kind==='trail'
  if(go){
   if(readyHere(goal)&&(goal.kind!=='shed'||abs(toward(goal))<.98))return interact(goal)
   target=point;autoWalk=true;lookDown=false;repaths=0
   if(flying<0)planWalk()
  }
 }
 function interact(a){
  clear();tip=0
  switch(a.kind){
   case 'truck':if(flying<0)keeperRuns.routes();return
   case 'shed':if(flying<0)fieldKit.shed();return
   case 'hive':
    if(flying>=0){
     if(forageRun.cargo(flying).loads.length)return deliverPanel()
     return mapPanel('blooms')
    }
    return inspect(a.n)
   case 'home':
    if(flying>=0&&forageRun.cargo(flying).loads.length)return deliverPanel()
    return flying<0?travel():mapPanel('blooms')
   case 'yard':return neighbour(a)
   case 'ground':goal=chooseGoal();return
   case 'animal':return scan(a)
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
  if(marks().length===3)return say(trailWeek()<5?'Trail complete · New bloom on '+calendarDay(8+7*trailWeek()):'All patches mapped this bloom')
  findTrail();tip=0;say('Map three patches to earn a supply and boost forage.')
 }
 function approach(i){
  if(flying<0&&dist(home[i])<=5.8){clear();return inspect(i)}
  navigate(flying<0?home[i]:home[flying])
 }
 function observe(){
  if(!bridge||flying>=0||watch||dist(wilds.home)>10)return
  bridge.observe(focus>=0?focus:nearestSet(home)[0].n)
 }
 function activate(){
  if(autoWalk||cruise){clear();return}
  if(!goal)goal=chooseGoal()
  if(readyHere(goal))return interact(goal)
  navigate(goal)
 }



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
    u.fillStyle='#fff8dd';u.font='bold 17px Inter';u.textAlign='center';u.fillText(options.indexOf(item)+1,x,y+6)
   }
  }
  if(!expanded){
   for(const q of wilds.patches)dot(q,'#ef9d32',4)
   for(const q of wilds.yards)dot(q,'#803730',7)
  }
  if(route.length){
   u.beginPath();u.moveTo(0,0)
   for(let q of route){
    const dx=q.x-X,dz=q.z-Z
    u.lineTo((dx*zz+dz*zx)*scale,(dz*zz-dx*zx)*scale)
   }
   u.strokeStyle='#fff4b8';u.lineWidth=5;u.stroke();u.strokeStyle='#a54816';u.lineWidth=2;u.stroke()
  }
  if(flying<0){dot(cedarLayout.shed,'#22544b',6);dot(wilds.pickup,'#df6b27',6)}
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
  u.fillStyle='#3d3024';u.textAlign='center';u.font='bold 20px Inter'
  u.fillText('N',expanded?W/2-21:(r-15)*sy,expanded?24-r:-(r-15)*cy+7)
  u.restore()
 }
 function updateHud(ms,t){
  const bee=flying>=0,base=homeBase(),pack=bee?forageRun.cargo(flying):null
  if(!autoWalk&&!onTrail&&(!goal||dist(goal)>94&&goal!==base&&ms-lastHUD>72))goal=chooseGoal()
  if(ms-lastHUD>62||!lastHUD){
   if(watch){textAt('watchTitle',watch.name);textAt('watchNote',ecology.state(watch)+'  ·  '+rangeText(dist(watch)))}
   if(bee){
    textAt('soar',soar>=45||alt>=32?'Descend':'Soar')
    textAt('downMode',lookDown?'Horizon':'Look down')
    const wind=forageRun.wind(),reserve=forageRun.reserve(G.hives[flying],base)
    textAt('flightWeather','Wind '+comp(wind.angle)+' '+wind.speed.toFixed(1)+' m/s · Reserve '+max(0,reserve)+'%')
   }
   $('obstacle').hidden=ms>noticeUntil
   if(ms<=noticeUntil)textAt('obstacle',notice)
   if(!autoWalk&&!cruise&&!onTrail&&speedNow>.06){
    // A player steering freely should get the same prompts as a guided trip.
    const near=(a)=>readyHere(a)&&Math.abs(toward(a))<.88
    const local=bee&&pack.loads.length&&near(base)?base:
      !bee&&near(cedarLayout.shed)&&cedarLayout.shed||wilds.patches.find(p=>near(p)&&(!bee||forageRun.canSample(G.hives[flying],p)))||
      wilds.yards.find(near)||wilds.animals.find(near)||(!bee&&home.find(near))
    if(local)goal=local
   }
   lastHUD=ms
   $('headingHome').style.transform='rotate('+toward(base)+'rad)'
   textAt('distanceHome','Home · '+rangeText(dist(base)))
   textAt('region',place())
   const nearby=!bee&&dist(wilds.home)<=10&&!autoWalk&&!onTrail&&!cruise
   const atTruck=!bee&&!autoWalk&&!cruise&&!onTrail&&!watch&&readyHere(wilds.pickup)&&abs(toward(wilds.pickup))<.75
   if(atTruck)goal=wilds.pickup
   else if(goal?.kind==='truck'&&!autoWalk)goal=wilds.yards.find(readyHere)||chooseGoal()
   const selected=nearby&&!atTruck?focused():null
   const shedHere=nearby&&atShed()&&(abs(toward(cedarLayout.shed))<.98||goal?.kind==='shed'&&selected===null)
   if(!bee){
    const hive=selected!==null&&!shedHere?G.hives[selected]:null
    $('fieldBelt').hidden=!hive
    $('expObserve').hidden=!bridge||!hive
    $('travelKeys').hidden=!!hive||shedHere||atTruck
    $('shedHere').hidden=!shedHere
    const cargo=fieldKit.cargoLabel()
    $('carrying').hidden=!cargo
    if(cargo)textAt('carryLabel',cargo+' in hand')
    if(hive){
     textAt('focusName',hive.name)
     const log=$('beltJournal');if(log.dataset.act!=='journal'+selected)log.dataset.act='journal'+selected
     const seconds=Math.ceil((fieldKit.calmUntil(hive)-ms)/1000)
     const install=G.carriedFrame||carriedFor(hive)&&canFitBox(hive)
     $('kitFit').hidden=!install
     $('kitSmoke').disabled=!hive.bees
     textAt('puffLabel',G.smokerStored?'Get smoker':seconds>0?'Calm '+seconds+'s':'Smoke')
     if(install)textAt('fitLabel',G.carriedFrame?'Find slot':G.carriedBox==='deep'?'Fit deep':'Fit super')
    }
   }
   textAt('telemetry',bee?base.name+'  ·  '+alt.toFixed(1)+' m up'+(pack.loads.length?'  ·  '+pack.loads.map(material).join(' + '):''):comp(yaw)+'  ·  '+calendarDay(G.day)+'  ·  '+weather(G.day).temp+'°C')
   $('expGuide').hidden=selected!==null||shedHere||!goal||cruise||(nearby&&(!readyHere(goal)||goal.kind==='hive'))||(goal.kind==='ground'&&!autoWalk)
   if(goal){
    const ready=readyHere(goal),to=(bee?'Fly':'Walk')+' to '
    const verb=autoWalk?'Stop':ready?({truck:'Use',shed:'Open',yard:'Visit',animal:'Watch',ground:'Reached',hive:bee?pack.loads.length?'Report to':'Find flowers':'Inspect',patch:bee?'Sample':'Examine',trail:'Map',home:'Enter'})[goal.kind]:to
    const label=autoWalk?'Stop · '+goal.name:goal.kind==='truck'&&ready?'Use pickup truck':verb+(ready?' ':'')+(ready&&bee&&goal.kind==='hive'&&!pack.loads.length?'':goal.name)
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
  if(goal&&(!bridge||flying>=0||autoWalk||onTrail||dist(wilds.home)>10)&&!watch&&!cruise&&goal.kind!=='hive'&&dist(goal)<70&&!readyHere(goal)){
   const p=project(goal.x,Math.max(0,wilds.land(goal.x,goal.z))+(goal.kind==='yard'?2.2:1.55),goal.z)
   if(p&&p[1]>h*.12&&p[1]<h*.79){
    const s=clamp(w/can._W,1,1.6)
    const y=flying>=0&&!firstPerson&&abs(p[0]-w*.5)<h*.115&&p[1]>h*.44&&p[1]<h*.73?h*.44:p[1]
    c.save();c.translate(p[0],y+3*sin(t*3));c.scale(s,s)
    c.beginPath();c.moveTo(0,0);c.lineTo(-8,-10);c.lineTo(0,-20);c.lineTo(8,-10);c.closePath()
    c.lineWidth=2;c.strokeStyle='#532d1a';c.fillStyle='#ffcf54';c.fill();c.stroke();c.restore()
   }
  }
 }

 function tick(ms,t){
  if(!on||suspended||active>=0)return
  if(!can.clientWidth||!can.clientHeight){clear();last=ms;return}
  if(!can._W||!field||can.clientWidth!==can._W||can.clientHeight!==can._H)size()
  const gap=ms-last,elapsed=clamp(gap*.001,0,.12),steps=Math.max(1,Math.ceil(elapsed/.03))
  last=ms
  for(let i=0;i<steps;i++)movePlayer(elapsed/steps)
  wilds.stage(X,Z)
  if(flying>=0&&alt<=13&&typeof aerial!=='undefined')aerial.stage(X,Z)
  if(ms-lastSave>10000){lastSave=ms;remember()}
  if(elapsed>0&&bridge){
   intervals.push(gap)
   if(!profileStart)profileStart=ms
   if(ms-profileStart>=1800){
    bridge.sample(intervals.sort((a,b)=>a-b))
    profileStart=ms;intervals.length=0
   }
  }
  nearWeight=bridge?.drawNear?cedarLayout.detail(X,Z,alt,tilt):0
  const id=[X,Z,eye,yaw,tilt,F].map(v=>v.toFixed(5)).join()
  if(cache!==id){
   if(frameId&&frameId!==id)previewing=true
   if(previewing)quality(nearWeight===1?min(1,1152/max(w,h)):dynamic)
   const start=performance.now()
   stable=ms;render(t);lastPaint=ms;cache=frameId=id
   if(previewing){
    slow+=min(60,performance.now()-start)
    if(++ticks>=7){
     const cost=slow/ticks
     const next=cost>24?dynamic-.14:cost>16.8?dynamic-.065:cost<9&&elapsed<.029?dynamic+.065:dynamic
     dynamic=clamp(next,.48,1)
     ticks=0;slow=0
    }
   }
  }else if(previewing&&ms-stable>95){
   previewing=false;quality(1);render(t);lastPaint=ms;ticks=0;slow=0
  }
  if(!G.still&&!previewing&&ms-lastPaint>(watch||nearWeight?32:62)&&alt<=40&&(nearWeight||objects.some(o=>o.animal)||ms-lastPaint>520)){render(t,true);lastPaint=ms}
  c.clearRect(0,0,w,h);flight(t);if(cloud)drawSmoke(ms)
  beeAudio.update(home.map(listener))
  if(flying>=0&&firstPerson)scent(t)
  if(flying>=0&&!watch)forageRun.pilot(c,img('pilot'),t,w,h,bank,speedNow,vertical,firstPerson,forageRun.cargo(flying).loads.some(p=>p.type==='p'))
  updateHud(ms,t)
 }

 function launchPanel(){
  clear()
  panel('Fly as a forager','<p>Choose your colony. Scout flowers, then fly home and dance to share their location. Each colony can learn one nectar and one pollen route per visit.</p>'+
   G.hives.map(h=>{
    const pack=forageRun.cargo(h.id),found=pack.loads.map(material)
    const active=Object.values(h.scouted||{}).filter(a=>G.day<42&&a.until>=G.day)
    const line=found.length?'Resume at flower · '+found.join(' + '):active.length?'Working '+active.map(a=>a.name+' to '+calendarDay(Math.min(42,a.until+1))).join(' · '):h.bees.toLocaleString()+' bees · Scout a new route'
    return pickButton('exp-launch-'+h.id,title(h),h.bees?line:'Colony lost','hive'+h.id%3,!h.bees)
   }).join(''))
 }
 function specimen(p,caption){
  return '<div class="specimen"><img src="'+pictureSrc(p.pic)+'" alt=""><div><b>'+p.name+'</b><small>'+caption+'</small></div></div>'
 }
 function source(p){
  visited=p
  let can=flying>=0&&forageRun.canSample(G.hives[flying],p)
  const left=can?forageRun.reserve(G.hives[flying],home[flying],p):0
  const info=material(p)+' · Up to '+Math.round(p.amount*1000)+' g each day'
  panel('In bloom',specimen(p,info)+(flying<0?'<p>Come back as a forager to give your colony the location.</p>'+btn('exp-track','Fly here as a bee','gold'):
   left<0?'<p>This trip would use the energy you need to get back. Try a closer patch.</p>'+btn('walkHome','Return home','gold'):
   can?'<p>'+left+'% reserve after the round trip. Carry this location back to '+home[flying].name+'. '+forageRun.windowLeft()+'</p>'+btn('exp-sample','Sample '+material(p).toLowerCase(),'gold'):
   '<p>Your colony already has a '+material(p).toLowerCase()+' location for today.</p>')+btn('exp-blooms','Other flowers'))
 }
 function sample(){
  const h=G.hives[flying]
  if(!h||!visited||!readyHere(visited)||!forageRun.sample(h,visited,home[flying]))return closePop()
  const p=visited
  goal=home[flying];chime(740,.25)
  const other=nearestSet(wilds.patches).find(a=>forageRun.canSample(h,a))
  collected=other
  panel('Location learned',specimen(p,material(p)+' · '+h.name)+'<p>Return to the landing board and dance for your sisters before the next visit.</p>'+
   btn('exp-return','Fly home · '+rangeText(dist(goal)),'gold')+
   (other?btn('exp-next','Also find '+material(other).toLowerCase()+' · '+rangeText(dist(other))):'')+btn('walkHome','Fast travel home'))
 }
 function deliverPanel(){
  if(!atEntrance(home[flying]))return navigate(home[flying])
  const h=G.hives[flying],bag=forageRun.cargo(flying)
  panel('Back at '+h.name,bag.loads.map(a=>specimen(a,material(a)+' · '+a.metres+' m · Bearing '+a.bearing+'°')).join('')+
   '<p>Waggle to share direction and distance. '+forageRun.windowLeft()+'</p>'+btn('exp-report','Waggle dance','gold')+btn('exp-blooms','Keep scouting'))
 }
 function report(){
  if(flying<0||!atEntrance(home[flying]))return closePop()
  const h=G.hives[flying],found=forageRun.report(h)
  if(!found.length)return closePop()
  bridge?.refresh();invalidate()
  chime(830,.4)
  goal=chooseGoal()
  const next=goal?.kind==='patch'
  panel('Dance complete','<div class="waggle"><img src="bee0.webp" alt=""></div><p><b>'+h.name+'</b> '+(G.day===42?'learned the dance. The season has ended, so no new stores will arrive.':'is recruiting for '+found.map(s=>s.name.toLowerCase()).join(' and ')+'. Watch the entrance now. Advance a visit to see how much the workers stored.')+'</p>'+
   btn('exp-overview','Return to beekeeper','gold')+(next?btn('exp-return','Scout '+material(goal).toLowerCase()):btn('fly','Fly for another colony'))+btn('close','Explore'))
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
  const message=flying>=0?'Landmarks help you find your way home. Visit on foot to meet the keeper.':fresh?(count===1||count%3===0?a.keeper+' gave you a spare supply.':'Reach '+(3+count-count%3)+' apiaries for your next supply.'):a.keeper+' remembers your last visit.'
  const nearest=nearestSet(wilds.patches)[0]
  collected=nearest
  panel(a.name,specimen({name:a.keeper+'’s apiary',pic:hardware.portrait(a)},hardware.label(a)+' · '+a.count+' colonies · '+rangeText(hypot(a.x,a.z))+' from home')+
   '<p>'+message+'</p><p><b>Local tip</b> · '+nearest.name+' are blooming '+rangeText(dist(nearest))+' '+comp(angleTo(nearest))+' of here.</p>'+
   (flying<0?keeperRuns.invite(a):'')+btn('exp-next','Find '+nearest.name.toLowerCase(),flying<0?'soft':'gold')+btn('exp-yards','Next apiary')+btn('close','Stay here'))
  if(flying<0)goal=a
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
  panel('Wildlife journal',specimen(a,'First spotted on '+calendarDay(d.animals[a.pic]))+
   '<p>'+seen+' of 6 species seen. '+(seen<6?'Spot all six to earn two supplies. Look for goats in the high country and mallards on the lake.':'Collection complete · Two supplies earned.')+'</p>'+
   '<div class="sightings">'+Object.entries(wilds.wildlife).map(([k,n])=>'<img class="'+(d.animals[k]?'seen':'')+'" src="'+k+'.webp" alt="'+n+'" title="'+n+'">').join('')+'</div>'+
   btn('exp-animals','Look for more','gold')+btn('close','Keep exploring'))
  goal=chooseGoal()
 }
 function reserveLabel(p){
  const left=forageRun.reserve(G.hives[flying],home[flying],p)
  return left<0?'Out of range':left+'% left'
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
   (bee?'<p>Wind toward '+comp(forageRun.wind().angle)+' · Reserve includes the flight home from each flower.</p>':'')+
   (ago?.loads.length?btn('exp-deliver','Return with '+ago.loads.map(material).join(' + '),'gold'):'')+
   '<div class="expList">'+options.map((a,i)=>{
    const detail=a.kind==='yard'?hardware.label(a)+' · '+a.count+' colonies'+(scored(a)?' · Visited':''):a.kind==='animal'?scored(a)?'Seen on '+calendarDay(d.animals[a.pic]):'New sighting':material(a)+(scored(a)?' · Already scouted today':' · '+Math.round(a.amount*1000)+' g/day'+(bee?' · '+reserveLabel(a):''))
    return pickButton('exp-dest-'+i,(i+1)+'. '+a.name+' · '+rangeText(dist(a))+' '+comp(angleTo(a)),detail,a.kind==='yard'?hardware.portrait(a):a.pic)
   }).join('')+'</div>'+
   (bee?'':btn('run-truck','Pickup truck · '+rangeText(dist(wilds.pickup)))+btn('kit-shed','Equipment shed · '+rangeText(dist(cedarLayout.shed)))+btn('exp-trail',(onTrail?'Leave':'Start')+' forage trail · '+marks().length+' / 3'))+btn('walkHome','Fast travel home')+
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
   case 'soar':lookDown=false;if(alt>=32||soar>=45){setElevation(1.72);wantedPitch=.19}else{setElevation(96);wantedPitch=1.02}break
   case 'down':toggleDown();break
   case 'record':{const animal=watch;leaveWatch();spotAnimal(animal);break}
   case 'unwatch':leaveWatch();break
   case 'cruise':{const start=!cruise;cancelCourse(true);cruise=start;tip=0;break}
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
   case 'overview':closePop();enter();break
   case 'observe':observe();break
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
  can.onwheel=e=>{
   if(flying<0||dialog.open)return
   e.preventDefault();leaveWatch();setElevation((soar??alt)-clamp(e.deltaY,-240,240)*(.022+alt*.0015))
  }
  const stick=$('stick')
  function steer(e){
   if(e.pointerId!==joy?.id)return
   const b=stick.getBoundingClientRect()
   if(!b.width||!b.height||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return
   const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,r=b.width*.35,m=Math.max(r,hypot(x,y))
   const edge=hypot(x,y)/r,pressure=clamp((edge-.09)/.91,0,1)
   const strength=pressure*(.53+.47*pressure)/max(.001,min(edge,1))
   joy.right=x/m*strength;joy.fwd=-y/m*strength;joy.sprint=edge>1.37
   stick.classList.toggle('sprinting',joy.sprint)
   $('lever').style.transform='translate('+x*r/m+'px,'+y*r/m+'px)'
  }
  stick.onpointerdown=e=>{leaveWatch();cancelCourse(true);tip=0;stick.setPointerCapture(e.pointerId);joy={id:e.pointerId};steer(e)}
  stick.onpointermove=steer
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(e.pointerId===joy?.id){joy=null;stick.classList.remove('sprinting');$('lever').style.transform=''}}
  can.onpointerdown=e=>{
   if(look)return
   tip=0;can.setPointerCapture(e.pointerId)
   look={x:e.clientX,y:e.clientY,a:yaw,b:tilt,id:e.pointerId,moved:false}
  }
  can.onpointermove=e=>{
   if(!can.clientWidth||!can.clientHeight||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return
   if(e.pointerId!==look?.id)return
   const x=e.clientX-look.x,y=e.clientY-look.y
   if(hypot(x,y)<4&&!look.moved)return
   leaveWatch();lookDown=false;look.moved=true;autoWalk=false;route=[]
   if(flying<0){
    const scale=1.6/max(1,min(can.clientWidth,can.clientHeight))
    wantedYaw=look.a-x*scale;wantedPitch=look.b-y*scale
   }else{
    wantedYaw=look.a-x*2.87/min(1010,max(355,can.clientWidth));wantedPitch=look.b-y*2.22/min(750,can.clientHeight)
   }
  }
  can.onpointerup=e=>{
   if(e.pointerId!==look?.id)return
   const tap=!look.moved;look=null
   if(tap&&!watch){
    const x=e.clientX*w/can.clientWidth,y=e.clientY*h/can.clientHeight
    if(nearWeight>.5&&flying<0){
     const id=bridge.pick(x/w,y/h)
     if(id==='store')return toShed()
     if(id>=0)return approach(id)
    }
    const b=bounds.slice().sort((a,b)=>a.dist-b.dist).find(v=>Math.abs(v.x-x)<v.width&&v.top<y&&v.bottom>y&&visibleAt(v,x,y))
    if(b)return b.owner?navigate(b.owner):approach(b.i)
    const a=taps.slice().reverse().find(v=>v.h>8&&Math.abs(v.x-x)<v.w*.48+7&&v.y-6<y&&v.y+v.h+6>y&&
     visibleAt(v,x,y))
    if(a&&['truck','shed'].includes(a.item.kind)&&flying>=0)return
    if(a)navigate(a.item)
    else if(goal&&readyHere(goal)&&Math.abs(x-w/2)<w*.17&&Math.abs(y-h/2)<h*.16)interact(goal)
    else if(flying<0){
     const u=(x-w*.5)/F,v=(y-h*.5)/F,fw=ct-v*st,dy=st+ct*v
     if(dy<=.01)return
     for(let d=.5;d<=55;d+=.13){
      const xx=X+d*(u*cy+fw*sy),zz=Z+d*(u*sy-fw*cy)
      if(eye-d*dy>wilds.ground(xx,zz))continue
      if(hike.blocked(xx,zz))say(wilds.land(xx,zz)<.24?'Choose a spot on dry land':'Choose open ground')
      else navigate({x:xx,z:zz,kind:'ground',name:'waypoint'})
      break
     }
    }
   }
  }
  can.onpointercancel=can.onlostpointercapture=e=>{if(e.pointerId===look?.id)look=null}

 }
 addEventListener('keydown',e=>{
  if(!on||suspended||active>=0||dialog.open||e.altKey||e.ctrlKey||e.metaKey)return
  if(['KeyW','KeyS','KeyA','KeyD','KeyR','KeyF','KeyC','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
   leaveWatch();e.preventDefault();tip=0
   if(!['KeyR','KeyF','KeyC','Space','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight'].includes(e.code))cancelCourse(true)
   else if(!e.shiftKey)autoWalk=false
   keys.add(e.code);return
  }
  if(e.repeat)return
  if(bridge&&(e.code==='Escape'||e.code==='KeyH'||e.code==='KeyO'))e.stopImmediatePropagation()
  if(e.code==='Escape')return watch?leaveWatch():flying>=0?enter():exit()
  if(e.code==='KeyQ'&&flying>=0)return toggleDown()
  if(e.code==='KeyT'&&flying>=0)return action('exp-soar')
  if(e.code==='KeyO')return observe()
  if(e.code==='KeyJ'&&flying<0)return journal(focused()??0)
  if(e.code==='KeyB'&&flying<0)return fieldKit.action('kit-home')
  if(e.code==='KeyE'&&flying<0&&!$('shedHere').hidden)return toShed()
  if(e.code==='KeyE')return watch?action('exp-record'):!autoWalk&&!cruise&&!onTrail&&focus>=0&&dist(home[focus])<5.8?approach(focus):activate()
  if(e.code==='KeyH')return travel()
  if(e.code==='KeyM')return mapPanel()
  if(e.code==='KeyV'&&flying>=0)switchView()
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',clear)
 addEventListener('pagehide',remember)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)remember();clear();last=performance.now()})
 function soundIcon(){$('walkSound').innerHTML=round('audio',muted?'mute':'sound',muted?'Enable sound':'Mute sound')}
 function invalidate(){
  cache=frameId='';nearLast=0;lastHUD=0;profileStart=0;intervals.length=0
  layer.style.filter=bridge?.filter||''
  if(can)can._W=0
 }
 // Field actions pause steering. Opening a dialog must not create a
 // phantom slow frame or a jump on return.
 function retime(){
  last=performance.now();lastHUD=profileStart=0;intervals.length=0
 }
 function rest(){
  clear();retime()
 }
 function focused(){
  if(flying>=0||watch||autoWalk||onTrail||cruise||focus<0||!home[focus])return null
  const a=home[focus]
  return dist(a)<5.81&&abs(toward(a))<.83?focus:null
 }
 function atShed(){return flying<0&&readyHere(cedarLayout.shed)}
 function drive(a){
  if(flying>=0||!on||!readyHere(wilds.pickup))return
  closePop()
  if(a===wilds.home)return travel()
  // Each destination has a level clearing with stands facing home.
  const bearing=atan2(-a.x,-a.z),x=a.x+sin(bearing)*5.35,z=a.z+cos(bearing)*5.35
  const d=forageRun.data()
  d.parked={x:a.x,z:a.z,id:a.id,name:a.name};wilds.park(a)
  cameraAt(x,z,-bearing,.19,1.46)
  onTrail=false;tip=0;goal=a;remember();save()
  if(!G.still)$('walk').animate([{opacity:0},{opacity:1}],{duration:460})
  say(a.name+' · Choose Visit to meet '+a.keeper)
 }
 function toShed(){if(flying<0)navigate(cedarLayout.shed)}
 function toStand(i){
  if(!home[i]||flying>=0)return
  if(readyHere(home[i])){closePop();clear();wantedYaw=yaw+toward(home[i]);wantedPitch=.27}
  else navigate(home[i])
 }
 let cloud=null
 function puff(id){
  tip=0
  cloud=G.still?null:{q:home[id],start:performance.now()}
  if(G.still)say(G.hives[id].name+' · Calm for 30 seconds')
  if(!muted&&breeze){
   const source=sound.createBufferSource(),g=sound.createGain(),a=sound.currentTime
   source.buffer=breeze.buffer;source.playbackRate.value=3
   g.gain.value=.001;g.gain.linearRampToValueAtTime(3,a+.1);g.gain.exponentialRampToValueAtTime(.001,a+.74)
   source.connect(g).connect(sound.destination);source.start();source.stop(a+.75)
  }
 }
 function drawSmoke(ms){
  const {q,start}=cloud,t=(ms-start)/1000
  if(t>3.5||flying>=0){cloud=null;return}
  c.save()
  for(let i=0;i<17;i++){
   const age=t-i*.043
   if(age<0||age>2.7)continue
   const p=project(q.x+sin(q.a)*.55+age*(.095+.087*sin(i*17)),wilds.ground(q.x,q.z)+.35+age*(.42+.13*cos(7*i)),q.z+cos(q.a)*.55+age*.09*sin(i))
   if(!p||p[3]<.16)continue
   const r=p[2]*(.053+.168*age)
   const g=c.createRadialGradient(p[0],p[1],0,p[0],p[1],r)
   g.addColorStop(0,'#f2eee5');g.addColorStop(1,'#e2e0de00')
   c.globalAlpha=.28*(1-age/2.7);c.fillStyle=g;c.fillRect(p[0]-r,p[1]-r,2*r,2*r)
  }
  c.restore()
 }
 function photo(ctx,width,height){
  ctx.save()
  ctx.filter=bridge?.filter||'none'
  if(nearWeight===1&&bridge?.direct)bridge.capture(ctx,width,height)
  ctx.drawImage(layer,0,0,width,height)
  ctx.restore()
  ctx.drawImage(can,0,0,width,height)
 }
 function resume(){
  suspended=false
  bridge?.refresh()
  invalidate()
  labels.forEach((m,i)=>{const warning=!!issue(G.hives[i]),dot=m.firstChild;dot.classList.toggle('warn',warning);dot.textContent=warning?'!':''})
  $('walk').hidden=false;$('walk').inert=false;$('yard').inert=true
  soundIcon();last=performance.now();cache=''
 }
 function pause(){bridge?.direct?.(false);suspended=true;remember();clear();$('walk').hidden=true;$('walk').inert=true}
 function prepareRegion(){
  if(home.length!==G.hives.length){
   home=colonyStands(G.hives.length);plants.length=0;savedSeed=null
  }
  if(savedSeed!==G.seed||savedScene!==G.scene){
   savedSeed=G.seed;savedScene=G.scene
   wilds.initialize(G.seed,G.scene);wilds.park(G.exploration?.parked);ecology.reset();aerial.reset()
  }
 }
 function behindStand(a,x,z,y,stands,height){
  if(a.z<cedarLayout.bank(a.x)-(a.pic==='duck'?9:0))return true
  const dx=a.x-x,dz=a.z-z,dist2=dx*dx+dz*dz
  for(const q of stands){
   const u=(q.x-x)*dx+(q.z-z)*dz
   if(u<=0||u>=dist2)continue
   const f=u/dist2
   if((x+dx*f-q.x)**2+(z+dz*f-q.z)**2>(.42+a.size*f*.44)**2)continue
   if(y*(1-f)+a.size*.45*f<(q.height??height(q.n))+.12)return true
  }
  return false
 }
 function warmYard(){
  if(on)return
  prepareRegion()
  const p=keeper()
  wilds.stage(p?.x||0,p?.z||0)
 }
 function enter(id=-1,link=null){
  if(id>=0&&!G.hives[id]?.bees)return
  if(!on)bridge=link
  else remember()
  prepareRegion()
  if(!soundChosen&&muted&&!dialog.open&&navigator.userActivation?.isActive)toggleSound(false)
  if(dialog.open)closePop()
  const bee=id>=0
  if(on){bridge?.direct?.(false);clear()}
  on=true;last=performance.now();tip=last+6800;lastHUD=0;flying=id;firstPerson=false
  const view=$('walk')
  view.classList.toggle('piloting',bee)
  const pointer='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 21 22 12 17 3 22Z" fill="currentColor"/></svg>'
  view.setAttribute('aria-label',bee?'Fly as a forager':'Explore Apiary Wilds')
  view.innerHTML='<div id="obstacle" hidden></div><div id="watchBar" hidden><div><strong id="watchTitle"></strong><small id="watchNote"></small></div>'+btn('exp-record','Log sighting','gold')+round('exp-unwatch','close','Stop watching')+'</div><canvas id="walkCanvas" aria-label="Drag to turn and look around"></canvas>'+
   '<div class="skyHud"><button class="glass returnHome" data-act="walkHome" aria-label="Fast travel home" title="Fast travel home (H)"><i id="headingHome">'+pointer+'</i><span><b id="distanceHome"></b><small>Fast travel</small></span></button>'+
   '<div class="expLocation"><b id="region"></b><small id="telemetry"></small>'+(bee?'<small id="flightWeather"></small>':'')+'</div>'+
   '<div class="skyActions">'+(bee?btn('exp-walk','Keeper','glass switchMode'):btn('fly',icon('fly')+'Fly','glass switchMode'))+
    '<span id="walkSound"></span>'+(bridge?round('lakeOptions','settings','World settings'):round('walkHelp','help','Exploring Apiary Wilds'))+
    btn(bee?'walkExit':'kit-home',icon('apiary')+'<span>Apiary</span>','glass switchMode',false,'Apiary management')+'</div></div>'+
   '<div id="stick" aria-label="Drag to steer"><div id="lever"></div></div>'+
   '<button data-act="exp-map" class="glass radarBtn" title="Field map (M)" aria-label="Field map"><canvas width="200" height="200" id="radar"></canvas><b>Map</b></button>'+
   (bee?'':'<button id="carrying" data-act="kit-shed" hidden>'+icon('apiary')+'<span id="carryLabel"></span></button>')+
   '<div class="routeBar"><div id="walkTip" class="glass"><span class="desktopKeys">WASD to move · Drag to look · '+(bee?'R / F up & down':'Tap a hive to inspect')+'</span><span class="touchKeys">Move with the stick · Drag to look around</span></div>'+
   '<button id="expGuide" class="gold" data-act="exp-guide"><i id="wayArrow">'+pointer+'</i><span id="routeName"></span><b id="toGoal"></b></button>'+
   (bee?'':'<div id="fieldBelt" class="glass" hidden>'+
    '<button id="expObserve" data-act="exp-observe">'+icon('zoom')+'Observe</button>'+
    '<button id="kitSmoke" data-act="kit-smoke"><img src="icon2.webp" alt=""><span id="puffLabel">Smoke</span></button>'+
    '<button data-act="kit-inspect" class="beltMain">'+icon('apiary')+'<span>Inspect <b id="focusName"></b></span></button>'+
    '<button id="kitFit" data-act="kit-install" hidden>'+icon('apiary')+'<span id="fitLabel"></span></button>'+
    '<button data-act="kit-tool">'+icon('tools')+'Tools</button>'+
    '<button data-act="journal" id="beltJournal">'+icon('journal')+'Journal</button></div>'+
    '<button id="shedHere" data-act="kit-shed" class="gold" hidden>Open equipment shed</button>')+
   '<div class="travelKeys" id="travelKeys"><button id="cruiseKey" class="glass" data-act="exp-cruise"></button>'+(bee?'<button id="switchView" class="glass" data-act="exp-view">Bee eyes</button>':'<button id="expTrail" class="glass" data-act="exp-trail">Forage trail</button>')+'</div></div>'+
   (bee?'<div class="altitude"><button id="soar" data-act="exp-soar" class="glass">Soar</button><button id="downMode" data-act="exp-down" class="glass">Look down</button><button id="ascend" class="glass" aria-label="Fly up" title="Fly up (R)">'+icon('down')+'</button><button id="descend" class="glass" aria-label="Fly down" title="Fly down (F)">'+icon('down')+'</button></div>':'')
  can=$('walkCanvas');c=can.getContext('2d')
  layer.id='walkBase';view.prepend(layer)
  layer.style.filter=bridge?.filter||''
  view.classList.toggle('connected',!!bridge)
  nearLast=nearWeight=0
  dynamic=Math.min(1,1080/Math.max(innerWidth,innerHeight));previewing=false;frameId=''
  labels.length=0
  home.forEach((q,i)=>{
   q.name=G.hives[i].name
   const m=document.createElement('button');m.className='glass marker';m.onclick=()=>approach(i);m.hidden=true
   m.setAttribute('aria-label','Inspect '+q.name)
   m.innerHTML='<span class="signal"></span><b></b><small></small>'
   m.querySelector('b').textContent=q.name
   view.appendChild(m);labels.push(m)
  })
  warm();img(scenes[G.scene])

  trail=wildTrail().map(p=>({...p,name:patchNames[p.id],kind:'trail'}));onTrail=false
  bind();resume()
  if(bee){
   const a=home[id],lastBloom=forageRun.cargo(id).loads.at(-1)
   forageRun.data().sorties++
   if(lastBloom&&[lastBloom.x,lastBloom.z].every(v=>Number.isFinite(v)&&abs(v)<1e7)){
    cameraAt(lastBloom.x,lastBloom.z,0,.19,1.62)
    wantedYaw=yaw=angleTo(a)
   }else{
    dock(a)
    wantedYaw=yaw=delta(PI-a.a);wantedPitch=tilt=.06
   }
   goal=chooseGoal()
  }else restore(keeper())
  tick(last,0)
 }
 function exit(){
  pause();bridge=null;save();on=false;flying=-1
  $('walk').replaceChildren();labels.length=0
  $('yard').inert=false;yard()
 }
 function help(){
  clear()
  panel('Exploring Apiary Wilds','<p>Drag to look around. Tap open ground to hike there. Push the stick past its rim to run. Use the map for a guided route around water, rocks and trees. Tap an animal to approach it and choose Watch to use binoculars.</p>'+
   '<p>Choose Soar to climb above the canopy. Look down points the camera straight below you. Hold the arrows to adjust altitude. Switch to Bee eyes to see turquoise sparks for nectar and gold for pollen. Wind shows the direction the air is moving. Reserve estimates remaining energy after a direct flight home from the last sampled bloom. Sample flowers near the ground and return home to perform a waggle dance.</p>'+
   '<p>On foot, finish the forage trail for extra forage and a supply. Choose Pickup truck in Apiary to walk to the vehicle. Use it for fast travel and choose Visit at the destination. Jobs change every seven visits. Complete two for one keeper to unlock a queen line for the season. Fast travel home also returns the truck.</p>'+
   (bridge?'<p>Walk back toward the hives at Cedar Lake or use Fast travel home. If you have flowers to report, share their location before returning.</p>':'')+
   '<p>At home, use Tools for the selected hive or Smoke to calm its entrance before inspection. Use Apiary to open your journal, advance five days or walk to the equipment shed.</p>'+
   '<p><b>Keyboard</b> · B for Apiary, J for the journal, WASD to move, Shift for speed, arrows to turn, R and F to rise and descend, V to change flight view, T to soar, Q to look down, E for the route action, M for the map, H for home and Esc to leave.</p>'+btn('close','Keep exploring','gold'))
 }
 function warm(){
  if(!plants.length)grow()
  assets.forEach(img)
 }
 return {warm,get on(){return on},drive,toTruck(){if(flying<0)navigate(wilds.pickup)},truckDistance:()=>rangeText(dist(wilds.pickup)),
  onsite:a=>on&&flying<0&&readyHere(a),
  warmYard,clear,invalidate,photo,rest,retime,puff,atShed,toShed,toStand,
  get focused(){return focused()},shedDistance:()=>rangeText(dist(cedarLayout.shed))+' '+comp(angleTo(cedarLayout.shed)),get flying(){return flying},get pace(){return Math.min(1,speedNow/9)},action,enter,exit,pause,resume,tick,reset:travel,help,soundIcon}
})()

