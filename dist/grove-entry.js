// Lazy-load the 3D yard. The simulation and the original Walk / Fly modes
// own their state and continue to work without the new renderer.
const grove=(()=>{
 let scene,session=0,running=false
 const root=()=>$('lake')
 function read(){
  return G.hives.map(h=>({id:h.id,name:h.name,boxes:boxCount(h),screen:h.screen>=G.day,shade:h.shade>=G.day,
   alert:!!issue(h),flights:h.bees?Math.round(clamp(traffic(h)*95,8,175)):0}))
 }
 function audio(){
  $('lakeSound').innerHTML=round('lakeSound',muted?'mute':'sound',muted?'Enable sound':'Mute sound')
 }
 function depart(id=-1,pose=null){
  if(!scene||!running||id>=0&&!G.hives[id]?.bees)return
  const origin=scene
  running=false;origin.pause();root().hidden=true
  walkMode.enter(id,{pose,...origin.trailView(),back(arrival){
   if(scene!==origin)return
   running=true;root().hidden=false;$('yard').inert=true
   walkMode.warmYard();audio();origin.resume(arrival)
   if(!G.still&&!arrival?.keys)root().animate([{opacity:.4},{opacity:1}],{duration:260})
  }})
 }
 function exit(){
  session++;running=false;scene?.destroy();scene=null
  root().hidden=true;root().classList.remove('watching','testing');root().replaceChildren();$('yard').inert=false;yard()
 }
 async function enter(){
  if(running)return
  const id=++session
  running=true
  walkMode.warmYard()
  if(!soundChosen&&muted)toggleSound(false)
  $('yard').inert=true
  const el=root()
  el.hidden=false
  el.innerHTML=`<div id="lakeView"><canvas id="lakeSky"></canvas><canvas id="lakeField"></canvas><canvas id="lakeAir"></canvas></div>
   <div class="lakeHeader">
    <div class="lakeTitle glass"><img src="mark.svg" alt=""><div><b>Cedar Lake</b><small>${calendarDay(G.day)} · ${weather(G.day).temp}°C · ${G.hives.length} ${G.hives.length===1?'colony':'colonies'}</small></div></div>
    <div class="lakeBar"><span id="lakeSound"></span>${round('lakeOptions','settings','3D yard settings')}${round('lakeExit','close','Return to overview')}</div>
   </div>
   <div id="lakeStick" aria-label="Movement stick"><i></i></div>
   <div class="lakeFooter glass">
    <button id="lakeObserve" aria-label="Watch hive entrance">${icon('zoom')}<span>Observe</span></button>
    <button id="lakeLight"  aria-label="Change light">${icon('sun')}<span>Morning</span></button>
    <button id="lakeHome" aria-label="Centre view on colonies">${icon('apiary')}<span>Hives</span></button>
    ${btn('lakeWalk',icon('walk')+'<span>Open world</span>','')}
   </div>
   <div id="lakeWatch" class="glass" hidden>
    <div class="watchRow"><button id="lakeReturn">${icon('walk')}<span>Walk</span></button>
    <div id="lakeTraffic" aria-live="polite"><b></b><small></small></div>
    <button id="lakeFly" aria-label="Fly from this colony" title="Fly from this colony">${icon('fly')}<span>Fly</span></button>
    <button id="lakeInspect">Inspect</button></div>
    <div id="lakePick" role="group" aria-label="Choose an entrance"></div>
   </div>
   <div id="lakeTrail" class="glass" hidden>Forest trail · Keep walking to explore</div>
   <div id="lakeTest" class="glass" hidden>
    <div><b>Test walk</b><span id="lakeSeconds"></span>
    <progress id="lakeProgress" aria-label="Test walk progress"></progress></div>
    ${btn('lakeCancel','Stop','soft')}
   </div>
   <div id="lakeTip"   class="glass" role="status">Preparing Cedar Lake…</div>`
  audio()
  try{
   const {createGrove}=await import('./grove.mjs')
   if(id!==session)return
   const instance=await createGrove(el,{read,results,depart,life:walkMode.yardLife,cancelled:()=>id!==session,light:G.light==='dusk'?3:G.light==='sunset'?2:0,rain:weather(G.day).icon==='rain',still:G.still,
    busy:()=>dialog.open,open:i=>{if(scene)inspect(i)},exit,listen:points=>beeAudio.update(points),step:v=>beeAudio.step(false,v)})
   if(id!==session){instance.destroy();return}
   scene=instance
   $('lakeTip').textContent=(matchMedia('(pointer:coarse)').matches?'Stick to walk':'WASD to walk')+' · Drag to look · Tap a hive to inspect'
   setTimeout(()=>{if(session===id)$('lakeTip').hidden=true},5200)
  }catch(error){
   if(session!==id)return
   console.warn('Cedar Lake unavailable',error)
   exit();say('3D yard unavailable. Opening the walking trail.');walkMode.enter()
  }
 }
 function settings(){
  scene.clear()
  const p=scene.profile()
  panel('3D yard settings','<div class="eyeline"><span>'+p.name+'</span><span>'+p.w+' × '+p.h+(p.fps?' · '+p.fps+' fps':'')+'</span></div>'+
   (p.p95?'<p>95% of recent frames took '+p.p95+' ms or less.</p>':'')+
   '<h3>Rendering quality</h3><div class="tabs">'+['Auto','Battery','Detail'].map((s,i)=>btn('lakeQuality'+i,s,p.quality===i?'gold':'soft')).join('')+'</div>'+
   (p.watching?'<p>Return to Walk to run a performance test.</p>':
    '<h3>Test walk</h3><p>Take an automatic walk to the shore and back to measure smoothness. You’ll return to this spot.</p>'+
    '<div class="tabs">'+btn('lakeShort','20 seconds')+btn('lakeLong','2 minutes')+'</div>')+
   '<h3>Controls</h3><p>Walk with the stick or WASD. Drag to look. Tap a hive to inspect it or choose Observe to watch the entrance. H centres the yard. Walk out through either side of the clearing, follow the forest path or choose Open world. In Observe, choose Fly to scout for that colony.</p>'+btn('close','Back to the yard','gold'))
 }
 function results(r){
  const detail=[r.cpu+' ms in game code',r.gpu?r.gpu+' ms on GPU':''].filter(Boolean).join(' · ')
  panel('Walk results','<div class="eyeline"><span>'+r.name+' · '+['Auto','Battery','Detail'][r.quality]+'</span><span>'+r.seconds+'s · '+r.count+(r.count===1?' colony':' colonies')+'</span></div>'+
   '<div class="walkStats"><div><b>'+r.fps+'</b>Median FPS</div><div><b>'+r.p95+' ms</b>95th percentile</div></div>'+
   '<p>Average '+r.average+' FPS over the full walk. '+r.stalls+' of '+r.frames+' frames took longer than 100 ms.</p>'+
   '<p>Median work per frame<br>'+detail+'<br>Resolution '+r.start+(r.start===r.end?'':' → '+r.end)+'</p>'+
   (r.p95>45&&r.quality!==1?'<p>Try Battery quality for a lighter rendering load.</p>':'')+
   '<div class="tabs">'+btn('lakeOptions','Settings')+btn('close','Back to the yard','gold')+'</div>')
 }
 function action(a){
  if(a==='grove'){enter();return true}
  if(!a.startsWith('lake'))return false
  if(a==='lakeExit')exit()
  else if(a==='lakeWalk'&&scene)depart(-1,scene.trailPose())
  else if(a==='lakeSound'){toggleSound();audio()}
  else if(scene&&(a==='lakeShort'||a==='lakeLong')){closePop();scene.startTest(a==='lakeShort'?20:120)}
  else if(scene&&a==='lakeCancel')scene.stopTest()
  else if(scene&&a==='lakeOptions')settings()
  else if(scene&&a.startsWith('lakeQuality')){scene.quality(+a.at(-1));closePop()}
  return true
 }
 return {get on(){return running},exit,action,tick(ms){scene?.tick(ms)},
  pause(){scene?.pause();root().hidden=true},
  resume(){root().hidden=false;scene?.resume()}}
})()
