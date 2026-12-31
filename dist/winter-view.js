// Self-contained landscape. Draw once per winter, with no additional RAF loop.
function winterLandscape(){
 const r=stream(G.seed,0,819)
 const forest=(count,base,color,size,width=1220)=>Array.from({length:count},(_,i)=>{
  const x=width*(i+r())/count-10,y=base+17*Math.sin(x/130)
  return '<use href="#fir" transform="translate('+Math.round(x)+' '+Math.round(y)+') scale('+(size*(.3+r())).toFixed(2)+')" fill="'+color+'"/>'
 }).join('')
 const boxes=G.hives.map((h,i)=>{
  const x=846+(i-G.hives.length/2)*78
  return '<g transform="translate('+x+' '+(186+4*Math.sin(i))+')"><path d="M-12 4l-40 9 68 1L48 4" fill="#879fb3"/><path fill="#284557" d="M0 6v-44h48V6h-5V1H5v5Z"/>'+
   '<path fill="'+['#d98846','#4b8e92','#ad5841'][i%3]+'" d="M1-36h36v16H1zm0 18h36v15H1z"/><path fill="#294152" d="M12-30h13v2H12zm0 17h13v2H12z"/><path fill="#f8fbf8" d="M-4-36v-4q17-9 31-6t25 5v5Z"/></g>'
 }).join('')
 return `<svg class="panorama" viewBox="0 0 1200 210" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
 <defs><linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#6e9cb2"/><stop offset=".62" stop-color="#ffcf94"/></linearGradient>
 <path id="fir" d="M-2 0v-10h-15l10-17h-7l10-19h-5L0-72l9 26H5l10 19H8l10 17H2V0Z"/></defs>
 <path fill="url(#dawn)" d="M0 0h1200v210H0z"/><circle fill="#ffe7ad" opacity=".4" cx="800" cy="67" r="56"/><circle fill="#fff6cc" cx="800" cy="67" r="35"/>
 <path fill="#8fa6b9" d="M0 120 261 24 418 122 546 37 744 126 898 77 931 83 1020 18 1200 86v124H0Z"/>
 <path fill="#ffead0" d="m546 37-32 51 34-25 31 8 75 33zM1020 18l-89 65 54-21 17 8 8-20 34-1 53 24z"/>
 <path fill="#51758b" d="m0 87 451 11 231 53 134-28 116 3 268-64v148H0Z"/>
 ${forest(116,165,'#355870',.53)}<path fill="#c3d7e7" d="M0 168Q440 118 820 165T1200 132V210H0Z"/>
 ${boxes}${forest(13,190,'#244555',1.9,520)}
 <path fill="#f1f6fc" d="M0 185q310-20 602 6t598-14v33H0Z"/></svg>`
}
function winterCard(h,win,w,done){
 const c=win.colonies[h.id],alert=winterWarning(h,c,w)
 const head='<article><div class="winHead"><b>'+h.name+'</b><small>Hive '+(h.id+1)+'</small></div>'
 const ledger='<small>Used '+kg(c.used)+' · Added '+kg(c.fed)+'</small>'
 if(!h.bees)return head+'<h3 class="lost">'+(c.lost?'Lost '+dateAt(autumnDay+c.lost):'Lost before winter')+'</h3><p>'+(h.reason||'No workers')+'</p>'+
  (c.lost?'<p>'+fmt(c.lastSize)+' workers before loss · '+kg(total(h,'h')+h.feed)+' left</p>'+ledger:'')+'</article>'
 const reach=winterReach(h,c,w),columns=Array(10).fill(0)
 h.frames.forEach((f,i)=>columns[i%10]+=f.h)
 const scale=Math.max(...columns,1)
 const chart=columns.map((v,i)=>'<i class="'+(reach.slots.includes(i)?'near':'')+'"><span style="height:'+(100*v/scale)+'%"></span></i>').join('')
 const care=(a,label,off)=>btn('winter-'+a+':'+h.id+':'+win.days,label,'soft',off||!G.supplies,label+' · Hive '+(h.id+1))
 const status=done?'Survived':alert|| (w.bloom?'Willow forage':w.temp<7?'Clustered':'Mild weather')
 return head+'<h3 class="'+(alert?'risk':'')+'">'+status+'</h3><p>'+fmt(h.bees)+' workers · '+fmt(total(h,'b'))+' brood</p>'+
  '<div class="stores" aria-hidden="true">'+chart+'</div><p><b>'+kg(reach.food)+'</b> within reach of '+kg(total(h,'h')+h.feed)+'</p>'+
  ledger+'<small>'+(h.queen===null?'Queen absent':c.start.toLocaleString('en-CA')+' workers in fall')+' · '+(c.wrap?'Insulated':'Unwrapped')+'</small>'+
  (done?'':'<div class="winKeys">'+care('feed',c.lastFeed===win.days?'Fed today':'Feed 2 kg',c.lastFeed===win.days)+care('wrap',c.wrap?'Wrapped':'Wrap hive',c.wrap)+'</div>')+'</article>'
}
function renderWinter(){
 const root=$('winter'),win=G.winter,w=winterWeather(win.days),done=win.days===winterLength
 const living=G.hives.filter(h=>h.bees).length
 const warnings=G.hives.filter(h=>winterWarning(h,win.colonies[h.id],w))
 const notices=warnings.map(h=>h.name+' · '+winterWarning(h,win.colonies[h.id],w))
 for(const h of G.hives)if(win.colonies[h.id].lost===win.days)notices.push(h.name+' · Colony lost')
 const was=document.activeElement?.dataset.act?.split(':')
 if(root.hidden){
  $('yard').inert=true;root.hidden=false
  root.innerHTML='<div class="winterWrap"><header>'+winterLandscape()+'<div aria-live="polite" id="winterDate"></div></header><div id="winterBody"></div></div>'
  root.scrollTop=0
 }
 $('winterDate').innerHTML='<small>'+names[G.scene]+' · '+(done?'Spring report':'Winter watch')+'</small><h2>'+today()+' · '+w.temp+'°C</h2><b>'+w.desc+' · '+(done?'Winter complete':(winterLength-win.days)+' days to spring')+'</b>'
 const step=(days,label)=>btn('winter-step:'+days+':'+win.days,label,days===winterLength?'gold':'soft')
 $('winterBody').innerHTML='<div class="winBar"><b>'+living+' / '+G.hives.length+' '+(done?'survived':'alive')+' · '+(done?win.ready+' ready in fall':supply())+'</b><div class="winKeys">'+
  (done?btn('spring','Choose next spring','gold'):step(1,'1 day')+step(7,'1 week')+step(winterLength,'Next alert'))+'</div></div>'+
  (notices.length?'<div class="winNotice" role="status">'+notices.join('<br>')+'</div>':'')+
  '<p>'+(done?'Choose a surviving queen’s daughter or start with three new families.':'Weeks and longer jumps pause for new warnings and losses. Feed above the cluster or insulate for one supply each.')+'</p>'+
  '<div class="winGrid">'+[...G.hives].sort((a,b)=>Number(!!b.bees)-Number(!!a.bees)).map(h=>winterCard(h,win,w,done)).join('')+'</div>'+
  (living?'<p>Bars show honey by frame position across boxes. Gold marks positions the cluster can reach today. Feed above the cluster stays accessible.</p>':'')
 const match=was&&Array.from(root.querySelectorAll('button:enabled')).find(b=>b.dataset.act.startsWith(was.slice(0,2).join(':')+':'))
 ;(match||root.querySelector('button:enabled'))?.focus({preventScroll:true})
}
function winterAction(action){
 const [op,value,date]=action.split(':')
 if(op==='winter-start'){
  if(!startWinter())return
  closePop()
  if(grove.on)grove.exit()
  if(walkMode.on)walkMode.exit()
 }else if(!G.winter||G.winter.days!==Number(date))return
 else if(op==='winter-step'){if(!advanceWinter(Number(value)))return}
 else if(!winterCare(Number(value),op.slice(7),Number(date)))return
 save();renderWinter()
}
