const $=id=>document.getElementById(id),storeKey='honeyvale.s1',scenes=['alpine','coast','orchard','cedar'],names=['Alpine Meadow','Sunset Coast','Apple Orchard','Cedar Lake']
let G=startGame(),active=-1,pos=4,side=0,move=false,zoom=false,toolHive=1,muted=true,sound,toastTimer
let firstVisit=true
try{const old=JSON.parse(localStorage.getItem(storeKey));if(old){G=old;firstVisit=false}}catch{}
prepareSeason(G);activateYear(G)
toolHive=G.hives.find(h=>h.call||h.mite>=3)?.id??0
const shapes={
truck:'<path d="M2 6h11v10H8m-4 0H2V6m11 3h5l4 5v2h-2m-4 0h-3M14 9v4h7"/><circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/>',
grove:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
mail:'<path d="M4 5h16l2 10v4H2v-4zM2 14h6l2 2h4l2-2h6"/>',
apiary:'<path d="m2 6 10-4 10 4-10 4zM2 10l10 4 10-4M2 14l10 4 10-4M2 18l10 4 10-4"/>',
walk:'<circle cx="14" cy="4" r="2"/><path d="m7 22 4-6 1-8-5 4m5-4 4 6 5 1m-10 0 5 3 2 4M7 8l-3 6m16 0 1 8"/>',
fly:'<ellipse cx="12" cy="15" rx="4.5" ry="7"/><path d="M8 11C-2-2-2 17 7 14m9-3c10-13 10 6 1 3m-9-1h8m-8 4h8M10 8 8 3m6 5 2-5"/><circle cx="12" cy="7" r="2"/>',
journal:'<rect x="6" y="2" width="15" height="20" rx="3"/><path d="M3 6h5m-5 6h5m-5 6h5M11 7h6m-6 4h4"/>',
tools:'<path d="M20 5a6 6 0 0 1-7 8L6 21a2.5 2.5 0 0 1-4-3l8-8a6 6 0 0 1 8-7l-4 4 3 2z"/>',
harvest:'<rect x="5" y="6" width="14" height="16" rx="3"/><path d="M5 2h14M12 10q-6 8 0 8t0-8Z"/>',
mountains:'<path d="M2 20 9 5l4 6 3-5 6 14zM6 12l3 1 2-4m2 2 2 4"/>',
camera:'<path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/><path d="M19 10h.01"/>',
music:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="17" rx="3" ry="2.5"/><ellipse cx="18" cy="15" rx="3" ry="2.5"/>',
sun:'<circle fill="currentColor" stroke="none" cx="12" cy="12" r="6"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.8 1.8m12.4 12.4L20 20M4 20l1.8-1.8M18.2 5.8L20 4"/>',
rain:'<path d="M5 14a4 4 0 010-8 6 6 0 0111.7.1A4 4 0 1119 14H5Zm2 3-1 3m6-3-1 4m6-4-1 3"/>',
cloud:'<path d="M6 18a4.8 4.8 0 010-9.6A6.4 6.4 0 0118.6 10 4 4 0 0118 18Z"/>',
next:'<path d="M2 17h20M5 21h14M6 17a6 6 0 0112 0M12 3v3m-8 2 2 2m12 0 2-2M1 13l2 1m18 0 2-1"/>',
pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0Z"/><circle cx="12" cy="10" r="2.7"/>',
down:'<path d="m6 9 6 6 6-6"/>',
help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 113.9 2.8c-.8.3-.9 1.1-.9 1.9M12 17h.01"/>',
mute:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5"/>',
sound:'<path d="M3 9h4l5-4v14l-5-4H3Zm13-1a6 6 0 010 8m3-11a10 10 0 010 14"/>',
settings:'<circle cx="12" cy="12" r="3.5"/><path d="m10 2-.6 2.4-2 .9L5 4.2 2.6 8l2 1.8-.1 2.6L2 14l2.2 4.4 2.6-.6 2.1 1.5.4 2.6h5.1l.5-2.6 2.2-1.5 2.5.6L22 14l-2.3-1.6-.1-2.6L21.5 8 19 4.2l-2.4 1.1-2-.9L14 2Z"/>',
close:'<path d="M6 6l12 12M6 18 18 6"/>',flip:'<path d="M12 2v3m0 4v6m0 4v3M3 5l5 2v10l-5 2zM21 5l-5 2v10l5 2Z"/>',
zoom:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
check:'<path d="M4 12l5 5L20 6"/>',book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>'
}
function icon(name){return '<svg aria-hidden="true" class="'+(['sun','rain','cloud'].includes(name)?'wx':'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">'+shapes[name]+'</svg>'}
const btn=(a,txt,cls='soft',disabled=false,title='')=>'<button data-act="'+a+'" class="'+cls+'" '+(disabled?'disabled ':'')+(title?'title="'+title+'" aria-label="'+title+'"':'')+'>'+txt+'</button>'
const round=(a,ic,title)=>btn(a,icon(ic),'round',false,title)
function save(){if(!G.winter&&G.harvest>=6&&G.hives.every(ready))G.winterStamp=true;try{localStorage.setItem(storeKey,JSON.stringify(G))}catch{say('Storage unavailable. Keep this tab open to play.')}}
function say(message){let t=$('toast');t.textContent=message;t.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className='',2950)}
function chime(f=525,d=.17){
 if(muted||!sound)return
 let s=sound.createOscillator(),v=sound.createGain(),t=sound.currentTime
 s.frequency.value=f;v.gain.setValueAtTime(.04,t);v.gain.exponentialRampToValueAtTime(.0001,t+d)
 s.connect(v).connect(sound.destination);s.start();s.stop(t+d)
}
function controls(){
 $('controls').innerHTML=round('photo','camera','Capture photo')+round('help','help','How to play')+round('audio',muted?'mute':'sound',muted?'Enable sound':'Mute sound')+round('settings','settings','Settings')
}
function yard(){
 if(walkMode.on&&active<0&&!grove.on){walkMode.resume();return}
 let w=weather(G.day)
 $('land').src=scenes[G.scene]+'.webp'
 document.body.dataset.light=G.light||'day'
 document.body.dataset.place=scenes[G.scene]
 $('land').className=w.icon==='rain'?'wet':G.day>28?'fall':''
 $('place').innerHTML=icon('mountains')+names[G.scene]+icon('down')
 $('sky').innerHTML='<span class="date">'+w.season+'<i></i>'+today()+'</span><span class="temperature">'+icon(w.icon)+w.temp+'°C</span>'
 $('sky').title='Weather and forecast'
 controls()
 const rows=Math.ceil(G.hives.length/3)
 yardPage=Math.min(rows-1,yardPage)
 const group=G.hives.slice(3*yardPage,3*yardPage+3)
 $('seasonBar').innerHTML=btn('timeline','<span>'+calendarDay(1)+'</span><i><b style="width:'+elapsedDays()/autumnDay*100+'%"></b></i><strong>Visit '+G.day+' / 42</strong><i class="remaining"></i><span>Oct 23</span>','axis glass')+
 (rows>1?btn('row:'+(1-yardPage),'Row '+(yardPage+1)+' / 2  ⇄','glass switchRow'):'')
 $('hives').innerHTML=group.map((h,j)=>{const i=h.id;return '<button class="hive" style="--offset:'+(j-(group.length-1)/2)+'" data-act="inspect'+i+'" aria-label="Inspect Hive '+(i+1)+' · '+h.name+', '+(issue(h)||'Healthy')+'" data-colony="'+i+'">'+yardStack(h)+'<span class="tag stack'+boxCount(h)+'">'+(issue(h)?'<span class="signal warn">!</span>':'<span class="signal"></span>')+'<span>'+h.name+'<small>'+(h.bees?fmt(h.bees)+' bees':'Colony lost')+'</small></span></span></button>'}).join('')
 fieldDisplay()
 $('dock').innerHTML=['Grove','Apiary','Journal','Tools','Harvest'].map((n,k)=>btn(n.toLowerCase(),icon(n.toLowerCase())+(n==='Grove'?'Resume':n),'item'+(!k?' active':''))).join('')+'<span class="divider"></span>'+btn('day',icon('next')+(G.day<42?'+'+visitSpan():'Results'),'gold').replace('<button','<button id="advance"')
 document.querySelectorAll('.hive img').forEach(img=>img.onload=resize)
 resize()
}
const dialog=$('pop')
dialog.addEventListener('close',()=>{if(!dialog.open&&walkMode.on)walkMode.retime()})
function closePop(){dialog.close();dialog.innerHTML=''}
function panel(title,html,wide=false){
 fieldSession.pause()
 if(walkMode.on&&active<0&&!grove.on)walkMode.rest()
 dialog.className=wide?'wide':''
 dialog.innerHTML='<div class="bar"><h2 id="modalTitle">'+title+'</h2>'+round('close','close','Close')+'</div><div class="body">'+html+'</div>'
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function goHome(){fieldSession.close();work.stop();active=-1;closePop();$('inspect').hidden=true;$('inspect').innerHTML='';if(grove.on)return grove.resume();if(walkMode.on)return walkMode.resume();$('yard').inert=false;yard()}
function flash(){if(!G.still)$('yard').animate([{opacity:.48},{opacity:1}],{duration:650})}
function advance(days=daysToVisit()){
 if(G.day===42)return result()
 let before=sum(G.hives.map(h=>total(h,'h')))
 const advanced=advanceField(days)
 if(calls().length)yardPage=Math.floor(calls()[0].id/3)
 save();yard();chime(784,.33)
 if(walkMode.on){
  if(G.day===42)return result()
  const change=sum(G.hives.map(h=>total(h,'h')))-before
  return fieldKit.arrived(change,advanced)
 }
 if(!G.visitStep&&[15,29].includes(G.day))dayChange()
 dailyNews(sum(G.hives.map(h=>total(h,'h')))-before)
 if(G.day===42)result()
}



const fmt=v=>v.toLocaleString('en-CA'),kg=v=>v.toFixed(1)+' kg'
function inspect(i,j){
 fieldSession.open()
 $('news').replaceChildren();if(grove.on)grove.pause();else if(walkMode.on)walkMode.pause();active=toolHive=i;const h=G.hives[i]
 pos=j??Math.max(0,h.frames.findIndex(f=>f.id===4));side=0;move=zoom=false
 if(h.visited!==G.day){note('Inspected Hive '+(i+1)+' · '+fmt(h.bees)+' bees, '+kg(total(h,'h'))+' honey.');h.visited=G.day}
 closePop();$('yard').inert=true;$('inspect').hidden=false;$('inspect').scrollTop=0
 work.start(j);save()
}
function metrics(h){
 return stats(h).map((v,i)=>{
 const old=(h.history[G.day-2]||[])[i],delta=v-old
 const change=old!=null?'<small class="'+(delta<0?'down':'up')+'">'+(delta>0?'+':'')+(i<2?fmt(delta):delta.toFixed(2))+'</small>':''
 return '<div class="metric"><span>'+['Adult bees','Brood cells','Honey','Pollen','Nectar'][i]+'</span>'+change+'<b>'+(i<2?fmt(v):kg(v))+'</b></div>'
 }).join('')
}
function showFrame(){work.refresh()}
function miteLabel(h){return h.treat?h.treat+(' turn'+(h.treat===1?'':'s')+' of care left'):h.recheck?'Recheck after care':h.check?(h.count/3).toFixed(1)+'% on '+calendarDay(h.check):'Not checked'}
function landscape(){
 panel('Choose a landscape','<div class="scenes">'+names.map((n,i)=>btn('place'+i,'<img alt="" src="'+scenes[i]+'.webp"><span>'+n+(i===G.scene?' '+icon('check'):'')+'</span>','scene '+(i===G.scene?'selected':''))).join('')+'</div><p>Light</p><div class="tabs lightset">'+['Daylight','Golden hour','Blue hour'].map((n,i)=>btn('light'+i,n,(G.light||'day')===['day','sunset','dusk'][i]?'gold':'soft')).join('')+'</div>',true)
}
function forecast(){
 let list=''
 for(let d=G.day;d<=Math.min(42,G.day+4);d++){
 const w=weather(d)
 list+='<div class="row"><b>'+(d===G.day?'Today':calendarDay(d))+'</b><span>'+icon(w.icon)+' '+w.desc+' · '+w.bloom+'</span><b>'+w.temp+'°C</b></div>'
 }
 panel('Weather forecast',list+'<p>Rain keeps most foragers home. Sunny summer days bring the strongest nectar flow.</p>')
}
function settings(){
 panel('Settings',btn('startYear','Start a new season','gold')+btn('scene','Landscape · '+names[G.scene])+btn('audio','Sound · '+(muted?'Off':'On'))+btn('score',icon('music')+'Ambient music · '+(G.music?'On':'Off'))+btn('motion','Animation · '+(G.still?'Off':'On'))+btn('help','How to play')+'<p>Progress saves automatically in this browser.</p>')
}
function help(){
 panel('How to play',`<p><b>Your goal</b> is to get every colony ready for winter by October 23 and harvest at least 6 kg of honey in total. Open <b>Apiary</b> to check your progress.</p>
 <h3>Explore</h3><p>Move with the stick or WASD. Drag to look around, tap a hive to inspect it or choose Observe near your stands. Fly lets you scout for a colony. Open the map to visit another apiary and use Fast travel to return. Choose Apiary for supplies, records and the next visit. Find the equipment shed on your map to collect a box and carry it to a hive. Resume returns to your spot.</p><h3>Inspect a hive</h3><p>Tap a hive and puff smoke to calm the bees. Lift off the metal lid and inner cover. Drag up on a numbered bar or tap to pull its frame. Flip the comb and look for eggs, curled larvae, tan capped brood and pale honey caps. Find the queen by her white dot.</p>
 <p>Set any honey supers and the upper deep aside to reach the lower brood box. Choose <b>Make space</b> (M) to hang an outside frame. The bars slide apart as you lift the next frame. This disturbs fewer bees. You can also inspect a frame first and choose <b>Hang frame</b>. The amber number marks the reserved slot. Use keys 1–9 or 0 for frame 10. Select <b>Close gap</b> (M) to reseat the hanging frame before moving a box. Close hive puts everything back automatically. Drag sideways to orbit. Add a super from Tools or with the top box open. Swap frames within a box to make room in the centre. Brood in the two outer positions on either end has a lower survival rate.</p>
 <h3>Equipment shed</h3><p>Your smoker starts in the field kit. You can stow it at the shed. Choose <b>Get smoker</b> at a stand to walk back, then <b>Take smoker</b>.</p>
 <p>To carry an empty top box, lift both covers, return every frame and choose <b>Hive tools → Remove top box</b>. Check the box tag and ten frame marks. Close the hive, then tap the carried box to take it back to the shed. Store it for reuse or fit it on a compatible stand. Only unused purchases can be refunded.</p>
 <h3>Spare frames</h3><p>Choose a drawn deep or super frame at the equipment shed. At the stand, choose <b>Find slot</b> or lift an empty frame of the same depth. Use <b>Swap</b> to fit the spare. Tap the frame you’re carrying in the yard to walk back to the shed. Store the removed frame on the rack for reuse. Only unused purchases qualify for a refund.</p>
 <h3>Care for the colony</h3><p>Open Field reports in the inbox to find colonies asking for help. Act before the deadline or see how the colony copes on its own. Collect honey to fill orders and earn extra supplies. Count mites on the tray. High counts unlock mite care in Tools. Feed if stores run low. Choose a queen from the breeder or raise a daughter. Colonies have distinct family lines, and workers gradually inherit new traits as they emerge. To send a frame to another colony, pull a deep frame and choose Swap.</p>
 <h3>Milestones</h3><p>Visit the milestones in your journal. Tap the white-marked queen on a frame to record a sighting. Choose Photo in World settings to capture the landscape. Change the light from the landscape menu below the title.</p><h3>Follow the season</h3><p>Each visit advances five days. Buy a package or nuc in Apiary, or split a strong colony there. Move up to six colonies into two rows. A second deep makes room for brood before you add supers. Nectar ripens into honey and workers emerge after 21 days. The Journal tracks changes each visit. In Fly, choose your hive, find nectar and pollen, then report home before the next visit. In Walk, choose Forage trail to find three patches per bloom and help the colony with the lightest stores. Check the calendar above your yard to see the season progress. Smoke calms a defensive hive for 30 seconds. Persistent threats can kill a colony if ignored.</p>
 <small>Apiary Wilds uses simplified game rules. Real colonies need local beekeeping guidance.</small>`+btn('close','Got it','gold'))
}
function overview(){
 colonyBook()
}
function result(){
 if(G.winter)return closePop()
 const n=G.hives.filter(ready).length
 panel(n===G.hives.length&&G.harvest>=6?'A golden season':'Season report','<h3>'+n+' of '+G.hives.length+' colonies ready for winter</h3><p>Honey harvested · '+kg(G.harvest)+' of 6 kg</p><p>'+(G.tallies.split||0)+' splits · '+(G.tallies.stings||0)+' stings this season</p>'+G.hives.map((h,i)=>'<div class="row"><b>Hive '+(i+1)+'</b><span>'+(ready(h)?'Ready':!h.bees?'Lost · '+(h.reason||'No workers'):[severe(danger(h))?concern[danger(h)]:'',(h.bees<12000?'Too few adults':''),(h.queen===null?'No queen':''),(h.mite>=3?'High mites':''),(total(h,'h')<10?'Low stores':'')].filter(Boolean).join(' · '))+'</span></div>').join('')+seasonSummary()+'<p>Check stores and finish any hive work. Starting winter closes the autumn yard. Save supplies for feed and insulation.</p>'+btn('close','Review apiary')+btn('winter-start','Begin winter','gold'))
}
function journal(i=0){
 let h=G.hives[i]
 const history=h.history.map((a,d)=>!a?'':'<tr><td>'+calendarDay(d+1)+'</td>'+a.map((v,k)=>'<td>'+(k<2?fmt(v):v.toFixed(2))+'</td>').join('')+'</tr>').reverse().join('')
 panel('Field journal',btn('album','Milestones · '+stamps().filter(a=>a[2]).length+' / '+stamps().length,'stampBtn')+btn('almanac','Season records · Year '+((G.years?.length||0)+1))+'<div class="tabs">'+G.hives.map((x,j)=>btn('journal'+j,x.name,j===i?'gold':'soft')).join('')+'</div>'+forageRun.summary(h)+trends(h)+'<div class="table"><table><thead><tr><th>Date</th><th>Bees</th><th>Brood</th><th>Honey</th><th>Pollen</th><th>Nectar</th></tr></thead><tbody>'+history+'</tbody></table></div><small>Totals at each visit. Stores shown in kilograms.</small><h3>Apiary notes</h3><div class="log">'+G.log.map(([d,m])=>'<p><b>'+calendarDay(d)+'</b> '+m+'</p>').join('')+'</div>',true)
}


function toolsFor(i){
 toolHive=i;const h=G.hives[i]
 const tabs=active<0?'<div class="tabs">'+G.hives.map((x,j)=>btn('tools'+j,x.name,j===i?'gold':'soft')).join('')+'</div>':''
 let eligible=!h.recheck&&h.check&&h.count>=9&&!h.treat
 panel(title(h),tabs+accessHive(h)+equipment(h)+(h.bees?btn('divide:'+i,'Make a split · '+Math.round(h.growth)+'% swarm pressure'):'')+'<h3 class="amber">'+(issue(h)||'Healthy colony')+'</h3><div class="row"><div><b>Varroa check</b><br><small>'+miteLabel(h)+'</small></div>'+btn('sample','Check','soft',!!h.treat||!h.bees)+'</div><div class="row"><div><b>Mite care</b><br><small>'+(eligible?'Reduces mites over 3 turns. Harvest pauses.':'Requires a sample of 3% or higher.')+'</small></div>'+btn('treat','Start care','soft',!eligible||!h.bees)+'</div><div class="row"><div><b>Supplemental feed</b><br><small>'+kg(h.feed)+' in feeder. Bees use feed before honey.</small></div>'+btn('feed','Add 2 kg','soft',h.feed>2||!h.bees)+'</div><div class="row"><div><b>New queen</b><br><small>'+(h.queenDue?'Laying expected '+calendarDay(h.queenDue):h.queen===null?'Restart egg laying.':stockLabel(h.stock))+'</small></div>'+btn('queen','Breeding','soft',!!h.queenDue||!h.bees)+'</div>')
}
function care(a){
 let h=G.hives[toolHive],msg
 if(a==='treat'){h.treat=3;msg='Started three turns of mite care.'}
 if(a==='feed'){h.feed+=2;msg='Added 2 kg of feed.'}
 if(a==='queen')return breeding(h)
 if(danger(h)===(a==='feed'?'stores':'mites'))resolve(h,msg)
 else memo(h,msg)
 if(a==='treat')tally('care')
 save();closePop()
 if(active<0)yard();else showFrame('')
 say(msg)
}
let sampleCount=0,found=0
function sample(){
 let h=G.hives[toolHive]
 sampleCount=Math.round(h.mite*3);found=0
 const r=rng(G.day*119+toolHive),grid=Array.from({length:40},(_,i)=>i)
 let tray=''
 for(let n=0;n<sampleCount;n++){
 const p=grid.splice(Math.floor(r()*grid.length),1)[0]
 tray+='<button aria-label="Mite '+(n+1)+'" class="mite" data-act="mite" style="left:'+((p%8+.5)*12.5+r()*2-1)+'%;top:'+((Math.floor(p/8)+.5)*20+r()*4-2)+'%;--tilt:'+Math.floor(r()*180)+'deg"><i></i></button>'
 }
 panel('Varroa check','<p><b>Hive '+(toolHive+1)+'</b> · Simulated sample of 300 workers. Tap each reddish-brown mite on the tray.</p><div class="tray">'+tray+'</div><div class="bar"><b id="count">0 mites marked</b>'+btn('reveal','Reveal count')+'</div>')
 if(!sampleCount)reveal()
}
function reveal(){
 let h=G.hives[toolHive],v=(sampleCount/3).toFixed(1)
 if(h.check!==G.day)note('Hive '+(toolHive+1)+' · '+sampleCount+' mites in 300 bees ('+v+'%).')
 if(found===sampleCount&&sampleCount>0)G.counted=true;h.check=G.day;h.recheck=false;h.count=sampleCount;if(sampleCount<9&&danger(h)==='mites')resolve(h,'The sample came in below the limit.');save();if(active>=0)showFrame('');else yard()
 panel('Varroa result','<p>Hive '+(toolHive+1)+' · '+today()+'</p><h2 class="amber">'+v+'% · '+sampleCount+' mites / 300 bees</h2><p>'+(found===sampleCount?'You found every mite. ':'You marked '+found+' of '+sampleCount+'. ')+(sampleCount>=9?'This colony is above the game’s mite limit. Start care and check again in three turns.':'Below the game’s 3% limit. Check again as the colony grows.')+'</p>'+(sampleCount>=9?btn('treat','Start 3-turn mite care','gold'):'')+btn('close','Done'))
}
function harvest(){
 panel('Honey harvest','<div class="row"><img src="icon3.webp" class="tiny" alt=""><div class="grow"><h3>'+kg(G.harvest)+' collected</h3><small>Season goal · 6 kg</small></div>'+btn('orders','Orders')+'</div><p>Extract brood-free frames with 2 kg in the super or 2.5 kg in a deep. Leave at least 5 kg in each hive, and aim for 10 kg by winter.</p>'+G.hives.map((h,i)=>{
 let f=edges.find(i=>canPick(h,h.frames[i]))??-1
 return '<div class="row"><div><b>Hive '+(i+1)+' · '+kg(total(h,'h'))+'</b><br><small>'+(f<0?'No frames ready':boxName(h,Math.floor(f/10))+' · Frame '+(f%10+1)+' · '+kg(h.frames[f].h))+'</small></div>'+btn('view'+i,'View frame','soft',f<0)+'</div>'}).join(''))
}
function extract(){
 const h=G.hives[active],f=h.frames[pos]
 if(!canPick(h,f))return
 panel('Extract this frame?','<p>Collect '+kg(f.h)+' of honey from frame '+(pos%10+1)+'. Hive '+(active+1)+' will have '+kg(total(h,'h')-f.h)+' left. The winter goal is 10 kg per colony.</p>'+btn('take','Extract honey','gold')+btn('close','Cancel'))
}
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePop()}})
document.addEventListener('keydown',e=>{
 if(dialog.open||active<0)return
 if(e.key==='Escape')work.escape()
 if(!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
  if(e.key.toLowerCase()==='m')work.action('space')
  if(/^[0-9]$/.test(e.key))work.action('pull'+((Number(e.key)+9)%10))
 }
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')work.arrow(e.key==='ArrowRight'?1:-1)
})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return
 let a=el.dataset.act,n=Number(a.slice(-1));chime(a==='mite'?850:480)
 if(a.startsWith('winter-'))return winterAction(a)
 if(G.winter&&!/^(spring|close|finale|heir:.+|confirmyear:.+)$/.test(a))return
 if(keeperRuns.action(a))return
 if(fieldKit.action(a))return
 if(grove.action(a))return
 if(journeyAction(a))return
 if(walkMode.action(a))return
 if(fieldAction(a))return
 if(a.startsWith('inspect'))return inspect(n)
 if(a.startsWith('view')){const h=G.hives[n];return inspect(n,edges.find(i=>canPick(h,h.frames[i])))}
 if(a.startsWith('wk'))return work.action(a.slice(2))
 if(a.startsWith('journal'))return journal(n||0)
 if(a.startsWith('tools'))return toolsFor(active>=0?active:isNaN(n)?toolHive:n)
 if(a.startsWith('place')){G.scene=n;closePop();save();yard();flash();return}
 switch(a){
 case 'photo':postcard();break
 case 'album':album();break
 case 'score':G.music=!G.music;if(G.music&&muted)toggleSound();save();settings();break
 case 'light0':case 'light1':case 'light2':G.light=['day','sunset','dusk'][n];save();closePop();yard();flash();break
 case 'home':goHome();break
 case 'help':help();break
 case 'close':closePop();break
 case 'scene':landscape();break
 case 'day':advance();break
 case 'spring':chooseLine();break
 case 'almanac':almanac();break
 case 'finale':result();break
 case 'forecast':forecast();break
 case 'apiary':overview();break
 case 'harvest':harvest();break
 case 'settings':settings();break
 case 'reset':panel('Start over?','<p>This replaces your current colonies, journal and past season records with a new game.</p>'+btn('new','Start new game','gold')+btn('close','Keep playing'));break
 case 'new':G=activateYear({...startGame(),scene:G.scene,still:G.still,music:G.music,light:G.light});yardPage=0;toolHive=G.hives.find(h=>h.call).id;$('news').replaceChildren();save();goHome();grove.enter();break
 case 'motion':G.still=!G.still;save();settings();break
 case 'audio':toggleSound();break
 case 'walkExit':walkMode.exit();break
 case 'walkHome':walkMode.reset();break
 case 'walkHelp':walkMode.help();break
 case 'sample':sample();break
 case 'mite':el.classList.add('marked');el.disabled=true;found++;$('count').textContent=found+' marked';if(found===sampleCount)reveal();break
 case 'reveal':reveal();break
 case 'queen':case 'feed':case 'treat':care(a);break
 case 'pick':extract();break
 case 'take':extractor();break
 }
})


if(G.winter)renderWinter()
else{yard();if(firstVisit)newYearMenu(true);else{save();grove.enter()}}
requestAnimationFrame(animate)
addEventListener('load',()=>{if(window.requestIdleCallback)requestIdleCallback(walkMode.warm,{timeout:3000});else setTimeout(walkMode.warm,1200)})
