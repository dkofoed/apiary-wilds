// A new assignment every seven visits. A yard, its breeder line and
// the contents of a job are stable across unloads and terrain streaming.
const keeperRuns=(()=>{
 let destinations=[],host,job,marked
 const titles=['Find the queen','Count Varroa','Choose a brood frame']
 const period=()=>Math.floor((G.day-1)/7)
 const code=a=>a.id.startsWith('local')?Number(a.id.slice(5)):Math.abs(Math.round(a.x*157+a.z*367))
 const status=a=>forageRun.data().helped?.[a.id]||{visits:0,last:-1}
 function task(a){
  const n=code(a),week=period(),r=stream(G.seed,week,957+n)
  const type=(week+n)%3
  return {type,name:titles[type],week,station:1+Math.floor(r()*a.count),queen:Math.floor(r()*63),
   mites:shuffle(Array.from({length:40},(_,i)=>i),r).slice(0,4+Math.floor(r()*10)),
   frames:shuffle(['stores','open','sealed'],r),seed:Math.floor(r()*1e6)}
 }
 function breeder(a){
  const id=(code(a)+2)%lines.length
  return {...lineage(id,stream(G.seed,0,4309+code(a))),source:a.name}
 }
 function routes(){
  const p=wilds.pickup,d=forageRun.data()
  const ranked=wilds.yards.filter(a=>a.id!==p.yard).sort(wilds.byDistance(p.x,p.z))
  const known=Object.values(d.contacts||{}).filter(a=>a.id!==p.yard)
  destinations=[...new Map([...ranked.slice(0,6),...known,...ranked.filter(a=>a.id.startsWith('local'))].map(a=>[a.id,a])).values()]
  if(p.yard)destinations.unshift(wilds.home)
  const helped=Object.values(d.helped||{}).reduce((n,x)=>n+x.visits,0)
  const list=destinations.map((a,i)=>{
   const home=a.kind==='home',done=!home&&status(a).last===period()
   const text=home?'Return to your colonies':a.keeper+' · '+(done?'Job complete':task(a).name)
   const m=Math.round(Math.hypot(a.x-(d.parked?.x||0),a.z-(d.parked?.z||0)))
   return btn('run-drive:'+i,(home?icon('apiary'):'<img alt="" src="'+pictureSrc(hardware.portrait(a))+'">')+
    '<span><b>'+a.name+'</b><small>'+text+'</small></span><strong>'+(m>=1000?(m/1000).toFixed(1)+' km':m+' m')+' ›</strong>','runRoute')
  }).join('')
  panel('Pickup truck','<div class="runHeader">'+icon('truck')+'<span><b>'+(d.parked?.name||names[G.scene])+'</b><small>'+helped+' jobs done · '+Object.keys(d.breeders||{}).length+' breeder lines unlocked</small></span></div>'+
   '<p>Choose a destination for fast travel. You’ll arrive on foot with the truck parked beside the stands.</p><div class="runList">'+list+'</div>'+btn('close','Stay here'))
 }
 function invite(a){
  host=a
  const d=forageRun.data(),records=d.contacts??={}
  if(!records[a.id]){
   const {x,z,id,name,keeper,count,kind}=a
   records[id]={x,z,id,name,keeper,count,kind};save()
  }
  const rep=status(a),done=rep.last===period(),q=breeder(a)
  const next=7*(period()+1)+1
  return '<section class="runCall"><small>'+a.keeper+' · '+rep.visits+(rep.visits===1?' job':' jobs')+' complete</small>'+
   (done?'<b>'+(next<=42?'New job on '+calendarDay(next):'Last job of the season complete')+'</b>':
    btn('run-help',task(a).name+' · +1 supply','gold'))+
   '<small>'+(rep.visits>=2?stockLabel(q)+' available in Breeding':(2-rep.visits)+' more '+(rep.visits?'job':'jobs')+' to unlock '+stockLabel(q)+' in Breeding')+'</small></section>'+
   (wilds.pickup.yard===a.id?btn('run-truck',icon('truck')+'Walk to pickup','truckShortcut'):'')
 }
 function field(){
  job=task(host);marked=new Set()
  const r=rng(job.seed)
  let taskView
  if(job.type===0){
   let bees=''
   for(let i=0;i<63;i++){
    const queen=i===job.queen
    bees+=btn('run-bee:'+i,'<img alt="" style="--spin:'+Math.floor(r()*360)+'deg;--size:'+(queen?126:66+r()*18)+'%" src="bee'+(queen?1:0)+'.webp">','runBee',false,'Bee '+(i+1))
   }
   taskView='<p>Find the queen before the split. Tap the bee with the long abdomen and white mark.</p><div class="runComb">'+bees+'</div>'
  }else if(job.type===1){
   taskView='<p>Check the sample of 300 workers. Tap each reddish mite and verify the count.</p><div class="tray">'+job.mites.map((cell,i)=>
    '<button aria-label="Mite '+(i+1)+'" class="mite" data-act="run-mite:'+i+'" style="left:'+((cell%8+.5)*12.5)+'%;top:'+((Math.floor(cell/8)+.5)*20)+'%;--tilt:'+Math.floor(r()*180)+'deg"><i></i></button>').join('')+'</div>'+btn('run-count','Verify count · 0 marked','gold')
  }else{
   taskView='<p>The new split needs workers emerging soon. Choose the frame with the most capped brood. Look for a broad patch of tan cappings.</p><div class="runFrames">'+job.frames.map((type,i)=>btn('run-frame:'+i,'<canvas width="300" height="181" id="card'+i+'"></canvas>Frame '+(i+1),'runCard')).join('')+'</div>'
  }
  panel(job.name,'<div class="eyeline"><span>'+host.keeper+' · '+host.name+'</span><span>Hive '+job.station+'</span></div>'+taskView+
   '<small role="status" id="runHint">Earn one supply and build trust with '+host.keeper+'.</small>'+btn('close','Leave for now'))
  if(job.type===2)job.frames.forEach((t,i)=>frame($('card'+i),t,r))
 }
 function frame(canvas,type,r){
  const c=canvas.getContext('2d')
  c.fillStyle='#b27129';c.fillRect(0,0,300,181)
  for(let i=0;i<32;i++)for(let j=0;j<23;j++){
   const x=(i+j%2*.5)*9.54,y=j*8.25
   const middle=Math.hypot((x-150)/142,(y-100)/82)+r()*.19<1
   const cap=middle&&type==='sealed'&&r()>.09
   const honey=type==='stores'||!middle&&y<43
   c.fillStyle=honey?(r()>.5?'#ffe5a2':'#f1d183'):cap?(r()>.5?'#c97f37':'#e5a154'):'#542608'
   c.beginPath()
   for(let k=0;k<6;k++)c.lineTo(x+5*Math.sin(k*Math.PI/3),y+5*Math.cos(k*Math.PI/3))
   c.closePath();c.fill()
   if(middle&&type==='open'&&r()>.1){
    c.beginPath();c.arc(x,y,2.4,.3,4.8);c.lineWidth=2.8;c.strokeStyle='#fff2d2';c.stroke()
   }
  }
 }
 function finish(a,detail){
  const d=forageRun.data(),prev=status(a)
  if(prev.last===period()||!walkMode.onsite(a))return
  const n=prev.visits+1,q=breeder(a)
  ;(d.helped??={})[a.id]={last:period(),visits:n}
  if(n===2)(d.breeders??={})[a.id]=q
  G.supplies++
  note(a.name+' · '+job.name+' · +1 supply.'+(n===2?' Unlocked '+stockLabel(q)+'.':''))
  save();chime(815,.3)
  panel('Job complete','<div class="runHeader">'+icon('check')+'<span><b>'+a.keeper+' · '+a.name+'</b><small>+1 supply · '+G.supplies+' available</small></span></div><p>'+detail+'</p>'+
    (n===2?'<h3>'+stockLabel(q)+' unlocked</h3><p>Choose Breeding in your hive tools to introduce this line for one supply.</p>'+geneBars(q):
     '<p>'+(n===1?'Complete another job here to unlock '+stockLabel(q)+'.':'You’ve helped '+a.keeper+' '+n+' times this season.')+'</p>')+
    (G.day<36?'<small>New job on '+calendarDay(7*(period()+1)+1)+'</small>':'')+
    (wilds.pickup.yard===a.id?btn('run-truck','Walk to pickup','gold'):'')+btn('close','Explore the yard'))
  job=null
 }
 function action(a){
  if(!a.startsWith('run-'))return false
  if(!walkMode.on||walkMode.flying>=0||active>=0)return true
  const [key,k]=a.split(':'),i=Number(k)
  if(key==='run-truck'){walkMode.toTruck();return true}
  if(key==='run-drive'){if(destinations[i])walkMode.drive(destinations[i]);return true}
  if(!host||!walkMode.onsite(host)||status(host).last===period())return true
  if(key==='run-help'){field();return true}
  if(!job||job.week!==period())return true
  const hint=text=>$('runHint').textContent=text
  if(key==='run-bee'&&job.type===0){
   if(i===job.queen)finish(host,'Queen located on the brood comb. The keeper can now move her with the split.')
   else hint('That’s a worker. Look for the longer abdomen extending past the wings.')
  }
  if(key==='run-mite'&&job.type===1&&i>=0&&i<job.mites.length){
   marked.add(i)
   const b=document.querySelector('[data-act="run-mite:'+i+'"]')
   b.classList.add('marked');b.disabled=true
   document.querySelector('[data-act="run-count"]').textContent='Verify count · '+marked.size+' marked'
  }
  if(key==='run-count'&&job.type===1){
   if(marked.size!==job.mites.length)hint('There are still unmarked mites on the tray.')
   else finish(host,marked.size+' mites in 300 bees · '+(marked.size/3).toFixed(1)+'%. '+(marked.size>=9?'At or above the game’s care threshold.':'Below the game’s care threshold.'))
  }
  if(key==='run-frame'&&job.type===2){
   const t=job.frames[i]
   if(t==='sealed')finish(host,'Capped brood selected. These developing bees are closer to emerging than the open larvae.')
   else hint(t==='open'?'Those white curls are young larvae. Look for tan caps.':'Those pale cappings cover honey. Look for the tan brood patch.')
  }
  return true
 }
 return {action,invite,routes,task,breeder}
})()
