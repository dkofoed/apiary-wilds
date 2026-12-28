// The same animals keep their position and behaviour across cell transitions.
const ecology=(()=>{
 const {abs,cos,sin,atan2,hypot,min,max,PI}=Math
 const traits={
  // Viewing range, alarm radius, walking speed, escape speed and footprint.
  fox:[7,4.8,.94,5.9,.21],rabbit:[4.6,3.25,.63,4.15,.13],doe:[10,6.6,.71,7.3,.35],
  goat:[8,5,.52,3.6,.33],elk:[13,9,.74,6.85,.46],duck:[14,3.45,.47,1.62,.12]
 }
 const turn=a=>atan2(sin(a),cos(a))
 let live=new Map(),seen=null,clock=0
 function reset(){live.clear();seen=null;clock=0}
 function sync(){
  if(seen===wilds.animals)return
  const keep=new Map()
  seen=wilds.animals
  for(let i=0;i<seen.length;i++){
   let q=seen[i],a=live.get(q.id)
   if(!a){
    const rand=stream(Math.round(q.x*17039),Math.round(q.z*13751),389)
    const yaw=q.dir>0?1.78:4.48
    a={...q,nestX:q.x,nestZ:q.z,yaw,to:yaw,mode:q.pic==='duck'?'swim':'rest',time:rand()*4+.5,
     walk:0,alert:0,nod:0,breath:rand()*6,gaze:0,phase:rand()*6,speed:0,r:rand,avoid:0}
    if(a.pic!=='duck'&&hike.blocked(a.x,a.z,traits[a.pic][4])){
     for(let n=0;n<60;n++){
      const x=q.x+sin(n*2.39)*(.26+n*.084),z=q.z+cos(n*2.39)*(.26+n*.084)
      if(!hike.blocked(x,z,traits[a.pic][4])){a.x=a.nestX=x;a.z=a.nestZ=z;break}
     }
    }
   }
   keep.set(q.id,a);seen[i]=a
  }
  live=keep
 }
 function choose(a,mode,duration,heading){
  a.mode=mode;a.time=duration;a.to=heading??a.yaw
 }
 function restChance(w){
  return .25+(w.icon==='rain'?.31:0)+(w.season==='Autumn'?.1:0)+(w.temp>=30?.22:0)
 }
 function update(dt,x,z,alt,speed,bee){
  sync();clock+=dt
  if(clock<.023)return
  dt=min(.09,clock);clock=0
  for(const a of seen){
   const k=a.pic,r=a.r,duck=k==='duck',rabbit=k==='rabbit'
   const [,alarm,walk,run,pad]=traits[k]
   let dx=x-a.x,dz=z-a.z,d=hypot(dx,dz)
   if(d>52)continue
   const area=hypot(a.x-a.nestX,a.z-a.nestZ)
   let threat=d/(bee?.19:1+min(.36,speed*.078))
   let dir=atan2(dx,-dz)
   if(bee&&alt>1.8)threat=100
   let prey
   if(rabbit||k==='fox')for(const b of seen){
    if(rabbit&&b.pic==='fox'||k==='fox'&&b.pic==='rabbit'){
     const m=hypot(a.x-b.x,a.z-b.z)
     if(rabbit&&m*.49<threat){dir=atan2(b.x-a.x,a.z-b.z);threat=m*.49}
     if(!rabbit&&m<9)prey=b
    }
   }
   a.time-=dt;a.avoid-=dt
   a.breath+=dt*(1.8+(rabbit?1.7:0))
   const alarmed=threat<alarm,watchful=threat<alarm*1.63
   if(alarmed&&a.mode!=='flee'){
    a.escape=r()<.5?1:-1
    choose(a,'flee',1.32+r()*.86,dir+PI+a.escape*.26)
   }else if(a.mode==='flee'){
    if(alarmed){a.time=max(a.time,.93);if(a.avoid<=0)a.to=dir+PI+a.escape*.29}
    else if(a.time<=0)choose(a,duck?'swim':'listen',1.7+r()*2,duck?a.yaw:dir)
   }else if(watchful&&!duck&&(a.mode!=='listen'||a.time<0)){
    choose(a,'listen',1.4+r()*1.8,dir+Math.sign(turn(a.yaw-dir))*.86)
   }else if(a.time<=0){
    const home=atan2(a.nestX-a.x,a.z-a.nestZ)
    const angle=area>9?home+r()-.5:a.yaw+(r()-.5)*2.3
    if(duck)choose(a,r()<.23?'dabble':'swim',1+r()*4,angle)
    else if(prey)choose(a,'stalk',1.2,atan2(prey.x-a.x,a.z-prey.z))
    else if(a.mode==='walk'||a.mode==='stalk')choose(a,r()<restChance(weather(G.day))?'rest':'feed',1.4+r()*4)
    else choose(a,'walk',rabbit?.76+r():1.6+r()*2.6,angle)
   }
   if(a.avoid<=0&&k==='goat'&&a.mode==='walk'&&area<8){
    const left=wilds.land(a.x+sin(a.to-.54),a.z-cos(a.to-.54)),right=wilds.land(a.x+sin(a.to+.54),a.z-cos(a.to+.54))
    a.to+=clamp((right-left)*dt*2,-.07,.07)
   }
   const flee=a.mode==='flee',focus=a.mode==='listen'
   let goal=flee?run:a.mode==='walk'||a.mode==='swim'?walk:a.mode==='stalk'?walk*.64:duck?.065:0
   const diff=turn(a.to-a.yaw),rate=dt*(duck?1.5:flee?7:2.35)
   a.yaw=turn(a.yaw+clamp(diff,-rate,rate))
   goal*=clamp(1.5-abs(diff),0,1)
   a.speed+=(goal-a.speed)*(1-Math.exp(-dt*(flee?6:4)))
   const blend=1-Math.exp(-dt*6)
   a.walk+=(min(1,a.speed/walk)-a.walk)*blend
   a.alert+=(Number(focus||flee)-a.alert)*blend
   a.nod+=(Number(a.mode==='feed'||a.mode==='dabble'||a.mode==='stalk')-a.nod)*dt*3.4
   a.gaze+=((focus?clamp(turn(dir-a.yaw),-1,1):.26*sin(a.breath*.52))-a.gaze)*blend
   if(a.speed<.012)continue
   a.phase+=dt*(duck?4:rabbit?12+a.speed*2.45:6+min(12,a.speed*2.2))
   let step=a.speed*dt
   if(rabbit)step*=.14+1.32*max(0,sin(a.phase))**.58
   const u=sin(a.yaw)*step,v=-cos(a.yaw)*step
   const ahead=wilds.land(a.x+u,a.z+v)
   let stop=duck?ahead>-.035:ahead<.12
   if(!stop){
    if(duck){a.x+=u;a.z+=v}
    else{
     const p=hike.move(a.x,a.z,u,v,pad)
     stop=hypot(p.x-a.x,p.z-a.z)<step*.62
     a.x=p.x;a.z=p.z
    }
   }
   if(stop&&a.avoid<=0){
    a.to=a.yaw+(r()<.5?-1:1)*(1.62+r()*.93);a.avoid=duck?1.6:.56
    a.speed*=.22
   }
  }
 }
 function state(a){
  return {dabble:'Dabbling',swim:'Paddling',listen:'Watching you',rest:'At rest',stalk:'Stalking',flee:'Moving away',
   feed:a.pic==='fox'?'Scenting':'Grazing',walk:a.pic==='rabbit'?'Hopping':a.pic==='fox'?'Trotting':'Walking'}[a.mode]
 }
 return {restChance,update,sync,reset,state,range:a=>traits[a.pic][0]}
})()
