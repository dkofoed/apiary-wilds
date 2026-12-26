const walkMode=(()=>{
 const {sin,cos,atan2,hypot,PI}=Math,tau=PI*2
 const home=[{x:-1.92,z:.1,a:.17},{x:0,z:-.32,a:0},{x:1.92,z:.1,a:-.17}]
 const pics={},plants=[],objects=[],bounds=[],labels=[],keys=new Set()
 const layer=document.createElement('canvas'),lc=layer.getContext('2d',{alpha:false,willReadFrequently:true}),floor=document.createElement('canvas'),fc=floor.getContext('2d',{willReadFrequently:true})
 let on=false,can,c,w,h,F,X,Z,eye,yaw,tilt,sy,cy,st,ct,grass,field,cache='',last=0,joy,look,auto,nearest=-1,tip=0,gait=0,moving=0
 const shadeTile=document.createElement('canvas')
 shadeTile.width=shadeTile.height=96
 const sh=shadeTile.getContext('2d'),sg=sh.createRadialGradient(48,48,6,48,48,48)
 sg.addColorStop(0,'#181e07');sg.addColorStop(1,'#181e0700')
 sh.fillStyle=sg;sh.fillRect(0,0,96,96)
 function img(name){
  if(!pics[name]){
   const a=pics[name]=new Image()
   a.onload=()=>{cache='';if(name==='grass')groundTile(a)
    if(name.startsWith('flower')){
     const thumb=document.createElement('canvas')
     thumb.width=thumb.height=88
     thumb.getContext('2d').drawImage(a,0,0,88,88)
     a.thumb=thumb
    }
    if(scenes.includes(name)){
     const sky=document.createElement('canvas'),b=sky.getContext('2d')
     sky.width=a.width;sky.height=a.height;b.drawImage(a,0,0)
     const fade=b.createLinearGradient(0,0,a.width,0)
     fade.addColorStop(0,'transparent');fade.addColorStop(.079,'black')
     fade.addColorStop(.921,'black');fade.addColorStop(1,'transparent')
     b.globalCompositeOperation='destination-in';b.fillStyle=fade;b.fillRect(0,0,a.width,a.height)
     pics[name]=sky
    }}
   a.src=name+'.webp'
  }
  return pics[name]
 }
 function groundTile(a){
  const t=document.createElement('canvas');t.width=t.height=1024
  const b=t.getContext('2d')
  for(let i=0;i<4;i++){
   b.save();b.translate(i%2?1024:0,i>1?1024:0);b.scale(i%2?-1:1,i>1?-1:1);b.drawImage(a,0,0,512,512);b.restore()
  }
  let r=rng(483)
  for(let i=0;i<57;i++){
   let x=r()*1024,y=r()*1024,R=68+r()*145,g=b.createRadialGradient(x,y,0,x,y,R)
   g.addColorStop(0,i%3?'#1a482d47':'#ffc04769');g.addColorStop(1,'#a8a22b00')
   b.fillStyle=g;b.fillRect(x-R,y-R,2*R,2*R)
  }
  grass=new Uint32Array(b.getImageData(0,0,1024,1024).data.buffer)
 }
 function grow(){
  const r=rng(6741)
  for(let i=0;i<450;i++){
   let a=r()*tau,d=2+r()*10,x=sin(a)*d,z=cos(a)*d,id=r()<.45?2:r()<.44?0:r()<.53?1:3
   for(let j=0;j<4;j++){
    let u=x+r()*.85,v=z+r()*.85
    if(home.some(q=>hypot(q.x-u,q.z-v)<.66))continue
    plants.push({x:u,z:v,id:r()<.43?2:id,size:(.12+r()*.29)*(id===1?1.4:1)*(d<4?.73:1)})
   }
  }
  for(let q of home)for(let j=0;j<32;j++){
   let a=r()*tau,d=.45+r()*.26
   plants.push({x:q.x+sin(a)*d,z:q.z+cos(a)*d,id:r()<.66?2:j%2?0:3,size:.07+r()*.13})
  }
 }
 function size(){
  can._W=can.clientWidth;can._H=can.clientHeight
  const ratio=Math.min(devicePixelRatio||1,1.8,1660/Math.max(can._W,can._H))
  w=can.width=layer.width=Math.round(can._W*ratio);h=can.height=layer.height=Math.round(can._H*ratio)
  F=Math.max(.635*w,Math.min(.764*h,1.23*w))
  const k=Math.min(1,780/w,680/h)
  floor.width=Math.ceil(k*w);floor.height=Math.ceil(k*h)
  field=fc.createImageData(floor.width,floor.height);cache=''
 }
 function project(x,y,z){
  const dx=x-X,dz=z-Z,fwd=dx*sy-dz*cy,b=eye-y,d=fwd*ct+b*st
  if(d<.09)return null
  const k=F/d
  return [w*.5+(dx*cy+dz*sy)*k,h*.5+(b*ct-fwd*st)*k,k,d]
 }
 function listener(q){
  const x=q.x+.24*sin(q.a)-X,z=q.z+.24*cos(q.a)-Z,d=hypot(x,z)
  return {distance:d,right:(x*cy+z*sy)/d,forward:(x*sy-z*cy)/d}
 }
 function sky(){
  const base=h*.5-F*Math.tan(tilt),A=img(scenes[G.scene]),B=img('woods')
  const tall=Math.max(1,(h*.5/F+.097)/.59)
  lc.fillStyle='#709dcc';lc.fillRect(0,0,w,h)
  for(let i=-1;i<=0;i++){
   const mid=tau*i,L=w*.5+(mid+PI-yaw-2.16)*F
   if(B.naturalWidth)lc.drawImage(B,L,base-.73*F*tall,4.32*F,F*1.28*tall)
  }
  const x=w*.5+(-yaw-1.18)*F,y=base-(G.scene===1?.60:.683)*F*tall
  if(A.width&&x+2.36*F>0&&x<w){
   lc.drawImage(A,x,y,2.36*F,1.28*F*tall)
   if(G.light==='dusk')windowsAtDusk(lc,x,y,2.36*F,1.28*F*tall,0)
  }
 }
 // Inverse-project each scanline onto the meadow. One texture stride per row.
 function ground(){
  if(!grass)return
  let W=floor.width,H=floor.height,data=new Uint32Array(field.data.buffer),unit=145
  data.fill(0)
  for(let j=0;j<H;j++){
   const b=(j/H-.5)*h/F,den=st+ct*b
   if(den<=0)continue
   const d=eye/den,fwd=d*(ct-st*b)
   if(fwd>18)continue
   const span=w/F*d,du=unit*cy*span/W,dv=unit*sy*span/W
   let u=(X+sy*fwd-span*.5*cy+32)*unit,v=(Z-cy*fwd-span*.5*sy+32)*unit
   const alpha=clamp(Math.floor(255*(18-fwd)/8),0,255)<<24
   for(let k=j*W,end=k+W;k<end;k++){
    data[k]=(grass[((v&1023)<<10)|(u&1023)]&16777215)|alpha;u+=du;v+=dv
   }
  }
  fc.putImageData(field,0,0);lc.drawImage(floor,0,0,w,h)
  lc.fillStyle='#eba33339';lc.fillRect(0,0,w,h)
 }
 function shadow(p,r,a){
  if(!p)return
  const u=r*p[2],v=u*clamp(eye/p[3],.16,.92)
  lc.globalAlpha=a;lc.drawImage(shadeTile,p[0]-u,p[1]-v,u*2,v*2);lc.globalAlpha=1
 }
 function render(){
  sky();ground()
  objects.length=0;bounds.length=0
  for(let a of plants){
   let p=project(a.x,0,a.z)
   if(!p||p[3]<.32||p[3]>13||p[0]<-p[2]*a.size||p[0]>w+p[2]*a.size||p[1]>h+p[2]*a.size*1.3)continue
   objects.push({a,p})
  }
  for(let [i,q] of home.entries()){
   const p=project(q.x,0,q.z),center=project(q.x,.56,q.z),label=project(q.x,1.18,q.z)
   const el=labels[i];el.hidden=true
   if(!p||!center||!label||center[0]<-center[2]*.6||center[0]>w+center[2]*.6)continue
   const dist=hypot(q.x-X,q.z-Z),angle=atan2(X-q.x,Z-q.z)-q.a
   const pitch=atan2(eye-.56,dist),scale=.013*center[2]
   const baseY=center[1]+scale*42.9*cos(pitch),roof=baseY-scale*(85.8*cos(pitch)+30*sin(pitch))
   shadow(p,.95,.8);shadow(project(q.x+.38,0,q.z+.11),.75,.6)
   objects.push({q,p,i,center,angle,pitch,scale,baseY})
   const ratio=can._W/w,x=center[0]*ratio,y=(roof*ratio)-10
   if(y>108&&y<can._H-65&&x>Math.min(44,.118*can._W)&&x<can._W-Math.min(44,.118*can._W)){
    el.style.left=x+'px';el.style.top=y+'px';el.hidden=false
   }
   bounds.push({i,dist,x:center[0],width:scale*33,top:roof,bottom:baseY+scale*28*sin(pitch)})
  }
  objects.sort((a,b)=>b.p[3]-a.p[3])
  for(let {q,i,a,p,center,angle,pitch,scale,baseY} of objects){
   if(q){work.exterior(lc,i,center[0],baseY,scale,angle,pitch);continue}
   const pic=img('flower'+a.id),s=p[2]*a.size
   if(s<3||!pic.naturalWidth)continue
   if(s>15)shadow(p,a.size*.52,.41)
   lc.globalAlpha=clamp((13-p[3])/3,0,1)
   lc.drawImage(s<80&&pic.thumb?pic.thumb:pic,p[0]-s*.49,p[1]-s,s*.98,s*1.04);lc.globalAlpha=1
  }
  const g=lc.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0d251e55');g.addColorStop(.23,'#12271200');g.addColorStop(.73,'#14251600');g.addColorStop(1,'#11221172')
  lc.fillStyle=g;lc.fillRect(0,0,w,h)
  const map=$('radar').getContext('2d')
  map.clearRect(0,0,200,200)
  for(let [i,q] of home.entries()){
   map.fillStyle=['#ffc847','#6ee7d2','#ff925f'][i]
   map.beginPath();map.arc(100+q.x*12,100+q.z*12,10,0,tau);map.fill()
  }
  map.save();map.translate(100+X*12,100+Z*12);map.rotate(yaw)
  map.beginPath();map.moveTo(0,-14);map.lineTo(10,11);map.lineTo(0,6);map.lineTo(-10,11);map.closePath();map.fillStyle='#fffbe9';map.fill();map.lineWidth=2;map.strokeStyle='#16281f';map.stroke();map.restore()
  const closest=bounds.filter(b=>b.dist<2.25&&Math.abs(b.x-w*.5)<w*.47&&b.top<h).sort((a,b)=>Math.abs(a.x-w*.5)-Math.abs(b.x-w*.5))[0]
  nearest=closest?.i??-1
  $('walkInspect').hidden=nearest<0
  if(nearest>=0&&$('walkInspect').textContent!=='Inspect Hive '+(nearest+1))$('walkInspect').textContent='Inspect Hive '+(nearest+1)
 }

 function flight(t){
  const wet=weather(G.day).icon==='rain'
  for(let i=0;i<3;i++){
   const q=home[i],count=Math.min(wet?8:46,Math.floor(G.hives[i].bees/530))
   for(let j=0;j<count;j++){
    const k=i*63+j,u=(t*(.12+.038*sin(k))+.616*k)%1,r=sin(u*PI),a=k*77
    let x=q.x+.29*sin(q.a)+.093*sin(a)+r*(1.43*cos(a)+.12*cos(7*t+k))
    let z=q.z+.37*cos(q.a)+r*(.68+sin(a)*1.42+.09*sin(5*t+k))
    let y=.167+r*(.84+.57*sin(k*44)+.085*cos(t*6+k))
    if(hypot(x-q.x,z-q.z)<.37&&y<1.14)continue
    const p=project(x,y,z)
    if(!p||p[3]<.23||p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue
    if(bounds.some(b=>b.dist+.18<p[3]&&Math.abs(p[0]-b.x)<b.width*.81&&p[1]>b.top+25&&p[1]<b.bottom-20))continue
    const s=clamp(p[2]*.009,.9,11)
    c.save();c.translate(p[0],p[1]);c.rotate(sin(t*4+k)*.54)
    c.fillStyle='#3e230b';c.beginPath();c.ellipse(0,0,s*1.16,s*.69,0,0,tau);c.fill()
    c.fillStyle='#ffa914';c.fillRect(-s*.4,-s*.55,s*.63,s*1.1)
    c.fillStyle='#fff9d9ca';c.beginPath();c.ellipse(-s*.22,-s*.83,s,.58*s,t*47+k,0,tau);c.fill();c.restore()
   }
  }
  if(G.light==='dusk'&&!wet){
   c.save();c.shadowColor='#fff071';c.shadowBlur=9
   for(let i=0;i<85;i++){
    const p=project(7*sin(i*1.3)+sin(t+i)*.21,1+.67*cos(i*3.36+t*.55),6*cos(i*7.2)+cos(i+t)*.18)
    if(!p||p[3]<.5||p[0]<0||p[0]>w)continue
    c.fillStyle='#ffed84';c.globalAlpha=.51+.48*sin(t*1.7+i)
    c.beginPath();c.arc(p[0],p[1],clamp(p[2]*.008,1,4),0,tau);c.fill()
   }
   c.restore()
  }
  if(wet)for(let i=0;i<164;i++){c.fillStyle='#f4fbff75';c.fillRect((i*718+t*135)%w,(i*86+t*712)%h,1,13)}
 }
 function movePlayer(dt){
  const key=n=>keys.has(n)?1:0
  yaw+=(key('ArrowRight')-key('ArrowLeft'))*dt*1.94
  tilt+=(key('KeyF')-key('KeyR'))*dt
  let right=key('KeyD')-key('KeyA')+(joy?.right||0),forward=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+(joy?.fwd||0)
  if(auto!=null){
   const q=home[auto],dx=q.x-X,dz=q.z-Z,d=hypot(dx,dz),turn=atan2(dx,-dz)-yaw
   yaw+=atan2(sin(turn),cos(turn))*(1-Math.exp(-8*dt))
   tilt+=(atan2(.79,d)-tilt)*Math.min(1,5*dt)
   if(d<1.79){if(Math.abs(sin(turn))<.03&&cos(turn)>0)auto=null}
   else if(cos(turn)>.82)forward=clamp((d-1.68)*2.4,.28,1)
  }
  yaw=atan2(sin(yaw),cos(yaw));tilt=clamp(tilt,-.09,1.1)
  cy=cos(yaw);sy=sin(yaw);ct=cos(tilt);st=sin(tilt)
  const speed=dt*1.78/Math.max(1,hypot(right,forward)),px=X,pz=Z
  let x=X+speed*(right*cy+forward*sy),z=Z+speed*(right*sy-forward*cy)
  for(let q of home){
   // Steer around an intervening stand when following a selected colony.
   if(auto!=null&&home[auto]!==q&&hypot(x-q.x,z-q.z)<.90){
    const u=q.x-X,v=q.z-Z,side=u*cy+v*sy
    if(u*sy-v*cy>0){
     const shift=side>0?-speed:speed
     x+=cy*shift;z+=sy*shift
    }
   }
   const r=hypot(x-q.x,z-q.z)
   if(r<.84){x=q.x+(x-q.x)*.84/r;z=q.z+(z-q.z)*.84/r}
  }
  const limit=Math.max(1,hypot(x,z)/6.62)
  X=x/limit;Z=z/limit
  const distance=hypot(X-px,Z-pz)
  if(distance>.001){
   const g=gait;gait+=distance*4.8
   if(Math.floor(g/PI)!==Math.floor(gait/PI))beeAudio.step()
   moving=1
  }else moving=Math.max(0,moving-dt*5)
  eye=1.42+(G.still?0:moving*.019*sin(gait*2))
 }
 function tick(ms,t){
  if(!on||active>=0)return
  if(!field||can.clientWidth!==can._W||can.clientHeight!==can._H)size()
  const elapsed=clamp((ms-last)*.001,0,.48),steps=Math.max(1,Math.ceil(elapsed/.05))
  last=ms
  for(let i=0;i<steps;i++)movePlayer(elapsed/steps)
  const id=[X,Z,eye,yaw,tilt].map(v=>v.toFixed(5)).join()
  if(cache!==id){render();cache=id}
  c.drawImage(layer,0,0);flight(t)
  beeAudio.update(home.map(listener))
  $('walkTip').hidden=ms>tip||nearest>=0
 }
 function clear(){
  joy=look=null;keys.clear();auto=null
  if($('lever'))$('lever').style.transform=''
 }
 function approach(i){
  if(!on||active>=0)return
  clear()
  if(hypot(home[i].x-X,home[i].z-Z)<=2.25)return inspect(i)
  auto=i
 }
 function bind(){
  const stick=$('stick')
  function steer(e){
   if(e.pointerId!==joy?.id)return
   const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,r=b.width*.35,m=Math.max(r,hypot(x,y))
   joy.right=x/m;joy.fwd=-y/m
   $('lever').style.transform='translate('+x*r/m+'px,'+y*r/m+'px)'
  }
  stick.onpointerdown=e=>{auto=null;stick.setPointerCapture(e.pointerId);joy={id:e.pointerId};steer(e)}
  stick.onpointermove=steer
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(e.pointerId===joy?.id){joy=null;$('lever').style.transform=''}}
  can.onpointerdown=e=>{
   if(look)return
   auto=null;can.setPointerCapture(e.pointerId)
   look={x:e.clientX,y:e.clientY,a:yaw,b:tilt,id:e.pointerId,moved:false}
  }
  can.onpointermove=e=>{
   if(e.pointerId!==look?.id)return
   const x=e.clientX-look.x,y=e.clientY-look.y
   if(hypot(x,y)<4&&!look.moved)return
   look.moved=true
   yaw=look.a-x*2.45/Math.max(420,can.clientWidth);tilt=look.b-y*1.44/can.clientHeight
  }
  can.onpointerup=e=>{
   if(e.pointerId!==look?.id)return
   const tap=!look.moved;look=null
   if(tap){
    const x=e.clientX*w/can.clientWidth,y=e.clientY*h/can.clientHeight
    const b=bounds.slice().sort((a,b)=>a.dist-b.dist).find(v=>Math.abs(v.x-x)<v.width&&v.top<y&&v.bottom>y)
    if(b)approach(b.i)
   }
  }
  can.onpointercancel=can.onlostpointercapture=e=>{if(e.pointerId===look?.id)look=null}
  $('walkInspect').onclick=()=>{if(nearest>=0)approach(nearest)}
 }
 addEventListener('keydown',e=>{
  if(!on||dialog.open||active>=0||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Escape')return exit()
  if(e.code==='KeyE'&&nearest>=0)return approach(nearest)
  if(['KeyW','KeyS','KeyA','KeyD','KeyR','KeyF','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();auto=null;keys.add(e.code)
  }
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',clear)
 document.addEventListener('visibilitychange',()=>{clear();last=performance.now()})
 function reset(){
  clear();X=0;Z=innerWidth<innerHeight?6.55:4.23;yaw=0;tilt=.16;cache=''
 }
 function soundIcon(){$('walkSound').innerHTML=round('audio',muted?'mute':'sound',muted?'Enable sound':'Mute sound')}
 function resume(){
  labels.forEach((m,i)=>{const warning=!!issue(G.hives[i]),dot=m.firstChild;dot.classList.toggle('warn',warning);dot.textContent=warning?'!':''})
  $('walk').hidden=false;$('walk').inert=false;$('yard').inert=true
  soundIcon();last=performance.now();cache=''
 }
 function pause(){clear();$('walk').hidden=true;$('walk').inert=true}
 function enter(){
  if(!soundChosen&&muted)toggleSound(false)
  on=true;last=performance.now();tip=last+9700
  const view=$('walk')
  view.innerHTML=`<canvas id="walkCanvas" aria-label="Apiary path. Drag to look around."></canvas>
  <div class="walkTop"><span class="glass location">${icon('pin')}${names[G.scene]}</span>${round('photo','camera','Take a postcard')}<span id="walkSound"></span>${round('walkHelp','help','Walking controls')}${btn('walkExit','Overview '+icon('close'),'glass leave')}</div>
  <div id="stick" aria-label="Drag to walk"><div id="lever"></div></div>
  <button data-act="walkHome" class="glass radarBtn" aria-label="Return to starting point" title="Return to starting point"><canvas width="200" height="200" id="radar"></canvas></button>
  <div id="walkTip" class="glass"><span class="desktopKeys">WASD to walk · Drag to look · Select a hive to approach</span><span class="touchKeys">Move with the stick · Drag to look around</span></div>
  <button id="walkInspect" class="gold" hidden></button>`
  can=$('walkCanvas');c=can.getContext('2d',{alpha:false})
  labels.length=0
  home.forEach((q,i)=>{
   const m=document.createElement('button');m.className='glass marker';m.onclick=()=>approach(i);m.hidden=true
   m.innerHTML='<span class="signal '+(issue(G.hives[i])?'warn">!':'">')+'</span>Hive '+(i+1)
   view.appendChild(m);labels.push(m)
  })
  if(!plants.length)grow()
  ;['grass','woods',scenes[G.scene],'flower0','flower1','flower2','flower3'].forEach(img)
  bind();reset();resume();tick(last,0)
 }
 function exit(){pause();on=false;$('walk').innerHTML='';$('yard').inert=false;yard()}
 function help(){
  clear()
  panel('Walk the apiary','<p>Drag the round stick to walk. Drag the scenery to turn or look up and down. Tap a hive to approach it, then tap again to inspect. Closing it brings you back here.</p><p>The map shows your position and the three colonies. Tap it to return to the start.</p><p>Try headphones to hear the direction of each colony. The speaker button controls all sound.</p><p><b>Keyboard</b> · WASD to move, left and right arrows to turn, R and F to look up or down, E to inspect and Escape to leave.</p>'+btn('close','Back to the meadow','gold'))
 }
 return {get on(){return on},enter,exit,pause,resume,tick,reset,help,soundIcon}
})()

