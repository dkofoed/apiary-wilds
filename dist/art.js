function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
const magnifier=document.createElement('canvas');magnifier.width=magnifier.height=204;const bugs=[new Image(),new Image()]
bugs.forEach((b,i)=>b.src='bee'+i+'.webp')
let anchors=[],last=0,swarm=[],lens=null
function resize(){
 const c=$('air'),d=Math.min(2,devicePixelRatio||1);c.width=innerWidth*d;c.height=innerHeight*d;c.getContext('2d').scale(d,d)
 anchors=[...document.querySelectorAll('.hive img')].map((e,i)=>{let b=e.getBoundingClientRect();return [b.left+b.width*[.35,.46,.63][i],b.top+b.height*.77,b.width]})
}
addEventListener('resize',resize);addEventListener('load',resize)
function fly(t){
 const ctx=$('air').getContext('2d'),w=innerWidth,H=innerHeight,rain=weather(G.day).icon==='rain'
 ctx.clearRect(0,0,w,H)
 for(let i=0;i<(rain?135:65);i++){
 const x=(i*1783+Math.sin(i+t*.4)*19+t*(rain?85:8))%w,y=(i*278+t*(rain?620:8)+Math.cos(t*.34+i)*30)%H
 ctx.fillStyle=rain?'#e6f3ff66':'rgba(255,245,169,'+(.38+.36*Math.sin(t*1.7+i))+')'
 ctx.beginPath();ctx.ellipse(x,y,rain?.7:1.6,rain?8:1.6,-.18,0,Math.PI*2);ctx.fill()
 }
 anchors.forEach(([x,y,s],i)=>{
 let n=Math.min(rain?3:18,Math.floor(G.hives[i].bees/1550))
 for(let j=0;j<n;j++){
 const k=i*23+j,phase=(t*(.084+.03*Math.sin(k))+k*.4321)%1,range=Math.sin(phase*Math.PI),dir=k%2?1:-1,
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
 if(time-last<33||document.hidden||$('pop').open)return
 last=time
 const t=G.still?0:time*.001
 if(active<0){fly(t)}else{crawl(t)}
}
function drawComb(f,h){
 const c=$('wax'),ctx=c.getContext('2d'),w=c.width,H=c.height,rand=rng(h.id*200+f.id*17+side+342)
 const cells=[],r=10.55,sx=Math.sqrt(3)*r
 for(let j=0;j<44;j++)for(let i=0;i<81;i++){
  let x=(i+(j%2)*.5)*sx,y=j*r*1.5,dx=x/w-.49-.045*Math.sin(f.id+side),dy=y/H-.58
  let m=Math.hypot(dx,dy*.94)+.04*Math.sin(14*dx+f.id)*Math.cos(dy*7+side)+rand()*.105
  cells.push({x,y,m,top:y/H-.98*dx*dx+.055*Math.sin(15*dx+side+f.id)+rand()*.16,t:'empty'})
 }
 let rest=cells.slice(),len=rest.length
 function fill(k,p,by){rest.sort((a,b)=>a[by]-b[by]);for(let a of rest.splice(0,Math.round(p*len)))a.t=k}
 fill('egg',sum(f.b.slice(0,3))/cap,'m');fill('larva',sum(f.b.slice(3,9))/cap,'m');fill('brood',sum(f.b.slice(9))/cap,'m')
 fill('pollen',f.p/2,'m');fill('honey',f.h/3.5,'top');fill('nectar',f.n/3.5,'top')
 ctx.fillStyle='#b26721';ctx.fillRect(0,0,w,H)
 const path=new Path2D()
 for(let i=0;i<6;i++){let a=Math.PI/3*i;path.lineTo(Math.sin(a)*r,Math.cos(a)*r)}path.closePath()
 ctx.lineJoin='round'
 for(const {x,y,t} of cells){
 ctx.save();ctx.translate(x,y)
 let l=rand()*14-7
 let [hue,sat,light]={brood:[29,63,51],egg:[24,76,18],larva:[25,79,25],pollen:[rand()<.5?17:43,90,48],honey:[42,75,79],empty:[23,83,17],nectar:[34,96,44]}[t]
 let sealed=t==='brood'||t==='honey',g=ctx.createRadialGradient(-2,-3,1,0,0,r),shade=v=>'hsl('+hue+' '+sat+'% '+(light+l+v)+'%)'
 g.addColorStop(0,shade(sealed?9:-7));g.addColorStop(.71,shade(0));g.addColorStop(1,shade(sealed?-17:15))
 ctx.fillStyle=g;ctx.fill(path);ctx.lineWidth=sealed?1.25:2.1;ctx.strokeStyle=t==='honey'?'#e5b873':t==='brood'?'#93501e':'#dc9436';ctx.stroke(path)
 ctx.beginPath();ctx.arc(0,0,7.65,sealed?3.45:.45,sealed?5.45:2.42);ctx.strokeStyle=sealed?'#fff5bc61':'#ffce686e';ctx.lineWidth=1.35;ctx.stroke()
 if(t==='larva'){ctx.rotate(rand()*6);ctx.beginPath();ctx.arc(0,0,4.4,.25,5.25);ctx.lineWidth=4;ctx.strokeStyle='#fff3ca';ctx.stroke()}
 if(t==='egg'){ctx.fillStyle='#fffbd4';ctx.beginPath();ctx.ellipse(0,0,1.6,4.6,rand()*1.4-.7,0,7);ctx.fill()}
 if(t==='nectar'){ctx.fillStyle='#fff6b6';ctx.beginPath();ctx.ellipse(3,3,2.8,1.6,-.6,0,7);ctx.fill()}
 if(sealed)for(let q=0;q<6;q++){ctx.fillStyle=q%2?'#5b350c30':'#ffeea633';ctx.fillRect(rand()*12-6,rand()*12-6,1.7,1.8)}
 ctx.restore()
 }
 const border=ctx.createLinearGradient(0,0,0,H);border.addColorStop(0,'#361602ac');border.addColorStop(.055,'#39170400');border.addColorStop(.93,'#39170400');border.addColorStop(1,'#3917047a')
 ctx.fillStyle=border;ctx.fillRect(0,0,w,H)
 swarm=[]
 if(h.bees&&h.queen===f.id&&side===0)swarm.push({queen:1,x:835,y:344,k:rand()*6})
 for(let i=0;i<Math.min(76,h.bees/510*(brood(f)?1:.55));i++){
 let x=rand()*(w-100)+50,y=rand()*(H-100)+50
 if(!swarm.some(b=>Math.hypot(x-b.x,y-b.y)<(b.queen?110:66)))swarm.push({queen:0,x,y,k:rand()*99})
 }
 lens=null
 const mover=e=>{let b=c.getBoundingClientRect();lens=[clamp((e.clientX-b.left)/b.width,0,1)*w,clamp((e.clientY-b.top)/b.height,0,1)*H]}
 $('bees').onpointermove=mover;$('bees').onpointerdown=mover;$('bees').onpointerleave=()=>lens=null
 crawl(0)
}
function crawl(t){
 const c=$('bees');if(!c)return
 const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height)
 ctx.shadowColor='#230d01c2';ctx.shadowOffsetY=4;ctx.shadowBlur=5
 for(const {queen,x,y,k} of swarm){
 let b=bugs[queen],s=queen?103:71+9*Math.sin(k)
 if(!b.naturalWidth)continue
 ctx.save();ctx.translate(x+16*Math.cos(.55*t+k),y+13*Math.sin(.46*t+2*k));ctx.rotate(k+.89*Math.sin(.67*t+k)+.11*Math.sin(t*2.4+k));ctx.drawImage(b,-s/2,-s*.6667,s,s*1.3333);ctx.restore()
 }
 ctx.shadowColor='transparent'
 if(lens||zoom){
 const [x,y]=lens||[730,340],r=zoom?202:127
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
 const buzz=sound.createGain();buzz.gain.value=0;buzz.connect(sound.destination)
 for(let v of [147,149,206,214,282,294]){
  let b=sound.createOscillator(),l=sound.createOscillator(),d=sound.createGain()
  b.frequency.value=v;l.frequency.value=.32+Math.random()*1.7;d.gain.value=6
  l.connect(d).connect(b.frequency);b.connect(buzz);l.start();b.start()
 }
 setInterval(()=>{
  let t=sound.currentTime
  buzz.gain.setTargetAtTime(active>=0?.006:.001,t,.25)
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

