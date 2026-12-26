// Each apiary has one carpenter's plan. Map portraits and field geometry
// share it, so returning to a streamed-out location restores the same gear.
const hardware=(()=>{
 const styles=[
  // finish, body, accent, lumber, roofing, width, height, pitch, legs
  ['Red cedar','#a1552b','#db8544','#512a18','#38564c',.98,1.16,19,8],
  ['Blue cottage','#466c82','#d3dfd9','#283d46','#75432d',1.13,.95,12,13],
  ['Highland pine','#e1bf70','#d47d2e','#4b3926','#383d40',.95,1.26,0,16],
  ['Whitewash','#efe4ce','#f8f4e8','#5d523e','#687568',1.19,.97,4,6],
  ['Orchard green','#486752','#adbc81','#263326','#a34628',.99,1.1,16,14],
  ['Coastal slate','#2c3d48','#90b6b4','#293238','#db954b',1.12,1,0,11],
  ['Golden fir','#c78031','#e4bd86','#563622','#434742',1.2,.92,7,8],
  ['Burgundy','#843428','#af4c36','#412824','#e6d8be',.94,1.17,14,12]
 ]
 const built=new Map(),plans=new Map(),previews=new Map()
 function type(a){
  if(a.id.startsWith('local'))return +a.id.slice(-1)
  let k=2166136261
  for(const s of a.id)k=Math.imul(k^s.charCodeAt(0),16777619)
  return (k>>>0)+4
 }
 function plan(owner){
  const i=type(owner)
  if(i<4)return styles[i]
  if(plans.has(i))return plans.get(i)
  const shape=styles[4+i%4],r=stream(i,35,384)
  const palette=styles[Math.floor(r()*8)],trim=styles[Math.floor(r()*8)]
  const blueprint=[shape[0],shape[1],palette[2],trim[3],trim[4],shape[5]+.12*(r()-.5),shape[6]+.14*(r()-.5),shape[7]?Math.round(4+16*r()):0,Math.round(6+11*r())]
  if(plans.size>=80)plans.delete(plans.keys().next().value)
  plans.set(i,blueprint)
  return blueprint
 }
 function grain(color,seed,front,slot,accent){
  const c=document.createElement('canvas'),u=c.getContext('2d'),r=stream(seed,16,88)
  c.width=210;c.height=125
  u.fillStyle=color;u.fillRect(0,0,210,125)
  for(let j=0;j<410;j++){
   u.fillStyle=r()<.49?'#35150011':'#ffe3ad21'
   u.fillRect(r()*232-41,r()*125,8+r()*79,r()*1.5)
  }
  const g=u.createLinearGradient(0,0,0,125)
  for(const [n,k] of [[0,'#24190c99'],[.082,'#25160126'],[.3,'#fff9c81e'],[.97,'#4925090e'],[1,'#1e100bb3']])g.addColorStop(n,k)
  u.fillStyle=g;u.fillRect(0,0,210,125)
  for(let x of [0,198])for(let i=0;i<6;i++){
   u.fillStyle=i%2?'#38200940':'#ffefbf42';u.fillRect(x,i*20,12,20)
   if(i===1||i===5){u.fillStyle='#443628';u.fillRect(x+4,i*20+3,3,3)}
  }
  if(front){
   const handle=u.createLinearGradient(0,30,0,47)
   handle.addColorStop(0,'#261307e5');handle.addColorStop(.69,'#421e0b96');handle.addColorStop(1,'#5d3e2663')
   u.fillStyle=handle;u.beginPath();u.roundRect(68,30,74,17,[2,2,13,13]);u.fill()
   u.fillStyle='#fff5bb66';u.fillRect(72,46,66,1)
   if(slot===1){
    u.fillStyle=accent;u.fillRect(0,86,210,12)
    u.fillStyle='#262725';u.fillRect(82,73,46,37)
    u.fillStyle='#fff4ce';u.font='bold 23px sans-serif';u.textAlign='center';u.fillText('0'+(seed%5+1),105,100)
   }
  }
  return c
 }
 function dimensions(q){
  const a=q.owner?plan(q.owner):null
  const width=a?a[5]:1,legs=a?a[8]:10,peak=a?a[7]:0
  const count=q.boxes||boxCount(G.hives[q.n])
  return {width,height:.013*(a?a[6]:1)*(legs+58.8+(count===1?-24:17*(count-2))+(peak?peak+.8:0))}
 }
 function simple(q){
  const a=q.owner?plan(q.owner):null
  const base=a?a[1]:['#d38c30','#f2e3c5','#73938d'][q.n%3],band=a?a[2]:base
  const wall=[base,band,q.station%2?band:base],rim=a?a[4]:'#c5c1b9'
  return {width:a?a[5]:1,height:a?a[6]:1,feet:a?a[8]:10,peak:a?a[7]:0,
   dark:'#30251d',wood:a?a[3]:'#6f4529',wall,side:wall,paint:wall,rim,metal:rim,roof:rim}
 }
 function materials(q){
  const key=type(q.owner)*5+(q.station||0)
  if(built.has(key))return built.get(key)
  const [name,base,band,wood,roof,width,height,peak,feet]=plan(q.owner)
  const paint=[base,band,q.station%2?band:base]
  const set={name,wood,dark:'#342a20',rim:roof,metal:roof,width,height,peak,feet,roof,paint,
   wall:paint.map((col,k)=>grain(col,key,true,k,base)),side:paint.map((col,k)=>grain(col,key+7,false,k,base))}
  if(built.size>=60)built.delete(built.keys().next().value)
  built.set(key,set)
  return set
 }
 function portrait(owner){
  const style=type(owner)
  if(previews.has(style))return previews.get(style)
  const m=materials({owner,station:0}),c=document.createElement('canvas')
  c.width=196;c.height=222
  const g=c.getContext('2d')
  g.translate(90,211)
  const W=m.width*102,H=42*m.height,D=W*.26,S=m.feet*1.76
  const rect=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h)}
  function polygon(t,...p){
   g.fillStyle=t;g.beginPath()
   for(let j=0;j<p.length;j+=2)g.lineTo(p[j],p[j+1])
   g.closePath();g.fill()
  }
  const L=-W/2,R=W/2,B=-S-8,T=B-3*H
  g.fillStyle='#05080864';g.beginPath();g.ellipse(5,-5,W*.73,11,0,0,Math.PI*2);g.fill()
  rect(L+4,-S,13,S,m.wood);rect(R-16,-S,13,S,m.wood);rect(R+D-14,-S-10,11,S,m.dark)
  rect(L-6,B,W+12,11,m.wood);rect(L-6,B,W+12,2,m.paint[1])
  for(let k=0;k<3;k++){
   const top=B-H*(k+1)
   g.drawImage(m.wall[k],L,top,W,H+1)
   g.save();g.transform(1,-10/D,0,1,R,top);g.drawImage(m.side[k],0,0,D,H+1);rect(0,0,D,H+1,'#150c0977');g.restore()
  }
  rect(L+8,B-5,W-16,6,'#1b130e')
  const peak=T-8-m.peak
  polygon(m.paint[1],L,T,0,peak,R,T)
  polygon(m.rim,L-7,T+2,0,peak,R+8,T+2,R+D+7,T-8,D,peak-10,L+D-6,T-10)
  polygon('#ffffff42',L-7,T+2,0,peak,D,peak-10,L+D-6,T-10)
  polygon('#00000052',0,peak,R+8,T+2,R+D+7,T-8,D,peak-10)
  g.strokeStyle=m.rim;g.lineWidth=8;g.beginPath();g.moveTo(L-8,T+2);g.lineTo(0,peak);g.lineTo(R+8,T+2);g.stroke()
  if(previews.size>=40)previews.delete(previews.keys().next().value)
  const url=c.toDataURL();previews.set(style,url)
  return url
 }
 return {dimensions,simple,materials,portrait,plan,label:a=>plan(a)[0]}
})()
