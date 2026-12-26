import {extent,bank,bees,limit} from './grove-world.mjs'
import {sheet} from './grove-art.mjs'

// Compatibility pass for browsers without WebGL2. Project the same stand
// parts, textures and plant locations through the first-person camera.
function triangle(c,img,a,b,d,reverse){
 const x=a[0],y=a[1],u=b[0]-x,v=b[1]-y,s=d[0]-x,t=d[1]-y
 c.save()
 c.beginPath();c.moveTo(x,y);c.lineTo(x+u*1.006,y+v*1.006);c.lineTo(x+s*1.006,y+t*1.006);c.closePath();c.clip()
 c.transform(u,v,s,t,x,y)
 if(reverse){c.translate(1,1);c.scale(-1,-1)}
 c.drawImage(img,0,0,1,1);c.restore()
}
function face(c,img,a,b,d,e,shade){
 if(!a||!b||!d||!e)return
 // Never clip or texture an entire offscreen box when turning away.
 if(Math.max(a[0],b[0],d[0],e[0])<0||Math.min(a[0],b[0],d[0],e[0])>c.canvas.width||
    Math.max(a[1],b[1],d[1],e[1])<0||Math.min(a[1],b[1],d[1],e[1])>c.canvas.height)return
 triangle(c,img,a,b,d,false);triangle(c,img,e,d,b,true)
 c.beginPath();for(const p of [a,b,e,d])c.lineTo(p[0],p[1])
 c.closePath();c.fillStyle='rgba(17,12,8,'+shade+')';c.fill()
 c.lineWidth=.62;c.strokeStyle='#3d2f1c80';c.stroke()
}
function hive(c,h,cam,wood,light){
 const ca=Math.cos(h.a),sa=Math.sin(h.a)
 const X=(cam.x-h.x)*ca-(cam.z-h.z)*sa,Z=(cam.x-h.x)*sa+(cam.z-h.z)*ca
 const at=(x,y,z)=>cam.project(h.x+x*ca+z*sa,y,h.z+z*ca-x*sa)
 const parts=h.parts.map(p=>({p,d:Math.hypot(p.x-X,p.z-Z)}))
 parts.sort((a,b)=>Math.abs(b.p.y-cam.eye)-Math.abs(a.p.y-cam.eye)||b.d-a.d)
 for(const {p} of parts){
  const {x,y,z,w,d,b,material}=p,x0=x-w/2,x1=x+w/2,z0=z-b/2,z1=z+b/2,Y=y+d/2,L=y-d/2
  const side=wood[material],front=wood[p.face]
  if(Z>z1)face(c,front,at(x0,Y,z1),at(x1,Y,z1),at(x0,L,z1),at(x1,L,z1),.08)
  if(Z<z0)face(c,side,at(x1,Y,z0),at(x0,Y,z0),at(x1,L,z0),at(x0,L,z0),.21)
  if(X>x1)face(c,side,at(x1,Y,z1),at(x1,Y,z0),at(x1,L,z1),at(x1,L,z0),light.dx>0?.32:.07)
  if(X<x0)face(c,side,at(x0,Y,z0),at(x0,Y,z1),at(x0,L,z0),at(x0,L,z1),light.dx>0?.07:.32)
  if(cam.eye<L)face(c,wood.rail,at(x0,L,z1),at(x1,L,z1),at(x0,L,z0),at(x1,L,z0),.53)
  if(cam.eye>Y)face(c,side,at(x0,Y,z0),at(x1,Y,z0),at(x0,Y,z1),at(x1,Y,z1),.025)
 }
}
export function software(canvas,world,art,wood){
 const c=canvas.getContext('2d'),floor=sheet(1,1),fg=floor.getContext('2d')
 let source,map,N,key,light
 // The bank is static. Sample heights every 6 mm rather than evaluating
 // trigonometric terrain functions for each ground pixel while moving.
 const shore=Float32Array.from({length:8192},(_,i)=>bank((i+.5)*extent/4096-extent))
 const plants=world.plants.filter(p=>p.type!=='tuft'||p.k<3.4)
 const grain=sheet(512,512),gc=grain.getContext('2d')
 gc.drawImage(art.grass,0,0)
 const noise=gc.getImageData(0,0,512,512).data
 const texture=new Int16Array(512*512)
 for(let i=0;i<texture.length;i++)texture[i]=Math.round((noise[i*4+1]-175)*.82)
 function setLight(texture,sun){
  light=sun;N=texture.width
  source=new Uint32Array(texture.getContext('2d').getImageData(0,0,N,N).data.buffer);key=null
 }
 function ground(cam){
  const {x,z,eye,sp,cp,sy,cy,F,w,h}=cam
  const density=Math.min(.64,Math.sqrt((cam.economy?125000:290000)/(w*h)))
  const W=Math.ceil(w*density),H=Math.ceil(h*density)
  if(floor.width!==W||floor.height!==H){floor.width=W;floor.height=H;map=fg.createImageData(W,H)}
  const pixels=new Uint32Array(map.data.buffer);pixels.fill(0)
  const width=2*extent
  for(let j=0;j<H;j++){
   const ny=(j/H-.5)*h/F,down=sp+ny*cp
   if(down<=0)continue
   const dist=eye/down,forward=dist*(cp-ny*sp),step=dist*w/(W*F)
   let wx=x+forward*sy-step*W/2*cy,wz=z-forward*cy-step*W/2*sy
   for(let i=0;i<W;i++,wx+=step*cy,wz+=step*sy){
    if(Math.abs(wx)>=extent||wz>=extent||wz< -14||wz< -4&&wz<shore[((wx+extent)*(4096/extent))|0])continue
    const color=source[Math.floor((.5+wz/width)*N)*N+Math.floor((.5+wx/width)*N)]
    const noise=texture[((wz*165&511)<<9)+(wx*165&511)]
    pixels[j*W+i]=color+Math.max(-Math.min(255&color,255&(color>>8),255&(color>>16)),Math.min(noise,255-Math.max(255&color,255&(color>>8),255&(color>>16))))*65793
   }
  }
  fg.putImageData(map,0,0)
 }
 function render(cam,t){
  const {w,h,sy,cy}=cam
  const id=[cam.x,cam.z,cam.yaw,cam.pitch,cam.eye,cam.F,w,h].join()
  if(key!==id){
   ground(cam)
   key=id
   const g=c
   g.clearRect(0,0,w,h);g.drawImage(floor,0,0,w,h)
   const list=[]
   for(const p of cam.economy?plants:world.plants){
    const dx=p.x-cam.x,dz=p.z-cam.z,d=dx*sy-dz*cy
    if(d<.03||d>7&&p.type==='tuft'||Math.abs(dx*cy+dz*sy)>d*w/cam.F*.7+p.w)continue
    const q=cam.project(p.x,0,p.z),a=cam.project(p.x,p.h,p.z)
    if(!q||q[1]<0||a&&a[1]>h||Math.abs(q[0]-w/2)>w/2+p.w*q[2]*.6)continue
    if(!a&&p.type==='fir'){list.push({p,q,a:[q[0],q[1]-p.h*q[2]],d});continue}
    if(!a)continue
    list.push({p,q,a,d})
   }
   for(const hive of world.hives){
    const dx=hive.x-cam.x,dz=hive.z-cam.z,d=dx*sy-dz*cy
    if(d<-.65&&cam.pitch<.2)continue
    if(Math.abs(dx*cy+dz*sy)>.65+(Math.max(d,0)+hive.height+1)*w/(cam.F*2))continue
    list.push({hive,d})
   }
   for(const item of list.sort((a,b)=>b.d-a.d)){
    if(item.hive){hive(g,item.hive,cam,wood,light);continue}
    const {p,q,a,d}=item,bw=p.w*q[2],bh=q[1]-a[1]
    const sway=p.h<.55?.048*Math.sin(t*2+p.x*2+p.z+.4*Math.sin(p.k)):0
    g.setTransform(1,0,sway,1,q[0],q[1])
    g.globalAlpha=limit(1.4-d*.021,.66,1)
    g.drawImage((bw<54?art.small:art)[p.type],-bw/2,-bh,bw,bh*1.019);g.resetTransform();g.globalAlpha=1
   }
  }
  const ink=cam.ink
  for(const h of world.hives){
   if(cam.watch>=0&&cam.watch!==h.id)continue
   const localZ=(cam.x-h.x)*Math.sin(h.a)+(cam.z-h.z)*Math.cos(h.a)
   bees(h,t,(x,y,z,j,heading,air,pollen)=>{
    if(localZ<.28&&y<h.height&&Math.hypot(x-h.x,z-h.z)<.51)return
    const q=cam.project(x,y,z)
    if(!q||q[3]<.125||q[0]<-20||q[0]>w+20||q[1]<-20||q[1]>cam.h+20)return
    const s=limit(q[2]*.0105,cam.watch>=0?6:1.8,48)
    const angle=heading+cam.yaw
    const turn=Math.atan2(Math.sin(angle),-Math.cos(angle)*Math.max(.45,cam.sp))
    const u=Math.cos(turn),v=Math.sin(turn)
    ink.setTransform(u,v,-v,u,q[0],q[1])
    if(s<4.4&&cam.watch<0){
     ink.fillStyle='#23160a';ink.beginPath();ink.ellipse(0,0,s*.57,s,0,0,7);ink.fill()
     ink.fillStyle='#ecad3d';ink.fillRect(-s*.5,0,s,s*.31)
     ink.fillStyle='#fff9e4b6';ink.fillRect(-s,-.45*s,s*2,s*.39)
    }
    else{
     if(!air){
      ink.fillStyle='#21110048';ink.beginPath();ink.ellipse(s*.11,s*.15,s*.37,s*.7,0,0,7);ink.fill()
     }else{
      ink.fillStyle='#fffdea75'
      for(const side of [1,-1]){
       ink.beginPath();ink.ellipse(side*s*.59,-s*.14,s*(.51+.14*Math.sin(t*79+j)),s*.24,side*.3,0,7);ink.fill()
      }
     }
     ink.drawImage(s<24?art.small.bee0:art.bee0,-s*.82,-s*1.09,s*1.64,s*2.18)
     if(pollen){
      ink.fillStyle='#ffb814'
      for(const side of [1,-1]){ink.beginPath();ink.arc(s*.42*side,s*.2,s*.154,0,7);ink.fill()}
     }
    }
   })
  }
  ink.resetTransform()
 }
 return {render,setLight,dispose(){source=null},name:'Canvas'}
}
