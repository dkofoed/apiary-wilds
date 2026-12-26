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
