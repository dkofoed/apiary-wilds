// Vertices are homogeneous screen coordinates [x * depth, y * depth, depth].
// Clip before dividing so a corner behind the eye never drops a whole wall.
function structureView(c,w,h,vertex){
 const near=.065
 function clip(vertices){
  const out=[]
  let a=vertices[vertices.length-1]
  for(const b of vertices){
   if((a[2]<near)!==(b[2]<near)){
    const t=(near-a[2])/(b[2]-a[2])
    out.push(a.map((k,i)=>k+(b[i]-k)*t))
   }
   if(b[2]>=near)out.push(b)
   a=b
  }
  return out
 }
 function bounds(vertices){
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(const p of vertices){
   const x=p[0]/p[2],y=p[1]/p[2]
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(right<0||left>w||top>h||bottom<0||left>=right||top>=bottom)return
  return {left,right,top,bottom}
 }
 function extent(q,y,hx,hz,height){
  const cs=Math.cos(q.a),sn=Math.sin(q.a),points=[]
  for(const v of [0,height])for(const x of [-hx,hx])for(const z of [-hz,hz])
   points.push(vertex(q.x+x*cs+z*sn,y+v,q.z+z*cs-x*sn))
  if(points.every(p=>p[2]>=near))return bounds(points)
  const edges=[]
  for(let j=0;j<8;j++)for(const bit of [1,2,4])if(!(j&bit))edges.push(...clip([points[j],points[j+bit]]))
  return bounds(edges)
 }
 function trace(points){
  c.beginPath()
  for(const p of points)c.lineTo(p[0]/p[2],p[1]/p[2])
  c.closePath()
 }
 function triangle(a,b,d,image){
  const points=clip([a,b,d])
  if(points.length<3||!bounds(points))return
  // The affine mapping uses three vertices of the clipped triangle.
  const [A,B,D]=points
  const x=A[0]/A[2],y=A[1]/A[2],bx=B[0]/B[2]-x,by=B[1]/B[2]-y,dx=D[0]/D[2]-x,dy=D[1]/D[2]-y
  const u=B[3]-A[3],v=B[4]-A[4],s=D[3]-A[3],t=D[4]-A[4],det=u*t-v*s
  if(Math.abs(det)<1e-7)return
  const xx=(bx*t-dx*v)/det,xy=(by*t-dy*v)/det,yx=(dx*u-bx*s)/det,yy=(dy*u-by*s)/det
  c.save()
  // Expand internal edges by a fraction of a pixel to hide raster seams.
  c.beginPath()
  const sign=Math.sign(bx*dy-by*dx)
  for(let i=0;i<points.length;i++){
   const p=points[i],q=points[(i+1)%points.length]
   const x=p[0]/p[2],y=p[1]/p[2],dx=q[0]/q[2]-x,dy=q[1]/q[2]-y
   const n=sign*1.05/(Math.hypot(dx,dy)||1)
   c.lineTo(x+n*dy,y-n*dx);c.lineTo(x+dx+n*dy,y+dy-n*dx)
  }
  c.closePath();c.clip()
  c.transform(xx,xy,yx,yy,x-xx*A[3]-yx*A[4],y-xy*A[3]-yy*A[4])
  c.drawImage(image,0,0);c.restore()
 }
 const mid=(a,b)=>a.map((v,j)=>(v+b[j])*.5)
 function map(A,B,C,D,image,n){
  if(n){
   const u=mid(A,B),v=mid(B,C),s=mid(C,D),t=mid(D,A),m=mid(u,s)
   map(A,u,m,t,image,n-1);map(u,B,v,m,image,n-1)
   map(t,m,s,D,image,n-1);map(m,v,C,s,image,n-1)
  }else{
   triangle(A,B,D,image);triangle(C,D,B,image)
  }
 }
 function face(vertices,material,shade=0,uv=null,base='#61402c'){
  const points=clip(vertices)
  if(points.length<3)return
  const box=bounds(points)
  if(!box)return
  const textured=material&&typeof material!=='string'&&material.width>0
  c.save()
  trace(points)
  c.fillStyle=textured?base:typeof material==='string'?material:base
  c.fill()
  if(textured||typeof material!=='string'||material.length!==9){
   c.strokeStyle=c.fillStyle;c.lineWidth=.85;c.lineJoin='round';c.stroke()
  }
  if(textured){
   c.clip()
   const coords=uv||[[0,0],[material.width,0],[material.width,material.height],[0,material.height]]
   const pts=vertices.map((p,i)=>p.concat(coords[i]))
   const size=Math.max(box.right-box.left,box.bottom-box.top)
   if(pts.length===3)triangle(...pts,material)
   else{
    const depths=vertices.map(p=>p[2]),ratio=Math.max(...depths)/Math.max(near,Math.min(...depths))
    const n=size>470&&ratio>1.25?2:size>180&&ratio>1.18?1:0
    map(...pts,material,n)
   }
  }
  if(shade){
   trace(points);c.fillStyle='rgba(28,19,13,'+shade+')';c.fill()
  }
  c.restore()
 }
 return {vertex,extent,face}
}

// Roof courses are laid parallel to the ridge in local space.
let roofTiles
function cottageRoof(){
 if(roofTiles)return roofTiles
 const canvas=roofTiles=document.createElement('canvas'),g=canvas.getContext('2d'),r=rng(4921)
 canvas.width=512;canvas.height=384
 g.fillStyle='#552f21';g.fillRect(0,0,512,384)
 for(let j=15;j>=0;j--){
  const y=24*j
  for(let i=-1;i<16;i++){
   const x=i*32+j%2*16,light=Math.round(120+r()*44)
   const grad=g.createLinearGradient(x,y,x,y+24)
   grad.addColorStop(0,'#612712');grad.addColorStop(.65,'rgb('+light+',65,39)');grad.addColorStop(.98,'rgb('+(light+35)+',88,55)')
   g.fillStyle=grad;g.fillRect(x,y,31.3,22.5)
   g.fillStyle='#ffcd8c69';g.fillRect(x,y+21,30,1.2)
   for(let n=0;n<15;n++){
    g.fillStyle=r()<.5?'#00000019':'#ffcb981e'
    g.fillRect(x+r()*29,y+6+r()*14,2+r()*3,1.7)
   }
  }
 }
 return canvas
}
function baseShadow(view,q,ground,x,z){
 const cs=Math.cos(q.a),sn=Math.sin(q.a)
 const pt=(u,v)=>view.vertex(q.x+cs*u+sn*v,ground,q.z-sn*u+cs*v)
 for(const [k,tone] of [[1.18,'#18170b08'],[1.14,'#18170b0c'],[1.10,'#18170b12'],[1.07,'#18170b18'],[1.04,'#18170b21'],[1.02,'#18170b33'],[1.005,'#18170b44']]){
  const a=x*k,b=z*k
  view.face([pt(-a,-b),pt(a,-b),pt(a,b),pt(-a,b)],tone)
 }
}
// The cottage uses the original lodge artwork as a texture atlas. All
// four elevations, the stone footing and both roof pitches share one frame.
function drawCabin(view,q,ground,X,Z,eye,image){
 const cs=Math.cos(q.a),sn=Math.sin(q.a)
 const u=(X-q.x)*cs-(Z-q.z)*sn,v=(X-q.x)*sn+(Z-q.z)*cs,y=eye-ground
 const pt=(x,h,z)=>view.vertex(q.x+x*cs+z*sn,ground+h,q.z+z*cs-x*sn)
 const {face}=view
 const L=2.12,D=2,E=2.82,R=4.78
 const facade=[[228,202],[459,226],[466,409],[224,432]]
 const logs=[[40,256],[193,223],[193,435],[40,412]]
 const gable=[[228,202],[364,82],[459,226]]
 const tile=cottageRoof()
 const wood='#43291d'
 // A continuous stone sill reaches just below grade.
 for(const side of [-1,1]){
  const x=side*L,z=side*D
  if(side*u>L){
   face([pt(x,E,z),pt(x,E,-z),pt(x,-.035,-z),pt(x,-.035,z)],image,side>0?.19:.02,logs)
  }
  if(side*v>D){
   face([pt(-x,E,z),pt(x,E,z),pt(x,-.035,z),pt(-x,-.035,z)],image,side>0?0:.2,side>0?facade:logs)
   face([pt(-x,E,z),pt(0,R,z),pt(x,E,z)],image,side>0?0:.2,gable)
  }
 }
 // Extended eaves, underside and fascia are solid even at bee height.
 for(const side of [-1,1]){
  const x=side*2.36,e=E-.22
  const roof=[pt(0,R,-2.25),pt(0,R,2.25),pt(x,e,2.25),pt(x,e,-2.25)]
  if(y-R+side*u*(R-e)/2.36>=0)face(roof,tile,side>0?.24:0,null,'#923b23')
  else if(side*u>L||Math.abs(v)>D){
   if(side*u>L)face([pt(x,e,-2.25),pt(x,e,2.25),pt(side*L,E,2.25),pt(side*L,E,-2.25)],wood)
   const z=v>0?1:-1
   if(Math.abs(v)>D)face([pt(x,e,z*2.25),pt(0,R,z*2.25),pt(0,R,z*D),pt(x,e,z*D)],wood)
  }
  if(side*u>2.36)face([pt(x,e,-2.25),pt(x,e,2.25),pt(x,e-.115,2.25),pt(x,e-.115,-2.25)],wood)
  if(Math.abs(v)>2.25){
   const z=Math.sign(v)*2.25
   face([pt(0,R,z),pt(x,e,z),pt(x,e-.115,z),pt(0,R-.115,z)],'#855335')
  }
 }
 if(v>D){
  for(let k=0;k<2;k++){
   const a=D+.22*k,b=a+.22,t=.26-.13*k
   if(y>t)face([pt(-.67,t,a),pt(.67,t,a),pt(.67,t,b),pt(-.67,t,b)],'#bcab95')
   if(v>b)face([pt(-.67,t,b),pt(.67,t,b),pt(.67,-.01,b),pt(-.67,-.01,b)],'#6d5b4b')
   if(Math.abs(u)>.67){
    const x=Math.sign(u)*.67
    face([pt(x,t,a),pt(x,t,b),pt(x,-.01,b),pt(x,-.01,a)],'#4d4136')
   }
  }
 }
}
