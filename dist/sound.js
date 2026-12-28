// Entrance cues describe the audible behaviour, leaving diagnosis to inspection.
function entranceSound(h){
 if(!h.bees)return {cue:'Silent',pitch:1,brightness:1}
 const w=weather(G.day),agitation=tone(h)
 const cool=clamp((18-w.temp)/10,0,1)
 const shelter=(w.icon==='rain'?.18:0)+cool*.11+(w.season==='Autumn'?.045:0)
 const unrest=clamp(agitation-(w.icon==='rain'?.4:0),0,2.5)
 const population=clamp(h.bees/26000,0,1)
 const pitch=.925+.035*population+.067*unrest-.32*shelter+.043*recruitment(h)
 const brightness=1+unrest*.22-shelter
 const cue=unrest>=1.45?'Sharp buzz':unrest>=.69?'Restless buzz':shelter>.12?'Muted hum':population<.45?'Faint hum':population>.92?'Full hum':'Even hum'
 return {pitch,brightness,cue}
}
// Loop several independently drifting wings per colony. Crossfade the loop seams.
const beeAudio=(()=>{
 let voices=[],solo,last=-1,steps
 const table=Float32Array.from({length:8192},(_,i)=>Math.sin(i*Math.PI/4096))
 const sine=phase=>table[(phase*1303.7972938)&8191]
 function voice(i){
  const r=rng(836+i*37),sr=22050,n=sr*4,buf=sound.createBuffer(1,n,sr),v=buf.getChannelData(0)
  for(let k=0;k<(i===3?1:14);k++){
   const base=i===3?226:167+r()*82
   let phi=r()*6.28,phase=r()*6.28,p=0,target=0,air=0
   for(let j=0;j<n;j++){
    if(j%1650===0)target=r()*33-16
    p+=(target-p)*.002;phase+=.00028;air=.8*air+.2*(r()-.5)
    phi+=6.283185*(base+p+5*sine(phase)+1.7*sine(phase*6))/sr
    const wing=sine(phi)+.43*sine(2*phi+.74)+.21*sine(3*phi+.4)+.12*sine(4*phi)+air
    v[j]+=(i===3?.4:.061)*wing*(.74+.25*sine(phase*1.63))
   }
  }
  const fade=sr/5
  for(let j=0;j<fade;j++){
   let a=j/fade*Math.PI*.5
   v[n-fade+j]=Math.cos(a)*v[n-fade+j]+Math.sin(a)*v[j]
  }
  const src=sound.createBufferSource(),filter=sound.createBiquadFilter(),pan=sound.createStereoPanner(),vol=sound.createGain()
  src.buffer=buf;src.loop=true;src.loopStart=.2;src.loopEnd=4;filter.type='lowpass';filter.Q.value=.3;vol.gain.value=0
  src.connect(filter).connect(vol).connect(pan).connect(sound.destination);src.start(0,.2)
  return function(level,dir,freq,speed,t){
   vol.gain.setTargetAtTime(level,t,.08)
   pan.pan.setTargetAtTime(clamp(dir,-1,1),t,.062)
   filter.frequency.setTargetAtTime(freq,t,.11)
   src.playbackRate.setTargetAtTime(speed,t,.09)
  }
 }
 function setup(){
  if(solo)return
  voices=[0,1,2,4,5,6].map(voice);solo=voice(3)
  // Alternating heel and toe sounds. Gravel has a sharper high end.
  steps=Array.from({length:8},(_,i)=>{
   const grit=i>=4,b=sound.createBuffer(1,7500,24000),a=b.getChannelData(0)
   let low=0,brush=0
   for(let k=0;k<a.length;k++){
    const t=k/24000,n=Math.random()-.5
    low=.968*low+.16*n;brush=.76*brush+.24*n
    const heel=Math.min(1,t*145)*Math.exp(-32*t),toe=Math.max(0,t-.062)*36*Math.exp(-Math.abs(t-.062)*20)
    a[k]=(.19*low+.03*Math.sin(t*427))*heel+toe*(grit?brush*.14+(Math.random()<.06?.091:.014)*n:.16*brush+.01*n)
   }
   return b
  })
  soundscape()
 }
 function update(points){
  if(!solo||muted||sound.state!=='running')return
  const t=sound.currentTime
  if(t-last<.04)return
  last=t;let near=Infinity
  voices.forEach((set,i)=>{
   if(!G.hives[i]||points&&!points[i])return set(0,0,680,1,t)
   const hive=G.hives[i],voice=entranceSound(hive)
   const strength=clamp(hive.bees/28000,0,1.33)*(active===i?1:.57+.44*traffic(hive))
   let level=.056,dir=.5*(i%3-1),tone=680
   if(points){
    const {distance,right,forward}=points[i]
    if(strength)near=Math.min(near,distance)
    level=.55*(.86+.14*forward)/(1+.38*distance**2)
    dir=right*.94;tone=850+forward*490+720/(1+distance)
   }else if(active>=0){
    level=active===i?.41*work.density():.016;dir=0;tone=1560
   }
   set(level*strength,dir,tone*voice.brightness,voice.pitch+i*.008+.017*Math.sin(t+i),t)
  })
  if(points&&walkMode.flying>=0)return solo(.054+.027*walkMode.pace,0,1600,1.03+.17*walkMode.pace+.01*Math.sin(t*6),t)
  const u=t%7.4-3.7
  solo(.135*clamp((4.8-near)/3.65,0,1)*Math.exp(-3*u*u),Math.tanh(2.4*u),2300,1.05-.11*Math.tanh(u*3),t)
 }
 function step(gravel,speed){
  if(muted||!steps||sound.state!=='running')return
  const s=sound.createBufferSource(),g=sound.createGain()
  s.buffer=steps[(gravel?4:0)+Math.floor(Math.random()*4)]
  s.playbackRate.value=.86+Math.random()*.16+Math.min(.19,speed*.045)
  g.gain.value=Math.min(1.35,.43+.21*speed)
  s.connect(g);g.connect(sound.destination);s.start()
 }
 return {setup,update,step}
})()
let soundChosen=false
function toggleSound(explicit=true){
 if(explicit)soundChosen=true
 try{
  sound??=new (window.AudioContext||window.webkitAudioContext)()
  if(muted){sound.resume();muted=false;ambience();beeAudio.setup();chime(725,.23)}
  else{muted=true;sound.suspend()}
 }catch{muted=true;say('Sound unavailable in this browser.')}
 controls()
 if(dialog.open)settings()
 else if(active>=0)work.refresh()
 else if(walkMode.on)walkMode.soundIcon()
}

// Slowly evolving chords leave room for birds, workers and footsteps.
function soundscape(){
 const score=[[38,57,64,66,73],[35,54,61,62,69],[31,50,57,61,66],[33,52,59,62,76],[38,57,62,66,69],[35,54,61,64,73],[31,50,57,62,71],[33,52,59,61,69]]
 const bus=sound.createGain()
 bus.gain.value=0;bus.connect(sound.destination)
 let next=0,n=0,audible=false
 setInterval(()=>{
  if(muted||sound.state!=='running')return
  const now=sound.currentTime,play=!!G.music&&!document.hidden
  if(play!==audible){bus.gain.setTargetAtTime(play?1:0,now,.18);audible=play}
  if(!play||now+.25<next)return
  next=Math.max(now+.02,next)
  score[n++%score.length].forEach((key,i)=>{
   const src=sound.createOscillator(),amp=sound.createGain()
   const t=next+[0,.46,1.29,2.1,3.33][i]
   src.frequency.value=440*2**((key-69)/12)
   amp.gain.setValueAtTime(0,t)
   amp.gain.linearRampToValueAtTime((active>=0?.006:.011)*(i===4?.55:1),t+(i===4?.18:1.43))
   amp.gain.exponentialRampToValueAtTime(.00001,t+7.42)
   src.connect(amp).connect(bus);src.start(t);src.stop(t+7.5)
  })
  next+=n%8?5.86:12.4
 },170)
}
