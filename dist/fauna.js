// Local axes are forward, up and right. A small shared depth buffer resolves
// antlers, legs and overlapping coats from any camera angle, including overhead.
const fauna=(()=>{
 const {sin,cos,floor,ceil,hypot,sqrt,min,max,imul,PI}=Math
 const N=512,canvas=document.createElement('canvas')
 canvas.width=canvas.height=N
 const c=canvas.getContext('2d',{willReadFrequently:true})
 const pool=new Map(),depth=new Float32Array(N*N),v=new Float32Array(2*20*6)
 const black=0x241d1a,nose=0x191515,ivory=0xffefd0,white=0xfff8e9,bone=0xd8b47d
 const height=new Float32Array(2*20*6)
 let wet,pixels,W,left,top,zoom,lod,n,project,X,Y,Z,scale,sn,cs,slope,crossSlope,head
 function tri(i,j,k){
  const a=v[i],b=v[i+1],d=v[j],e=v[j+1],f=v[k],g=v[k+1]
  if(wet&&height[i]<0&&height[j]<0&&height[k]<0)return
  const det=(e-g)*(a-f)+(f-d)*(b-g)
  if(!(Math.abs(det)>.03))return
  const x0=max(0,ceil(min(a,d,f))),x1=min(W-1,floor(max(a,d,f)))
  const y0=max(0,ceil(min(b,e,g))),y1=min(W-1,floor(max(b,e,g)))
  if(x1<x0||y1<y0)return
  const ux=(e-g)/det,uy=(f-d)/det,vx=(g-b)/det,vy=(a-f)/det
  const z=v[k+2],z1=v[i+2]-z,z2=v[j+2]-z
  for(let y=y0;y<=y1;y++){
   let u=(x0-f)*ux+(y-g)*uy,t=(x0-f)*vx+(y-g)*vy,h=y*W+x0
   for(let x=x0;x<=x1;x++,h++,u+=ux,t+=vx){
    const q=1-u-t
    if(u<-.0001||t<-.0001||q<-.0001)continue
    const dz=z+u*z1+t*z2
    if(dz>=depth[h]||(wet&&height[i]*u+height[j]*t+height[k]*q<0))continue
    depth[h]=dz
    const grain=lod>1?((imul((x*73856093)^(y*19349663),2246822519)>>>28)-7.5)*.91:0
    const r=u*v[i+3]+t*v[j+3]+q*v[k+3]+grain
    const green=u*v[i+4]+t*v[j+4]+q*v[k+4]+grain
    const blue=u*v[i+5]+t*v[j+5]+q*v[k+5]+grain
    pixels[h]=0xff000000|min(255,max(0,r))|(min(255,max(0,green))<<8)|(min(255,max(0,blue))<<16)
   }
  }
 }
 function vertex(i,x,y,z,nx,ny,nz,coat){
  if(head){
   const h=head,dx=x*h.cp-y*h.sp,xx=nx*h.cp-ny*h.sp
   y=h.y+y*h.cp+x*h.sp;x=h.x+dx*h.cy-z*h.sy;z=h.z+z*h.cy+dx*h.sy
   ny=ny*h.cp+nx*h.sp;nx=xx*h.cy-nz*h.sy;nz=nz*h.cy+xx*h.sy
  }
  if(wet)height[i]=y
  const p=project(X+(sn*x+cs*z)*scale,Y+(y+slope*x+crossSlope*z)*scale,Z+(sn*z-cs*x)*scale)
  if(!p){v[i]=NaN;return}
  v[i]=(p[0]-left)*zoom;v[i+1]=(p[1]-top)*zoom;v[i+2]=p[3]
  const sun=ny*.79-(sn*nx+cs*nz)*.53+(cs*nx-sn*nz)*.29
  const light=.72+.19*ny+.31*max(0,sun)
  v[i+3]=(coat>>16)*light*1.04
  v[i+4]=(coat>>8&255)*light
  v[i+5]=(coat&255)*light*(1-.065*sun)
 }
 // Loft ellipses along each anatomical centreline. Each station is
 // [forward, height, lateral offset, profile radius, half width, coat].
 function loft(rings,col,sides=n){
  for(let j=0;j<rings.length;j++){
   const r=rings[j],a=rings[j-1]||r,b=rings[j+1]||r
   const dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy)||.001
   const tx=dx/len,ty=dy/len
   const rr=r[3],ww=r[4]??rr,palette=r[5]??col
   const dr=(b[3]-a[3])/len,dw=((b[4]??b[3])-(a[4]??a[3]))/len
   const offset=(j&1)*sides*6,prev=sides*6-offset
   for(let m=0;m<sides;m++){
    const ang=m*2*PI/sides,up=cos(ang),side=sin(ang),k=dr*up*up+dw*side*side,norm=1/sqrt(1+k*k)
    const color=typeof palette==='number'?palette:up<-.46?palette[1]:up>.54?palette[2]:palette[0]
    vertex(offset+6*m,r[0]-ty*rr*up,r[1]+tx*rr*up,r[2]+ww*side,(-ty*up-tx*k)*norm,(tx*up-ty*k)*norm,side*norm,color)
   }
   if(j)for(let m=0;m<sides;m++){
    const i=m*6,h=((m+1)%sides)*6
    tri(prev+i,offset+i,offset+h);tri(prev+i,offset+h,prev+h)
   }
  }
 }
 function oval(x,y,z,u,v,w,coat,sides=n){
  const pts=[],l=lod>1?8:lod?6:4
  for(let i=0;i<=l;i++){
   const a=i*PI/l
   pts.push([x-u*cos(a),y,z,v*sin(a),w*sin(a)])
  }
  loft(pts,coat,sides)
 }
 function pivot(x,y,z,pitch,yaw){head={x,y,z,cp:cos(pitch),sp:sin(pitch),cy:cos(yaw),sy:sin(yaw)}}
 function eyes(x,y,z,r){
  for(const s of [-1,1]){
   oval(x,y,z*s,r,r*1.06,r*.83,0x120f0c,7)
   if(lod)oval(x+.42*r,y+.41*r,(z+.57*r)*s,r*.23,r*.23,r*.19,white,5)
  }
 }
 const lift=(p,m)=>max(0,sin(p))*m
 // The body follows the local tangent plane. Correct each planted foot
 // for the remaining curvature before adding the animated stride.
 function footOffset(x,z){
  const ground=wilds.ground(X+(sn*x+cs*z)*scale,Z+(sn*z-cs*x)*scale)
  return clamp((ground-Y)/scale-slope*x-crossSlope*z,-.18,.18)
 }
 function fox(a){
  const w=a.walk,p=a.phase,f=a.nod,t=a.breath
  const coat=[0xcd5924,0xf3d4a4,0xbf481d],red=0xd46527
  const y=.348+.006*sin(t)+.017*w*sin(p*2)
  loft([[-.34,y,0,.006],[-.268,y,0,.11,.085],[-.173,y,0,.124,.093],[0,y+.004,0,.108,.081],[.178,y,0,.129,.094],[.272,y+.01,0,.106,.077],[.32,y+.025,0,.014]],coat)
  const h=.072*sin(t*1.5)+w*.036*sin(p)
  loft([[-.216,y+.04,0,.033],[-.32,y+.025,h*.18,.071],[-.454,y-.069+w*.05,h*.6,.099,.084],[-.587,y-.144+w*.084,h,.092,.084],[-.69,y-.162+w*.10,h*1.13,.063,.061,ivory],[-.788,y-.143+w*.10,h*1.32,.001,.001,white]],0xb55023)
  for(const s of [-1,1])for(const front of [false,true]){
   const j=p+(s<0?PI:0)+(front?PI:0),x=front?.215:-.231,z=s*.061
   const step=cos(j)*w*.151,dy=lift(j,w)*.081+footOffset(x+step+.013,z)
   loft([[x,y+.075,z,.01],[x,y-.017,z,.071,.041],[x+(front?-.045:.035)+step*.24,.211+dy*.51,z,.042,.03],[x+(front?-.009:-.047)+step*.63,.127+dy,z,.024,.024,black],[x+step,.027+dy,z,.017,.018,black]],red,7)
   oval(x+step+.013,.019+dy,z,.041,.022,.026,black,6)
  }
  const x=.309+.065*f,yh=y+.115-.305*f+.038*a.alert
  loft([[.174,y-.018,0,.083],[.238,y+.04-.12*f,0,.104,.079],[x,yh,0,.073,.068]],coat)
  pivot(x,yh,0,-.052-.69*f+.02*sin(t),a.gaze)
  loft([[-.081,0,0,.002],[-.04,.016,0,.077,.073],[.028,.012,0,.095,.082],[.082,-.004,0,.07,.068],[.128,-.039,0,.037,.043],[.18,-.05,0,.023,.024]],coat)
  oval(.176,-.047,0,.021,.016,.022,nose,8)
  eyes(.083,.012,.061,.011)
  for(const s of [-1,1]){
   const z=.054*s
   loft([[-.021,.06,z,.045,.036],[-.039,.125,z*1.24,.026,.022],[-.048,.18,z*1.5,.001,.001,black]],0x9d3d1a,8)
   loft([[.02,.085,z,.005,.027],[-.012,.128,z*1.24,.006,.015],[-.034,.162,z*1.45,.001]],0x4b2420,6)
   loft([[.027,-.044,z,.031,.018],[.08,-.038,z,.017,.011],[.146,-.066,z*.53,.01,.003]],ivory,6)
  }
 }

 function antler(s){
  const z=s*.108
  loft([[.005,.085,z*.64,.022],[.065,.248,z*.97,.018],[-.072,.353,z*1.58,.017],[-.211,.444,z*2.12,.014],[-.34,.562,z*1.76,.009],[-.39,.635,z*1.42,.001]],bone,6)
  const tine=(x,y,l,len,dx)=>loft([[x,y,z*l,.013],[x+dx*.64,y+len*.44,z*(l+.28),.01],[x+dx,y+len,z*(l+.17),.001]],bone,5)
  tine(.04,.20,1,.118,.176);tine(-.07,.35,1.58,.201,.084);tine(-.21,.441,2.11,.223,.063);tine(-.337,.56,1.76,.14,.037)
 }
 function ungulate(a){
  const elk=a.pic==='elk',goat=a.pic==='goat'
  const w=a.walk,p=a.phase,t=a.breath,f=a.nod,alert=a.alert
  const coat=goat?[0xece7d6,0xbaab98,0xfff9e7]:elk?[0x9c6843,0xb58b65,0x845736]:[0xb47a4b,0xefcf9f,0x9b5a36]
  const neck=elk?[0x583628,0x39271f,0x674332]:coat,leg=elk?0x61412d:goat?0xd8cbb8:0x9b6742
  const drop=goat?.133:0,y=.825-drop+.009*sin(t)+w*(.027*sin(2*p)+.014*cos(p))
  const bulk=goat?1.12:1
  loft([[-.521,y,0,.007],[-.46,y+.01,0,.158,.138],[-.312,y,0,.199*bulk,.16],[-.09,y-.012,0,.18*bulk,.132],[.125,y-.011,0,.203*bulk,.164],[.32,y,0,.216,.156],[.443,y+.026,0,.153,.129],[.468,y+.052,0,.03]],coat)
  const up=alert*.124+(goat?.075:0)
  loft([[-.422,y+.096,0,.038],[-.525,y+.028+up,0,.054,.041],[-.584,y-.076+up*1.75,0,.006]],goat?white:[0xa16c4b,ivory,0x8d603c],8)
  for(const s of [-1,1])for(const front of [true,false]){
   const phase=p+(s<0?PI:0)+(front?PI*.84:0)
   const step=.235*w*cos(phase),bend=lift(phase,w)
   const x=front?.323:-.357,z=s*.108
   const ankle=x+step,heel=ankle-.036,k=bend*.14+footOffset(ankle+.014,z)
   loft([[x,y+.119,z,.026],[x,y-.036,z,.115,.073],[x+(front?-.051:.078)+step*.24,y-.18,z,.081,.057],[x+(front?.017:-.095)+step*.49+.049*bend,.341-drop*.48+k*.76,z,.037,.029],[x+(front?.023:-.089)+step*.61+.04*bend,.304-drop*.48+k*.8,z,.042,.035],[heel,.112+k,z,.023],[heel+.013,.087+k,z,.027],[ankle,.047+k,z,.017]],leg,lod>0?9:6)
   loft([[ankle-.017,.078+k,z,.022],[ankle+.001,.039+k,z,.033,.029],[ankle+.014,.004+k,z,.043,.036]],black,6)
  }
  const x=.522+.141*f-.066*alert,hy=y+.304-(.89-drop)*f+.099*alert+.012*cos(t)
  loft([[.243,y+.011,0,.139,.139],[.377,y+.088-.18*f,0,goat?.168:.151,.135],[(x+.357)*.5,(hy+y+.067)*.5,0,.112,.099],[x,hy,0,.092,.083]],neck)
  pivot(x,hy,0,-.24-.713*f+.081*alert+.017*sin(t),a.gaze)
  loft([[-.097,0,0,.003],[-.028,.032,0,.112,.093],[.069,.021,0,.118,.09],[.151,-.022,0,.075,.063],[.241,-.046,0,.051,.049],[.268,-.057,0,.02]],goat?coat:elk?[0x785239,0xac8c6b,0x573421]:[0xbb8252,ivory,0x8b5233])
  oval(.245,-.04,0,.037,.028,.051,goat?0x685449:0x29201b,8)
  if(goat)loft([[.136,-.079,0,.031],[.115,-.14,0,.03],[.087,-.197,0,.002]],ivory,6)
  eyes(.094,.045,.078,.018)
  for(const s of [-1,1]){
   const dy=.075*alert+.014*cos(t*3.6+s)
   loft([[-.017,.088,s*.068,.019],[-.073,.127+dy*.54,s*.127,.037,.036],[-.14,.164+dy,s*.179,.002]],leg,8)
   if(lod)loft([[.003,.106,s*.075,.004],[-.044,.136+dy*.55,s*.133,.013,.023],[-.123,.166+dy,s*.174,.001]],0xe3b9a2,6)
   if(elk)antler(s)
   if(goat)loft([[.024,.091,s*.046,.024],[-.014,.204,s*.056,.014],[-.087,.28,s*.062,.003]],black,7)
  }
 }
 function rabbit(a){
  const h=lift(a.phase,a.walk),y=.138+.094*h+.004*sin(a.breath*2)
  const fur=[0x957456,0xe0cbac,0x7e624d]
  loft([[-.186,y,0,.009],[-.131,y+.024,0,.098,.086],[-.063,y+.017,0,.116,.093],[.027,y,0,.098,.077],[.132,y+.012,0,.073,.057],[.159,y+.033,0,.003]],fur)
  oval(-.179,y-.006,0,.049,.041,.039,ivory)
  for(const s of [-1,1]){
   const z=s*.061
   oval(-.079,y-.037,z,.078,.091,.045,fur)
   const x=-.094-h*.118,foot=y-.115+footOffset(x+.108,z),paw=y-.115+footOffset(.147+.077*h,z)
   loft([[-.063,y-.045,z,.037],[x,foot+.023,z,.024],[x+.108,foot-.009,z,.014]],0xb79a79,7)
   loft([[.084,y+.023,z,.034],[.068,y-.071,z,.019],[.103+.071*h,paw,z,.017],[.147+.077*h,paw-.012,z,.012]],0xb69773,7)
  }
  pivot(.128,y+.066-.108*a.nod+.037*a.alert,0,-.02-.62*a.nod,a.gaze)
  loft([[-.061,0,0,.013],[.001,.023,0,.075,.072],[.053,.012,0,.072,.06],[.113,-.012,0,.026,.033],[.12,-.013,0,.003]],fur)
  oval(.111,-.007,0,.013,.009,.014,0x694337,6)
  eyes(.059,.033,.055,.012)
  for(const s of [-1,1]){
   const e=.055+.088*a.walk+.021*sin(2*a.breath+s)-.037*a.alert,z=s*.037
   for(const inner of [false,true]){
    const x=inner?.013:0
    loft([[x,.06,z,.01],[-e*.29+x,.143-e*.22,z*1.32,inner?.009:.019,inner?.021:.031],[-e*.76+x,.219-e*.54,z*1.64,inner?.006:.016,inner?.018:.028],[-e+x,.267-e*.7-(inner?.019:0),z*1.8,.001]],inner?0xc38978:0x705340,7)
   }
  }
 }
 function duck(a){
  const y=.062+.009*sin(a.breath*2),f=a.nod
  const down=[0xa39984,0xe5dfc9,0x534741]
  loft([[-.322,y+.065+f*.111,0,.008,.031],[-.175,y+.024+f*.042,0,.083,.087],[-.056,y,0,.106,.122],[.058,y-.011,0,.111,.113],[.153,y+.015-f*.068,0,.098,.09,0x79402a],[.205,y+.031-f*.076,0,.011,.042,0x78412d]],down)
  for(const s of [-1,1]){
   oval(-.066,y+.037,s*.078,.165,.067,.051,down)
   loft([[-.19,y+.041,s*.111,.005],[-.129,y+.039,s*.125,.019,.008],[-.052,y+.027,s*.124,.016,.005],[.005,y+.026,s*.111,.002]],0x244986,6)
  }
  const hy=y+.195-f*.277+.011*sin(a.phase)
  loft([[.123,y+.003,0,.085],[.141,y+.088-.136*f,0,.066],[.16,y+.102-.16*f,0,.061,.06,white],[.174,y+.124-.193*f,0,.056,.051,0x134f3a],[.178,hy,0,.066,.06,0x0c513e]],0x723820)
  pivot(.176,hy,0,-.052-1.14*f,a.gaze)
  oval(.006,0,0,.092,.082,.076,[0x105844,0x0c3929,0x197056])
  loft([[.064,-.01,0,.024,.037],[.13,-.021,0,.012,.031],[.184,-.029,0,.003,.014]],0xf1b632,8)
  eyes(.045,.018,.065,.009)
 }
 function draw(ctx,a,p,camera,ground,ratio=1){
  const kind=a.pic
  wet=kind==='duck'
  scale=kind==='elk'?1.27:kind==='goat'?.97:kind==='duck'?1.25:1
  const radius=({fox:.92,doe:1.22,rabbit:.43,elk:1.97,duck:.55,goat:1.14})[kind]
  const center=camera(a.x,ground+a.size*.5,a.z)
  if(!center||center[3]<.13)return
  const span=radius*center[2]*2.28
  if(span<4)return
  W=min(N,max(32,32*ceil(span*ratio*1.19/32)))
  zoom=W/span;left=center[0]-span*.5;top=center[1]-span*.5
  if(!pool.has(W)){
   const image=c.createImageData(W,W)
   pool.set(W,{image,rgba:new Uint32Array(image.data.buffer)})
  }
  const buffer=pool.get(W)
  pixels=buffer.rgba;pixels.fill(0);depth.fill(1e6,0,W*W)
  project=camera;X=a.x;Y=ground;Z=a.z;sn=sin(a.yaw);cs=cos(a.yaw)
  slope=wet?0:clamp(wilds.ground(X+sn*.5,Z-cs*.5)-wilds.ground(X-sn*.5,Z+cs*.5),-.5,.5)
  crossSlope=wet?0:clamp(wilds.ground(X+cs*.5,Z+sn*.5)-wilds.ground(X-cs*.5,Z-sn*.5),-.5,.5)
  head=null;lod=W>220?2:W>89?1:0;n=lod===2?16:lod?10:6
  if(kind==='fox')fox(a)
  else if(kind==='rabbit')rabbit(a)
  else if(kind==='duck')duck(a)
  else ungulate(a)
  c.putImageData(buffer.image,0,0)
  ctx.drawImage(canvas,0,0,W,W,left,top,span,span)
 }
 return {draw}
})()

