import {random,extent,path,limit,bank} from './grove-world.mjs'
export function sheet(w,h){
 if(typeof document==='undefined')return new OffscreenCanvas(w,h)
 const s=document.createElement('canvas')
 s.width=w;s.height=h;return s
}
export async function assets(){
 const art={}
 await Promise.all(['panorama','fir','shrub','rocks','wild0','wild1','wild2','grass','bee0'].map(async name=>{
  const img=new Image()
  img.src=name+'.webp'
  await img.decode()
  art[name]=img
 }))
 const r=random(718),tuft=sheet(128,84),g=tuft.getContext('2d')
 for(let i=0;i<47;i++){
  const x=17+r()*94,y=77+r()*9,w=(x-64)*.31+33*r()-16,h=10+r()*(71-Math.abs(w)*.85)
  const c=g.createLinearGradient(x,y,x+w,y-h)
  c.addColorStop(0,'#667134');c.addColorStop(.5,r()<.55?'#809748':'#93a657');c.addColorStop(1,r()<.56?'#eddb85':'#bcd87b')
  g.beginPath();g.moveTo(x-1.4,y);g.quadraticCurveTo(x+w*.12,y-h*.75,x+w,y-h);g.quadraticCurveTo(x+w*.13+1.3,y-h*.75,x+.9,y);g.fillStyle=c;g.fill()
 }
 const rush=sheet(160,256),ctx=rush.getContext('2d')
 ctx.lineCap='round'
 for(let n=0;n<48;n++){
  const a=55+r()*50,x=4+r()*152,y=31+r()*146
  const gradient=ctx.createLinearGradient(a,255,x,y)
  gradient.addColorStop(0,'#202706');gradient.addColorStop(.7,r()<.5?'#737f23':'#98a43c');gradient.addColorStop(1,'#d9ca79')
  ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(a-5,256)
  ctx.quadraticCurveTo(a,132,x,y);ctx.quadraticCurveTo(a+8,132,a+4,256);ctx.fill()
 }
 for(let n=0;n<4;n++){
  const x=25+r()*110,y=34+r()*75
  ctx.lineWidth=3;ctx.strokeStyle='#808024';ctx.beginPath();ctx.moveTo(78,256);ctx.lineTo(x,y);ctx.stroke()
  ctx.lineWidth=9;ctx.strokeStyle='#68361b';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(x-78)*.13,y-29);ctx.stroke()
 }
 art.rush=rush
 art.tuft=tuft;art.horizon=horizonTexture(art)
 // Generate the small, commonly projected texture sizes just once.
 art.small={}
 for(const type of ['tuft','rush','wild0','wild1','wild2','shrub','fir','rocks','bee0']){
  const img=art[type],small=sheet(54,Math.round(54*img.height/img.width))
  const c=small.getContext('2d')
  c.imageSmoothingQuality='high';c.drawImage(img,0,0,small.width,small.height)
  art.small[type]=small
 }
 return art
}
function board(seed,paint,face,sign,metal=false){
 const c=sheet(512,288),g=c.getContext('2d'),r=random(seed)
 c.baseColor=paint
 g.fillStyle=paint;g.fillRect(0,0,512,288)
 for(let i=0;i<4300;i++){
  g.fillStyle=r()>.5?'#fffbd318':'#1c0e0614'
  g.fillRect(r()*560-48,r()*288,metal?r()*6:12+r()*120,.5+r()*1.5)
 }
 if(!metal)for(let j=0;j<85;j++){
  const y=r()*290
  g.strokeStyle='#70300923';g.beginPath();g.moveTo(-10,y)
  g.bezierCurveTo(130,y-12*r(),210,y+r()*18,530,y-6*r());g.stroke()
 }
 // Tapered latewood bands wrap around pin knots in the softer grain.
 if(!metal){
  const knotX=65+r()*380,knotY=28+r()*225
  for(let i=0;i<112;i++){
   const y=r()*288
   g.beginPath()
   for(let x=-8;x<=528;x+=8){
    const dx=(x-knotX)/49,dy=(y-knotY)/11
    const bend=8*Math.sign(dy)*Math.exp(-dx*dx-.3*dy*dy)
    g.lineTo(x,y+bend+2.2*Math.sin(x*.015+y*.025)+r()*.45)
   }
   g.lineWidth=.25+r()*1.26;g.strokeStyle=i%4?'#36160232':'#ffe9b52b';g.stroke()
  }
  g.fillStyle='#44230665';g.beginPath();g.ellipse(knotX,knotY,9,2.7,0,0,7);g.fill()
 }else{
  for(let i=0;i<740;i++){
   g.fillStyle=r()<.5?'#12202d21':'#f7f9ff54'
   g.fillRect(r()*560-48,r()*288,14+75*r(),.46)
  }
 }
 const shade=g.createLinearGradient(0,0,0,288)
 for(const [stop,col] of [[0,'#29190690'],[.055,'#36140d18'],[.24,'#ffe09513'],[.97,'#5019030c'],[1,'#3513038c']])shade.addColorStop(stop,col)
 g.fillStyle=shade;g.fillRect(0,0,512,288)
 if(face){
  for(const x of [0,480]){
   for(let k=0;k<8;k+=2){
    const y=k*36
    g.fillStyle='#71380044';g.fillRect(x,y,32,36)
    g.fillStyle='#fff3ba66';g.fillRect(x,y+35,32,1)
    g.fillStyle='#512e1d';g.beginPath();g.arc(x+15,y+16,3.6,0,7);g.fill()
    g.fillStyle='#cfb899';g.fillRect(x+14,y+14,3,2)
   }
  }
  const grip=g.createLinearGradient(0,64,0,108)
  grip.addColorStop(0,'#180f09eb');grip.addColorStop(.58,'#59331599');grip.addColorStop(1,'#fff8cb4d')
  g.beginPath();g.roundRect(168,64,176,44,[4,4,22,22]);g.fillStyle=grip;g.fill()
  g.strokeStyle='#6c351b77';g.lineWidth=2;g.stroke()
  if(sign){
   g.fillStyle='#182b2c';g.beginPath();g.roundRect(215,152,82,65,6);g.fill()
   g.strokeStyle='#ecdaaa';g.lineWidth=2;g.stroke()
   g.fillStyle='#fff1c3';g.font='bold 41px sans-serif';g.textAlign='center';g.fillText(sign,256,199)
  }
 }
 return c
}
function landingBoard(){
 const c=board(87,'#daa66e'),g=c.getContext('2d'),r=random(5012)
 const shade=g.createLinearGradient(0,219,0,288)
 shade.addColorStop(0,'#341c0ce3');shade.addColorStop(.29,'#38200d9c');shade.addColorStop(.58,'#b481411a');shade.addColorStop(.95,'#f9df9c27');shade.addColorStop(1,'#ffdfb298')
 g.fillStyle=shade;g.fillRect(0,0,512,288)
 for(let j=0;j<4100;j++){
  const x=r()*512,y=217+r()*71
  g.fillStyle=r()<.5?'#ffeba144':'#42240b2b'
  g.fillRect(x,y,1+r()*3,.12+r()*.45)
 }
 for(const x of [22,490]){
  g.fillStyle='#683f25';g.beginPath();g.ellipse(x,277,4.2,1.6,0,0,7);g.fill()
  g.fillStyle='#d5cfaf';g.fillRect(x-3,276,5,.8)
 }
 return c
}
// Bake the cedar boards, glazed panes, recessed door and enamel sign once.
function shedBoards(front){
 const image=sheet(768,704),c=image.getContext('2d'),r=random(902)
 const timber=board(802,'#31544b')
 for(let y=0;y<704;y+=48){
  c.drawImage(timber,0,Math.round(r()*180),512,67,0,y,768,48)
  c.fillStyle='#101f24aa';c.fillRect(0,y,768,4)
  c.fillStyle='#ffffff25';c.fillRect(0,y+4,768,2)
 }
 if(!front)return image
 c.fillStyle='#161e1d';c.fillRect(76,77,315,640)
 c.fillStyle='#ffe4ac';c.fillRect(62,67,343,18)
 const wood=board(132,'#ce8031')
 for(let x=92;x<379;x+=48){
  c.drawImage(wood,0,0,512,288,x,92,46,612)
 }
 c.fillStyle='#734624';c.fillRect(94,117,285,21);c.fillRect(94,629,285,21)
 c.fillStyle='#102023';c.fillRect(119,173,238,95)
 c.strokeStyle='#e2be78';c.lineWidth=3;c.strokeRect(125,179,226,83)
 c.textAlign='center';c.fillStyle='#ffebb9';c.font='bold 36px sans-serif';c.fillText('SUPPLIES',238,233)
 c.fillStyle='#f5deaf';c.fillRect(456,164,265,286)
 const glass=c.createLinearGradient(0,167,0,445)
 glass.addColorStop(0,'#9ebebe');glass.addColorStop(.38,'#577a73');glass.addColorStop(.4,'#314848');glass.addColorStop(1,'#152325')
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  const x=470+124*i,y=178+133*j
  c.fillStyle=glass;c.fillRect(x,y,112,120)
  c.fillStyle='#f6ffff40';c.fillRect(x+5,y+4,4,107)
 }
 for(let k=0;k<3;k++){
  const x=474+73*k
  c.fillStyle='#f6c169';c.fillRect(x,374,55,62)
  c.fillStyle='#fff2d7';c.fillRect(x-1,368,57,10)
  c.fillStyle='#b56322';c.fillRect(x,395,55,25)
 }
 return image
}
export function finishes(hives){
 const art={landing:landingBoard(),post:board(7,'#79513a'),rail:board(3,'#98603b'),pine:board(8,'#d6a661'),metal:board(12,'#acb6ba',false,null,true),rim:board(36,'#dae0dd',false,null,true),black:board(9,'#31221b')}
 art.cedar=shedBoards(false);art.shedFront=shedBoards(true)
 art.black.baseColor='#1c110d'
 const slot=art.black.getContext('2d')
 slot.fillStyle='#170e09de';slot.fillRect(0,0,512,288)
 const colors=['#eba031','#f7ebd4','#719791','#bf603c','#7e96a5','#d9b856']
 for(const h of hives){
  const color=colors[h.id]
  art['side'+h.id]=board(h.id+20,color,true)
  art['paint'+h.id]=board(h.id+84,color,true)
  art['front'+h.id]=board(h.id+418,color,true,'0'+(h.id+1))
 }
 return art
}
export const sun=[
 {name:'Morning',az:-.5,alt:.253,glow:'#ffe4aa',sky:'#5799cc',cast:'#ffeece',dx:.82,dz:.47,shade:.36,filter:''},
 {name:'Daylight',az:.21,alt:.85,glow:'#fffaf1',sky:'#6fb7f3',cast:'#fffbef',dx:-.3,dz:.27,shade:.29,filter:'brightness(1.07) saturate(1.1)'},
 {name:'Sunset',az:.395,alt:.225,glow:'#ffae45',sky:'#847592',cast:'#ffb275',dx:-1.32,dz:.57,shade:.47,filter:'sepia(.32) saturate(1.32) brightness(.94)'},
 {name:'Dusk',az:.37,alt:.32,glow:'#bcd5ff',sky:'#24395d',cast:'#a0c0ff',dx:-.61,dz:.42,shade:.21,filter:'brightness(.58) saturate(.73)'}
]
// Derive the seasonal palette once per change. Both graphics paths use
// the same full-size and thumbnail textures. Keep the evergreen canopy.
export function seasonArt(base,weather={}){
 const autumn=weather.season==='Autumn',dry=weather.dry
 if(!autumn&&!dry)return base
 const art={...base,small:{...base.small}}
 for(const type of ['rush','tuft','shrub'])for(const set of [art,art.small]){
  const src=set[type],tile=sheet(src.width,src.height),g=tile.getContext('2d')
  g.drawImage(src,0,0)
  g.globalCompositeOperation='source-atop'
  g.fillStyle=type==='shrub'&&autumn?'#c6692699':dry?'#c99f5070':'#c39a484f'
  g.fillRect(0,0,tile.width,tile.height)
  set[type]=tile
 }
 return art
}
export function seasonLight(base,weather={}){
 const height=base.name==='Dusk'?1:weather.season==='Autumn'?.74:weather.season==='Summer'?1.17:1
 const cloud=weather.icon==='cloud',diffuse=cloud?.54:weather.icon==='rain'?.29:1
 return {...base,cloud,alt:base.alt*height,dx:base.dx/height,dz:base.dz/height,shade:base.shade*diffuse}
}
export function groundTexture(grass){
 const N=1536,c=sheet(N,N),g=c.getContext('2d'),r=random(53542),unit=N/(2*extent)
 g.fillStyle='#79883c';g.fillRect(0,0,N,N)
 g.globalAlpha=.48;g.fillStyle=g.createPattern(grass,'repeat');g.fillRect(0,0,N,N);g.globalAlpha=1
 g.translate(N/2,N/2);g.scale(unit,unit)
 for(let i=0;i<2500;i++){
  const x=r()*42-21,z=r()*36-15
  g.fillStyle=r()<.6?'#152b1210':'#ffc54013';g.beginPath();g.arc(x,z,.17+r()*1.7,0,7);g.fill()
 }
 for(let i=0;i<21000;i++){
  const z=r()*23-5,x=path(z)+(r()+r()+r()-1.5)*.91
  if(z<.8&&r()>.05)continue
  g.fillStyle=r()<.7?'#ab784942':'#d9b98066'
  g.beginPath();g.arc(x,z,r()*.068,0,7);g.fill()
 }
 for(let i=0;i<65000;i++){
  const x=r()*25-12.5,z=r()*24-10
  g.fillStyle=r()<.52?'#322a1782':'#ffeaa865';g.fillRect(x,z,.014+r()*.04,.018+r()*.033)
 }
 return c
}
// Bake the 88,500 static ground marks once per page. A failed module worker,
// missing OffscreenCanvas or lost bitmap takes the synchronous path.
export async function bakeGround(grass){
 if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||typeof createImageBitmap!=='function')return groundTexture(grass)
 let worker,bitmap,deadline
 try{
  bitmap=await createImageBitmap(grass)
  worker=new Worker(new URL('./grove-ground-worker.mjs',import.meta.url),{type:'module'})
  const result=await new Promise((resolve,reject)=>{
   worker.onmessage=e=>e.data?.width===1536?resolve(e.data):reject()
   worker.onerror=e=>{e.preventDefault();reject()}
   worker.onmessageerror=reject
   deadline=setTimeout(reject,4000)
   worker.postMessage(bitmap,[bitmap])
  })
  return result
 }catch{return groundTexture(grass)}
 finally{clearTimeout(deadline);worker?.terminate();bitmap?.close()}
}
export function floorMap(world,art,light,shadowMaps=false){
 const N=1536,c=sheet(N,N),g=c.getContext('2d'),unit=N/(2*extent)
 g.drawImage(art.base,0,0)
 if(world.dry||world.autumn){
  g.fillStyle=world.dry?'#dcb56840':'#c785392a'
  g.fillRect(0,0,N,N)
 }
 g.translate(N/2,N/2);g.scale(unit,unit)
 function stain(x,z,w,d,opacity){
  g.save();g.translate(x,z);g.scale(w,d)
  const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(13,22,11,'+opacity+')');gr.addColorStop(1,'#0b1b0900')
  g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore()
 }
 for(const p of world.plants){
  if(p.type==='tuft')continue
  stain(p.x,p.z,p.w*.66,p.w*.37,.55)
  if(!shadowMaps&&p.type==='fir')for(let n=0;n<9;n++)stain(p.x+light.dx*p.h*n/11,p.z+light.dz*p.h*n/11,p.w*(.54-n*.04),p.w*(.45-n*.03),.17)
 }
 if(world.shed){
  const q=world.shed
  stain(q.x,q.z,2.46,2.42,.96)
  if(!shadowMaps)for(let k=1;k<=6;k++)stain(q.x+k*.42*light.dx,q.z+k*.42*light.dz,1.9,1.78,.34)
 }
 for(const h of world.hives){
  stain(h.x,h.z,.66,.76,.94)
  if(shadowMaps)continue
  const a=h.height*light.dx,b=h.height*light.dz
  g.fillStyle='rgba(22,21,19,'+light.shade+')'
  g.beginPath()
  const dir=Math.sign(a)
  for(const [x,z] of [[-.27*dir,-.33],[.27*dir,-.33],[a+.28*dir,b-.35],[a+.28*dir,b+.35],[a-.28*dir,b+.35],[-.27*dir,.33]])g.lineTo(x+h.x,z+h.z)
  g.closePath();g.fill()
 }
 g.strokeStyle='#c5ae6a';g.lineWidth=.47;g.beginPath()
 for(let i=-26;i<=26;i+=.08)g.lineTo(i,bank(i))
 g.stroke()
 return c
}
// Bake a continuous mountain / forest / lake panorama once. The reflection
// samples a separate image so the browser never copies the entire target per row.
function horizonTexture(art){
 const r=random(3131),w=art.panorama.width,land=sheet(w,525),g=land.getContext('2d')
 g.drawImage(art.panorama,0,0)
 const mist=g.createLinearGradient(0,365,0,525)
 mist.addColorStop(0,'#add5dc00');mist.addColorStop(1,'#8fb2b9ab')
 g.fillStyle=mist;g.fillRect(0,365,w,160)
 for(let i=0;i<3;i++){
  const h=45-i*12
  g.fillStyle=['#304d55','#22454a','#173634'][i]
  for(let x=0;x<w;x+=2){
   const top=523-h*(1.1+.54*Math.sin(.011*x+i)+.29*Math.sin(.026*x+1)+.45*r())
   g.beginPath();g.moveTo(x-6,top+21);g.lineTo(x,top);g.lineTo(x+6,top+21);g.fill()
   g.fillRect(x-3,top+17,6,530-top)
  }
 }
 const map=sheet(w,1090),c=map.getContext('2d')
 c.drawImage(land,0,0)
 c.fillStyle='#366f74';c.fillRect(0,525,w,565)
 for(let j=0;j<520;j++){
  c.globalAlpha=.77-j*.0011
  const offset=3*Math.sin(j*.5)+(r()-.5)*Math.min(j*.72,28)
  c.drawImage(land,0,523-j,w,1,offset-18,525+j,w+36,1)
 }
 c.globalAlpha=1
 const water=c.createLinearGradient(0,525,0,990)
 water.addColorStop(0,'#60a69725');water.addColorStop(.39,'#279a963a');water.addColorStop(1,'#0a697888')
 c.fillStyle=water;c.fillRect(0,525,w,565)
 for(let i=0;i<3900;i++){
  c.fillStyle=r()<.4?'#eafffb47':'#17405c2b';c.fillRect(r()*w,526+r()*420,2+r()*24,r()*1.6)
 }
 return map
}
export function sky(c,art,cam,light,rain=false){
 const {w,h,F,yaw,pitch}=cam,horizon=h/2-F*Math.tan(pitch),scale=F/Math.cos(pitch)
 c.fillStyle=light.sky;c.fillRect(0,0,w,h)
 c.fillStyle='#186466';c.fillRect(0,horizon,w,h+Math.abs(horizon))
 const img=art.horizon,span=scale*2.24,high=scale*.685
 // Never increment a camera-derived index. At infinite or very large yaw
 // i++ can leave the counter unchanged and lock up the main thread.
 if(!Number.isFinite(yaw)||!Number.isFinite(span)||span<=0)return
 const center=w/2-(yaw%(Math.PI*2))*span/Math.PI
 const k=Math.floor(-center/span+.5),copies=Math.min(12,1+Math.ceil(w/span))
 for(let n=0;n<copies;n++){
  const i=k+n
  const x=center+(i-.5)*span
  c.save()
  if(i%2){c.translate(x+span,0);c.scale(-1,1)}else c.translate(x,0)
  c.drawImage(img,0,horizon-high*.725,span+1,high*img.height/724)
  c.restore()
 }
 const fog=c.createLinearGradient(0,horizon-.49*scale,0,horizon)
 fog.addColorStop(0,light.sky);fog.addColorStop(.24,light.sky+'00');fog.addColorStop(.8,'#fff1cf00');fog.addColorStop(1,'#e3f5ff22')
 c.fillStyle=fog;c.fillRect(0,0,w,Math.max(0,horizon))
 // Keep the same horizon grade in photos, on trail and in the live layers.
 const evening=light.name==='Sunset',night=light.name==='Dusk'
 const veil=c.createLinearGradient(0,horizon-.54*scale,0,horizon+.13*scale)
 veil.addColorStop(0,night?'#09152adb':evening?'#692f535e':'#4495ba04')
 veil.addColorStop(.76,night?'#192949a8':evening?'#ffb7675a':'#ffdfab23')
 veil.addColorStop(1,night?'#162a4a7a':evening?'#ffb37a28':'#e0faff0b')
 c.fillStyle=veil;c.fillRect(0,0,w,h)
 if(rain||light.cloud){
  const cover=c.createLinearGradient(0,horizon-.62*scale,0,horizon+.1*scale)
  cover.addColorStop(0,night?'#1a2b45ee':rain?'#485e72f2':'#899eafda')
  cover.addColorStop(.7,night?'#455675a0':rain?'#738596c2':'#d5e0e9a6')
  cover.addColorStop(1,rain?'#6b829780':'#d7e2ea38')
  c.fillStyle=cover;c.fillRect(0,0,w,h)
  return
 }
 const {x,y}=orb(cam,light)
 const moon=light.name==='Dusk',r=scale*(moon?.013:.02)
 if(x< -scale||x>w+scale||y>h+scale)return
 c.save()
 if(moon){
  const randomStar=random(1123)
  c.fillStyle='#dbedff'
  for(let i=0;i<460;i++){
   const a=randomStar()*Math.PI*2-yaw
   const X=w/2+scale*Math.atan2(Math.sin(a),Math.cos(a))*.715
   const Y=horizon-scale*(.32+randomStar()*.84)
   c.globalAlpha=randomStar()*.8
   c.fillRect(X,Y,1.6,1.6)
  }
  c.globalAlpha=1
 }
 const halo=c.createRadialGradient(x,y,r*.62,x,y,scale*(moon?.19:.61))
 for(const [p,alpha] of [[0,'ff'],[.04,'a3'],[.21,'53'],[.65,'15'],[1,'00']])halo.addColorStop(p,light.glow+alpha)
 c.globalCompositeOperation='screen';c.fillStyle=halo;c.fillRect(0,0,w,Math.max(0,horizon))
 c.fillStyle=moon?'#e7efff':'#fffdd9';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 c.restore()
}

function orb(cam,light){
 const {w,h,F,pitch,yaw}=cam
 const scale=F/Math.cos(pitch),d=light.az-yaw
 // Project the same world-space vector used by the WebGL shadow cameras.
 const ahead=Math.cos(d),cos=Math.cos(pitch),sin=Math.sin(pitch)
 const z=ahead*cos-light.alt*sin
 const x=z>.04?w*.5+F*Math.sin(d)/z:-4*scale
 const y=z>.04?h*.5-F*(light.alt*cos+ahead*sin)/z:-4*scale
 return {x,y,horizon:h*.5-F*Math.tan(pitch),scale}
}

// The lake sits behind the shoreline geometry. Only update the visible band.
// Sample the mountain panorama through a pair of travelling wave fields.
export function lakeSurface(art){
 const base=art.horizon,w=base.width
 const reflection=base.getContext('2d').getImageData(0,525,w,520).data
 // Panning changes the water band on almost every frame. Allocate once,
 // then draw only the active rectangle without reallocating the canvas.
 const pitchPixels=672,maxRows=270
 const ripples=sheet(pitchPixels,maxRows),c=ripples.getContext('2d')
 const pixels=c.createImageData(pitchPixels,maxRows)
 const field=new Float32Array(512*128),r=random(774)
 for(let y=0;y<128;y++){
  const drift=r()*6.28,off=r()*6.28
  for(let x=0;x<512;x++)field[y*512+x]=.58*Math.sin(x*.049087+drift)+.24*Math.cos(x*.13499+off)+.15*Math.cos(x*.34361+drift)+r()*.16
 }
 let last=-1
 return function update(g,cam,light,t,changed,rain=false){
  const {x,horizon,scale}=orb(cam,light),{w:W,h:H,yaw}=cam
  if(horizon>=H||Math.cos(yaw)<-.84||!changed&&t-last<.055)return
  last=t
  const top=Math.max(0,Math.floor(horizon)),height=Math.min(H-top,Math.ceil(scale*1.9/Math.max(1.2,cam.z+5)+horizon-top))
  if(height<=0)return
  const width=Math.max(1,Math.min(cam.economy?(changed?236:392):changed?352:pitchPixels,Math.ceil(W*.68)))
  const rows=Math.max(1,Math.min(cam.economy?(changed?72:144):changed?108:maxRows,Math.ceil(height*.8)))
  const data=pixels.data,span=scale*2.24
  const origin=w*(.5+yaw/Math.PI-W*.5/span),stride=W*w/(width*span)
  const evening=light.name==='Sunset',night=light.name==='Dusk'
  const sweep=t*21,offset=t*12
  const shineX=x*width/W
  for(let j=0;j<rows;j++){
   const depth=Math.max(0,(top-horizon+(j+.5)*height/rows)/scale)
   const v=Math.min(510,depth*1057)
   const sy=(v*.91+21*Math.sqrt(v+1))|0
   const u0=(sy&127)<<9,u1=((sy*3+48)&127)<<9
   const freq=1.4/(1+depth*4),gain=Math.min(1,depth*38)
   const spread=width*scale/W*(.049+depth*.41)
   const wash=Math.min(.8,Math.max(0,(depth-.14)*1.72))
   const angle=Math.sin(t*1.49+j*.76)
   const baseX=origin*freq,dx=stride*freq,invSpread=1/spread
   const tintR=wash*13,tintG=wash*114,tintB=wash*117,reflect=1-wash
   for(let i=0;i<width;i++){
    const u=origin+i*stride
    const sample=baseX+i*dx
    const wave=field[u0+((sample+sweep)&511)]+.55*field[u1+((sample*2-offset)&511)]
    let sx=(u+gain*(12*wave+2*angle))|0
    if(sx<0)sx+=2*w
    else if(sx>=2*w)sx-=2*w
    if(sx<0||sx>=2*w)sx-=2*w*Math.floor(sx/(2*w))
    if(sx>=w)sx=2*w-sx-1
    const row=Math.min(519,Math.max(0,(v+wave*gain*6)|0))
    const k=4*(row*w+sx),out=4*(j*pitchPixels+i)
    const delta=(i-shineX)*invSpread
    const glitter=(rain?.06:light.cloud?.17:1)*gain*(Math.max(0,wave-.87)*590+15)/(1+delta*delta)
    const flash=glitter*(night?.56:evening?1.31:1),lit=gain*wave*11
    data[out]=reflection[k]*reflect+tintR+lit+flash
    data[out+1]=reflection[k+1]*reflect+tintG+lit+flash*(evening?.68:.94)
    data[out+2]=reflection[k+2]*reflect+tintB+lit+flash*(evening?.32:.85)
    data[out+3]=255
   }
  }
  c.putImageData(pixels,0,0,0,0,width,rows)
  g.drawImage(ripples,0,0,width,rows,0,top,W,height)
  if(night||evening||rain){
   g.fillStyle=night?'#122139a6':rain?'#66869682':'#e695503d'
   g.fillRect(0,top,W,height)
  }
 }
}
