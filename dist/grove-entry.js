// The walker owns the continuous world. The optional detail pass also
// supplies the entrance camera and an isolated benchmark.
const grove=(()=>{
 let scene,session=0,running=false,loading=false,contextKey=''
 // Keep numeric save values 1 (Battery) and 2 (Detail) compatible.
 const qualityNames=['Auto','Low','High','Medium']
 const dampGround=()=>G.day>1&&weather(G.day-1).icon==='rain'
 const root=()=>$('lake')
 function read(){
  return G.hives.map(h=>({id:h.id,name:h.name,boxes:boxCount(h),screen:h.screen>=G.day,shade:h.shade>=G.day,
   cue:entranceSound(h).cue,
   routes:['p','n'].filter(k=>h.scouted?.[k]?.until>=G.day).map(k=>({type:k,bearing:h.scouted[k].bearing})),
   alert:!!issue(h),flights:h.bees?Math.round(clamp(traffic(h)*95,8,175)):0}))
 }
 function audio(){
  $('lakeSound').innerHTML=round('lakeSound',muted?'mute':'sound',muted?'Enable sound':'Mute sound')
 }
 function show(){
  walkMode.pause();running=true;root().hidden=false;audio();scene.resume()
 }
 function back(){
  if(!running)return
  if(scene.watching)return scene.observe(-1)
  running=false;scene.pause();root().hidden=true
  walkMode.resume()
 }
 function depart(id){
  if(!running||!G.hives[id]?.bees)return
  back();walkMode.enter(id)
 }
 function dispose(){
  session++;running=loading=false;scene?.destroy();scene=null
  root().hidden=true;root().classList.remove('watching','testing');root().replaceChildren()
 }
 function exit(){
  if(loading){dispose();$('yard').inert=false;yard();return}
  back()
 }
 async function enter(){
  if(loading||walkMode.on)return
  // Retain the renderer while the player reads the management screen.
  // Refresh only the hives when the weather and world settings are unchanged.
  const key=[G.seed,G.scene,G.day,G.light,G.still].join('/')
  if(scene&&key===contextKey){
   walkMode.enter(-1,worldDetail())
   return
  }
  if(scene)dispose()
  contextKey=key
  const id=++session
  loading=true
  walkMode.warmYard()
  if(!dialog.open&&!soundChosen&&muted&&navigator.userActivation?.isActive)toggleSound(false)
  $('yard').inert=true
  const el=root()
  el.hidden=false;el.classList.add("loading")
  el.innerHTML=`<div id="lakeView"><canvas id="lakeSky"></canvas><canvas id="lakeField"></canvas><canvas id="lakeAir"></canvas></div>
   <div class="lakeHeader">
    <div class="lakeTitle glass"><img src="mark.svg" alt=""><div><b>${names[G.scene]}</b><small>${calendarDay(G.day)} · ${weather(G.day).temp}°C · ${G.hives.length} ${G.hives.length===1?'colony':'colonies'}</small></div></div>
    <div class="lakeBar"><span id="lakeSound"></span>${round('lakeOptions','settings','World settings')}${round('lakeExit','close','Return to beekeeper')}</div>
   </div>
   <div id="lakeWatch" class="glass" hidden>
    <div class="watchRow"><button id="lakeReturn">${icon('walk')}<span>Back</span></button>
    <div id="lakeTraffic" aria-live="polite"><b></b><small></small></div>
    <button id="lakeFly" aria-label="Fly from this colony" title="Fly from this colony">${icon('fly')}<span>Fly</span></button>
    <button id="lakeInspect">Inspect</button></div>
    <div id="lakePick" role="group" aria-label="Choose an entrance"></div>
   </div>

   <div id="lakeTest" class="glass" hidden>
    <div><b>Test walk</b><span id="lakeSeconds"></span>
    <progress id="lakeProgress" aria-label="Test walk progress"></progress></div>
    ${btn('lakeCancel','Stop','soft')}
   </div>
   <div id="lakeTip"   class="glass" role="status">Preparing ${names[G.scene]}…</div>`
  audio()
  try{
   const {createGrove}=await import('./grove.mjs')
   if(id!==session)return
   const instance=await createGrove(el,{read,results,depart,returnToWorld:back,cancelled:()=>id!==session,light:G.light==='dusk'?3:G.light==='sunset'?2:0,rain:weather(G.day).icon==='rain',weather:weather(G.day),damp:dampGround(),still:G.still,
    busy:()=>dialog.open,open:i=>{if(scene)inspect(i)},listen:points=>beeAudio.update(points)})
   if(id!==session){instance.destroy();return}
   scene=instance;scene.pause()
   if([1,2,3].includes(G.detailLevel))scene.quality(G.detailLevel)
   $('lakeTip').hidden=true
  }catch(error){
   if(session!==id)return
   console.warn('Near detail unavailable',error)
   say('Using standard landscape detail')
  }
  loading=false;el.hidden=true;el.classList.remove("loading")
  walkMode.enter(-1,worldDetail())
 }
 function worldDetail(){
  const detail=scene?.trailView()
  let direct=false
  if(detail)Object.assign(detail,{
   direct(value){
    if(value===direct)return
    direct=value
    const el=root()
    el.classList.toggle('scenery',value)
    el.hidden=!value;el.inert=value
   },
   observe(i){show();scene.observe(i)},
   refresh(){
    const w=weather(G.day),count=G.hives.length
    const status=calendarDay(G.day)+' · '+w.temp+'°C · '+count+(count===1?' colony':' colonies')
    const info=root().querySelector('.lakeTitle small')
    if(info.textContent!==status)info.textContent=status
    scene.resume(w.icon==='rain',dampGround(),w);scene.pause()
   }
  })
  return detail
 }
 function settings(){
  scene.clear();walkMode.clear()
  const p=scene.profile()
  panel('World settings','<div class="eyeline"><span>'+p.name+'</span><span>'+p.w+' × '+p.h+(p.fps?' · '+p.fps+' fps':'')+'</span></div>'+
   (p.p95?'<p>95% of recent frames took '+p.p95+' ms or less.</p>':'')+
   '<h3>Rendering quality</h3><div class="tabs">'+[0,1,3,2].map(i=>btn('lakeQuality'+i,qualityNames[i],p.quality===i?'gold':'soft')).join('')+'</div>'+
   '<div class="tabs">'+btn('lakeTime','Light · '+scene.lightName)+(p.watching?'':btn('photo','Photo')+btn('walkHelp','Controls'))+'</div>'+
   (p.watching?'<p>Leave Observe to run a performance test.</p>':
    '<h3>Test walk</h3><p>Take an automatic walk to the shore and back to measure smoothness. You’ll return to this spot.</p>'+
    '<div class="tabs">'+btn('lakeShort','20 seconds')+btn('lakeLong','2 minutes')+'</div>')+
   btn('lakeSession',fieldSession.running?'Field session · Recording':'Field session')+
   '<p>Walk with the stick or WASD. Drag to look around. Tap a hive to inspect it or choose Observe to watch its entrance. Open Apiary to manage colonies and advance time.</p>'+btn('close','Resume','gold'))
 }
 function sessionPanel(){
  const r=fieldSession.read(),live=fieldSession.running,p=scene.profile()
  let body='<p>Record walking, flight and observation in this tab. Menus, inspections and test walks pause the clock. Reloading clears the report.</p>'
  if(r){
   const m=r.memory
   body+='<div class="eyeline"><span>'+Math.floor(r.seconds/60)+'m '+r.seconds%60+'s in world</span><span>'+r.inspections+(r.inspections===1?' inspection closed':' inspections closed')+'</span></div>'+
    (r.frames?'<div class="walkStats"><div><b>'+r.fps+'</b>Median FPS</div><div><b>'+r.p95+(r.p95===2000?'+':'')+' ms</b>95th percentile</div></div>'+
     '<p>'+r.stalls+' of '+r.frames+' intervals over 100 ms · Longest '+Math.round(r.max)+' ms</p>':'')+
    '<p>Started on '+r.renderer+' · '+qualityNames[r.quality]+' · '+r.size+'<br>Current '+p.name+' · '+qualityNames[p.quality]+' · '+p.w+' × '+p.h+'</p>'+
    '<p>'+r.rotations+' orientation changes · '+r.backgrounds+' background events</p>'+
    (m?'<p>Estimated JS heap in MiB · Start '+m.start+' · Peak sampled '+m.peak+' · Latest '+m.end+'. Excludes GPU memory.</p>':'<p>Heap readings unavailable. Use the browser profiler to check memory.</p>')
  }
  panel('Field session',body+btn(live?'lakeFinish':'lakeRecord',live?'Stop recording':r?'Start new recording':'Start recording','gold')+btn('close','Resume'))
 }
 function results(r){
  const detail=[r.cpu+' ms in game code',r.gpu?r.gpu+' ms on GPU':''].filter(Boolean).join(' · ')
  back()
  panel('Walk results','<div class="eyeline"><span>'+r.name+' · '+qualityNames[r.quality]+'</span><span>'+r.seconds+'s · '+r.count+(r.count===1?' colony':' colonies')+'</span></div>'+
   '<div class="walkStats"><div><b>'+r.fps+'</b>Median FPS</div><div><b>'+r.p95+' ms</b>95th percentile</div></div>'+
   '<p>Average '+r.average+' FPS over the full walk. '+r.stalls+' of '+r.frames+' frames took longer than 100 ms.</p>'+
   '<p>Median work per frame<br>'+detail+'<br>Resolution '+r.start+(r.start===r.end?'':' → '+r.end)+'</p>'+
   '<p>Sky and water '+r.sky+' ms · Scene '+r.field+' ms (medians). Game code p95 '+r.cpu95+' ms.</p>'+
   (r.stalls?'<p>'+r.longWork+' of the '+r.stalls+' slow intervals followed more than 100 ms in game code.</p>':'')+
   (r.p95>45&&r.quality!==1?'<p>Try Low quality for a lighter rendering load.</p>':'')+
   '<div class="tabs">'+btn('lakeOptions','Settings')+btn('close','Resume','gold')+'</div>')
 }
 function action(a){
  if(a==='grove'||a==='walk'){enter();return true}
  if(!a.startsWith('lake'))return false
  if(a==='lakeExit')exit()
  else if(a==='lakeSession'&&scene)sessionPanel()
  else if(a==='lakeRecord'&&scene){fieldSession.start(scene.profile());closePop();say('Recording · See Field session in World settings')}
  else if(a==='lakeFinish'&&scene){fieldSession.stop();say('Recording stopped');sessionPanel()}
  else if(a==='lakeTime'&&scene){scene.changeLight();walkMode.invalidate();closePop()}
  else if(a==='lakeSound'){toggleSound();audio()}
  else if(scene&&(a==='lakeShort'||a==='lakeLong')){closePop();show();scene.startTest(a==='lakeShort'?20:120)}
  else if(scene&&a==='lakeCancel'){scene.stopTest();back()}
  else if(scene&&a==='lakeOptions')settings()
  else if(scene&&a.startsWith('lakeQuality')){G.detailLevel=+a.at(-1);scene.quality(G.detailLevel);save();walkMode.invalidate();closePop()}
  return true
 }
 return {get observing(){return running&&scene?.watching},get on(){return running||loading},enter,exit,action,tick(ms){
   if(!running)return
   scene.tick(ms)
   if(running&&!scene.busy)back()
  },
  pause(){scene?.pause();root().hidden=true},
  resume(){root().hidden=false;scene?.resume()}}
})()
