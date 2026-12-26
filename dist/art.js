function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
const magnifier=document.createElement('canvas');magnifier.width=magnifier.height=204;const bugs=[new Image(),new Image()]
bugs.forEach((b,i)=>b.src='bee'+i+'.webp')
let anchors=[],last=0,swarm=[],lens=null
function resize(){
 const c=$('air'),d=Math.min(2,devicePixelRatio||1);c.width=innerWidth*d;c.height=innerHeight*d;c.getContext('2d').scale(d,d)
 const lights=$('lights');lights.width=c.width;lights.height=c.height;lights.getContext('2d').scale(d,d)
 anchors=[...document.querySelectorAll('.hive img')].map((e,i)=>{let b=e.getBoundingClientRect();return [b.left+b.width*.5,b.top+b.height*.743,b.width,+e.closest(".hive").dataset.colony]})
}
addEventListener('resize',resize);addEventListener('load',resize)
function fly(t){
 const ctx=$('air').getContext('2d'),w=innerWidth,H=innerHeight,rain=weather(G.day).icon==='rain'
 ctx.clearRect(0,0,w,H);atmosphere(ctx,w,H,t,rain);scenery(ctx,w,H,t,rain)
 for(let i=0;i<(rain?135:65);i++){
 const x=(i*1783+Math.sin(i+t*.4)*19+t*(rain?85:8))%w,y=(i*278+t*(rain?620:8)+Math.cos(t*.34+i)*30)%H
 ctx.fillStyle=rain?'#e6f3ff66':'rgba(255,245,169,'+(.38+.36*Math.sin(t*1.7+i))+')'
 ctx.beginPath();ctx.ellipse(x,y,rain?.7:1.6,rain?8:1.6,-.18,0,Math.PI*2);ctx.fill()
 }
 anchors.forEach(([x,y,s,i])=>{
 let hive=G.hives[i],n=Math.ceil(traffic(hive)*17)
 landing(ctx,hive,x,y,s,t)
 for(let j=0;j<n;j++){
 const k=i*23+j,phase=(t*(.079+.03*Math.sin(k)+.016*tone(hive))+k*.4321)%1,range=Math.sin(phase*Math.PI),dir=k%2?1:-1,
 X=x+dir*s*range*(.34+.76*(.5+.5*Math.sin(8*k))+.09*Math.cos(5*t+k))+.1*s*Math.sin(t*2+k),
 Y=y-s*range*(.08+.72*(.5+.5*Math.cos(3.2*k))+.11*Math.cos(3*t+k))+.037*s*Math.cos(k+t*6)
 ctx.save();ctx.translate(X,Y);ctx.rotate(.4*Math.sin(k+t*4));const a=clamp(s/235,.7,1.45)*(.8+range*.45)
 ctx.scale(a,a);ctx.fillStyle='#39210d';ctx.beginPath();ctx.ellipse(0,0,3.45,2,0,0,6.29);ctx.fill()
 ctx.fillStyle='#ffc34f';ctx.fillRect(-1.7,-1.55,1.9,3.1)
 ctx.fillStyle='#fffce3e8';ctx.beginPath();ctx.ellipse(-1,-2.6,2.6,1.45,1+Math.cos(t*55+k),0,6.29);ctx.fill();ctx.restore()
 }
 })
}
function animate(time){
 requestAnimationFrame(animate)
 if(time-last<(active<0&&!walkMode.on&&G.still?120:14)||document.hidden||$('pop').open)return
 last=time
 const t=G.still?0:time*.001
 if(active<0&&walkMode.on){walkMode.tick(time,t);return}
 beeAudio.update(null)
 if(active<0){fly(t)}else{work.tick(time,t)}
}
function drawComb(f,h){
 const height=f.id>=20?447:693
 for(let el of [$('wax'),$('bees')])if(el.height!==height)el.height=height
 const c=$('wax'),ctx=c.getContext('2d'),w=c.width,H=c.height,rand=rng(h.id*200+f.id*17+side+342)
 const cells=[],r=10.55,sx=Math.sqrt(3)*r
 for(let j=0;j<Math.ceil(H/(r*1.5))+1;j++)for(let i=0;i<81;i++){
  let x=(i+(j%2)*.5)*sx,y=j*r*1.5,dx=x/w-.49-.045*Math.sin(f.id+side),dy=y/H-.58
  let m=Math.hypot(dx,dy*.94)+.04*Math.sin(14*dx+f.id)*Math.cos(dy*7+side)+rand()*.105
  cells.push({x,y,m,top:y/H-.98*dx*dx+.055*Math.sin(15*dx+side+f.id)+rand()*.16,t:'empty'})
 }
 let rest=cells.slice(),len=rest.length
 function fill(k,p,by){rest.sort((a,b)=>a[by]-b[by]);for(let a of rest.splice(0,Math.round(p*len)))a.t=k}
 fill('egg',sum(f.b.slice(0,3))/cap,'m');fill('larva',sum(f.b.slice(3,9))/cap,'m');fill('brood',sum(f.b.slice(9))/cap,'m')
 fill('pollen',f.p/2,'m');fill('honey',f.h/capacity(f),'top');fill('nectar',f.n/capacity(f),'top')
 if(f.drawn<1)fill('foundation',1-f.drawn,'m')
 ctx.fillStyle='#b26721';ctx.fillRect(0,0,w,H)
 const path=new Path2D()
 for(let i=0;i<6;i++){let a=Math.PI/3*i;path.lineTo(Math.sin(a)*r,Math.cos(a)*r)}path.closePath()
 ctx.lineJoin='round'
 for(const {x,y,t} of cells){
 ctx.save();ctx.translate(x,y)
 let l=rand()*14-7
 let [hue,sat,light]={foundation:[42,60,69],brood:[29,63,51],egg:[24,76,18],larva:[25,79,25],pollen:[rand()<.5?17:43,90,48],honey:[42,75,79],empty:[23,83,17],nectar:[34,96,44]}[t]
 if(t==='foundation'){
  ctx.fillStyle='hsl(40 63% '+(68+l*.38)+'%)';ctx.fill(path);ctx.lineWidth=1;ctx.strokeStyle='#d19742';ctx.stroke(path);ctx.restore();continue
 }
 let sealed=t==='brood'||t==='honey',g=ctx.createRadialGradient(-2,-3,1,0,0,r),shade=v=>'hsl('+hue+' '+sat+'% '+(light+l+v)+'%)'
 g.addColorStop(0,shade(sealed?9:-7));g.addColorStop(.71,shade(0));g.addColorStop(1,shade(sealed?-17:15))
 ctx.fillStyle=g;ctx.fill(path);ctx.lineWidth=sealed?1.25:2.1;ctx.strokeStyle=t==='honey'?'#e5b873':t==='brood'?'#93501e':'#dc9436';ctx.stroke(path)
 ctx.beginPath();ctx.arc(0,0,7.65,sealed?3.45:.45,sealed?5.45:2.42);ctx.strokeStyle=sealed?'#fff5bc61':'#ffce686e';ctx.lineWidth=1.35;ctx.stroke()
 if(t==='larva'){ctx.rotate(rand()*6);ctx.beginPath();ctx.arc(0,0,4.4,.25,5.25);ctx.lineWidth=4;ctx.strokeStyle='#fff3ca';ctx.stroke()}
 if(t==='larva'&&['sac','chalk'].includes(danger(h))&&rand()<.48){
  ctx.fillStyle=danger(h)==='chalk'?'#d8d6c9':'#744029';ctx.beginPath();ctx.ellipse(0,0,4.1,6.9,rand()*3,0,7);ctx.fill()
 }
 if(t==='egg'){ctx.fillStyle='#fffbd4';ctx.beginPath();ctx.ellipse(0,0,1.6,4.6,rand()*1.4-.7,0,7);ctx.fill()}
 if(t==='nectar'){ctx.fillStyle='#fff6b6';ctx.beginPath();ctx.ellipse(3,3,2.8,1.6,-.6,0,7);ctx.fill()}
 if(sealed)for(let q=0;q<6;q++){ctx.fillStyle=q%2?'#5b350c30':'#ffeea633';ctx.fillRect(rand()*12-6,rand()*12-6,1.7,1.8)}
 ctx.restore()
 }
 const border=ctx.createLinearGradient(0,0,0,H);border.addColorStop(0,'#361602ac');border.addColorStop(.055,'#39170400');border.addColorStop(.93,'#39170400');border.addColorStop(1,'#3917047a')
 ctx.fillStyle=border;ctx.fillRect(0,0,w,H)
 if(h.call?.frame===f.id&&!side)swarmCells(ctx,w,H)
 if(h.caged&&f.id===4&&!side){
  ctx.fillStyle='#986232';ctx.fillRect(625,142,210,376);ctx.fillStyle='#302719';ctx.fillRect(646,163,168,334)
  if(bugs[1].naturalWidth)ctx.drawImage(bugs[1],675,244,110,158)
  ctx.fillStyle='#d8c797aa'
  for(let k=0;k<12;k++)ctx.fillRect(650+k*14,163,2,334)
  for(let k=0;k<24;k++)ctx.fillRect(646,166+k*14,168,2)
 }
 swarm=[]
 if(h.bees&&h.queen===f.id&&side===0)swarm.push({queen:1,x:835,y:H*.5,k:rand()*6})
 // Frame coverage follows the size of the cluster and its brood centre.
 const warm=brood(f)>0||h.queen===f.id||h.caged&&f.id===4
 const cluster=warm?1:f.id>=20?.36:(f.drawn??1)<.15?.14:.57
 const target=Math.round(Math.min(230,Math.pow(h.bees/42500,1.5)*166)*cluster*work.density()*(H/693))
 const cols=19,rows=Math.floor((H-36)/63)
 const slots=shuffle(Array.from({length:cols*rows},(_,j)=>j),rand)
 for(const j of slots){
  if(swarm.length>=target)break
  const x=63+j%cols*74+rand()*21-10,y=48+Math.floor(j/cols)*(H-91)/(rows-1)+rand()*18-9
  if(h.caged&&f.id===4&&!side&&Math.abs(x-730)<130)continue
  if(swarm[0]?.queen&&Math.hypot(x-swarm[0].x,y-swarm[0].y)<93)continue
  swarm.push({queen:0,x,y,k:rand()*99})
 }
 lens=null
 crawl(0)
}
function crawl(t){
 const c=$('bees');if(!c)return
 const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height)

 for(const bug of swarm){
 const {queen,x,y,k}=bug
 let b=bugs[queen],s=queen?103:71+9*Math.sin(k)
 if(!b.naturalWidth)continue
 bug.cx=x+16*Math.cos(.55*t+k);bug.cy=y+13*Math.sin(.46*t+2*k);ctx.save();ctx.translate(bug.cx,bug.cy);ctx.rotate(k+.89*Math.sin(.67*t+k)+.11*Math.sin(t*2.4+k));ctx.drawImage(beeStamp(b),-s*.65,-s*.785,s*1.30,s*1.64);ctx.restore()
 }
 if(lens||zoom){
 const [x,y]=lens||[730,c.height/2],r=zoom?202:127
 ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.clip()
 const mc=magnifier.getContext('2d');mc.clearRect(0,0,204,204);for(let a of [$('wax'),c])mc.drawImage(a,x-r*.5,y-r*.5,r,r,0,0,r,r);ctx.drawImage(magnifier,0,0,r,r,x-r,y-r,r*2,r*2)
 ctx.strokeStyle='#fff4bc';ctx.lineWidth=10;ctx.stroke();ctx.restore()
 }
}


let breeze
function ambience(){
 if(breeze)return
 const sr=sound.sampleRate,buf=sound.createBuffer(1,sr*6,sr),a=buf.getChannelData(0)
 let z=0
 for(let i=0;i<a.length;i++){
  z=z*.976+(Math.random()-.5)*.035
  a[i]=z*(.16+.055*Math.sin(2*Math.PI*i/a.length))
 }
 breeze=sound.createBufferSource();breeze.buffer=buf;breeze.loop=true;breeze.connect(sound.destination);breeze.start()
 setInterval(()=>{
  let t=sound.currentTime

  if(document.hidden||muted||active>=0||Math.random()>.26||weather(G.day).icon==='rain')return
  const f=1650+Math.random()*700
  for(let i=0;i<3;i++){
   let b=sound.createOscillator(),v=sound.createGain(),p=t+i*.17
   b.frequency.setValueAtTime(f-i*95,p);b.frequency.linearRampToValueAtTime(f+510,p+.06);b.frequency.linearRampToValueAtTime(f-285,p+.14)
   v.gain.setValueAtTime(0,p);v.gain.linearRampToValueAtTime(.009,p+.037);v.gain.exponentialRampToValueAtTime(.0001,p+.14)
   b.connect(v).connect(sound.destination);b.start(p);b.stop(p+.15)
  }
 },1450)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sound.suspend();else if(!muted)sound.resume()})
}


// Cache the soft penumbra once, rather than blurring dozens of wings per frame.
function beeStamp(img){
 if(img.stamp)return img.stamp
 const tile=img.stamp=document.createElement('canvas');tile.width=156;tile.height=197
 const g=tile.getContext('2d')
 g.shadowColor='#230d01c2';g.shadowOffsetY=6;g.shadowBlur=8;g.drawImage(img,18,14,120,160)
 return tile
}
const flightPic=new Image();flightPic.src='flight.webp'
function landing(c,h,x,y,s,t){
 if(!h.bees||!bugs[0].naturalWidth)return
 const beard=danger(h)==='heat',fighting=['raid','wasps'].includes(danger(h))
 const n=Math.ceil(h.bees/3700)+(beard?65:fighting?22:0)
 const v=t*(fighting?4:1.2+.62*tone(h))
 for(let j=0;j<n;j++){
  let dx=Math.sin(j*3.33)*.235+.038*Math.cos(v+j),dy=.022*Math.cos(v+j*43)
  if(beard&&j>6)dy-=.04*(1+Math.sin(j*13))+.12*(1-Math.abs(dx*3.9))*(.5+.5*Math.cos(j*19))
  const a=Math.max(7,s*.062)
  c.drawImage(bugs[0],x+dx*s-a*.5,y+dy*s-a*.63,a,a*1.32)
 }
}
function scenery(c,w,h,t,wet){
 if(wet||G.light==='dusk')return
 if(G.scene===3){
  const b=$('land').getBoundingClientRect(),light=$('lights').getContext('2d')
  light.save()
  for(let k=0;k<84;k++){
   let a=Math.sin(t*1.6+.33*k+t*.017*k)
   if(a<.15)continue
   light.fillStyle='rgba(255,249,191,'+(.82*a**3)+')'
   const x=b.x+(k*149.3%60*.01+.21)*b.width,y=b.y+(.57+.068*(.5+.49*Math.sin(k*45)))*b.height
   light.fillRect(x+7*Math.sin(.8*t+k),y,2+k%9,1.4)
  }
  light.restore()
 }
 if(!t||!flightPic.naturalWidth)return
 const u=t%21
 if(u>5.7)return
 const p=u/5.7,d=(1-Math.cos(6.28*p))*.5,s=(.035+.058*d)*Math.min(w,h)
 c.save()
 c.translate((w+2*s)*p-s,h*(.75-.105*d+.059*Math.sin(p*13)+.009*Math.sin(t*7)))
 c.rotate(.25*Math.sin(p*9));c.drawImage(flightPic,-s*.5,-s*.55,s,s*1.055);c.restore()
}
function swarmCells(c,w,h){
 const rand=rng(250)
 for(const [x,y,scale] of [[405,h-166,.96],[484,h-132,.78],[1065,h-180,1]]){
  c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(.08)
  c.beginPath();c.moveTo(-26,0);c.bezierCurveTo(-55,34,-18,129,-4,131);c.bezierCurveTo(22,138,48,24,27,0);c.closePath()
  const g=c.createLinearGradient(-35,0,38,0)
  ;['#964512','#ffd36a','#e29b42','#804117','#52230b'].forEach((a,i)=>g.addColorStop(i/4,a))
  c.fillStyle=g;c.shadowColor='#200900e3';c.shadowOffsetY=12;c.shadowOffsetX=9;c.shadowBlur=13;c.fill()
  c.shadowColor='transparent';c.clip()
  for(let k=0;k<95;k++){
   const x=rand()*74-37,y=rand()*134
   c.beginPath();c.ellipse(x,y,4+rand()*5,5,rand(),0,7)
   c.fillStyle='#702a0944';c.fill();c.lineWidth=2;c.strokeStyle='#ffe48488';c.stroke()
  }
  c.restore()
 }
}
