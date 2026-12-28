// The screen represents workers at a larger scale than real bees. Calculate
// the footprint of the cluster separately from the number of sprites it fits.
function frameCoverage(h){
 const frames=h.frames
 if(!h.bees)return frames.map(()=>0)
 const queenSlot=frames.findIndex(f=>f.id===(h.caged?4:h.queen))
 const nurses=frames.map(f=>brood(f))
 let moment=0,weight=0
 for(let i=0;i<frames.length;i++){
  const n=nurses[i]+(i===queenSlot?4500:0)
  moment+=(i%10)*n;weight+=n
 }
 const centre=weight?moment/weight:4.5
 // Smaller colonies concentrate around the queen and brood. As the colony
 // grows the cluster widens and more workers occupy the outer combs.
 const size=clamp(h.bees/40000,0,1)
 const strength=Math.pow(size,.51)
 const spread=1.05+2.65*size
 return frames.map((f,i)=>{
  const drawn=f.drawn??1
  const stores=clamp((f.h+f.n)/capacity(f)+f.p/2,0,1)
  const near=Math.exp(-.5*((i%10-centre)/spread)**2)
  if(i>=20)return strength*(.12+.18*drawn+.38*stores+.16*near)
  const onBrood=Math.min(1,nurses[i]/1200)
  const nest=i===queenSlot?1:Math.max(.93*onBrood,near)
  const edge=.18+.09*drawn+.15*stores
  const occupied=frames.length===10||nurses[i]||i===queenSlot?1:.42+.45*drawn+.13*stores
  return strength*occupied*(edge+(1-edge)*nest)
 })
}

function visibleWorkers(coverage,height,activity){
 // Smoke sends some workers between the combs, but leaves the cluster intact.
 return Math.round(268*coverage*height/693*clamp(.66+.34*activity,.8,1.08))
}

// Lay out workers once per face. A spacing grid limits overlap without
// forcing bees into rows. Leave the queen, cage and swarm cells readable.
function placeWorkers(count,w,H,rand,queen,cage,cells,nursery){
 const workers=[],pitch=46,cols=Math.ceil(w/pitch),bins=[]
 for(let attempt=0;workers.length<count&&attempt<5000;attempt++){
  // Nurses favour open brood. Retain scattered patrols and the same
  // spacing and queen clearance as the rest of the cluster.
  const nurse=nursery?.length&&attempt<500&&rand()<.38?nursery[Math.floor(rand()*nursery.length)]:null
  const x=nurse?nurse.x+rand()*96-48:41+rand()*(w-82)
  const y=nurse?nurse.y+rand()*96-48:42+rand()*(H-84)
  if(x<41||x>w-41||y<42||y>H-42)continue
  if(queen&&Math.hypot(x-queen.x,y-queen.y)<82)continue
  if(cage&&Math.abs(x-730)<131&&y>115&&y<545)continue
  if(cells&&y>H-190&&((x>356&&x<528)||Math.abs(x-1065)<51))continue
  // Denser around the middle, with some scouts toward the perimeter.
  if(!nurse&&attempt<950){
   const dx=(x/w-.5)*2,dy=(y/H-.53)*2
   const centreBias=cage?3.6:2.2
   if(rand()>.1+.9*Math.exp(-centreBias*(dx*dx+dy*dy)))continue
  }
  const key=Math.floor(y/pitch)*cols+Math.floor(x/pitch)
  const radius=attempt<1700?pitch:attempt<3100?41:36
  let clear=true
  for(let j=-1;j<=1&&clear;j++)for(let i=-1;i<=1;i++){
   const nearby=bins[key+j*cols+i]
   if(nearby?.some(b=>(x-b.x)**2+(y-b.y)**2<radius*radius)){clear=false;break}
  }
  if(!clear)continue
  const worker={queen:0,x,y,k:rand()*99,heading:rand()*Math.PI*2}
  ;(bins[key]??=[]).push(worker)
  workers.push(worker)
 }
 return workers
}

// The inspection legend describes the exposed face. Brood ages have fixed
// addresses. Stores are still frame totals, apportioned by spare drawn area.
function faceContents(f,side){
 const end=Math.round((f.drawn??1)*cap)
 const drawn=faceExtent(f,end,side)
 let eggs=0,larvae=0,capped=0
 const a=f.areas
 if(a)for(let i=0;i<a.length;i+=3){
  const n=faceExtent(f,a[i]+a[i+1],side)-faceExtent(f,a[i],side)
  if(a[i+2]<3)eggs+=n
  else if(a[i+2]<9)larvae+=n
  else capped+=n
 }
 const free=end-brood(f)
 const share=free>0?(drawn-eggs-larvae-capped)/free:.5
 return {drawn,eggs,larvae,capped,h:f.h*share,n:f.n*share,p:f.p*share}
}

// Cache the spatial order, never the food or brood totals. The same marked
// frame keeps its wax outline when the beekeeper moves it or flips it back.
const combFace=(()=>{
 const cache=new Map()
 function pattern(f,side){
  const w=1460,H=f.id>=20?447:693,rows=f.id>=20?28:43
  const rand=stream(f.mark,side,51),cells=[]
  const phase=rand()*Math.PI*2,cx=.5+(rand()-.5)*.08
  // A deep has 80 × 43 cells less ten at each rounded corner.
  for(let j=0;j<rows;j++)for(let i=0;i<80;i++){
   if(Math.min(i,79-i)+Math.min(j,rows-1-j)<4)continue
   const x=(i+(j%2?.75:.25))*w/80,y=(j+.5)*H/rows,dx=x/w-cx,dy=y/H-.46
   const d=Math.hypot(dx,dy)
   const edge=d+.035*Math.sin(dx*21+phase)*Math.cos(dy*16)+rand()*.055
   const nest=Math.hypot(dx,dy-.12)+.049*Math.sin(14*dx+phase)*Math.cos(dy*7)+rand()*.09
   const top=dy-.98*dx*dx+.055*Math.sin(15*dx+phase)+rand()*.16
   const patch=Math.sin(dx*32+phase)+Math.cos(dy*30-phase)+.7*Math.sin((dx+dy)*24)+rand()*.56
   cells.push({x,y,d,edge,nest,top,patch,band:0,t:'empty',age:-1})
  }
  // Values are bounded and neighbouring ranks differ by less than a
  // cell. A stable bucket pass avoids four comparison sorts per face.
  const offsets=new Uint16Array(1024),ranks=new Uint16Array(cells.length)
  function order(key,low,scale){
   const sorted=new Array(cells.length)
   offsets.fill(0)
   for(let i=0;i<cells.length;i++){
    const rank=clamp(Math.floor((cells[i][key]-low)*scale),0,1023)
    ranks[i]=rank;offsets[rank]++
   }
   let start=0
   for(let i=0;i<offsets.length;i++){
    const count=offsets[i];offsets[i]=start;start+=count
   }
   for(let i=0;i<cells.length;i++)sorted[offsets[ranks[i]]++]=cells[i]
   return sorted
  }
  // Give each 340-cell band of new wax a stable, irregular laying order.
  // The queen can revisit vacated patches without moving surviving brood.
  const wax=order('edge',-.1,900)
  for(let i=0;i<wax.length;i++)wax[i].band=Math.floor(i/340)
  const patch=order('patch',-3,156),cursor=new Uint16Array(10)
  for(const q of patch)wax[340*q.band+cursor[q.band]++]=q
  return {cells,wax,nest:order('nest',-.1,900),arc:order('top',-1,510)}
 }
 return function combFace(f,side){
  const key=f.mark+':'+side+':'+(f.id>=20)
  let layout=cache.get(key)
  if(!layout){
   layout=pattern(f,side)
   if(cache.size>=4)cache.delete(cache.keys().next().value)
   cache.set(key,layout)
  }
  const {cells,wax,nest,arc}=layout,n=cells.length
  const face=faceContents(f,side),drawn=Math.round(face.drawn*n/(cap/2))
  for(let i=0;i<n;i++){
   const q=wax[i]
   q.t=i<drawn?'empty':'foundation';q.age=-1
  }
  const a=f.areas
  if(a)for(let i=0;i<a.length;i+=3){
   const from=faceExtent(f,a[i],side),to=faceExtent(f,a[i]+a[i+1],side),age=a[i+2]
   for(let j=from;j<to;j++){
    const q=wax[j]
    q.t=age<3?'egg':age<9?'larva':'brood';q.age=age
   }
  }
  function fill(order,kind,count){
   if(count<=0)return
   for(const q of order)if(q.t==='empty'){
    q.t=kind
    if(!--count)break
   }
  }
  // Cumulative rounding keeps the last nectar cells on a crowded comb.
  const pollen=Math.round(face.p*n),honey=Math.round(face.p*n+face.h*2*n/capacity(f))
  fill(nest,'pollen',pollen)
  fill(arc,'honey',honey-pollen)
  fill(arc,'nectar',Math.round(face.p*n+(face.h+face.n)*2*n/capacity(f))-honey)
  return cells
 }
})()

// Magnifier reads the same cell objects that were painted. No simulation
// state or layout is rebuilt while the player moves the lens.
function combCellAt(cells,x,y){
 let best=12*12,cell
 for(const q of cells){
  if(Math.abs(q.y-y)>12)continue
  const d=(q.x-x)**2+(q.y-y)**2
  if(d<best){cell=q;best=d}
 }
 return cell
}
function cellReading(cell){
 if(!cell)return 'Frame edge'
 if(cell.age>=0){
  const stage=cell.age<3?'Egg':cell.age<9?'Larva':'Capped worker'
  return stage+' · Day '+(cell.age+1)+' of 21'
 }
 return {empty:'Empty drawn cell',foundation:'Undrawn foundation',pollen:'Stored pollen',honey:'Capped honey',nectar:'Open nectar'}[cell.t]
}
