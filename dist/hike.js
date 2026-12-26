// Shared collision geometry, rebuilt on each terrain cell crossing.
const hike=(()=>{
 const {floor,min,max,hypot,ceil,abs}=Math,grid=new Map(),wet={label:'Shoreline'}
 const key=(i,j)=>i*65537+j
 let ref
 function refresh(home){
  if(ref===wilds.trees)return
  ref=wilds.trees;grid.clear()
  function add(q,r,h,label){
   const a={x:q.x,z:q.z,r,h,label}
   for(let i=floor((q.x-r-1)/4);i<=floor((q.x+r+1)/4);i++)
    for(let j=floor((q.z-r-1)/4);j<=floor((q.z+r+1)/4);j++){
     const k=key(i,j)
     if(!grid.has(k))grid.set(k,[])
     grid.get(k).push(a)
    }
  }
  for(const q of ref){
   if(q.bed||wilds.land(q.x,q.z)<.04)continue
   const h=q.size
   if(q.solid){add(q,Math.max(.01,q.solid-.29),h,q.pic==='rocks'?'Rock':q.pic==='fir'?'Tree':'Shrub');continue}
   if(q.pic==='rocks')add(q,max(.35,.77*h),h,'Rock')
   if(q.pic==='lodge')add(q,3.25,h,'Cabin')
   if(['cherry','fir','oak'].includes(q.pic))add(q,max(.37,h*(q.pic==='fir'?.076:.084)),h,'Tree')
  }
  for(const q of home)add(q,.34,1.52,'Hive')
  for(const q of wilds.plots){
   const dim=hardware.dimensions(q)
   add(q,.49*dim.width,dim.height,'Hive')
  }
 }
 function blocked(x,z,pad=.29,flight=0){
  if(!flight){
   const level=wilds.land(x,z)
   if(level<.14+pad*.18)return wet
   if(level<.7&&(wilds.land(x-pad,z)<.075||wilds.land(x+pad,z)<.075||wilds.land(x,z-pad)<.075||wilds.land(x,z+pad)<.075))return wet
  }
  const truck=wilds.pickup
  if(abs(x-truck.x)<3.2&&abs(z-truck.z)<3.2&&flight<truck.height+.12){
   const c=Math.cos(truck.a),s=Math.sin(truck.a),dx=x-truck.x,dz=z-truck.z
   const u=c*dx-s*dz,v=s*dx+c*dz,a=max(-.98,min(.98,u)),b=max(-2.32,min(2.32,v))
   if((a-u)**2+(b-v)**2<=pad*pad)return {x:truck.x+c*a+s*b,z:truck.z-s*a+c*b,label:'Truck',h:truck.height}
  }
  const shed=cedarLayout.shed
  if(abs(x-shed.x)<2.6&&abs(z-shed.z)<2.6&&flight<shed.height+.1){
   const dx=x-shed.x,dz=z-shed.z,c=Math.cos(shed.a),s=Math.sin(shed.a)
   const u=c*dx-s*dz,v=s*dx+c*dz
   const a=max(-1.26,min(1.26,u)),b=max(-.94,min(1.2,v))
   if((a-u)**2+(b-v)**2<pad*pad||a===u&&b===v)return {x:shed.x+c*a+s*b,z:shed.z-s*a+c*b,label:'Shed',h:shed.height}
  }
  const list=grid.get(key(floor(x/4),floor(z/4)))
  if(list)for(const a of list)if(flight<a.h+.1&&(x-a.x)**2+(z-a.z)**2<(a.r+pad)**2)return a
  return null
 }
 function move(x,z,u,v,pad=.29,flight=0){
  const steps=max(1,ceil(hypot(u,v)/.12))
  u/=steps;v/=steps
  let hit=''
  for(let i=0;i<steps;i++){
   const a=blocked(x+u,z+v,pad,flight)
   if(!a){x+=u;z+=v;continue}
   hit=a.label
   let nx=x-a.x,nz=z-a.z
   if(a===wet){nx=wilds.land(x+.09,z)-wilds.land(x-.09,z);nz=wilds.land(x,z+.09)-wilds.land(x,z-.09)}
   const n=hypot(nx,nz)||1;nx/=n;nz/=n
   const d=min(0,nx*u+nz*v)
   const px=x+u-d*nx,pz=z+v-d*nz
   if(!blocked(px,pz,pad,flight)){x=px;z=pz}
   else if(!blocked(x+u,z,pad,flight))x+=u
   else if(!blocked(x,z+v,pad,flight))z+=v
   else break
  }
  return {x,z,hit}
 }
 function line(a,b,pad=.42){
  const u=b.x-a.x,v=b.z-a.z,m=ceil(hypot(u,v)/.19)
  for(let i=1;i<=m;i++)if(blocked(a.x+i*u/m,a.z+i*v/m,pad))return false
  return true
 }
 // Weighted A* prefers footpaths, avoids tight gaps and penalises steep climbs.
 function plan(start,dest,stand){
  const step=.62,D=hypot(dest.x-start.x,dest.z-start.z)
  const size=2*ceil(min(112,D+21)/step)+1,mid=size>>1
  const cost=new Float32Array(size*size),prev=new Int32Array(cost.length),pass=new Int8Array(cost.length)
  const heap=[],dirs=[1,-1,size,-size,size+1,size-1,-size+1,-size-1]
  const wx=k=>start.x+((k%size)-mid)*step,wz=k=>start.z+(floor(k/size)-mid)*step
  const remaining=k=>hypot(dest.x-wx(k),dest.z-wz(k))
  const root=mid*size+mid
  const safe=k=>{
   if(!pass[k])pass[k]=blocked(wx(k),wz(k),.44)?-1:1
   return pass[k]>0
  }
  function push(k,f){
   let i=heap.length
   while(i&&heap[(i-1)>>1].f>f){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}
   heap[i]={k,f}
  }
  function pop(){
   const v=heap[0],t=heap.pop()
   if(heap.length){
    let i=0
    while(i*2+1<heap.length){
     let j=i*2+1
     if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++
     if(heap[j].f>=t.f)break
     heap[i]=heap[j];i=j
    }
    heap[i]=t
   }
   return v.k
  }
  push(root,D);prev[root]=-1;pass[root]=1
  let end=-1,attempts=0
  while(heap.length&&attempts++<22000){
   const k=pop()
   if(pass[k]===2)continue
   pass[k]=2
   if(remaining(k)<=stand+.22){end=k;break}
   if(k<size||k>=cost.length-size||!(k%size)||k%size===size-1)continue
   const h=wilds.land(wx(k),wz(k))
   for(let j=0;j<8;j++){
    const m=k+dirs[j]
    if(pass[m]===2||!safe(m))continue
    if(j>=4&&(!safe(k+(j%2?-1:1))||!safe(k+(j<6?size:-size))))continue
    const x=wx(m),z=wz(m),level=wilds.land(x,z),grade=level-h
    const price=cost[k]+(j>3?.877:.62)*(wilds.path(x,z)<.95?.9:1)+abs(grade)*.75+max(0,grade)*.55+(level<.47?.34:0)
    if(cost[m]&&price>=cost[m])continue
    if(blocked((wx(k)+x)/2,(wz(k)+z)/2,.38))continue
    prev[m]=k;cost[m]=price;push(m,price+remaining(m)*1.07)
   }
  }
  if(end===-1)return null
  const raw=[]
  for(let k=end;k!==root;k=prev[k])raw.push({x:wx(k),z:wz(k)})
  const path=[]
  let p=start
  while(raw.length){
   let j=raw.length-1
   while(j>0&&line(p,raw[j-1]))j--
   path.push(p=raw[j]);raw.length=j
  }
  return path
 }
 return {blocked,move,plan,refresh,line}
})()
