const sum = a => a.reduce((x,y)=>x+y,0), brood=f=>sum(f.b), total=(h,k)=>sum(h.frames.map(f=>k==='b'?brood(f):f[k]))
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)), cap=6800
const capacity=f=>f.id>=20?2.55:3.5
// One-time expansion of the original virtual rack. Conserve every age cohort and store.
function expandHive(h){
 if(h.frames.length!==10)return
 const empty=id=>({id,h:0,n:0,p:0,b:Array(21).fill(0)})
 const upper=Array.from({length:10},(_,i)=>empty(10+i))
 const superFrames=Array.from({length:10},(_,i)=>empty(20+i))
 const order=[4,5,3,6,2,7,1,8,0,9]
 let collected=0
 for(const [i,f] of h.frames.entries()){
  const a=upper[i]
  for(let d=0;d<21;d++){a.b[d]=Math.floor(f.b[d]*.38);f.b[d]-=a.b[d]}
  let honey=brood(f)?0:Math.min(f.h*.74,2.4)
  f.h-=honey;collected+=honey
  for(const k of ['h','p','n']){a[k]=f[k]*.46;f[k]-=a[k]}
 }
 for(const i of order){let f=superFrames[i];f.h=Math.min(2.38,collected);collected-=f.h}
 // Also handle old saves where every frame held stores.
 for(const f of upper){const add=Math.min(Math.max(0,collected),free(f)*3.5);f.h+=add;collected-=add}
 h.frames.push(...upper,...superFrames)
}
function free(f){return Math.max(0,1-brood(f)/cap-(f.h+f.n)/capacity(f)-f.p/2)}
function startGame(){
 return {day:1,harvest:0,scene:0,still:matchMedia('(prefers-reduced-motion: reduce)').matches,log:[[1,'The first spring flight. Hive 2 looks quieter than its neighbours. Check for Varroa.']],hives:[0,1,2].map(i=>{
 const h={id:i,bees:[26400,20800,24000][i],mite:[1.2,3.64,0.7][i],queen:4+i,feed:0,treat:0,check:0,count:0,visited:0,picked:0,frames:Array.from({length:10},(_,j)=>{
 const k=Math.min(j,9-j),n=[.1,.24,.15,.08,.07][k],p=[.025,.18,.28,.14,.08][k]
 return {id:j,h:[3.22,2.3,.97,.4,.16][k]*[1,.62,.86][i],p,n,b:Array.from({length:21},(_,d)=>Math.round([0,0,101,194,237][k]*[1,.76,.94][i]*(1+.09*Math.sin(j+d))))}
 })};expandHive(h);h.history=[stats(h)];return h})}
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
const mid=[4,5,3,6,2,7,1,8,0,9],nest=mid.flatMap(i=>[i,i+10]),sup=mid.map(i=>20+i),center=nest.concat(sup),edges=sup.concat(nest.slice().reverse())
function put(h,key,amount,order,limit=1){

 for(const j of order){let f=h.frames[j],unit=key==='n'?capacity(f):2,q=Math.min(amount,free(f)*unit,limit);f[key]+=q;amount-=q;if(amount<.00001)break}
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
  emerge+=Math.round(f.b.pop()*(Math.abs(i%10-4.5)>3?.68:1))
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
 const order=nest.slice(0,12).sort((i,j)=>((i+G.day)%5)-((j+G.day)%5))
 for(const j of order){const f=h.frames[j],laid=Math.min(eggs,Math.floor(free(f)*cap),155);f.b[0]=laid;eggs-=laid}
 h.queen=h.frames[order[0]].id
 }
 put(h,'p',Math.min(.16*collect,Math.max(0,2.25-total(h,'p'))),[2,17,7,12,3,16,6,13,4,15],.065)
 const food=Math.min(collect*.91,Math.max(0,10-total(h,'h'))*.34)
 put(h,'n',food,nest.slice().reverse(),.22)
 put(h,'n',collect*.91-food,edges,.72)
 h.history.push(stats(h))
 if(oldIssue!==issue(h)&&issue(h))note('Hive '+(h.id+1)+' · '+issue(h))
}
function nextDay(){
 if(G.day>=42)return
 const w=weather(G.day);G.day++
 for(const h of G.hives)evolve(h,w)
}
function ready(h){return h.bees>=12000&&total(h,'h')>=10&&h.mite<3&&h.queen!==null}
function canPick(h,f){return !!h.bees&&!h.treat&&h.queen!==f.id&&!brood(f)&&f.h>=(f.id>=20?2:2.5)&&total(h,'h')-f.h>=5}
function pick(h,f){
 if(!canPick(h,f))return
 const amount=f.h;h.picked+=amount;G.harvest+=amount;f.h=0;note('Hive '+(h.id+1)+' · Harvested '+amount.toFixed(1)+' kg of honey.');h.history[G.day-1]=stats(h)
}

