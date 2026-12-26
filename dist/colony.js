const sum = a => a.reduce((x,y)=>x+y,0), brood=f=>sum(f.b), total=(h,k)=>sum(h.frames.map(f=>k==='b'?brood(f):f[k]))
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)), cap=6800
function free(f){return Math.max(0,1-brood(f)/cap-(f.h+f.n)/3.5-f.p/2)}
function startGame(){
 return {day:1,harvest:0,scene:0,still:matchMedia('(prefers-reduced-motion: reduce)').matches,log:[[1,'The first spring flight. Hive 2 looks quieter than its neighbours. Check for Varroa.']],hives:[0,1,2].map(i=>{
 const h={id:i,bees:[26400,20800,24000][i],mite:[1.2,3.64,0.7][i],queen:4+i,feed:0,treat:0,check:0,count:0,visited:0,picked:0,frames:Array.from({length:10},(_,j)=>{
 const k=Math.min(j,9-j),n=[.1,.24,.15,.08,.07][k],p=[.025,.18,.28,.14,.08][k]
 return {id:j,h:[3.22,2.3,.97,.4,.16][k]*[1,.62,.86][i],p,n,b:Array.from({length:21},(_,d)=>Math.round([0,0,101,194,237][k]*[1,.76,.94][i]*(1+.09*Math.sin(j+d))))}
 })};h.history=[stats(h)];return h})}
}
function stats(h){return [h.bees,total(h,'b'),total(h,'h'),total(h,'p'),total(h,'n')]}
function weather(day){
 const season=Math.min(2,Math.floor((day-1)/14)), rain=[3,7,8,14,19,26,31,35,36,40].includes(day),cloud=!rain&&[2,6,10,15,22,30,33,38,41].includes(day)
 return {season:['Spring','Summer','Autumn'][season],temp:[19,25,16][season]+Math.round(3*Math.sin(day*1.3))-(rain?5:cloud?3:0),icon:rain?'rain':cloud?'cloud':'sun',desc:rain?'Rain':cloud?'Cloudy':'Sunny',flow:(rain?.07:cloud?.68:1)*[1,1.55,.58][season]}
}
function issue(h){
 if(!h.bees)return 'Colony lost'
 if(h.queen===null)return 'Queen missing'
 if(total(h,'h')+h.feed<5)return 'Low stores'
 if(h.treat)return 'Mite care underway'
 if(h.mite>=2.84)return h.check&&h.count>=9?'High Varroa':'Check Varroa'
 if(h.recheck||(h.check&&G.day-h.check>=10))return 'Recheck Varroa'
 if(total(h,'p')<.3)return 'Low pollen'
 if(sum(h.frames.map(free))<.45)return 'Short on space'
 return ''
}
function note(msg){G.log.unshift([G.day,msg])}
function take(h,key,amount,order){
 for(const j of order){let f=h.frames[j],q=Math.min(amount,f[key]);f[key]-=q;amount-=q;if(amount<.00001)break}
 return amount
}
const center=[4,5,3,6,2,7,1,8,0,9],edges=[0,9,1,8,2,7,3,6,4,5]
function put(h,key,amount,order,limit=1){
 const unit=key==='n'?3.5:2
 for(const j of order){let f=h.frames[j],q=Math.min(amount,free(f)*unit,limit);f[key]+=q;amount-=q;if(amount<.00001)break}
}
function evolve(h,w){
 if(!h.bees){h.history.push(stats(h));return}
 const oldIssue=issue(h),adult=h.bees,collect=w.flow*clamp(adult/25000,.24,1.4)*clamp(1-(h.mite-1)*.061,.5,1),young=total(h,'b')
 let need=.14+adult/180000+young/190000,used=Math.min(h.feed,need);h.feed-=used
 const hungry=take(h,'h',need-used,center)>.001
 take(h,'p',young*.0000055,center)
 let emerge=0
 for(const [i,f] of h.frames.entries()){
  const ripe=f.n*.62;f.n-=ripe;f.h+=ripe
  emerge+=Math.round(f.b.pop()*(Math.abs(i-4.5)>3?.68:1))
  f.b.unshift(0)
 }
 const mort=.027+Math.max(0,h.mite-2)*.009+(hungry?.12:0)
 h.bees=Math.round(adult*(1-mort)+emerge*clamp(1-h.mite*.035,.3,1))
 if(h.bees<3000){h.bees=0;h.queen=null;h.history.push(stats(h));note('Hive '+(h.id+1)+' lost its colony.');return}
 if(h.treat){h.mite*=.51;h.treat--;if(!h.treat){h.recheck=true;note('Hive '+(h.id+1)+' finished mite care. Check again to see the result.')}}
 else h.mite=Math.min(12,h.mite*1.037+.009)
 if(G.day===16&&h.id===2){h.queen=null;note('Hive 3 lost its queen. Introduce a new queen from Tools.')}
 if(h.queen!==null){
 let eggs=Math.floor((w.season==='Autumn'?550:1250)*clamp(h.bees/22000,.35,1)*clamp(total(h,'p')/.6,.2,1)*(hungry?.1:1))
 const order=G.day%2?center:[5,4,6,3,7,2]
 for(const j of order.slice(0,6)){const f=h.frames[j],laid=Math.min(eggs,Math.floor(free(f)*cap),310);f.b[0]=laid;eggs-=laid}
 h.queen=h.frames[3+G.day%4].id
 }
 put(h,'p',Math.min(.16*collect,Math.max(0,2.25-total(h,'p'))),[2,7,3,6,1,8,4,5],.065)
 put(h,'n',collect*.91,edges,.42)
 h.history.push(stats(h))
 if(oldIssue!==issue(h)&&issue(h))note('Hive '+(h.id+1)+' · '+issue(h))
}
function nextDay(){
 if(G.day>=42)return
 const w=weather(G.day);G.day++
 for(const h of G.hives)evolve(h,w)
}
function ready(h){return h.bees>=12000&&total(h,'h')>=10&&h.mite<3&&h.queen!==null}
function canPick(h,f){return !!h.bees&&!h.treat&&!brood(f)&&f.h>=2.5&&total(h,'h')-f.h>=5}
function pick(h,f){
 if(!canPick(h,f))return
 const amount=f.h;h.picked+=amount;G.harvest+=amount;f.h=0;note('Hive '+(h.id+1)+' · Harvested '+amount.toFixed(1)+' kg of honey.');h.history[G.day-1]=stats(h)
}

