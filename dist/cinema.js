// Small movements specific to each location. They share the weather clock with the bees.
function atmosphere(c,w,h,t,rain){
 const dark=G.light==='dusk'
 c.save()
 if(dark){
  for(let i=0;i<64;i++){
   const x=(i*277.37)%w,y=(i*191.8)%(h*.17)
   c.fillStyle='rgba(255,242,191,'+(.35+.25*Math.cos(t*1.3+i))+')'
   c.beginPath();c.arc(x,y,i%4?.8:1.4,0,7);c.fill()
  }
 }
 if(!rain){
  const petals=G.scene===2
  for(let i=0;i<(petals?47:18);i++){
   const x=(w+(i*1447+t*(13+i%6)+Math.sin(t*.53+i*5)*25)%w)%w
   const y=petals?(h+i*431+t*(15+i%13)+17*Math.cos(t+i))%h:h*(.47+.46*(i*7%19)/19)+18*Math.sin(t*.7+3*i)
   c.fillStyle=petals?'#ffded5cf':dark?'#ffdf6f':'#fff3a594'
   if(dark){c.shadowColor='#ffe755';c.shadowBlur=12}
   c.beginPath();c.ellipse(x,y,petals?3.9:2,petals?1.3+Math.sin(t+i):1.5,t+i,0,7);c.fill()
  }
  c.shadowBlur=0
  // A distant flock crosses the valley.
  for(let i=0;i<5;i++){
   const x=(t*.021+.72)%1*1.28*w-.14*w-i*18,y=h*(.234+.024*Math.sin(t*.3))+Math.abs(i-2)*7
   const lift=3.8*Math.sin(t*5+i)
   c.strokeStyle='#4a3930b0';c.lineWidth=1.4;c.beginPath();c.moveTo(x-7,y-lift);c.quadraticCurveTo(x-3,y-4,x,y);c.quadraticCurveTo(x+3,y-4,x+7,y-lift);c.stroke()
  }
 }
 const lights=$('lights').getContext('2d')
 lights.clearRect(0,0,w,h)
 if(dark||G.scene===1){
  const b=$('land').getBoundingClientRect()
  windowsAtDusk(lights,b.left,b.top,b.width,b.height,t)
 }
 c.restore()
}
// Normalized building positions are shared by the yard, walk, and print.
function windowsAtDusk(c,x,y,w,h,t){
 if(G.light!=='dusk'&&G.scene!==1)return
 c.save()
 c.translate(x,y);c.scale(w/1672,h/941);c.translate(606,G.scene===1?192:269)
 c.globalCompositeOperation='screen'
 function lamp(x,y,a,b,lit=1){
  const glow=c.createRadialGradient(x,y,0,x,y,2*a)
  glow.addColorStop(0,'#ffd865c9');glow.addColorStop(.43,'#ff99185a');glow.addColorStop(1,'#ff7d2100')
  c.globalAlpha=lit;c.fillStyle=glow;c.fillRect(x-2*a,y-2*a,4*a,4*a)
  c.fillStyle='#ffb73ac9'
  for(let k of [-1,1])for(let j of [-1,1])c.fillRect(x+(k<0?-a/2:.7),y+(j<0?-b/2:.9),a/2-.7,b/2-.9)
 }
 if(G.scene===0){
  for(let [j,x] of [76,111,147,179,283,318,354,387].entries()){
   for(let [i,y] of [103,134,166,196].entries()){
    if((j*5+i*3)%7<4)lamp(x,y,i===0?8:10,i===0?10:14,.7+.23*Math.cos(i*32+j))
   }
  }
  lamp(230,70,11,13)
  for(let x of [218,230,242])lamp(x,134,10,13)
 }else if(G.scene===1){
  lamp(234,59,18,11,.13+.86*Math.max(0,Math.cos(t*1.8))**10)
  if(G.light==='dusk')for(let x of [157,195,273,308])lamp(x,190,8,9)
 }else if(G.scene===3){
  for(let x of [382,393,408])lamp(x,140,6,9)
 }else{
  for(let x of [82,140,322,381]){
   lamp(x,162,17,33,x<160?.71:.9)
   if(x!==140)lamp(x,99,11,16,.79)
  }
  lamp(230,156,22,30)
 }
 c.restore()
}
function dayChange(){
 const s=weather(G.day)
 const plate=document.createElement('div')
 plate.className='slate'
 plate.innerHTML='<div>'+icon(s.icon)+'<span>'+s.season+' &nbsp; · &nbsp; '+names[G.scene]+'</span><h2>'+calendarDay(G.day)+'</h2></div>'
 if(!G.still){document.body.append(plate);setTimeout(()=>plate.remove(),1450)}
}
function stamps(){
 return [
  ['Installation day','Install a package or a nuc.',!!G.tallies.installed,0],
  ['Room to grow','Add a deep or a honey super.',!!G.tallies.expand,2],
  ['Two from one','Keep a split in your own apiary.',!!G.tallies.homeSplit,0],
  ['Round trip','Inspect every colony.',G.hives.every(h=>h.visited),0],
  ['Mite patrol','Mark every mite in a sample.',G.counted,2],
  ['Queen sighting','Tap a white-marked queen on a brood frame.',G.hives.some(h=>h.sighted),1],
  ['First batch','Extract your first jar of honey.',G.harvest>0,3],
  ['Grand tour','Capture photo in three locations.',(G.film||0).toString(2).split('1').length>=4,4],
  ['Flower scout','Map three patches in one bloom on a walk.',!!G.tallies.trail,4],
  ['Queen breeder','Raise a daughter queen.',!!G.tallies.daughter,1],
  ['Neighbourly','Fill all three honey orders.',G.claims.length===3,3],
  ['Waggle dance','Report both routes to one hive.',G.hives.some(h=>h.scouted?.n&&h.scouted?.p),4],
  ['Far afield','Go 500 metres from home.',G.exploration?.best>=500,4],
  ['Good company','Meet three neighbouring keepers.',Object.keys(G.exploration?.yards||{}).length>=3,1],
  ['Wildlife book','Record all six animals.',Object.keys(G.exploration?.animals||{}).length===6,1],
  ['On call','Resolve five field reports.',G.completed>=5,2],
  ['Winter stores','Prepare every colony for winter and harvest 6 kg.',G.harvest>=6&&G.hives.every(ready)||G.winterStamp,0]
 ]
}
function album(){
 const list=stamps()
 const art=['apiary','walk','tools','harvest','mountains']
 panel('Milestones','<div class="eyeline">'+list.filter(x=>x[2]).length+' of '+list.length+' reached this season</div><div class="stamps">'+list.map(([name,desc,done,p])=>'<div class="stamp '+(done?'earned':'')+'"><div>'+icon(done?'check':art[p])+'<b>'+name+'</b></div><small>'+(done?'Complete':desc)+'</small></div>').join('')+'</div>'+btn('journal0','Field journal','gold'),true)
}
function trends(h){
 if(h.history.filter(Boolean).length<2)return ''
 return '<div class="trends">'+['Bees','Brood','Honey'].map((title,i)=>{
  const a=h.history.filter(Boolean).map(d=>d[i]),min=Math.min(...a),span=Math.max(...a)-min
  let points=a.map((v,k)=>[140*k/(a.length-1),span?33-(v-min)/span*30:18].join(',')).join(' ')
  return '<div><small>'+title+'</small><b>'+(i===2?kg(a.at(-1)):fmt(a.at(-1)))+'</b><svg viewBox="0 0 140 36"><polyline fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="3" points="'+points+'"/></svg></div>'
 }).join('')+'</div>'
}
// Render the actual viewpoint, without the controls, on a high-resolution print.
async function postcard(){
 const walk=walkMode.on,stage=walk?$('walkCanvas'):$('world')
 if(!stage)return
 const day=G.day,scene=G.scene
 if(!walk){
  try{await Promise.all([...stage.querySelectorAll('img')].map(i=>i.decode()))}catch{return say('Wait for the landscape to finish loading.')}
 }
 if(!stage.isConnected||active>=0||scene!==G.scene||day!==G.day||walk!==walkMode.on)return
 const width=stage.clientWidth,height=stage.clientHeight
 const paper=document.createElement('canvas'),pic=document.createElement('canvas')
 const zoom=1750/Math.max(width,height)
 const w=pic.width=Math.round(width*zoom),h=pic.height=Math.round(height*zoom)
 const edge=Math.round(Math.min(w,h)*.043),band=Math.round(w*.098)
 paper.width=w+2*edge;paper.height=h+2*edge+band
 const ctx=pic.getContext('2d'),out=paper.getContext('2d')
 if(walk){ctx.drawImage($('walkBase'),0,0,w,h);ctx.drawImage(stage,0,0,w,h)}
 else {
  ctx.scale(zoom,zoom)
  const box=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}
  ctx.save();ctx.filter=getComputedStyle($('land')).filter;ctx.drawImage($('land'),...box($('land')));ctx.restore()
  ctx.drawImage($('lights'),0,0,width,height)
  for(const el of stage.querySelectorAll('.hive img')){
   const [x,y,a,b]=box(el)
   ctx.save();ctx.filter='blur(5px)';ctx.fillStyle='#422015ab';ctx.beginPath();ctx.ellipse(x+a*.58,y+b*.96,a*.6,b*.06,0,0,Math.PI*2);ctx.fill();ctx.restore()
   const shift=el.parentNode.classList.contains('boxes1')?306:el.parentNode.classList.contains('boxes2')?106:el.parentNode.classList.contains('boxes4')?-106:0
   const cut=shift===306?460:shift<0?155:260
   ctx.drawImage(el,0,cut,486,900-cut,x,y+b*cut/900,a,b*(900-cut)/900)
   ctx.drawImage(el,0,0,486,cut-shift,x,y+b*shift/900,a,b*(cut-shift)/900+.4)
  }
  for(const el of stage.querySelectorAll('#meadow img'))ctx.drawImage(el,...box(el))
  ctx.drawImage($('air'),0,0,width,height)
 }
 ctx.setTransform(1,0,0,1,0,0)
 if(G.light==='sunset'||G.light==='dusk'){
  ctx.globalCompositeOperation=G.light==='dusk'?'multiply':'hard-light'
  const wash=ctx.createLinearGradient(0,0,0,h)
  wash.addColorStop(0,G.light==='dusk'?'#111d56bd':'#ff815966')
  wash.addColorStop(.5,G.light==='dusk'?'#632c6185':'#ff8a2922')
  wash.addColorStop(1,G.light==='dusk'?'#07163599':'#972d4433')
  ctx.fillStyle=wash;ctx.fillRect(0,0,w,h)
 }
 out.fillStyle='#101e20';out.fillRect(0,0,paper.width,paper.height)
 out.drawImage(pic,edge,edge)
 out.lineWidth=2;out.strokeStyle='#293737';out.strokeRect(edge,edge,w,h)
 out.fillStyle='#ffc13f';out.font='700 '+w*.066+'px Condensed, sans-serif';out.fillText('APIARY WILDS',edge,paper.height-edge*.9,w*.45)
 out.font='700 '+w*.024+'px Inter, sans-serif';out.textAlign='right';out.fillStyle='#ecf2f2'
 out.fillText(names[scene].toUpperCase()+'   /   '+weather(day).season.toUpperCase()+'   /   '+calendarDay(day).toUpperCase(),w+edge,paper.height-edge*.96,w*.55)
 chime(1800,.08)
 G.film=(G.film||0)|(1<<scene);save()
 panel('Field photo','<div class="print"></div><a class="gold savePrint" download="Apiary-Wilds-'+scenes[scene]+'-day-'+day+'.jpg">Save photo</a>'+btn('close','Back to the apiary'),true)
 paper.setAttribute('aria-label',names[scene]+' photo, '+calendarDay(day))
 dialog.querySelector('.print').append(paper)
 dialog.querySelector('.savePrint').href=paper.toDataURL('image/jpeg',.94)
}

