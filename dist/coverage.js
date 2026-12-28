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
function placeWorkers(count,w,H,rand,queen,cage,cells){
 const workers=[],pitch=46,cols=Math.ceil(w/pitch),bins=[]
 for(let attempt=0;workers.length<count&&attempt<5000;attempt++){
  const x=41+rand()*(w-82),y=42+rand()*(H-84)
  if(queen&&Math.hypot(x-queen.x,y-queen.y)<82)continue
  if(cage&&Math.abs(x-730)<131&&y>115&&y<545)continue
  if(cells&&y>H-190&&((x>356&&x<528)||Math.abs(x-1065)<51))continue
  // Denser around the middle, with some scouts toward the perimeter.
  if(attempt<950){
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

// Cache the spatial order, never the food or brood totals. The same marked
// frame keeps its wax outline when the beekeeper moves it or flips it back.
const combFace=(()=>{
 const cache=new Map()
 function pattern(f,side){
  const r=10.55,sx=Math.sqrt(3)*r,w=1460,H=f.id>=20?447:693
  const rand=stream(f.mark,side,51),cells=[]
  const phase=rand()*Math.PI*2,cx=.5+(rand()-.5)*.08
  for(let j=0;j<=Math.ceil(H/(r*1.5));j++)for(let i=0;i<81;i++){
   const x=(i+(j%2)*.5)*sx,y=j*r*1.5,dx=x/w-cx,dy=y/H-.46
   const d=Math.hypot(dx,dy)
   const edge=d+.035*Math.sin(dx*21+phase)*Math.cos(dy*16)+rand()*.055
   const nest=Math.hypot(dx,dy-.12)+.049*Math.sin(14*dx+phase)*Math.cos(dy*7)+rand()*.09
   const top=dy-.98*dx*dx+.055*Math.sin(15*dx+phase)+rand()*.16
   const patch=Math.sin(dx*32+phase)+Math.cos(dy*30-phase)+.7*Math.sin((dx+dy)*24)+rand()*.56
   cells.push({x,y,d,edge,nest,top,patch,t:'empty'})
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
  return {cells,wax:order('edge',-.1,900),nest:order('nest',-.1,900),arc:order('top',-1,510),patch:order('patch',-3,156)}
 }
 return function combFace(f,side){
  const key=f.mark+':'+side+':'+(f.id>=20)
  let layout=cache.get(key)
  if(!layout){
   layout=pattern(f,side)
   if(cache.size>=4)cache.delete(cache.keys().next().value)
   cache.set(key,layout)
  }
  const {cells,wax,nest,arc,patch}=layout,n=cells.length
  const drawn=Math.round((f.drawn??1)*n)
  for(let i=0;i<n;i++)wax[i].t=i<drawn?'empty':'foundation'
  function fill(order,kind,count,from='empty'){
   if(count<=0)return
   for(const q of order)if(q.t===from){
    q.t=kind
    if(!--count)break
   }
  }
  // Count cell equivalents cumulatively to avoid rounding away a cell
  // for every stage. Brood occupies patches within the central nest.
  const eggs=sum(f.b.slice(0,3)),open=eggs+sum(f.b.slice(3,9))
  const eggCells=Math.round(eggs*n/cap)
  fill(nest,'brood',Math.round(brood(f)*n/cap))
  fill(patch,'egg',eggCells,'brood')
  fill(patch,'larva',Math.round(open*n/cap)-eggCells,'brood')
  fill(nest,'pollen',Math.round(f.p*n/2))
  fill(arc,'honey',Math.round(f.h*n/capacity(f)))
  fill(arc,'nectar',Math.round(f.n*n/capacity(f)))
  return cells
 }
})()
