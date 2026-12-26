// Local +Z is the nose. Use the same near-plane clipping as the cabins.
const drawPickup=(()=>{
 let badge
 function doorSign(){
  if(badge)return badge
  badge=document.createElement('canvas');badge.width=440;badge.height=126
  const g=badge.getContext('2d')
  g.fillStyle='#124340';g.fillRect(0,0,440,126)
  g.strokeStyle='#eedca4';g.lineWidth=4;g.strokeRect(6,6,428,114)
  g.fillStyle='#ffe7ae';g.textAlign='center';g.font='bold 49px sans-serif'
  g.fillText('APIARY WILDS',220,66)
  g.font='bold 21px sans-serif';g.fillText('F I E L D   S E R V I C E',220,100)
  return badge
 }
 return function(view,q,Y,X,Z,eye,detail){
  const ca=Math.cos(q.a),sa=Math.sin(q.a)
  const U=(X-q.x)*ca-(Z-q.z)*sa,V=(X-q.x)*sa+(Z-q.z)*ca,H=eye-Y
  const pt=(u,y,v)=>view.vertex(q.x+u*ca+v*sa,Y+y,q.z-u*sa+v*ca)
  const poly=(a,color,shade=0)=>view.face(a.map(v=>pt(...v)),color,shade)
  const red='#c04928',paint='#de5a30',sun='#f47f42',jade='#173539',silver='#b3bcba',rubber='#202326',cream='#ffebc3'
  const side=(x,b,t,l,r,k)=>poly([[x,t,l],[x,t,r],[x,b,r],[x,b,l]],k,x<0?.17:0)
  const end=(v,b,t,l,r,k)=>poly([[l,t,v],[r,t,v],[r,b,v],[l,b,v]],k,v<0?.19:0)
  function box(x,y,z,w,h,d,k,top=k){
   const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,a=z-d/2,f=z+d/2
   if(U>r)side(r,b,t,a,f,k)
   if(U<l)side(l,b,t,a,f,k)
   if(V>f)end(f,b,t,l,r,k)
   if(V<a)end(a,b,t,l,r,k)
   if(H>t)poly([[l,t,a],[r,t,a],[r,t,f],[l,t,f]],top)
  }
  function wheel(s,z){
   const n=detail?24:10
   function disc(x,r,k,zc=z,yc=.395){
    const points=[]
    for(let j=0;j<n;j++){
     const a=j*2*Math.PI/n
     points.push([x,yc+Math.sin(a)*r,zc+Math.cos(a)*r])
    }
    poly(points,k)
   }
   const x=s*1.01
   disc(s*.71,.39,'#151b1c')
   if(U*s<.72)return
   for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n
    const arc=(x,v)=>[x,.395+Math.sin(v)*.39,z+Math.cos(v)*.39]
    poly([arc(s*.71,a),arc(x,a),arc(x,b),arc(s*.71,b)],i%2?'#2d3333':'#222829')
   }
   disc(x,.39,rubber);disc(x,.32,'#171d1e');disc(x,.235,silver)
   disc(x,.199,'#485354');disc(x,.133,cream);disc(x,.076,'#9b9e91')
   if(detail)for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    disc(x,.023,'#23292a',z+Math.sin(a)*.166,.395+Math.cos(a)*.166)
   }
  }
  baseShadow(view,q,Y,.94,2.19)
  const s=U>0?1:-1
  for(const z of [-1.41,1.4])wheel(-s,z)
  box(0,.48,0,1.76,.29,4.32,rubber)
  box(0,.795,0,1.89,.69,4.4,paint,sun)
  if(V>2.2){
   end(2.21,.59,1.05,-.91,.91,red)
   end(2.22,.66,1.01,-.62,.62,silver)
   end(2.23,.69,.98,-.59,.59,jade)
   for(let i=0;i<4;i++)end(2.24,.712+i*.075,.725+i*.075,-.58,.58,silver)
   end(2.25,.794,.885,-.12,.12,'#e5a045')
   for(const h of [-.76,.76]){
    end(2.215,.71,1,h-.138,h+.138,rubber)
    end(2.22,.795,.98,h-.111,h+.111,'#ffedbe')
    end(2.22,.74,.769,h-.103,h+.103,'#ff9918')
   }
  }
  if(V< -2.2){
   end(-2.21,.68,.99,-.77,.77,red)
   for(const h of [-.84,.84])end(-2.22,.665,1.065,h-.07,h+.07,'#901923')
   end(-2.23,.965,1.009,-.16,.16,rubber)
  }
  for(const dir of [-1,1])if(V*dir>1.9){
   box(0,.52,2.235*dir,1.98,.158,.195,silver,cream)
   end(2.343*dir,.45,.57,-.18,.18,'#f9bc4e')
  }
  if(Math.abs(U)>.94){
   side(s*.948,.88,.942,-2.195,2.195,cream)
   side(s*.949,.48,.52,-2.17,2.17,red)
   for(const v of [-.425,.88])side(s*.953,.49,1.135,v,v+.018,'#883822')
   side(s*.955,1.007,1.049,-.316,-.078,rubber)
   if(detail)side(s*.96,.581,.857,s>0?.705:-.244,s>0?-.244:.705,doorSign())
  }
  for(const z of [-1.41,1.4])wheel(s,z)
  // Bed liner and two stacks of strapped hive bodies.
  if(H>1.14)poly([[-.86,1.15,-2.13],[.86,1.15,-2.13],[.86,1.15,-.5],[-.86,1.15,-.5]],rubber)
  const load=()=>{
   for(const u of [-s*.397,s*.397]){
    box(u,1.31,-1.41,.68,.34,.79,'#c98139','#fcd07a')
    box(u,1.51,-1.41,.72,.064,.83,silver,cream)
    box(u,1.36,-1.41,.066,.384,.84,'#36433b')
    if(V< -1.82)end(-1.835,1.345,1.377,u-.127,u+.127,'#734021')
   }
  }
  if(V>=-.46)load()
  // Tapered cab, sloped windscreen and cream sun visor.
  const roof=.84
  if(V>.6){
   poly([[-roof,1.76,.605],[roof,1.76,.605],[.89,1.14,1.017],[-.89,1.14,1.017]],jade)
   poly([[-.76,1.71,.65],[.76,1.71,.65],[.819,1.194,.99],[-.819,1.194,.99]],'#476971')
   poly([[-.76,1.71,.65],[.76,1.71,.65],[.77,1.59,.74],[-.79,1.41,.85]],'#91aeb0')
  }
  if(V<-.46){
   end(-.467,1.12,1.77,-.878,.878,red)
   end(-.482,1.21,1.67,-.764,.764,jade)
  }
  if(Math.abs(U)>.82){
   const glass=(u,t,b,l,r,v,k)=>poly([[u,t,l],[u,t,r],[u,b,v],[u,b,l]],k)
   glass(.881*s,1.76,1.135,-.46,.61,1.021,red)
   glass(.89*s,1.712,1.158,-.395,.554,.912,jade)
   glass(.899*s,1.674,1.198,-.349,.509,.839,'#47676a')
   glass(.901*s,1.674,1.53,-.349,.509,.609,'#90a8a3')
   side(.905*s,1.16,1.712,.335,.376,rubber)
   box(s*.99,1.245,.741,.31,.042,.058,rubber)
   box(s*1.135,1.314,.736,.164,.206,.083,jade,silver)
  }
  box(0,1.786,.084,1.826,.094,1.305,cream,'#fff4d5')
  if(V<-.46)load()
 }
})()
