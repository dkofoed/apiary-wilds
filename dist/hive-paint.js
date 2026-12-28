// Shared by the classic inspection scripts and the optional world module.
// Bake each stand's three boards once, even after changing the stack.
globalThis.hivePaint??=(()=>{
 const colors=['#eba031','#f7ebd4','#719791','#bf603c','#7e96a5','#d9b856']
 const cache=[]
 function panels(id){
  const color=colors[id]
  return cache[id]??={
   side:board(id+20,color,'side'),
   paint:board(id+84,color,'end'),
   front:board(id+418,color,'end','0'+(id+1))
  }
 }
 function board(seed,paint,face,sign,metal=false){
  const c=typeof document==='undefined'?new OffscreenCanvas(512,288):document.createElement('canvas')
  c.width=512;c.height=288
  const g=c.getContext('2d'),r=()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
  c.baseColor=paint
  g.fillStyle=paint;g.fillRect(0,0,512,288)
  for(let i=0;i<4300;i++){
   g.fillStyle=r()>.5?'#fffbd318':'#1c0e0614'
   g.fillRect(r()*560-48,r()*288,metal?r()*6:12+r()*120,.5+r()*1.5)
  }
  if(!metal)for(let j=0;j<85;j++){
   const y=r()*290
   g.strokeStyle='#70300923';g.beginPath();g.moveTo(-10,y)
   g.bezierCurveTo(130,y-12*r(),210,y+r()*18,530,y-6*r());g.stroke()
  }
  // Tapered latewood bands wrap around pin knots in the softer grain.
  if(!metal){
   const knotX=65+r()*380,knotY=28+r()*225
   for(let i=0;i<112;i++){
    const y=r()*288
    g.beginPath()
    for(let x=-8;x<=528;x+=8){
     const dx=(x-knotX)/49,dy=(y-knotY)/11
     const bend=8*Math.sign(dy)*Math.exp(-dx*dx-.3*dy*dy)
     g.lineTo(x,y+bend+2.2*Math.sin(x*.015+y*.025)+r()*.45)
    }
    g.lineWidth=.25+r()*1.26;g.strokeStyle=i%4?'#36160232':'#ffe9b52b';g.stroke()
   }
   g.fillStyle='#44230665';g.beginPath();g.ellipse(knotX,knotY,9,2.7,0,0,7);g.fill()
  }else{
   for(let i=0;i<740;i++){
    g.fillStyle=r()<.5?'#12202d21':'#f7f9ff54'
    g.fillRect(r()*560-48,r()*288,14+75*r(),.46)
   }
  }
  const shade=g.createLinearGradient(0,0,0,288)
  for(const [stop,col] of [[0,'#29190690'],[.055,'#36140d18'],[.24,'#ffe09513'],[.97,'#5019030c'],[1,'#3513038c']])shade.addColorStop(stop,col)
  g.fillStyle=shade;g.fillRect(0,0,512,288)
  if(face){
   // The exposed end grain alternates on adjacent faces. Use a narrower
   // UV strip along the longer boards to keep the timber thickness constant.
   const side=face==='side',w=side?19:24
   for(const x of [0,512-w]){
    for(let k=side?1:0;k<8;k+=2){
     const y=k*36,cx=x+w/2,cy=y+18
     g.fillStyle='#61370e58';g.fillRect(x,y,w,36)
     for(let j=0;j<12;j++){
      g.fillStyle=j%3?'#3b190f22':'#ffdc9844'
      g.fillRect(x+r()*w,y,1,36)
     }
     g.strokeStyle='#3a211996';g.lineWidth=1.3;g.strokeRect(x,y,w,36)
     g.fillStyle='#fff3ba8a';g.fillRect(x,y+35,w,1)
     const nail=g.createLinearGradient(cx,cy-5,cx,cy+4)
     nail.addColorStop(0,'#39261b');nail.addColorStop(.38,'#dfd2ae');nail.addColorStop(1,'#543a28')
     g.beginPath();g.arc(cx,cy,4.3,0,7);g.fillStyle=nail;g.fill();g.stroke()
    }
   }
   const grip=g.createLinearGradient(0,64,0,118)
   grip.addColorStop(0,'#160b04f7');grip.addColorStop(.23,'#26160ede')
   grip.addColorStop(.73,'#793f1680');grip.addColorStop(1,'#ffe8b882')
   const span=side?78:96
   g.beginPath();g.moveTo(256-span,64);g.lineTo(256+span,64)
   g.bezierCurveTo(256+span,134,256-span,134,256-span,64)
   g.fillStyle=grip;g.fill()
   g.strokeStyle='#6c351b77';g.lineWidth=2;g.stroke()
   // Chipped paint on the pry edge and the lower lip of the handhold.
   for(let i=0;i<195;i++){
    const lip=i<57,u=r()*2-1
    const x=lip?256+span*u*.75:r()*512
    const y=lip?116-15*u*u+r()*3:(r()<.5?r()*6:287-r()*8)
    g.fillStyle=i%3?'#85532f66':'#ffe1a4a8'
    g.fillRect(x,y,1+r()*8,.4+r()*2)
   }
   if(sign){
    g.fillStyle='#182b2c';g.beginPath();g.roundRect(215,152,82,65,6);g.fill()
    g.strokeStyle='#ecdaaa';g.lineWidth=2;g.stroke()
    g.fillStyle='#fff1c3';g.font='bold 41px sans-serif';g.textAlign='center';g.fillText(sign,256,199)
   }
  }
  return c
 }
 return {panels,board}
})()
