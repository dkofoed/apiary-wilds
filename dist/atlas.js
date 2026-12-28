// Coordinates in metres, positive X east and negative Z north. Cells are
// regenerated from their coordinates, so there is no save per tile explored.
const wilds=(()=>{
 const {sin,cos,floor,hypot,imul,abs,min,max}=Math
 const places=['Fireweed Ridge','Birch Hollow','Dawn Orchard','Cedar Lake','Glasswater','Foxglove Meadow']
 const species=['Sunflowers','Lavender','Cosmos','Daisies','Lupines','Poppies']
 const wildlife={fox:'Red fox',doe:'Deer',rabbit:'Cottontail',goat:'Mountain goat',duck:'Mallard',elk:'Bull elk'}
 const hosts=['Mara','Louis','Jules','Annie','Elodie','Stan','Ruth','Ida','Oscar','Lily','Faye','Ada']
 const starts=['Juniper','Redwing','Sunrise','Marigold','Clover','Westwind','Fern','Sparrow','Sundial','Oriole','Thistle','Twin Cedar','Silverbell','Rosehip','Finch','Fernwood']
 const ends=['Hill','Vale','Point','Crossing','Hollow','Gardens','House','Grove','Farm','Rise','Bluff','Glade','Field','Bend','Heights']
 const home={x:0,z:0,id:'home',name:'Home apiary',kind:'home'}
 const named=[
  ['Maple & Finch',21,-34,'Faye',2],['Bluebell Wood',-39,12,'Oscar',4],['Thistle Hill',6,55,'Mara',3],['Cedar Hollow',-54,-61,'Ada',5]
 ]
 const nearby=named.map(([name,x,z,keeper,count],i)=>({name,x,z,keeper,count,kind:'yard',id:'local'+i}))
 // Local +Z points out from the hive entrances. Park off the left end.
 let pickup
 function park(yard){
  const a=yard?Math.atan2(-yard.x,-yard.z):0,c=cos(a),s=sin(a)
  const x=yard?yard.x-5.05*c+2.75*s:-6.55,z=yard?yard.z+5.05*s+2.75*c:1.95
  pickup={id:'truck',name:'Pickup truck',kind:'truck',a,x,z,height:1.84,
   yard:yard?.id,door:{x:x+3.64*c+2.95*s,z:z-3.64*s+2.95*c}}
 }
 park()
 const height=new Float32Array(512*512),pigment=new Uint32Array(512*512)
 const cells=new Map(),districts=new Map(),prepared=new Map()
 let origin='',work=[],pending=false,foliage=[]
 // A 14 by 14 window fits the 16 by 16 height ring, including the
 // active 13 by 13 cells. Never write over a resident cell at distance.
 function stage(x,z){
  const a=floor(x/16-.5)-6,b=floor(z/16-.5)-6,key=a+','+b
  if(key===origin)return
  if(Number.isFinite(centerX)&&(Math.abs(a+6-centerX)>1||Math.abs(b+6-centerZ)>1))return
  origin=key;work=[]
  for(const [id,q] of prepared)if(q.i<a||q.i>=a+14||q.j<b||q.j>=b+14)prepared.delete(id)
  for(let i=a;i<a+14;i++)for(let j=b;j<b+14;j++){
   const id=i+','+j
   if(!cells.has(id)&&!prepared.has(id))work.push({i,j,id})
  }
  schedule()
 }
 function schedule(){
  if(pending||(!work.length&&!foliage.length)||typeof window==='undefined')return
  pending=true
  if(window.requestIdleCallback)window.requestIdleCallback(fill,{timeout:120})
  else setTimeout(fill,24)
 }
 function fill(deadline){
  pending=false
  const end=performance.now()+3
  do{
   const q=work.pop()
   if(!q){
    const tile=foliage.pop()
    if(!tile)break
    detailGroups(tile)
    continue
   }
   if(!cells.has(q.id))prepared.set(q.id,makeTile(q.i,q.j))
  }while(performance.now()<end&&(!deadline||deadline.timeRemaining()>1))
  schedule()
 }
 let seed=0,startScene=3,phase=0,centerX=Infinity,centerZ=Infinity
 let yards=[],patches=[],critters=[],trees=[],near=[],plots=[]
 let fringe=[]
 const landmarks=[]
 let state=50893
 const fixed=()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296
 cedarLayout.landmarks(fixed,(pic,x,z,size,ratio,solid)=>{
  fixed() // Match the phase seed consumed by each yard plant.
  if(solid)landmarks.push({pic,x,z,size,solid,width:size*ratio})
 })
 function random(a,b,k){return stream(seed^imul(1079449,k),a,b)}
 function initialize(s,scene){
  seed=s;startScene=scene;phase=(s%2003)*.013
  work=[];foliage=[];origin='';prepared.clear();cells.clear();districts.clear();centerX=centerZ=Infinity
 }
 // A level clearing, then hills and lake basins. The four nearest
 // neighbours have their own raised clearings.
 function natural(x,z){
  const r=x*x+z*z
  if(r<=55)return 1.62
  const lake=max(0,1-((x+11)**2*.00345+(z+24)**2*.0052))
  const base=2.12+1.74*sin(.068*x+.027*z+phase)+1.55*sin(.057*z-.021*x)+.97*sin(.12*x-.086*z+phase*3)+.35*cos(.21*z+.164*x)
  let level=base
  if(r<6400){
   const k=min(1,(r-55)/1350)
   level=1.62+(base-1.62)*k*k*(3-2*k)
   if(lake>0)level=min(level,1.85-4.6*lake)
   for(let i=0;i<nearby.length;i++){
    const a=nearby[i],ds=(x-a.x)**2+(z-a.z)**2
    if(ds<225)level=max(level,2.15-.016*ds)
   }
   if(r<230)level=max(level,1.6-.005*r)
  }
  // Keep an apron of dry ground under the far side of Cedar Hollow.
  if(r>=6400&&r<9600){const d=(x+54)**2+(z+61)**2;if(d<225)level=max(level,2.15-.016*d)}
  return level
 }
 // Derive siting from the original terrain so existing seasons retain their
 // yard IDs, names and positions. A level bench is then blended into the hill.
 function settlement(i,j,rand){
   const x=i*16,z=j*16
   let X=x+5,Z=z+6
   for(let k=0;k<8&&(natural(X,Z)<.85||natural(X+3,Z-4)<.5);k++){X=x+rand()*23-7;Z=z+rand()*23-7}
   if(natural(X,Z)>.6&&natural(X+3,Z)>.14&&natural(X-3,Z)>.14&&natural(X,Z+3)>.14&&natural(X,Z-3)>.14){
    return {name:starts[floor(rand()*starts.length)]+' '+ends[floor(rand()*ends.length)],x:X,z:Z,id:'yard'+i+','+j,kind:'yard',
      keeper:hosts[floor(rand()*hosts.length)],count:2+floor(rand()*4)}
   }
  }

 function district(i,j){
  if(!i&&!j)return
  const k=i+','+j
  if(!districts.has(k)){
   if(districts.size>256)districts.delete(districts.keys().next().value)
   const a=settlement(i,j,random(i,j,32))
   if(a)a.level=natural(a.x,a.z)
   districts.set(k,a)
  }
  return districts.get(k)
 }
 function closestSite(x,z){
  if(abs(x)<72&&abs(z)<78){
   for(const a of nearby)if(abs(x-a.x)<15&&abs(z-a.z)<15)return a
  }
  const i=Math.round(x/96),j=Math.round(z/96)
  if(abs(x-i*96-4)<27&&abs(z-j*96-4)<27)return district(i*6,j*6)
 }
 function land(x,z){
  const a=closestSite(x,z)
  if(!a){
   // Home has a level meadow and a sloping beach. Keep the original
   // height function for settlement generation and blend at the far bank.
   if(abs(x)<19&&z> -26&&z<17){
    const edge=min(1,(19-abs(x))/6,(z+26)/9,(17-z)/5)
    const beach=min(1.62,max(-2.5,(z-cedarLayout.bank(x))*2.8))
    if(edge===1)return beach
    const f=edge*edge*(3-2*edge)
    return natural(x,z)*(1-f)+beach*f
   }
   return natural(x,z)
  }
  const d=(x-a.x)**2+(z-a.z)**2
  if(d>=196)return natural(x,z)
  const level=a.level??natural(a.x,a.z)
  if(d<=72.25)return level
  const t=(Math.sqrt(d)-8.5)/5.5
  return level+(natural(x,z)-level)*t*t*(3-2*t)
 }
 function clearing(x,z){
  const a=closestSite(x,z)
  return a&&(a.x-x)**2+(a.z-z)**2<8.55**2
 }
 function layout(a){
  const bearing=Math.atan2(-a.x,-a.z),s=sin(bearing),c=cos(bearing)
  const local=(right,front)=>({x:a.x+right*c+front*s,z:a.z-right*s+front*c})
  const cabin={...local(2.17,-4.3),a:bearing,pic:'lodge',size:4.8,yard:a}
  const hives=[]
  for(let k=0;k<a.count;k++)hives.push({...local((k-(a.count-1)/2)*1.55,.15*cos(k)),a:bearing+.08*sin(k),station:k,n:k%3,boxes:2+(k+a.count)%3,owner:a})
  return {cabin,hives}
 }
 // Include the hand-placed yards and the same generated districts at
 // every viewing distance, independently of the near collision grid.
 function buildings(x,z){
  const list=nearby.slice()
  for(let i=Math.round(x/96)-3;i<=Math.round(x/96)+3;i++)
   for(let j=Math.round(z/96)-3;j<=Math.round(z/96)+3;j++){
    const a=district(i*6,j*6)
    if(a)list.push(a)
   }
  return list.filter(a=>(a.x-x)**2+(a.z-z)**2<280**2).map(layout)
 }
 function occupied(x,z){
  const a=closestSite(x,z)
  if(!a)return false
  const angle=Math.atan2(-a.x,-a.z),s=sin(angle),c=cos(angle)
  const u=(x-a.x)*c-(z-a.z)*s,v=(x-a.x)*s+(z-a.z)*c
  return (abs(u-2.17)<2.42&&abs(v+4.3)<2.61)||(abs(u)<(a.count-1)*.775+.64&&abs(v)<.85)
 }
 function region(x,z,y=land(x,z)){
  if(x*x+z*z<260)return startScene
  if(y<=.42)return 4
  if(y>4.12)return 0
  const n=sin(.039*x+phase)+cos(.052*z+phase*3)+.41*cos(.072*x+.033*z)
  return n<-.86?2:n<.18?5:n<1.1?1:3
 }
 function path(x,z){
  let w=abs(x-2.32*sin(.089*z)-1.15*sin(.024*z)-6.9*max(0,1-((z+23)/18)**2))
  if(z>0&&z<16){
   const blend=min(1,z*.5,(16-z)/6)
   w=abs(x-(cedarLayout.path(z)*blend+(2.32*sin(.089*z)+1.15*sin(.024*z))*(1-blend)))
  }
  if(x<1&&x>-40&&z>1&&z<17)w=min(w,abs(z-4.75+.176*x+1.24*sin(x*.28))+.17)
  return w
 }
 function idx(x,z){return (floor(x*2)&511)+((floor(z*2)&511)<<9)}
 function ground(x,z){
  const u=x*2,v=z*2,a=floor(u),b=floor(v),f=u-a,g=v-b
  const p=a&511,q=(a+1)&511,o=(b&511)<<9,n=((b+1)&511)<<9
  return (height[o+p]*(1-f)+height[o+q]*f)*(1-g)+(height[n+p]*(1-f)+height[n+q]*f)*g
 }
 function pack(r,g,b){return (min(255,max(0,r))|0)|(min(255,max(0,g))<<8)|(min(255,max(0,b))<<16)}
 function shade(x,z,d){
  const w=sin(.72*x+z*.43)+cos(.87*z-x*.665)+sin(.35*z-.39*x)
  if(d<=0){
   let v=max(.03,1+d*.68)
   return pack(18+35*v,98+97*v+w*4,124+66*v+w*3)
  }
  if(d<.21)return pack(180+w*10,165+w*8,113+w*7)
  const pathWidth=path(x,z)
  const dirt=max(0,min(1,(1.19+w*.061-pathWidth)*1.19))*max(0,min(1,(x*x+z*z-1)*.18))
  const k=region(x,z,d),deeper=.86+.082*w+.078*cos(.22*z)+.075*sin(.45*x+z*.15)
  const red=k===3?84:k===1?112:k===0?156:k===2?116:143
  return pack(red*deeper*(1-dirt)+dirt*(192+w*9),148*deeper*(1-dirt)+dirt*(143+w*7),(46*deeper+13*sin(.19*x+z*.145))*(1-dirt)+dirt*(80+w*5))
 }
 function spot(x,z,id,tag,rich){
  const pollen=id%2===0
  return {x,z,id:tag,name:species[id],species:id,pic:id<3?'bloom'+id:'wild'+(id-3),kind:'patch',
   type:pollen?'p':'n',rich,amount:(pollen?.095:.26)*rich}
 }
 function visitor(x,z,animal,id,dir=1){
  return {x,z,pic:animal,kind:'animal',id,name:wildlife[animal],dir,size:({fox:.67,doe:1.39,rabbit:.39,goat:1.17,duck:.48,elk:2.35})[animal]}
 }
 function makeTile(i,j,onlyProps=false){
  const rand=random(i,j,32),x=i*16,z=j*16,tile={i,j,plants:[],fauna:[],sites:[],beds:[],details:null}
  if(!onlyProps)for(let v=0;v<32;v++){
   let index=idx(x,z+v*.5)
   for(let u=0;u<32;u++){
    const X=x+u*.5,Z=z+v*.5,d=land(X,Z)
    height[index+u]=max(0,d);pigment[index+u]=shade(X,Z,d)
   }
  }
  const add=(X,Z,pic,size)=>tile.plants.push({x:X,z:Z,pic,size,flip:rand()>.5})
  const far=hypot(x+8,z+8)
  // One bee farm per 96 metre district, with the nearest four hand-placed.
  if(i%6===0&&j%6===0&&(i||j)){
   const site=settlement(i,j,rand)
   if(site)tile.sites.push(site)
  }
  const chance=rand()
  if(far>19&&chance<.66){
   const X=x+3+rand()*10,Z=z+3+rand()*10
   if(land(X,Z)>.34&&path(X,Z)>1.5&&!tile.sites.length&&!clearing(X,Z))
    tile.beds.push(spot(X,Z,floor(rand()*6),'b'+i+','+j,1+rand()*.97))
  }
  if(far>15&&rand()<.45){
   const X=x+rand()*12+2,Z=z+rand()*12+2,d=land(X,Z)
   const kind=d<=0?'duck':d>4?'goat':d<1.2?'doe':['rabbit','fox','doe','elk','rabbit'][floor(rand()*5)]
   tile.fauna.push(visitor(X,Z,kind,'a'+i+','+j,rand()>.5?1:-1))
  }
  for(let n=0;n<19;n++){
   const X=x+rand()*16,Z=z+rand()*16,d=land(X,Z)
   if(d<.14||path(X,Z)<1.3||X*X+Z*Z<118||clearing(X,Z))continue
   if(X>-14&&X<18&&Z<0&&Z>-29)continue
   const b=region(X,Z,d),t=rand()
   if(n<(b===3?9:b===2?6:b===1?5:2)){
    const pic=b===2?t<.75?'cherry':'oak':b===0||b===3||t<.39?'fir':'oak'
    add(X,Z,pic,(pic==='fir'?7:pic==='cherry'?4:5)*(.74+rand()*.92))
   }else if(rand()<.52)add(X,Z,t>.45?'rocks':'shrub',.48+rand()*(b===0?2.1:1.08))
  }
  return tile
 }
 function detail(tile){
  if(tile.details)return tile.details
  const r=random(tile.i,tile.j,79),a=[]
  for(let k=0;k<190;k++){
   const x=tile.i*16+r()*16,z=tile.j*16+r()*16
   if(path(x,z)<.85||land(x,z)<.04||x*x+z*z<63)continue
   const id=floor(r()*5)
   if(k<34){
    const pic=['wild0','wild1','wild2','bloom2','bloom1'][id]
    for(let j=0;j<4;j++)a.push({x:x+r()*1.15,z:z+r()*1.2,pic,size:.25+r()*.43,flip:r()<.5})
   }else a.push({x,z,pic:'tuft'+id,size:.16+r()*.2})
  }
  return tile.details=a.filter(q=>!occupied(q.x,q.z))
 }
 // Group the final plant coordinates since clusters can straddle tile edges.
 function detailGroups(tile){
  if(tile.groups)return tile.groups
  const table=new Map()
  for(const p of detail(tile)){
   const i=floor(p.x/4),j=floor(p.z/4),id=i*65537+j
   if(!table.has(id))table.set(id,{x:4*i+2,z:4*j+2,items:[]})
   table.get(id).items.push(p)
  }
  return tile.groups=[...table.values()]
 }
 const byDistance=(x,z)=>(a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2
 function streamAround(x,z){
  const i=floor(x/16),j=floor(z/16)
  if(i===centerX&&j===centerZ)return false
  centerX=i;centerZ=j
  // A teleport may alias addresses currently held by a staged tile.
  work=[];origin=''
  for(const [id,q] of prepared)if(abs(q.i-i)>7||abs(q.j-j)>7)prepared.delete(id)
  for(const [k,q] of cells)if(abs(q.i-i)>6||abs(q.j-j)>6)cells.delete(k)
  yards=nearby.slice()
  patches=[spot(-4.8,-5.9,1,'lavender',1.18),spot(6.7,-7.1,0,'sunflowers',1.25),spot(12,4,2,'cosmos',1.46),spot(-14,8.6,5,'poppies',1.26)]
  critters=[visitor(-5.7,-4.8,'fox','home-fox'),visitor(5.6,-5.7,'doe','home-doe',-1),visitor(-3.7,5.2,'rabbit','home-rabbit',-1),visitor(-9,-19,'duck','lake-duck'),visitor(-11.1,-20,'duck','lake-drake',-1)]
  trees=landmarks.slice();fringe=[]
  near=[];plots=[]
  for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++){
   const k=(i+dx)+','+(j+dz)
   let q=cells.get(k)
   if(!q){q=prepared.get(k)||makeTile(i+dx,j+dz);prepared.delete(k);cells.set(k,q)}
   yards.push(...q.sites);patches.push(...q.beds)
   if(abs(dx)<=4&&abs(dz)<=4){for(const plant of q.plants)if(abs(plant.x)>12||plant.z>14||plant.z< -13)trees.push(plant)
    critters.push(...q.fauna)}
   else{
    // The inner 9×9 tiles guarantee just 64 m at a cell edge. Keep the
    // remaining visible trees without enlarging the collision grid.
    const distance=Math.hypot(Math.max(0,abs(dx)-1)*16,Math.max(0,abs(dz)-1)*16)
    if(distance<88)fringe.push(...q.plants)
   }
   if(abs(dx)<3&&abs(dz)<3)near.push(q)
  }
  foliage=near.filter(t=>!t.groups).sort((a,b)=>
   (b.i-i)**2+(b.j-j)**2-(a.i-i)**2-(a.j-j)**2)
  schedule()
  for(const a of yards){
   if(hypot(a.x-x,a.z-z)>90)continue
   const {cabin,hives}=layout(a)
   trees.push(cabin);plots.push(...hives)
  }
  for(const p of patches){
   if(hypot(p.x-x,p.z-z)>70)continue
   const r=random(floor(p.x),floor(p.z),62)
   for(let k=0;k<10;k++)trees.push({pic:p.pic,x:p.x+(k?2*r()-1:0),z:p.z+(k?2*r()-1:0),size:k?.59+r()*.61:1.18,flip:k%2,bed:p})
  }
  return true
 }
 return {initialize,park,get pickup(){return pickup},stage,get preparing(){return work.length>0},get atHome(){return Math.abs(centerX)<=1&&Math.abs(centerZ)<=1},get staged(){return prepared.size},streamAround,buildings,land,ground,shade,farTile:(i,j)=>makeTile(i,j,true),path,idx,region,places,species,wildlife,height,pigment,home,byDistance,detail,detailGroups,
  get tiles(){return cells.size},get yards(){return yards},get trees(){return trees},get fringe(){return fringe},get animals(){return critters},
  get patches(){return patches},get plots(){return plots},get near(){return near}}
})()

