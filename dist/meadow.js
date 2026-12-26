// Landscape textures are built once. Ground shadows stay fixed in the world
// when the player rotates the view or walks between the hives.
function growMeadow(grass,home,plants){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true}),r=rng(4338)
 const n=2048
 canvas.width=canvas.height=n
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  g.save();g.translate(512*(i+i%2),512*(j+j%2));g.scale(i%2?-1:1,j%2?-1:1);g.drawImage(grass,0,0,512,512);g.restore()
 }
 g.fillStyle='#563e0d52';g.fillRect(0,0,n,n)
 function pool(x,z,size,color,depth=1){
  g.save();g.translate(x,z);g.scale(1,depth)
  const glow=g.createRadialGradient(0,0,0,0,0,size)
  glow.addColorStop(0,color);glow.addColorStop(1,color.slice(0,7)+'00')
  g.fillStyle=glow;g.fillRect(-size,-size,2*size,2*size);g.restore()
 }
 for(let i=0;i<450;i++){
  const x=r()*n,z=r()*n,size=40+r()*156,colour=r()<.58?'#152f2484':'#ffd141a3',depth=.6+r()*.7
  for(let dx of [-n,0,n])for(let dz of [-n,0,n]){
   if(x+dx+size<0||z+dz+size*depth<0||x+dx-size>n||z+dz-size*depth>n)continue
   pool(x+dx,z+dz,size,colour,depth)
  }
 }
 for(let k=0;k<72000;k++){
  const x=r()*n,z=r()*n
  g.fillStyle=k%2?'#ead28289':'#38391485';g.fillRect(x,z,.8+r(),1.5*r()+.48)
 }
 return new Uint32Array(g.getImageData(0,0,n,n).data.buffer)
}
// Tufts with shaded roots, highlights on the tips and occasional seed heads.
function grassClump(index){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d'),r=rng(index*3689+145)
 canvas.width=160;canvas.height=105
 const colors=['#a4a038','#878822','#d7c557','#f0ce6a','#c7b438','#7f9322','#acb839','#476125','#e8e793','#7d8d21']
 for(let i=0;i<176;i++){
  const x=25+r()*110,y=97+r()*6,dx=r()*35-12+(x-80)*.21,top=y-10-r()**2*(i<70?79:51)
  const g=c.createLinearGradient(x,y,x+dx,top)
  g.addColorStop(0,'#1f331b00');g.addColorStop(.26,'#374417');g.addColorStop(.7,colors[Math.floor(r()*10)]);g.addColorStop(1,colors[Math.floor(r()*6)])
  c.beginPath();c.moveTo(x-1.6,y);c.quadraticCurveTo(x-1.2,(y+top)*.5,x+dx,top);c.quadraticCurveTo(x+2,(y+top)*.5,x+2.4,y);c.fillStyle=g;c.fill()
  if(i%22===0){c.fillStyle='#ffea9d';c.fillRect(x+dx,top,1.6,4.9)}
 }
 return canvas
}

// Project the six faces of each physical box from a common camera. A face
// that approaches the viewer is split into smaller perspective patches.
function walkHive(c,q,index,project,X,Z,materials,eyeHeight=1.6){
 const cs=Math.cos(q.a),sn=Math.sin(q.a)
 const local=(x,z)=>[(x-q.x)*cs-(z-q.z)*sn,(x-q.x)*sn+(z-q.z)*cs]
 const scale=materials.width||1,tall=materials.height||1,leg=materials.feet||10
 const [u,v]=local(X,Z).map(x=>x/scale)
 const pt=(x,y,z)=>project(q.x+(cs*x*scale+sn*z)*.013,y*.013*tall,q.z+(-sn*x*scale+cs*z)*.013)
 const {wood,dark,metal,rim,wall,side}=materials
 function apply(A,B,C,D,tile,shade){
  if(!(A&&B&&C&&D))return
  const lo=Math.min(A[0],B[0],C[0],D[0]),hi=Math.max(A[0],B[0],C[0],D[0])
  if(hi<0)return
  c.save();c.beginPath();c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);c.lineTo(C[0],C[1]);c.lineTo(D[0],D[1]);c.closePath()
  if(typeof tile==='string'){c.fillStyle=tile;c.fill();c.restore();return}
  const wide=Math.max(hi-lo,Math.abs(A[1]-D[1]))
  // Cover the face, including the anti-aliased edge.
  c.lineWidth=1;c.strokeStyle='#4a2c12';c.stroke();c.clip()
  const delta=Math.abs(A[0]+C[0]-B[0]-D[0])+Math.abs(A[1]+C[1]-B[1]-D[1])
  if(delta<2.5||wide<80){
   const bx=((B[0]-A[0])+(C[0]-D[0]))*.5,by=((B[1]-A[1])+(C[1]-D[1]))*.5
   const dx=((D[0]-A[0])+(C[0]-B[0]))*.5,dy=((D[1]-A[1])+(C[1]-B[1]))*.5
   const ex=1+(delta*.7+1.6)/Math.max(1,Math.hypot(bx,by)),ey=1+(delta*.7+1.6)/Math.max(1,Math.hypot(dx,dy))
   c.save();c.transform(bx,by,dx,dy,(A[0]+C[0]+B[0]+D[0])*.25,(A[1]+C[1]+B[1]+D[1])*.25)
   c.drawImage(tile,-ex*.5,-ey*.5,ex,ey);c.restore()
  }else{
   // Map two affine triangles along their shared diagonal. The triangles
   // meet on identical UV coordinates, including on narrow lettering.
   function tri(a,b,d,top){
    c.save()
    c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.closePath()
    c.clip();c.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1])
    if(!top){c.translate(1,1);c.scale(-1,-1)}
    c.drawImage(tile,0,0,1,1);c.restore()
   }
   c.fillStyle='#be8b57';c.fill()
   tri(A,B,D,true);tri(C,D,B,false)

  }
  if(shade){
   c.fillStyle='rgba(32,20,14,'+shade+')'
   c.beginPath();c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);c.lineTo(C[0],C[1]);c.lineTo(D[0],D[1]);c.closePath();c.fill()
  }
  c.restore()
 }
 function block(x,y,z,w,h,d,front,top=front,other=front){
  const lo=x-w*.5,hi=x+w*.5,a=z+d*.5,b=z-d*.5,f=y+h
  if(u>hi*.013)apply(pt(hi,f,a),pt(hi,f,b),pt(hi,y,b),pt(hi,y,a),other,.33)
  if(u<lo*.013)apply(pt(lo,f,b),pt(lo,f,a),pt(lo,y,a),pt(lo,y,b),other,.015)
  if(v>a*.013)apply(pt(lo,f,a),pt(hi,f,a),pt(hi,y,a),pt(lo,y,a),front,.035)
  if(v<b*.013)apply(pt(hi,f,b),pt(lo,f,b),pt(lo,y,b),pt(hi,y,b),other,.15)
  if(top&&eyeHeight>.013*f*tall)apply(pt(lo,f,b),pt(hi,f,b),pt(hi,f,a),pt(lo,f,a),top,0)
 }
 for(let [x,z] of [[-16,21],[16,21],[16,-21],[-16,-21]].sort((a,b)=>(a[0]-b[0])*u+(a[1]-b[1])*v))block(x,0,z,5.7,leg,6,dark,null)
 block(0,leg-2,0,41,2.3,52,dark,null)
 block(0,leg+.3,3.2,41,1.6,58,wood)
 block(0,leg+1.9,0,40,1.2,50,'#241607',null)
 const ent=!q.owner&&G.hives[index].screen>=G.day?18:12
 for(let x of [-1,1])block(x*(20-ent/2),leg+1.9,0,ent,1.2,51,wood,null)
 let base=leg+3
 for(let k=0;k<(q.boxes||boxCount(G.hives[index]));k++){
  const d=k<2?24:17,j=Math.min(2,k)
  block(0,base,0,40,d,51,wall[j],null,side[j]);base+=d
 }
 block(0,base,0,40,2.4,51,wood,null)
 block(0,base+2.4,0,43,5.4,54,rim,metal)
 if(materials.peak){
  const e=base+7.6,t=e+materials.peak,roof=materials.roof,end=v>=0?27:-27
  const high=eyeHeight/(.013*tall),side=u/.013
  // The two roof planes meet at a ridge. Cull the far slope when viewing
  // the gable from below so the back roofing cannot show through it.
  apply(pt(-22,e,end),pt(0,t,end),pt(22,e,end),pt(0,e,end),materials.paint[1])
  for(const d of [-1,1]){
   if(high-(t+1)+side*d*(t+1-e)/24>0){
    const corners=[pt(0,t+1,-29),pt(d*24,e,-29),pt(d*24,e,29),pt(0,t+1,29)]
    apply(...corners,roof)
    if(d===1)apply(...corners,'#08090948')
    for(let j=-26;j<29;j+=7)apply(pt(0,t+1,j),pt(d*24,e,j),pt(d*24,e,j+.5),pt(0,t+1,j+.5),'#f5eece47')
   }
   const z=Math.sign(end)*29
   apply(pt(0,t+1,z),pt(d*24,e,z),pt(d*24,e-2,z),pt(0,t-1,z),roof)
   apply(pt(0,t-1,z),pt(d*24,e-2,z),pt(d*24,e-2.6,z),pt(0,t-1.6,z),dark)
  }
 }
 if(!q.owner&&G.hives[index].shade>=G.day)block(0,base+7.8,0,53,1,62,wood)
}


function trailWeek(){return Math.floor((G.day-1)/7)}
const patchNames=['Daisies','Lupines','Poppies']
function wildTrail(){
 const r=stream(G.seed,trailWeek(),482)
 const order=shuffle([0,1,2],r)
 return [-1.28,1.41,3.08].map((a,j)=>{
  const d=3.65+r()*1.5,theta=a+(r()-.5)*.86
  return {x:Math.sin(theta)*d,z:Math.cos(theta)*d,size:.95,id:order[j],patch:true}
 })
}
function marks(){
 G.bloomMap??={}
 return G.bloomMap[trailWeek()]??=[]
}
function flagPatch(p){
 const picked=marks()
 if(picked.includes(p.id))return
 picked.push(p.id)
 const count=picked.length
 if(count===3){
  const weaker=G.hives.filter(h=>h.bees).sort((a,b)=>total(a,'h')-total(b,'h'))[0]
  G.supplies++
  if(weaker){
   weaker.returns=Math.max(weaker.returns,G.day+2)
   memo(weaker,'Forage trail completed. Three days of extra forage and one supply.')
  }
  tally('trail')
  say('Trail complete · +1 supply'+(weaker?' · Extra forage for '+weaker.name:''))
  chime(665,.32);setTimeout(()=>chime(885,.22),120);setTimeout(()=>chime(1320,.48),300)
 }else{
  note('Mapped '+patchNames[p.id].toLowerCase()+' on the forage trail.')
  say(patchNames[p.id]+' mapped · '+count+' / 3');chime(580+count*120,.28)
 }
 save()
}

