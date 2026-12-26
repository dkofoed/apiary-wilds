function extractor(){
 const h=G.hives[active],f=h.frames[pos],amount=f.h
 if(!canPick(h,f))return
 panel('Honey extractor','<div class="eyeline"><span>'+h.name+' · Frame '+(pos%10+1)+'</span><span>'+kg(amount)+'</span></div><div id="extract"><canvas width="640" height="640" id="drum" aria-label="Drag in a circle to spin"></canvas><img src="jar.webp" alt=""></div><progress id="pour" max="1" value="0"></progress><p id="spintip">Turn the red handle in a circle or start the motor.</p>'+btn('motor','Start motor','gold'))
 const canvas=$('drum'),motor=dialog.querySelector('[data-act="motor"]'),tip=$('spintip'),g=canvas.getContext('2d')
 let hold,rate=0,turn=0,progress=0,last=0,auto=false,pulses=0
 const angle=e=>{const b=canvas.getBoundingClientRect();return Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2)}
 canvas.onpointerdown=e=>{hold={id:e.pointerId,a:angle(e),t:e.timeStamp};canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(!hold||e.pointerId!==hold.id)return
  const a=angle(e),delta=Math.abs(Math.atan2(Math.sin(a-hold.a),Math.cos(a-hold.a)))
  rate=clamp(rate+Math.min(delta,.68)*1.72,0,15);hold.a=a
 }
 canvas.onlostpointercapture=()=>hold=null
 motor.onclick=()=>{auto=!auto;motor.textContent=auto?'Stop motor':'Start motor'}
 function circ(x,y,r,fill){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill()
 }
 const base=document.createElement('canvas');base.width=base.height=640
 const metal=g.createLinearGradient(13,42,596,606)
 ;['#685046','#ede9db','#9baca7','#fafdee','#67645f','#e8f0e0','#887568'].forEach((s,j)=>metal.addColorStop(j/6,s))
 g.translate(320,320);circ(0,0,311,'#53321a');circ(0,0,307,metal);circ(0,0,282,'#584237');circ(0,0,276,metal)
 const inside=g.createRadialGradient(-40,0,10,0,0,270)
 inside.addColorStop(0,'#84603b');inside.addColorStop(.86,'#40342a');inside.addColorStop(1,'#140f0ad9')
 circ(0,0,271,inside)
 for(let j=0;j<12;j++){g.rotate(Math.PI/6);circ(0,293,7,'#5d554c');circ(0,291,6,metal)}
 base.getContext('2d').drawImage(canvas,0,0)
 const basket=document.createElement('canvas');basket.width=basket.height=640
 const b=basket.getContext('2d')
 b.translate(320,320)
 for(let j=0;j<2;j++){
  b.rotate(Math.PI);b.fillStyle='#1a0b0799';b.fillRect(-165,72,343,134)
  b.fillStyle='#9c4f21';b.fillRect(-168,62,336,129);b.fillStyle='#edb46d';b.fillRect(-166,64,332,121)
  b.drawImage($('wax'),-153,76,306,97)
  b.fillStyle=metal
  for(let i=0;i<8;i++)b.fillRect(-133+38*i,62,5,128)
 }
 function run(ms){
  if(!dialog.open||!canvas.isConnected)return
  const dt=Math.min((ms-(last||ms))*.001,.064);last=ms
  if(auto)rate+=(10-rate)*(1-Math.exp(-dt*5))
  else rate*=Math.exp(-dt*.88)
  turn+=rate*dt;progress=Math.min(1,progress+rate*dt/22)
  if(turn>(pulses+1)*3.14){chime(145+pulses*9,.09);pulses++}
  g.clearRect(-320,-320,640,640);g.drawImage(base,-320,-320)
  g.save()
  if(progress>0){
   g.strokeStyle='#efa119b8';g.lineWidth=progress*32;g.beginPath();g.arc(0,0,254,0,Math.PI*2);g.stroke()
  }
  if(!G.still)g.rotate(turn)
  g.drawImage(basket,-320,-320)
  if(rate>.5&&!G.still)for(let k=0;k<74;k++){
   const r=190+((ms*.17+k*57)%73)
   circ(Math.sin(k*45)*r,Math.cos(k*45)*r,2+k%4,k%2?'#ffb30c':'#ffec94')
  }
  g.fillStyle='#49250985';g.fillRect(-209,-15,432,52);g.fillStyle=metal;g.fillRect(-216,-23,432,46)
  circ(0,0,53,'#473431');circ(0,0,49,metal);circ(0,0,29,'#614537');circ(0,0,25,metal)
  circ(186,0,40,'#63210f');circ(186,-3,37,'#c53219');circ(176,-15,17,'#e97f40');circ(173,-17,7,'#ffe1be')
  g.restore()
  $('pour').value=progress
  if(progress>0){
   tip.textContent=kg(progress*amount)+' collected · '+Math.floor(progress*100)+'%'
   $('extract').style.setProperty('--fill',progress*100+'%')
  }
  if(progress>=1){
   if(!canPick(h,f))return closePop()
   pick(h,f);save();showFrame()
   panel('Bottled in Apiary Wilds','<img class="batch" src="jar.webp" alt="Honey jar"><h2 class="batchTitle">'+kg(amount)+' from '+h.name+'</h2><p>'+kg(total(h,'h'))+' left in the hive · '+kg(G.harvest)+' harvested this season.</p>'+btn('orders','Fill honey orders','gold')+btn('close','Return to frame'))
   chime(660,.27);setTimeout(()=>chime(880,.38),130);setTimeout(()=>chime(1320,.44),240)
   return
  }
  requestAnimationFrame(run)
 }
 requestAnimationFrame(run)
}
