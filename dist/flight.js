// A forager returns with a location, not a jar of honey. Only the workers
// of the reporting colony exploit it, and only while the route is active.
const forageRun=(()=>{
 function data(){
  return G.exploration??={yards:{},animals:{},reports:0,best:0,sorties:0}
 }
 function cargo(id){
  const h=G.hives[id]
  if(h.trip?.day!==G.day)h.trip={day:G.day,loads:[],used:[]}
  return h.trip
 }
 // Charge the route between confirmed flowers, never the number of rendered
 // frames. Reserve the loaded return before accepting another sample.
 const budget=480
 let breeze
 function wind(){
  const icon=weather(G.day).icon
  if(breeze?.seed!==G.seed||breeze.day!==G.day||breeze.icon!==icon){
   const r=stream(G.seed,G.day,541),angle=r()*Math.PI*2
   const speed=(icon==='rain'?2.4:icon==='cloud'?1.6:.8)+r()*1.5
   breeze={seed:G.seed,day:G.day,icon,speed,x:Math.sin(angle)*speed,z:-Math.cos(angle)*speed,angle}
  }
  return breeze
 }
 function cost(a,b,loads){
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
  if(!d)return 0
  const v=wind(),along=(dx*v.x+dz*v.z)/d
  return d*(1+.19*loads)/(1+along/7)
 }
 function plan(h,origin,p){
  const bag=cargo(h.id),n=bag.loads.length,last=bag.loads[n-1]||origin
  let spent=bag.spent
  if(!Number.isFinite(spent)){
   // Reconstruct pre-energy trips from the saved bloom coordinates.
   spent=0
   for(let i=0;i<n;i++)spent+=cost(bag.loads[i-1]||origin,bag.loads[i],i)
  }
  if(p)spent+=cost(last,p,n)
  const total=spent+cost(p||last,origin,n+(p?1:0))
  return {spent,total}
 }
 function reserve(h,origin,p){
  return Math.floor(100*(1-plan(h,origin,p).total/budget))
 }
 function windowLeft(){
  const visits=Math.min(3,42-G.day)
  return visits===0?'The season has ended. You can still practise the dance.':
   'Workers can follow this route for '+visits+(visits===1?' more visit.':' more visits.')
 }
 function receipts(h){
  const r=h.scoutReturn
  if(r?.day!==G.day+(G.visitStep?1:0))return ''
  const grams=[],amount=v=>v<.001?'under 1':Math.round(v*1000)
  if(r.n>0)grams.push(amount(r.n)+' g nectar')
  if(r.p>0)grams.push(amount(r.p)+' g pollen')
  if(grams.length)return 'Recruits stored '+grams.join(' and ')+'.'
  return r.active?'Recruits added no stores this visit. Check the available comb and pollen reserves.':''
 }
 function summary(h){
  const last=receipts(h)
  const routes=Object.entries(h.scouted||{}).filter(([,a])=>h.bees&&G.day<42&&a.until>=G.day)
  if(!routes.length&&!last)return ''
  return '<div class="order"><h3>Forage flights</h3>'+
   (last?'<p>'+last+'</p>':'')+
   routes.map(([k,a])=>{
    const visits=Math.min(42,a.until+1)-G.day
    return '<div><b>'+a.name+'</b> · '+(k==='n'?'Nectar':'Pollen')+' · '+a.metres+' m at '+a.bearing+'° · '+visits+(visits===1?' visit':' visits')+' left</div>'
   }).join('')+'</div>'
 }
 function canSample(h,p){
  const pack=cargo(h.id)
  return !!h.bees&&!pack.used.includes(p.id)&&!pack.loads.some(a=>a.type===p.type)&&!pack.used.includes(p.type)
 }
 function sample(h,p,origin){
  if(!canSample(h,p))return false
  const pack=cargo(h.id)
  const route=plan(h,origin,p)
  if(route.total>budget)return false
  pack.spent=route.spent
  const x=p.x-origin.x,z=p.z-origin.z
  const from=Math.atan2(x,-z)*180/Math.PI
  pack.loads.push({...p,bearing:Math.round((from+360)%360)%360,metres:Math.round(Math.hypot(x,z))})
  save();return true
 }
 function report(h){
  const bag=cargo(h.id)
  if(!bag.loads.length||!h.bees)return []
  const origin=cedarLayout.stands(G.hives.length)[h.id]
  const effort=clamp(1-plan(h,origin).total/budget*.55,.45,1)
  const found=bag.loads.splice(0)
  // Only recruited workers fill the comb, once per simulated day.
  bag.spent=0
  for(const p of found){
   bag.used.push(p.id,p.type)
   h.scouted??={}
   h.scouted[p.type]={from:G.day,until:Math.min(41,G.day+2),name:p.name,amount:p.amount*effort,bearing:p.bearing,metres:p.metres}
   memo(h,'Waggle dance · '+p.name+' · '+p.metres+' m at '+p.bearing+'° · '+(p.type==='n'?'Nectar':'Pollen')+' · '+windowLeft())
  }
  data().reports+=found.length
  tally('dance');save()
  return found
 }
 const wing=document.createElement('canvas')
 wing.width=428;wing.height=210
 const u=wing.getContext('2d')
 const glaze=u.createLinearGradient(40,15,294,190)
 ;['#f7ffe586','#a2d9d28f','#ffffffb0','#e6ceb760','#fff1d191'].forEach((colour,i)=>glaze.addColorStop(i/4,colour))
 function vein(points,weight=2){
  u.beginPath()
  for(let [x,y] of points)u.lineTo(x,y)
  u.strokeStyle='#663c2080';u.lineWidth=weight;u.stroke()
  u.strokeStyle='#fffddead';u.lineWidth=1;u.stroke()
 }
 for(let k=1;k>=0;k--){
  u.save()
  if(k){u.translate(0,0);u.rotate(.265);u.scale(.72,.7)}
  u.beginPath();u.moveTo(2,101);u.bezierCurveTo(90,71,244,5,332,12);u.bezierCurveTo(432,22,442,64,387,102);u.bezierCurveTo(249,194,88,132,2,101)
  u.fillStyle=glaze;u.fill();u.lineWidth=5;u.strokeStyle='#e1a059c4';u.stroke()
  u.clip()
  vein([[0,102],[150,68],[280,37],[342,13]],6)
  vein([[0,101],[134,90],[215,73],[280,37],[384,29]],4)
  vein([[20,108],[123,107],[150,68],[168,36]],3)
  vein([[138,93],[174,109],[247,106],[271,70],[348,53],[380,12]],4)
  vein([[215,73],[228,101],[203,157]])
  vein([[254,105],[309,98],[340,114],[387,102]])
  vein([[308,99],[301,65],[271,70],[269,43]])
  vein([[131,98],[103,148]])
  vein([[349,51],[373,81],[422,63]])
  u.restore()
 }
 function pilot(c,pic,t,w,h,bank,speed,rise,first,pollen){
  if(first){
   c.save()
   for(let k of [-1,1]){
    c.translate(w*.5,h)
    c.scale(k,1)
    const s=Math.min(w,h)
    c.beginPath();c.moveTo(.12*s,.026*s);c.quadraticCurveTo(.19*s,-.07*s,.32*s,-.112*s+.01*s*Math.sin(4*t+k))
    c.lineWidth=s*.008;c.strokeStyle='#5326049e';c.lineCap='round';c.stroke()
    c.scale(k,1);c.translate(-w*.5,-h)
   }
   c.restore();return
  }
  if(!pic.naturalWidth)return
  c.save()
  const s=Math.min(h*.166,w*.235)
  c.translate(w*.5-s*bank*.21,h*.61+s*(.026*Math.sin(t*4.8)-Math.tanh(rise*.14)*.29))
  c.rotate(bank*.26)
  const beat=t*73
  c.shadowColor='#33190c38';c.shadowBlur=4
  c.drawImage(pic,-s*.298,-s*.31,s*.596,s)
  c.shadowBlur=0
  if(pollen)for(const side of [-1,1]){
   const x=side*s*.23,y=s*.27,r=s*.064
   const g=c.createRadialGradient(x-r*.36,y-r*.41,0,x,y,r)
   g.addColorStop(0,'#fff096');g.addColorStop(.6,'#ffb11e');g.addColorStop(1,'#a44a0b')
   c.fillStyle=g;c.strokeStyle='#6e350b';c.lineWidth=s*.009
   c.beginPath();c.ellipse(x,y,r*.87,r*1.18,side*.33,0,Math.PI*2);c.fill();c.stroke()
  }
  for(let sign of [-1,1]){
   for(let j=2;j>=0;j--){
    c.save();c.scale(sign,1);c.translate(.114*s,-.027*s)
    const a=Math.sin(beat-j*.56+sign*.015)
    c.rotate(-.19+.32*a+bank*.05*sign)
    c.scale(1-.15*a*a,.78+.19*Math.cos(beat-j*.56))
    c.globalAlpha=j===0?.84:.19
    c.drawImage(wing,-s*.02,-s*.237,.97*s,.48*s);c.restore()
   }
  }
  c.restore()
 }
 return {wind,cost,reserve,data,cargo,report,sample,canSample,pilot,summary,receipts,windowLeft}
})()

