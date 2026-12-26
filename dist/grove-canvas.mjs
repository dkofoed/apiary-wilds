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
 parts.sort((a,b)=>a.p.y-b.p.y||b.d-a.d)
 for(const {p} of parts){
  const {x,y,z,w,d,b,material}=p,x0=x-w/2,x1=x+w/2,z0=z-b/2,z1=z+b/2,Y=y+d/2,L=y-d/2
  const side=wood[material],front=wood[p.face]
  if(Z>z1)face(c,front,at(x0,Y,z1),at(x1,Y,z1),at(x0,L,z1),at(x1,L,z1),.08)
  if(Z<z0)face(c,side,at(x1,Y,z0),at(x0,Y,z0),at(x1,L,z0),at(x0,L,z0),.21)
  if(X>x1)face(c,side,at(x1,Y,z1),at(x1,Y,z0),at(x1,L,z1),at(x1,L,z0),light.dx>0?.32:.07)
  if(X<x0)face(c,side,at(x0,Y,z0),at(x0,Y,z1),at(x0,L,z0),at(x0,L,z1),light.dx>0?.07:.32)
  if(cam.eye>Y)face(c,side,at(x0,Y,z0),at(x1,Y,z0),at(x0,Y,z1),at(x1,Y,z1),.025)
 }
}
export function software(canvas,world,art,wood){
 const c=canvas.getContext('2d'),floor=sheet(1,1),fg=floor.getContext('2d')
 let source,map,N,key,layer,light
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
  const W=Math.ceil(w*.64),H=Math.ceil(h*.64)
  if(floor.width!==W||floor.height!==H){floor.width=W;floor.height=H;map=fg.createImageData(W,H)}
  const pixels=new Uint32Array(map.data.buffer);pixels.fill(0)
  const width=2*extent
  for(let j=0;j<H;j++){
   const ny=(j/H-.5)*h/F,down=sp+ny*cp
   if(down<=0)continue
   const dist=eye/down,forward=dist*(cp-ny*sp),step=dist*w/(W*F)
   let wx=x+forward*sy-step*W/2*cy,wz=z-forward*cy-step*W/2*sy
   for(let i=0;i<W;i++,wx+=step*cy,wz+=step*sy){
    if(Math.abs(wx)>=extent||wz>=extent||wz< -14||wz< -4&&wz<bank(wx))continue
    const color=source[Math.floor((.5+wz/width)*N)*N+Math.floor((.5+wx/width)*N)]
    const noise=texture[((wz*165&511)<<9)+(wx*165&511)]
    pixels[j*W+i]=color+Math.max(-Math.min(255&color,255&(color>>8),255&(color>>16)),Math.min(noise,255-Math.max(255&color,255&(color>>8),255&(color>>16))))*65793
   }
  }
  fg.putImageData(map,0,0)
 }
 function render(cam,t){
  const {w,h,sy,cy}=cam
  const id=[cam.x,cam.z,cam.yaw,cam.pitch,cam.eye,w,h].join()
  if(key!==id){
   ground(cam)
   key=id
   if(!layer||layer.width!==w||layer.height!==h)layer=sheet(w,h)
   const g=layer.getContext('2d')
   g.clearRect(0,0,w,h);g.drawImage(floor,0,0,w,h)
   const list=[]
   for(const p of world.plants){
    const dx=p.x-cam.x,dz=p.z-cam.z,d=dx*sy-dz*cy
    if(d<.03||d>7&&p.type==='tuft'||Math.abs(dx*cy+dz*sy)>d*w/cam.F*.7+p.w)continue
    const q=cam.project(p.x,0,p.z),a=cam.project(p.x,p.h,p.z)
    if(!q||!a||q[1]<0||a[1]>h)continue
    list.push({p,q,a,d})
   }
   for(const hive of world.hives)list.push({hive,d:(hive.x-cam.x)*sy-(hive.z-cam.z)*cy})
   for(const item of list.sort((a,b)=>b.d-a.d)){
    if(item.hive){hive(g,item.hive,cam,wood,light);continue}
    const {p,q,a,d}=item,bw=p.w*q[2],bh=q[1]-a[1]
    const sway=p.h<.55?.048*Math.sin(t*2+p.x*2+p.z+.4*Math.sin(p.k)):0
    g.setTransform(1,0,sway,1,q[0],q[1])
    g.globalAlpha=limit(1.4-d*.021,.66,1)
    g.drawImage(art[p.type],-bw/2,-bh,bw,bh*1.019);g.resetTransform();g.globalAlpha=1
   }
  }
  c.clearRect(0,0,w,h);c.drawImage(layer,0,0)
  for(const h of world.hives)bees(h,t,(x,y,z,j)=>{
   const q=cam.project(x,y,z)
   if(!q||q[2]>cam.F*5||q[0]<0||q[0]>w||q[1]<0||q[1]>cam.h)return
   const s=limit(q[2]*.009,1,8)
   c.save();c.translate(q[0],q[1]);c.rotate(j+t*2)
   c.fillStyle='#23160a';c.beginPath();c.ellipse(0,0,s*1.22,s*.65,0,0,6.29);c.fill()
   c.fillStyle='#ffbb37';c.fillRect(-.5*s,-s*.53,.51*s,s*1.06)
   c.fillStyle='#fffbdfbb';c.fillRect(-s*.35,-s*1.48,s*.7,s);c.restore()
  })
 }
 return {render,setLight,dispose(){layer=source=null},name:'Canvas'}
}
