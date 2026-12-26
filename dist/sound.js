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
  voices=[0,1,2].map(voice);solo=voice(3)
  steps=sound.createBuffer(1,7100,24000);waltz()
  const a=steps.getChannelData(0)
  let z=0
  for(let j=0;j<a.length;j++){z=.9*z+.37*(Math.random()-.5);a[j]=z*Math.sin(Math.PI*j/a.length)**2*.092}
 }
 function update(points){
  if(!solo||muted||sound.state!=='running')return
  const t=sound.currentTime
  if(t-last<.04)return
  last=t;let near=Infinity
  voices.forEach((set,i)=>{
   const hive=G.hives[i],agitation=hive.alarm*.022+(100-hive.workers[3])*.0008+(hive.queen===null?.053:0)
   const strength=clamp(hive.bees/28000,0,1.33)*(active===i?1:.57+.44*traffic(hive))
   let level=.056,dir=.5*(i-1),tone=680
   if(points){
    const {distance,right,forward}=points[i]
    if(strength)near=Math.min(near,distance)
    level=.55*(.86+.14*forward)/(1+.38*distance**2)
    dir=right*.94;tone=850+forward*490+720/(1+distance)
   }else if(active>=0){
    level=active===i?.41*work.density():.016;dir=0;tone=1560
   }
   set(level*strength,dir,tone*(1+agitation*2),.928+agitation+i*.013+.017*Math.sin(t+i),t)
  })
  if(points&&walkMode.flying>=0)return solo(.054+.027*walkMode.pace,0,1600,1.03+.17*walkMode.pace+.01*Math.sin(t*6),t)
  const u=t%7.4-3.7
  solo(.135*clamp((4.8-near)/3.65,0,1)*Math.exp(-3*u*u),Math.tanh(2.4*u),2300,1.05-.11*Math.tanh(u*3),t)
 }
 function step(){
  if(muted||!steps)return
  const s=sound.createBufferSource();s.buffer=steps;s.playbackRate.value=.87+Math.random()*.38;s.connect(sound.destination);s.start()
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

// Original lilting three-beat miniature. Schedule against the AudioContext so
// animation frame drops don't change the spacing between notes.
function waltz(){
 const score=[
 [50,57,62,66, 74,78,81,78],[45,57,61,64, 76,73,69,73],
 [47,54,59,62, 74,78,83,81],[43,55,59,62, 79,78,76,74],
 [40,55,59,64, 76,79,83,86],[45,55,61,64, 85,81,79,76],
 [50,57,62,66, 78,76,74,69],[45,52,57,61, 73,74,76,0],
 [43,55,59,62, 83,81,79,74],[50,57,62,66, 81,78,74,69],
 [47,54,59,62, 78,74,71,74],[42,54,58,61, 73,76,78,0],
 [43,55,59,62, 79,83,81,79],[45,55,61,64, 76,73,69,73],
 [50,57,62,66, 74,69,66,69],[38,54,57,62, 74,0,0,0]]
 let next=0,n=0
 function note(p,t,v,len,lead=false){
  if(!p)return
  const f=440*2**((p-69)/12)
  for(let i=1;i<=(lead?3:2);i++){
   const s=sound.createOscillator(),g=sound.createGain()
   s.frequency.value=f*(i===3?3.006:i)
   const a=v/(i*i)*(active>=0?.43:1)
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.014)
   g.gain.exponentialRampToValueAtTime(.00001,t+len/Math.sqrt(i))
   s.connect(g).connect(sound.destination);s.start(t);s.stop(t+len+.01)
  }
 }
 setInterval(()=>{
  if(muted||document.hidden||!G.music||sound.state!=='running')return
  const now=sound.currentTime
  if(next<now)next=now+.04
  while(next<now+.22){
   const m=score[Math.floor(n/6)%score.length],beat=n%6
   if(!beat)note(m[0],next,.039,.65)
   if(beat===2||beat===4)for(let p=1;p<4;p++)note(m[p],next+.008*p,.013,.36)
   if([0,2,3,4].includes(beat))note(m[4+[0,2,3,4].indexOf(beat)],next,.028,.93,true)
   next+=.245;n++
   if(n%96===0)next+=5.88
  }
 },90)
}
