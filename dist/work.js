// Orthographic hive stage. All measurements are in centimetres.
const work=(()=>{
 let inner,lid,names,heights,levels,park
 function arrange(h){
  inner=boxCount(h);lid=inner+1
  names=Array.from({length:inner},(_,i)=>boxName(h,i)).concat('Inner cover','Outer cover')
  heights=Array.from({length:inner},(_,i)=>i<2?24:17).concat(2.4,5.4)
  levels=heights.map((_,i)=>13+sum(heights.slice(0,i)))
  park=heights.map((_,i)=>sum(heights.slice(i+1)))
 }
 const paints=[['#e8a84b','#f2af50','#f7b64c'],['#faf1df','#fff7e8','#f7efdf'],['#719794','#799c98','#7b9c95']]
 const fronts=paints.map((_,i)=>{const p=new Image();p.src='hive'+i+'.webp';return p})
 function enamel(index,k){
  index%=3
  const p=fronts[index],key='enamel'+index+k
  if(mats.has(key))return mats.get(key)
  if(!p.naturalWidth)return texture('wall'+index+k,1,paints[index][k],'wall',k+index*5)
  const tile=document.createElement('canvas'),g=tile.getContext('2d')
  tile.width=411;tile.height=[207,192,100][k]
  g.drawImage(p,38,[463,263,156][k],tile.width,tile.height,0,0,tile.width,tile.height)
  mats.set(key,tile)
  return tile
 }
 const sheet=new Image();sheet.src='timber.webp'
 let canvas,c,W,H,dpr,top,held,motion,hand,focus,angle,pitch,scale,hover,targets,smoked,heat,puffs,rest,rotation,cam,camStart,camEnd
 const now=()=>performance.now(), hive=()=>G.hives[active],frame=()=>hive().frames[pos]
 const mix=(a,b,x)=>a+(b-a)*x, ease=t=>t*t*(3-2*t), segment=(p,a,b)=>ease(clamp((p-a)/(b-a),0,1))
 let stingAt=0,stingCount=0
 function sting(ms){
  const h=hive(),alert=$('stingAlert')
  const defensive=h.bees&&!smoked&&heat>=3&&top<lid
  if(!defensive){
   stingAt=0;alert.hidden=true;return
  }
  alert.hidden=false
  if(!stingAt){stingAt=ms+1250;$('stingText').textContent='Defensive · Use smoke'}
  if(ms<stingAt)return
  stingAt=ms+1950;stingCount++;tally('stings')
  $('stingText').textContent=stingCount+(stingCount===1?' sting':' stings')+' · Use smoke'
  const hit=$('stingHit'),i=stingCount
  hit.style.left=(i%2?13:80)+4*Math.sin(i)+'%'
  hit.style.top=27+(i*29)%44+'%'
  if(!G.still){
   hit.animate([{transform:'scale(.32)',opacity:0},{transform:'scale(1)',opacity:1,offset:.18},{transform:'scale(1.3)',opacity:0}],{duration:1260})
   $('stingEdge').animate([{opacity:.76},{opacity:.1}],{duration:980})
  }
  chime(195,.17)
  if(stingCount===1)note(h.name+' · Stung during inspection. Smoke calms defensive guards.')
  save()
 }
 const density=()=>smoked>now()?.47:1+heat*.11
 const mist=document.createElement('canvas');mist.width=mist.height=160
 const mistCtx=mist.getContext('2d'),cloud=mistCtx.createRadialGradient(80,80,0,80,80,80)
 cloud.addColorStop(0,'#fffde9');cloud.addColorStop(1,'#fffdf100')
 mistCtx.fillStyle=cloud;mistCtx.fillRect(0,0,160,160)
 const mats=new Map(),backdrop=document.createElement('canvas')
 let cached=false
 function texture(key,type,tint,kind,seed=0){
  if(mats.has(key))return mats.get(key)
  const m=document.createElement('canvas'),u=m.getContext('2d')
  const w=m.width=820,h=m.height=kind==='bar'?51:kind==='wall'?404:kind==='band'?96:820
  let r=rng(seed+123)
  if(sheet.naturalWidth){
   const a=sheet.naturalWidth/2-5,sh=kind==='bar'?42:kind==='band'?92:kind==='wall'?a*.65:a
   u.drawImage(sheet,(type%2)*(a+5)+2,Math.floor(type/2)*(a+5)+2+r()*(a-sh),a,sh,0,0,w,h)
  }else{u.fillStyle=['#db9946','#fff0d1','#aeb0ae','#8f592f'][type];u.fillRect(0,0,w,h)}
  if(tint){u.globalCompositeOperation='multiply';u.fillStyle=tint;u.fillRect(0,0,w,h);u.globalCompositeOperation='source-over'}
  function grad(x,y,dx,dy,colors){let g=u.createLinearGradient(x,y,dx,dy);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
  function nail(x,y,size=6){
   u.beginPath();u.arc(x,y,size,0,7);u.fillStyle=grad(x,y-size,x,y+size,['#ffedc9','#786552','#382616']);u.fill();u.strokeStyle='#422309a6';u.lineWidth=1.6;u.stroke()
  }
  if(kind==='wall'){
   for(let y=0;y<h;y+=50.5){
    for(let x of [0,w-39]){
     u.fillStyle=y%101?'#78411724':'#fff7bf21';u.fillRect(x,y,39,50.5)
     u.strokeStyle='#431d0c77';u.lineWidth=1.4;u.strokeRect(x,y,39,50.5)
     if(y%101)nail(x+19,y+25,4)
    }
   }
   // Recessed grip and the lip casting a shadow.
   u.beginPath();u.moveTo(278,151);u.lineTo(542,151);u.bezierCurveTo(534,233,286,233,278,151);u.fillStyle=grad(0,151,0,210,['#2e1107ef','#562805a1','#9f510929','#fff2b88a']);u.fill()
   u.strokeStyle='#73421a70';u.lineWidth=3;u.stroke()
   u.fillStyle=grad(0,0,0,56,['#34140063','#54210300']);u.fillRect(0,0,w,57)
   for(let i=0;i<500;i++){u.fillStyle=r()<.6?'#5e310938':'#fff9d244';u.fillRect(r()*w,r()<.5?r()*7:h-r()*9,r()*14,r()*5)}
  }
  if(kind==='metal'||kind==='band'){
   u.fillStyle=grad(0,0,w,h,['#ffeabac7','#fffefc8a','#71879236','#6985a780','#f8f8ef77']);u.fillRect(0,0,w,h)
   for(let x of [30,w-30])for(let y of (kind==='band'?[h/2]:[27,h-27]))nail(x,y)
  }
  if(kind==='bar'){
   u.fillStyle=grad(0,0,0,h,['#ffedbfc9','#ffda8122','#70320038']);u.fillRect(0,0,w,h)
   for(let x of [33,787]){nail(x,13,3);nail(x,38,3)}
   for(let i=0;i<78;i++){u.fillStyle='#7a2b0585';u.fillRect(r()*w,r()>.5?r()*7:h-r()*6,r()*11,r()*4)}
  }
  u.strokeStyle='#381d0aa1';u.lineWidth=4;u.strokeRect(0,0,w,h);u.strokeStyle='#fff1bda6';u.lineWidth=2;u.strokeRect(3,3,w-6,h-6)
  if(sheet.naturalWidth)mats.set(key,m)
  return m
 }
 const wood=()=>texture('pine',0,null,'wood'),dark=()=>texture('dark',3,null,'wood')
 function camera(k){
  const close=k>=inner
  return {a:close?.39:.105,p:close?.43:1.14,mag:1}
 }
 // Camera basis vectors projected into screen space, including the local yaw of each part.
 function view(x,y,z,s,a,p){return {x,y,z,s,a,p,ca:Math.cos(a),sa:Math.sin(a),sp:Math.sin(p),cp:Math.cos(p)}}
 function pt(v,x,y,z){return [v.x+v.s*(x*v.ca-z*v.sa),v.y+v.s*((x*v.sa+z*v.ca)*v.sp-y*v.cp)]}
 function at(v,x,y,z,a=0){const q=pt(v,x,y,z);return view(q[0],q[1],0,v.s,v.a+a,v.p)}
 function plane(A,B,D,img,tone=0,overlay=''){
  let x=B[0]-A[0],y=B[1]-A[1],z=D[0]-A[0],w=D[1]-A[1]
  if(Math.abs(x*w-y*z)<.05)return
  c.save();c.transform(x,y,z,w,A[0],A[1])
  if(typeof img==='string'){c.fillStyle=img;c.fillRect(0,0,1,1)}else c.drawImage(img,0,0,1,1)
  if(tone){c.fillStyle='rgba(30,17,10,'+tone+')';c.fillRect(0,0,1,1)}
  if(overlay){c.fillStyle=overlay;c.fillRect(0,0,1,1)}
  c.restore()
 }
 function target(v,x,y,z,w,d,act,vertical=false){
  const poly=new Path2D()
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])poly.lineTo(...pt(v,x+i*w/2,y+(vertical?j*d/2:0),z+(vertical?0:j*d/2)))
  poly.closePath();targets.push({poly,act})
  if(hover===act&&!motion&&!held){c.save();c.fillStyle='#ffdb5233';c.fill(poly);c.strokeStyle='#ffdf83';c.lineWidth=2;c.stroke(poly);c.restore()}
 }
 function block(v,x,y,z,w,h,d,img,roof=img,shade=0){
  const L=x-w/2,R=x+w/2,F=z+d/2,B=z-d/2,T=y+h
  const P=(i,j,k)=>pt(v,i,j,k)
  if(v.ca>=0)plane(P(L,T,F),P(R,T,F),P(L,y,F),img,shade+.07)
  else plane(P(R,T,B),P(L,T,B),P(R,y,B),img,shade+.11)
  if(v.sa>=0)plane(P(R,T,F),P(R,T,B),P(R,y,F),img,shade+.36)
  else plane(P(L,T,B),P(L,T,F),P(L,y,B),img,shade+.02)
  if(roof)plane(P(L,T,B),P(R,T,B),P(L,T,F),roof,shade)
 }
 function shadow(v,w,d,alpha){
  c.save();c.translate(v.x,v.y);c.scale(w*v.s,d*v.s*v.sp)
  let g=c.createRadialGradient(0,0,.04,0,0,.68);g.addColorStop(0,'rgba(19,14,4,'+alpha+')');g.addColorStop(1,'#160e0000')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function base(v){
  let legs=[[-16,-21],[16,-21],[-16,21],[16,21]].sort((a,b)=>(a[0]-b[0])*v.sa+(a[1]-b[1])*v.ca)
  for(let [x,z] of legs)block(v,x,0,z,5,10,6,dark())
  block(v,0,8,0,41,2.3,52,dark())
  block(v,0,10.3,3.2,41,1.5,58,wood())
  block(v,0,11.8,0,39.9,1.2,50,'#301908')
  for(let x of [-15,15])block(v,x,11.8,0,10,1.2,51,wood())
 }
 function bee(x,y,size,a){
  if(!bugs[0].naturalWidth)return
  c.save();c.translate(x,y);c.rotate(a);c.drawImage(bugs[0],-size*.45,-size*.6,size*.9,size*1.2);c.restore()
 }
 function beesOn(v,k,t,cover){
  const h=hive()
  if(!h.bees)return
  const load=cover?null:frameCoverage(h),activity=density()
  for(let j=0;j<10;j++){
   const slot=k*10+j
   if(!cover&&((held&&pos===slot)||rest===slot))continue
   const r=rng(498+slot*8383+active)
   const n=cover?Math.round(.8*activity*h.bees/25000+r()-.5):Math.round(visibleWorkers(load[slot],693,activity)/20)
   for(let i=0;i<n;i++){
    const a=r()*6.28,phase=t*(.47+r()*.7)+a
    const x=(j-4.5)*3.6+Math.sin(phase)*1.3,z=((i+.18+.64*r())/n-.5)*38+1.4*Math.cos(phase*.72)
    const [X,Y]=pt(v,x,0,z)
    bee(X,Y,v.s*(1.62+r()*.76),a+Math.sin(phase)*1.15)
   }
  }
 }
 function part(v,k,t,access=false,aside=false,covered=false,index=active){
  const h=heights[k],lift=access?'lift':aside?'restore':null
  if(k===lid){
   block(v,0,0,0,43,h,54,texture('rim',2,null,'band'),texture('zinc',2,null,'metal'))
   if(lift){target(v,0,h,0,43,54,lift);target(v,0,h/2,27,43,h,lift,true)}
   return
  }
  if(k===inner){
   block(v,0,0,0,40,h,51,wood(),dark())
   if(covered)return
   block(v,0,h-.22,0,36,.05,47,wood())
   const q=pt(v,0,h,0)
   c.save();c.translate(...q);c.scale(1,v.sp);c.rotate(v.a);c.fillStyle='#371b09';c.beginPath();c.ellipse(0,0,v.s*2,v.s*4,0,0,7);c.fill();c.restore()
   beesOn(at(v,0,h,0),k,t,true)
   if(lift)target(v,0,h,0,40,51,lift)
   return
  }
  const wall=enamel(index,Math.min(k,2))
  block(v,0,0,0,40,h,51,wall,wood())
  if(lift&&k!==0)target(v,0,h/2,25.5,40,h,lift,true)
  if(covered)return
  block(v,0,h,0,36.4,.01,48,'#38200a')
  const bare=held&&top===k
  for(let j=0;j<10;j++){
   let x=(j-4.5)*3.6
   if((bare&&pos%10===j)||rest===k*10+j)continue
   const id=hive().frames[10*k+j].id
   const bar=texture('bar'+id,0,null,'bar',id*83+9)
   const p=(i,b)=>pt(v,i,h+.03,b)
   plane(p(x-1.58,23.9),p(x-1.58,-23.9),p(x+1.58,23.9),bar)
   const a=pt(v,x,h+.04,20.2)
   c.save();c.translate(...a);c.scale(1,v.sp);c.rotate(v.a)
   c.font='700 '+v.s*1.83+'px Nunito';c.fillStyle='#522209';c.textAlign='center';c.textBaseline='middle';c.fillText(j+1,0,0);c.restore()
   if(access)target(v,x,h+.07,0,3.6,48,'pull'+j)
  }
  beesOn(at(v,0,h+.1,0),k,t,false)
  if(aside)target(v,0,h,0,40,51,'restore')
 }


 function fit(k){
  let mobile=W<650,short=H<510,opened=k<inner
  let height=short?H-148:H-(mobile?253:212)
  const factor=Math.min(W/(opened?59:65),Math.max(height,145)/(opened?66:levels[lid]+28))
  return {s:factor, x:W*.5-(opened&&!mobile&&W/H>1?Math.min(W*.1,factor*14):0),y:H*.49-(mobile?33:19),y0:opened?levels[k]+heights[k]-6:levels[lid]*.52}
 }
 function scene(t){
  if(held&&!motion&&cached&&!hand?.mode){
   c.drawImage(backdrop,0,0,W,H)
   heldFrame(t)
   return
  }
  cached=false
  targets=[]
  let shifting=motion?.type==='layer',k=shifting?motion.k:top,ratio=shifting?motion.p:0
  const a=fit(k),b=fit(Math.max(0,k-1)),u=segment(ratio,.22,.93)
  let s=mix(a.s,b.s,u)*scale,x=mix(a.x,b.x,u),y=mix(a.y,b.y,u),y0=mix(a.y0,b.y0,u)
  let yaw=angle,tilt=pitch
  if(shifting){
   yaw=mix(camStart.a,camEnd.a,u);tilt=mix(camStart.p,camEnd.p,u)
   y+=Math.sin(ratio*Math.PI)*s*6
  }
  cam=view(x,y+s*Math.cos(tilt)*y0,0,s,yaw,tilt)
  const right=(lev)=>at(cam,56,lev,-6)
  let parked=k<lid
  shadow(at(cam,8,0,4),72,66,.85)
  if(parked||shifting)shadow(right(0),63,67,.67)
  function hook(){
   if(rest==null)return
   const v=at(cam,-25,levels[k]+heights[k],0,Math.PI*.5)
   const h=heights[k]-2
   for(let x of [-23,23]){
    block(v,x,-1,-3,1.1,1,8,'#a7a69b')
    block(v,x,-1,1,1.1,2,1,'#9b9d93')
   }
   block(v,0,-h,0,44.5,h,2.4,dark(),wood())
   block(v,0,-.6,0,48,1.85,3.16,wood())
   if(!held)target(v,0,1.3,0,48,5,'rest')
  }
  function stack(){
   if(yaw>=0)hook()
   base(cam)
   for(let i=0;i<=k-(shifting?1:0);i++){
    part(at(cam,0,levels[i],0),i,t,i===k,false,i<k-(shifting?1:0))
   }
   if(yaw<0)hook()
   if(k>=inner&&hive().bees){
    for(let i=0;i<16*density()*hive().bees/26000;i++){
     const q=pt(cam,Math.sin(i*156)*9+Math.sin(t+i),12,27+2*Math.sin(i+t*.7))
     bee(...q,1.9*s,Math.cos(i+t*.6)*2)
    }
   }
  }
  function pile(){
   for(let i=lid;i>k;i--)part(right(park[i]),i,t,false,i===k+1,i>k+1)
  }
  if(yaw<.11){pile();stack()}else{stack();pile()}
  if(shifting){
   const f=segment(ratio,.24,.73)
   const Y=levels[k]+segment(ratio,0,.32)*10-(levels[k]+10-park[k])*segment(ratio,.68,1)
   part(at(cam,56*f,Y,-6*f,.065*Math.sin(ratio*6.28)),k,t)
  }
  if(!held&&!motion&&hive().bees){
   const from=pt(cam,0,k<inner?levels[k]+heights[k]:12,k<inner?0:26)
   for(let i=0;i<8*density()*hive().bees/26000;i++){
    const phase=t*.51+i*77
    bee(from[0]+s*28*Math.sin(phase)*Math.cos(phase*2.4),from[1]-s*14*Math.sin(phase*1.7),s*1.8,-phase*2.1)
   }
  }
  if(held&&!motion&&!puffs.length){
   if(backdrop.width!==canvas.width||backdrop.height!==canvas.height){backdrop.width=canvas.width;backdrop.height=canvas.height}
   backdrop.getContext('2d').drawImage(canvas,0,0);cached=true
  }
  if(held)heldFrame(t)
  for(const p of puffs){
   let a=(now()-p.start)/2700
   if(a<0||a>1)continue
   const r=p.r*(.2+a*1.4)
   c.globalAlpha=.38*(1-a)
   c.drawImage(mist,p.x+p.v*a-r,p.y-a*H*.27-r,2*r,2*r)
   c.globalAlpha=1
  }
  puffs=puffs.filter(p=>now()-p.start<2700)
 }
 function heldFrame(t){
  const k=top,j=pos%10,fh=heights[k]-1.2
  const p=motion?.type==='pull'?motion.p:1
  const amount=segment(p,.32,1),align=segment(p,.4,.95)
  let from=pt(cam,motion?.hanger?-25:(j-4.5)*3.6,levels[k]+heights[k]-fh*.5+segment(p,0,.43)*(fh+2),0)
  const space=$('workspace').getBoundingClientRect()
  const s=mix(cam.s,Math.min(space.width/49,space.height/fh),amount)
  const x=mix(from[0],space.left+space.width/2,amount),y=mix(from[1],space.top+space.height/2,amount)
  c.fillStyle='rgba(10,22,16,'+(.76*amount)+')';c.fillRect(0,0,W,H)
  const v=view(x,y,0,s,mix(cam.a+Math.PI*.5,rotation,align),mix(cam.p,.012,align))
  const face=v.ca>=0?1:-1
  block(v,0,-fh/2,0,45,fh,2.2,dark(),wood())
  block(v,0,-fh/2,0,45,1.4,2.6,wood())
  const tex=texture('frame',0,null,'bar',46)
  for(const i of [-1,1])block(v,i*21.6,-fh/2,0,1.85,fh,2.85,wood())
  block(v,0,fh/2-1.75,0,48,1.8,3.18,tex,wood())
  const A=pt(v,-20.7*face,fh/2-1.75,1.13*face),B=pt(v,20.7*face,fh/2-1.75,1.13*face),D=pt(v,-20.7*face,-fh/2+1.4,1.13*face)
  focus={x:A[0],y:A[1],w:B[0]-A[0],h:D[1]-A[1]}
  crawl(t)
  for(const pic of [$('wax'),$('bees')])plane(A,B,D,pic)
 }
 function size(){
  cached=false;W=canvas.clientWidth;H=canvas.clientHeight;dpr=Math.min(2,devicePixelRatio,1900/Math.max(W,H))
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)
  c=canvas.getContext('2d',{willReadFrequently:true});c.setTransform(dpr,0,0,dpr,0,0)
 }
 function tick(ms,t){
  if(!canvas)return
  if(canvas.clientWidth!==W||canvas.clientHeight!==H)size()
  if(motion&&!motion.manual){
   const m=motion,u=G.still?1:clamp((ms-m.start)/m.duration,0,1)
   m.p=mix(m.from,m.to,u)
   if(m.type==='flip'){
    rotation=mix(m.origin,m.goal,ease(u))
    if((Math.cos(rotation)<0)!==!!side){side=1-side;drawComb(frame(),hive())}
   }
   if(u===1){
    motion=null
    if(m.type==='layer'){
     top=m.to?m.k-1:m.k
     const dest=m.to?camEnd:camStart;angle=dest.a;pitch=dest.p
     if(m.from!==m.to&&!smoked)heat=Math.min(4,heat+.29)
    }
    if(m.type==='pull'){
     held=!!m.to
     if(m.hanger)rest=held?null:pos
     if(!held){zoom=false;lens=null;side=0;rotation=0}
    }
    knock(m.type==='layer'?104:182);hover=null;ui()
    if(m.after)m.after()
    if(!canvas)return
   }
  }
  if(smoked&&smoked<now()){smoked=0;heat=Math.max(heat,tone(hive())*2.1);ui();if(held)drawComb(frame(),hive())}
  if(smoked)$('mood').textContent='Calm · '+Math.ceil((smoked-now())/1000)+'s'
  c.clearRect(0,0,W,H);scene(t);sting(ms)
 }
 function knock(freq){
  if(muted||!sound)return
  let a=sound.currentTime
  for(let n of [1,1.56,2.6]){
   let s=sound.createOscillator(),g=sound.createGain()
   s.frequency.value=freq*n;g.gain.setValueAtTime(.063/n,a);g.gain.exponentialRampToValueAtTime(.0001,a+.16)
   s.connect(g).connect(sound.destination);s.start();s.stop(a+.17)
  }
 }
 function smoke(){
  if(!cam)return
  smoked=fieldKit.smoke(hive());heat=0;save()
  cached=false;stingAt=0;$('stingAlert').hidden=true
  if(!G.still){
   let [x,y]=pt(cam,0,top<inner?levels[top]+heights[top]:12,top<inner?8:27)
   for(let i=0;i<30;i++)puffs.push({x:x+(Math.random()-.5)*cam.s*25,y,start:now()+i*26,r:cam.s*(6+Math.random()*7),v:(Math.random()-.4)*cam.s*23})
  }
  if(!muted&&breeze){
   const noise=sound.createBufferSource(),g=sound.createGain(),a=sound.currentTime
   noise.buffer=breeze.buffer;noise.playbackRate.value=3;g.gain.value=0;g.gain.linearRampToValueAtTime(4,a+.12);g.gain.exponentialRampToValueAtTime(.001,a+.7);noise.connect(g).connect(sound.destination);noise.start();noise.stop(a+.7)
  }
  if(held)drawComb(frame(),hive());ui()
 }
 function run(type,p,to,duration,manual=false,other={}){
  motion={type,p,from:p,to,start:now(),duration,manual,...other}
  $('workHud').classList.add('busy');lens=null
 }
 function layer(back=false,manual=false,after){
  if(rest!=null){say('Return the hanging frame before moving a box.');return}
  if(held||motion||back&&top===lid||!back&&top===0)return
  const k=top+(back?1:0)
  camStart=back?camera(k):{a:angle,p:pitch}
  camEnd=back?{a:angle,p:pitch}:camera(k-1)
  scale=1;run('layer',back?1:0,back?0:1,after?310:670,manual,{k,after})
 }
 function pull(j,manual=false,hanger=false){
  if(top>=inner||held||motion)return
  if(rest===top*10+j){hanger=true;rest=null}
  pos=top*10+j;held=true;side=0;rotation=0;zoom=false
  const h=hive()
  if(!smoked){
   heat=Math.min(5,heat+.95-h.workers[3]*.007)
   h.alarm=Math.min(5,h.alarm+(104-h.workers[3])*.007)
  }
  drawComb(frame(),h);save()
  run('pull',0,1,560,manual,{hanger})
 }
 function lower(after,manual=false,hanger=false){
  if(!held||motion)return
  move=false;zoom=false
  if(side&&!manual){flip(()=>lower(after,false,hanger));return}
  run('pull',1,0,470,manual,{after,hanger})
 }
 function flip(after){
  if(!held||motion)return
  run('flip',0,1,500,false,{origin:rotation,goal:side?0:Math.PI,after})
 }
 function finish(){
  if(motion)return
  if(held)lower(finish)
  else if(rest!=null){pull(rest%10);motion.after=finish}
  else if(top<lid)layer(true,false,finish)
  else goHome()
 }


 function hit(x,y){
  if(held)return 'held'
  for(let i=targets.length-1;i>=0;i--)if(c.isPointInPath(targets[i].poly,x*dpr,y*dpr))return targets[i].act
  return ''
 }
 function aim(e){
  if(!focus)return
  let x=(e.clientX-focus.x)/focus.w,y=(e.clientY-focus.y)/focus.h
  lens=zoom&&x>=0&&x<=1&&y>=0&&y<=1?[1460*x,$('bees').height*y]:null
 }
 function bind(){
  canvas.onpointerdown=e=>{
   if(hand||motion||e.button!==0)return
   hand={id:e.pointerId,x:e.clientX,y:e.clientY,act:hit(e.clientX,e.clientY),a:angle,p:pitch,mode:''}
   canvas.setPointerCapture(e.pointerId)
   if(held&&zoom)aim(e)
  }
  canvas.onpointermove=e=>{
   if(!hand){
    if(motion)return
    hover=hit(e.clientX,e.clientY)
    if(held)aim(e)
    canvas.style.cursor=held&&zoom?'crosshair':hover?'grab':'move'
    return
   }
   if(hand.id!==e.pointerId)return
   const dx=e.clientX-hand.x,dy=e.clientY-hand.y,a=hand.act
   if(!hand.mode&&Math.hypot(dx,dy)>7){
    if(held)hand.mode=zoom?'lens':Math.abs(dx)>Math.abs(dy)?'turn':'lower'
    else hand.mode=dy<0&&Math.abs(dy)>Math.abs(dx)&&a?'raise':'orbit'
    if(hand.mode==='raise'){
     if(a.startsWith('pull'))pull(Number(a.slice(4)),true)
     else if(a==='rest')pull(rest%10,true,true)
     else layer(a==='restore',true)
    }
    if(hand.mode==='lower')lower(null,true)
   }
   if(hand.mode==='lens')aim(e)
   if(hand.mode==='turn'){
    rotation=(side?Math.PI:0)+clamp(dx/(W*.41),-1,1)*Math.PI
    const next=Math.cos(rotation)<0?1:0
    if(next!==hand.face){hand.face=next;const old=side;side=next;drawComb(frame(),hive());side=old}
   }
   if(motion?.manual){
    let p=clamp((hand.mode==='lower'?dy:-dy)/Math.min(180,H*.25),0,1)
    motion.p=mix(motion.from,motion.to,p)
   }
   if(hand.mode==='orbit'){
    angle=clamp(hand.a+dx*.006,-1.3,1.3)
    pitch=clamp(hand.p+dy*.005,.16,1.545)
   }
  }
  const up=(e,cancel=false)=>{
   if(!hand||e.pointerId!==hand.id)return
   const {act,mode}=hand;hand=null;hover=null
   if(motion?.manual){
    const m=motion,go=!cancel&&Math.abs(m.p-m.from)>.33
    m.to=go?m.to:m.from;m.from=m.p;m.manual=false;m.start=now();m.duration=Math.max(120,m.duration*Math.abs(m.to-m.from));return
   }
   if(mode==='turn'){
    const goal=cancel?side*Math.PI:Math.round(rotation/Math.PI)*Math.PI
    side=Math.cos(rotation)<0?1:0
    run('flip',0,1,200,false,{origin:rotation,goal,after:()=>{rotation=side*Math.PI;drawComb(frame(),hive())}})
   }
   if(!mode&&!cancel&&!motion){
    if(act==='held'){
     const queen=swarm.find(b=>b.queen)
     if(queen&&focus&&!side&&!zoom){
      const x=focus.x+focus.w*queen.cx/1460,y=focus.y+focus.h*queen.cy/$('bees').height
      if(Math.hypot(x-e.clientX,y-e.clientY)<Math.max(19,focus.w*.042)){
       if(!hive().sighted){hive().sighted=true;note('Hive '+(active+1)+' · Spotted the queen on frame '+(pos%10+1)+'.');save()}
       chime(880,.45);say('Queen sighting recorded');ui();return
      }
     }
     if(zoom)aim(e);else flip()
    }
    else if(act)action(act)
   }
  }
  canvas.onpointerup=e=>up(e);canvas.onpointercancel=e=>up(e,true)
  canvas.onlostpointercapture=e=>up(e,true)
  canvas.onpointerleave=()=>{hover=null;if(!hand)lens=null}
  canvas.onwheel=e=>{if(!motion&&!held)scale=clamp(scale*Math.exp(-e.deltaY*.001),.58,1.38);e.preventDefault()}
 }
 function ui(){
  const h=hive(),f=frame(),k=top,opened=k<inner
  $('workHud').classList.toggle('holding',held)
  let b=(a,t,cls='soft',disabled=false,title='')=>btn('wk'+a,t,cls,disabled,title)
  const hname=names[k],busy=$('workHud')
  busy.classList.toggle('busy',!!motion)
  const label=held?hname+' · Frame '+(pos%10+1)+' · Side '+(side?'B':'A'):hname
  const mood=smoked?'Calm':heat>=3?'Defensive':heat>=1?'Alert':'Quiet'
  const brief=held?frameInfo(f,h):''
  const hint=!held&&h.call?.frame!=null?('Swarm cells reported · '+names[Math.floor(h.frames.findIndex(f=>f.id===h.call.frame)/10)]+' · Frame '+(h.frames.findIndex(f=>f.id===h.call.frame)%10+1)):rest!=null&&!held?'Frame '+(rest%10+1)+' is hanging. Inspect another frame or retrieve it.':held?(zoom?'Move over the cells to magnify.':'Drag sideways to flip or down to return.'):opened?'Lift a numbered frame or drag sideways to orbit.':'Drag up to lift the cover. Drag sideways to orbit.'
  const smoker=b('smoke','<img src="icon2.webp" alt="">Smoke','soft smoke',false,'Use smoker')
  const left=held?b('lens',icon('zoom')+'<span>Zoom</span>','soft '+(zoom?'on':''),false,'Magnifier')+b('flip',icon('flip')+' Flip')+b('swap','Swap'):smoker
  const right=held?b('lower','Return frame','gold'):b('lift',k===lid?'Lift lid':k===inner?'Lift inner cover':k>=2?'Lift super':'Lift upper box','gold',k===0)
  const restore=k<lid&&!held?b('restore',k===inner?'Replace lid':k===inner-1?'Replace cover':k>=1?'Replace super':'Replace upper box',k?'soft':'gold'):''
  const rightBtn=k||held?right:''
  const restBtn=held?(rest==null?b('hang','Hang frame'):''):rest!=null?b('rest','Retrieve '+(rest%10+1),'gold'):''
  const extra=held&&canPick(h,f)?btn('pick','Harvest '+kg(f.h),'soft harvestBtn'):!held&&rest==null&&k===inner-1&&inner<4&&h.bees?btn('expand:'+active,inner===1?'Add deep':'Add super','soft',!G.supplies):''
  busy.innerHTML=`<div class="wtop"><div class="workname glass"><h2>${h.name}</h2><span>${label}</span></div>
  <div class="wmenu">${btn('audio',icon(muted?'mute':'sound'),'round audioBtn',false,muted?'Enable sound':'Mute sound')}${round('help','help','How to play')}${b('done','Close hive '+icon('close'),'soft endHive')}</div></div>
  <div class="wstatus">${b('info','<span class="signal '+(issue(h)?'warn">!':'">')+'</span>'+(issue(h)||'Colony')+' '+icon('down'),'glass infoBtn')}${btn('tools','Hive tools','glass infoBtn')}<span class="glass mood" id="mood">${mood}</span></div>
  ${held?'':`<div class="camera">${b('reset','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/><circle cx="12" cy="12" r="3"/></svg>','round',false,'Reset view')}${b('far','−','round',false,'Zoom out')}${b('near','+','round',false,'Zoom in')}</div>`}
  <div class="wbottom">${brief}<div class="workhint">${hint}</div>
   <div class="toolbar glass">${left}${restBtn}${rest!=null&&!held?'':rightBtn+restore}${extra}</div>
   ${opened&&!held?'<div class="framekeys">'+h.frames.slice(k*10,k*10+10).map((a,j)=>b('pull'+j,j+1,rest===k*10+j?'key onHook':'key',false,'Pull frame '+(j+1))).join('')+'</div>':''}
  </div>`
 }
 function frameInfo(f,h){
  const e=sum(f.b.slice(0,3)),l=sum(f.b.slice(3,9))
  const data=[['Eggs',fmt(e)],['Larvae',fmt(l)],['Capped brood',fmt(brood(f)-l-e)],['Honey',kg(f.h)],['Pollen',kg(f.p)],['Nectar',kg(f.n)]]
  const state=h.caged&&f.id===4?'Caged queen':brood(f)&&['chalk','sac'].includes(danger(h))?concern[danger(h)]+' · Check field report':f.drawn<.99?Math.round(f.drawn*100)+'% drawn comb':''
  return (h.call?.frame===f.id&&!side?'<strong class="queen">Swarm cells · See field report</strong>':h.queen===f.id&&!side?'<strong class="queen">'+(h.sighted?'Queen sighted':'Tap the queen · white mark')+'</strong>':state?'<strong class="queen">'+state+'</strong>':'')+'<div class="legend glass">'+data.map(([label,val],i)=>'<div><i class="cell c'+i+'"></i>'+label+'<b>'+val+'</b></div>').join('')+'</div>'
 }
 function info(){
  let h=hive()
  panel(title(h),accessHive(h)+'<div>'+metrics(h)+'</div><p>Queen · '+(h.caged?'Caged · Check on '+calendarDay(h.queenDue):h.queenDue?'Laying expected '+calendarDay(h.queenDue):h.queen===null?'Missing':held&&frame().id===h.queen&&!side?'On this frame':'Present')+'<br>Varroa · '+miteLabel(h)+'</p>'+Array.from({length:inner},(_,j)=>inner-j-1).map(i=>{
   let rack=h.frames.slice(i*10,i*10+10)
   return '<div class="row"><b>'+names[i]+'</b><small>'+kg(sum(rack.map(f=>f.h)))+' honey · '+fmt(sum(rack.map(brood)))+' brood</small></div>'
  }).join('')+btn('sample','Varroa check','gold',!!h.treat||!h.bees)+btn('tools','Hive tools'))
 }
 function swap(j){
  const h=hive(),to=top*10+j,old=pos
  closePop()
  if(old===to||to===rest)return
  const f=h.frames
  ;[f[old],f[to]]=[f[to],f[old]]
  pos=to;cached=false;note('Hive '+(active+1)+' · '+names[top]+' · Swapped frames '+(old%10+1)+' and '+(j+1)+'.')
  save();ui();say('Return this frame to slot '+(j+1))
 }
 function action(a){
  if(motion||hand)return
  if(a.startsWith('pull'))return pull(Number(a.slice(4)))
  if(a.startsWith('slot'))return swap(Number(a.slice(4)))
  switch(a){
   case 'hang':if(rest==null)lower(null,false,true);break
   case 'rest':if(rest!=null)pull(rest%10);break
   case 'lift':layer();break
   case 'restore':layer(true);break
   case 'lower':lower();break
   case 'smoke':smoke();break
   case 'info':info();break
   case 'done':finish();break
   case 'flip':flip();break
   case 'lens':zoom=!zoom;lens=null;ui();break
   case 'swap':panel('Swap frame '+(pos%10+1),'<p>Choose another slot in the '+names[top].toLowerCase()+'. The other frame will take your empty spot.</p><div class="swapgrid">'+hive().frames.slice(top*10,top*10+10).map((f,i)=>btn('wkslot'+i,(i+1)+'<small>'+(brood(f)?'Brood':kg(f.h))+'</small>','soft',pos%10===i||rest===top*10+i)).join('')+'</div>'+(pos<20&&brood(frame())?btn('transfer','Share brood with another hive') :''));break
   case 'near':scale=Math.min(1.38,scale+.15);break
   case 'far':scale=Math.max(.58,scale-.15);break
   case 'reset':angle=camera(top).a;pitch=camera(top).p;scale=1;break
  }
 }
 function start(j){
  arrange(hive());rest=null;top=j==null?lid:Math.floor(j/10);held=false;motion=hand=hover=null;targets=[];scale=1;rotation=0;smoked=fieldKit.calmUntil(hive());heat=smoked?0:tone(hive())*2.1;puffs=[];stingAt=stingCount=0
  angle=camera(top).a;pitch=camera(top).p
  $('inspect').innerHTML='<div class="workland" style="background-image:url('+scenes[G.scene]+'.webp)"></div><canvas id="stage" aria-label="3D hive. Drag sideways to orbit, up to lift."></canvas><div id="workspace"></div><div id="workHud"></div><div id="stingAlert" hidden><div id="stingEdge"></div><i id="stingHit"><img src="bee0.webp" alt=""></i><button data-act="wksmoke" id="stingText" aria-live="polite"></button></div><div hidden><canvas width="1460" height="680" id="wax"></canvas><canvas width="1460" height="680" id="bees"></canvas></div>'
  canvas=$('stage');size();bind();ui();scene(0)
  if(j!=null)pull(j%10)
 }
 function refresh(){cached=false;if(held)drawComb(frame(),hive());ui()}
 function escape(){if(!motion&&!hand){if(held)lower();else if(rest!=null)pull(rest%10);else if(top<lid)layer(true);else goHome()}}
 function arrow(dir){if(!motion&&!held){angle=clamp(angle+dir*.12,-1.3,1.3)}}
 function exterior(i){
  return {wood:wood(),dark:dark(),metal:texture('zinc',2,null,'metal'),rim:texture('rim',2,null,'band'),
   wall:[0,1,2].map(k=>enamel(i,k)),side:[0,1,2].map(k=>texture('walk'+i+k,1,paints[i%3][k],'wall',k+i*5))}
 }
 function canExpand(){return !hand&&!motion&&!held&&rest==null&&(top===lid||top===inner-1)}
 function expanded(){
  const closed=top===lid
  arrange(hive())
  cached=false;scale=1
  if(closed){top=lid;ui()}
  else layer(true)
 }
 return {exterior,start,tick,refresh,escape,arrow,action,density,canExpand,expanded,stop(){canvas=null;held=false;motion=null}}
})()

