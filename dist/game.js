const $=id=>document.getElementById(id),storeKey='honeyvale.s1',scenes=['alpine','coast','orchard'],names=['Alpine Meadow','Sunset Coast','Apple Orchard']
let G=startGame(),active=-1,pos=4,side=0,move=false,zoom=false,toolHive=1,muted=true,sound,toastTimer
try{G=JSON.parse(localStorage.getItem(storeKey))||G}catch{}
const shapes={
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
function save(){try{localStorage.setItem(storeKey,JSON.stringify(G))}catch{say('Storage unavailable. Keep this tab open to play.')}}
function say(message){let t=$('toast');t.textContent=message;t.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className='',2950)}
function chime(f=525,d=.17){
 if(muted||!sound)return
 let s=sound.createOscillator(),v=sound.createGain(),t=sound.currentTime
 s.frequency.value=f;v.gain.setValueAtTime(.04,t);v.gain.exponentialRampToValueAtTime(.0001,t+d)
 s.connect(v).connect(sound.destination);s.start();s.stop(t+d)
}
function controls(){
 $('controls').innerHTML=round('help','help','How to play')+round('audio',muted?'mute':'sound',muted?'Enable sound':'Mute sound')+round('settings','settings','Settings')
}
function yard(){
 let w=weather(G.day)
 $('land').style.backgroundImage='url('+scenes[G.scene]+'.webp)'
 $('land').className=w.icon==='rain'?'wet':G.day>28?'fall':''
 $('place').innerHTML=icon('pin')+names[G.scene]+icon('down')
 $('sky').innerHTML=icon(w.icon)+'Day '+G.day+'<span class="dot"></span>'+w.season+'<span class="divider"></span>'+w.temp+'°C'
 $('sky').title='Weather and forecast'
 controls()
 $('hives').innerHTML=G.hives.map((h,i)=>'<button class="hive" style="--offset:'+(i-1)+'" data-act="inspect'+i+'" aria-label="Inspect Hive '+(i+1)+', '+(issue(h)||'Healthy')+'"><img alt="" draggable="false" width="620" src="hive'+i+'.webp"><span class="tag">'+(issue(h)?'<span class="signal warn">!</span>':'<span class="signal"></span>')+'Hive '+(i+1)+'</span></button>').join('')
 $('dock').innerHTML=['Apiary','Journal','Tools','Harvest'].map((n,i)=>btn(n.toLowerCase(),'<img src="icon'+i+'.webp" alt="">'+n,'item'+(!i?' active':''))).join('')+'<span class="divider"></span>'+btn('day',icon('next')+(G.day<42?'Next Day':'Results'),'gold').replace('<button','<button id="advance"')
 document.querySelectorAll('.hive img').forEach(img=>img.onload=resize)
 resize()
}
const dialog=$('pop')
function closePop(){dialog.close();dialog.innerHTML=''}
function panel(title,html,wide=false){
 dialog.className=wide?'wide':''
 dialog.innerHTML='<div class="bar"><h2 id="modalTitle">'+title+'</h2>'+round('close','close','Close')+'</div><div class="body">'+html+'</div>'
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function goHome(){active=-1;closePop();$('inspect').hidden=true;$('inspect').innerHTML='';$('yard').inert=false;yard()}
function flash(){if(!G.still)$('yard').animate([{opacity:.48},{opacity:1}],{duration:650})}
function advance(){
 if(G.day===42)return result()
 let before=sum(G.hives.map(h=>total(h,'h')))
 nextDay();save();yard();flash();chime(784,.55)
 let diff=sum(G.hives.map(h=>total(h,'h')))-before
 say('Day '+G.day+'  ·  '+(diff>=0?'+':'')+diff.toFixed(1)+' kg honey  ·  '+weather(G.day).desc)
 if(G.day===16)panel('A quiet brood nest','<p>Hive 3 has lost its queen. Its existing brood will keep emerging, but the supply of new workers will run out. Introduce a queen to restart laying.</p>'+btn('inspect2','Inspect Hive 3','gold'))
 if(G.day===42)result()
}

yard();requestAnimationFrame(animate)

const fmt=v=>v.toLocaleString('en-CA'),kg=v=>v.toFixed(1)+' kg'
function inspect(i,j){
 active=toolHive=i;const h=G.hives[i]
 pos=j??Math.max(0,h.frames.findIndex(f=>f.id===4));side=0;move=zoom=false
 if(h.visited!==G.day){note('Inspected Hive '+(i+1)+' · '+fmt(h.bees)+' bees, '+kg(total(h,'h'))+' honey.');h.visited=G.day}
 closePop();$('yard').inert=true;$('inspect').hidden=false;$('inspect').scrollTop=0
 showFrame();save()
}
function metrics(h){
 return stats(h).map((v,i)=>{
 const old=(h.history[G.day-2]||[])[i],delta=v-old
 const change=G.day>1?'<small class="'+(delta<0?'down':'up')+'">'+(delta>0?'+':'')+(i<2?fmt(delta):delta.toFixed(2))+'</small>':''
 return '<div class="metric"><span>'+['Adult bees','Brood cells','Honey','Pollen','Nectar'][i]+'</span>'+change+'<b>'+(i<2?fmt(v):kg(v))+'</b></div>'
 }).join('')
}
function showFrame(anim='lift'){
 const h=G.hives[active],f=h.frames[pos],q=h.queen===f.id&&!side,full=canPick(h,f)
 let bar=h.frames.map((a,j)=>btn('frame'+j,(j+1)+'<i style="--fill:'+Math.round((1-free(a))*100)+'%;--c:'+(brood(a)?'#ad4f20':'#ffc347')+'"></i>','slot '+(j===pos?'chosen':''),false,'Frame '+(j+1)+(brood(a)?', brood':', stores'))).join('')
 let e=sum(f.b.slice(0,3)),l=sum(f.b.slice(3,9))
 let report=issue(h)||'Healthy colony'
 const desc=[['Eggs',fmt(e)],['Larvae',fmt(l)],['Capped brood',fmt(brood(f)-e-l)],['Honey',kg(f.h)],['Pollen',kg(f.p)],['Nectar',kg(f.n)]]
 $('inspect').innerHTML=`<div class="station">
 <div class="bar insphead"><div><h1>Hive ${active+1}</h1><span>Day ${G.day} · ${weather(G.day).season}</span></div>
 <div class="actions">${btn('help',icon('help'),'soft',false,'How to play')}${btn('home','Close hive '+icon('close'))}</div></div>
 <div class="bench">
 <div class="work">
 <div class="bar framebar"><h3>Frame ${pos+1} <small>Side ${side?'B':'A'}</small></h3>
 <div class="actions">${btn('zoom',icon('zoom'),'soft '+(zoom?'on':''),false,'Magnifier')}${btn('flip',icon('flip')+' Flip')}${btn('move',move?'Cancel':'Swap')}</div></div>
 <div class="wood ${G.still?'':anim}"><canvas width="1460" height="680" id="wax"></canvas><canvas width="1460" height="680" id="bees" aria-label="Comb with bees. Move over the cells to magnify."></canvas></div>
 <div class="legend">${desc.map(([label,v],j)=>'<div><i class="cell c'+j+'"></i>'+label+'<b>'+v+'</b></div>').join('')}</div>
 <div class="rack ${move?'moving':''}">${bar}</div>
 <div class="hint">${move?'Choose a second frame to swap. Brood at the edges loses warmth.':'Select a frame to lift it. Move across the comb to magnify.'}</div>
 </div>
 <aside class="glass">
 <div class="bar"><h3>Colony</h3><b class="${issue(h)?'amber':'up'}">${report}</b></div>
 <div>${metrics(h)}</div>
 <div class="status"><p><b>Queen</b> · ${h.queen===null?'Missing':q?'On this side, marked white':'Elsewhere in the hive'}</p>
 <p><b>Varroa</b> · ${miteLabel(h)}</p>${h.feed?'<p>Feed left · '+kg(h.feed)+'</p>':''}</div>
 <div class="group">${btn('sample','Varroa check','gold',!!h.treat||!h.bees)}${btn('tools','Hive tools')}${btn('pick','Harvest '+kg(f.h),'soft',!full)}</div>
 <small>${full?'Ready to extract. Watch your winter stores.':h.treat?'Extraction pauses during mite care.':'Harvest brood-free frames with 2.5 kg of honey or more. Leave 5 kg in the hive.'}</small>
 </aside></div></div>`
 drawComb(f,h)
}
function chooseFrame(j){
 const h=G.hives[active],frames=h.frames
 if(move&&j!==pos){
  const old=pos;[frames[pos],frames[j]]=[frames[j],frames[pos]]
  note('Hive '+(active+1)+' · Swapped frames '+(old+1)+' and '+(j+1)+'.');save();say('Frames '+(old+1)+' and '+(j+1)+' swapped')
 }else side=0
 pos=j;move=zoom=false;showFrame()
}
function miteLabel(h){return h.treat?h.treat+(' day'+(h.treat===1?'':'s')+' of care left'):h.recheck?'Recheck after care':h.check?(h.count/3).toFixed(1)+'% on day '+h.check:'Not checked'}
function landscape(){
 panel('Choose a landscape','<div class="scenes">'+names.map((n,i)=>btn('place'+i,'<img alt="" src="'+scenes[i]+'.webp"><span>'+n+(i===G.scene?' '+icon('check'):'')+'</span>','scene '+(i===G.scene?'selected':''))).join('')+'</div><p>Change your view at any time. Your hives stay with you.</p>',true)
}
function forecast(){
 let list=''
 for(let d=G.day;d<=Math.min(42,G.day+4);d++){
 const w=weather(d)
 list+='<div class="row"><b>'+(d===G.day?'Today':'Day '+d)+'</b><span>'+icon(w.icon)+' '+w.desc+'</span><b>'+w.temp+'°C</b></div>'
 }
 panel('Weather forecast',list+'<p>Rain keeps most foragers home. Sunny summer days bring the strongest nectar flow.</p>')
}
function settings(){
 panel('Settings',btn('scene','Landscape · '+names[G.scene])+btn('audio','Sound · '+(muted?'Off':'On'))+btn('motion','Animation · '+(G.still?'Off':'On'))+btn('help','How to play')+'<p>Progress saves automatically in this browser.</p>'+btn('reset','Start over','reset'))
}
function help(){
 panel('Life in Honeyvale',`<p><b>Your goal</b> is to get all three colonies ready for winter by day 42 and harvest at least 6 kg of honey in total. Open <b>Apiary</b> to check your progress.</p>
 <h3>Inspect a hive</h3><p>Tap a hive to open it. A yellow mark means it needs attention. Lift the numbered frames and look for eggs, curled larvae, tan capped brood and pale honey caps. Find the queen by her white dot.</p>
 <p>Each box stack is represented by ten playable frames. Swap frames to make room in the centre. Brood in the two outer positions on either end has a lower survival rate.</p>
 <h3>Care for the colony</h3><p>Start with a Varroa check on Hive 2. Count mites on the tray. High counts unlock mite care in Tools. Add feed if stores run low or replace a missing queen.</p>
 <h3>Follow the season</h3><p>Use Next Day to advance time. Nectar ripens into honey and workers emerge after 21 game days. The Journal tracks changes each day. Spring, summer and autumn each last 14 days.</p>
 <small>Honeyvale uses simplified game rules. Real colonies need local beekeeping guidance.</small>`+btn('close','Got it','gold'))
}
function overview(){
 panel('My apiary','<p>Day '+G.day+' of 42 · '+weather(G.day).season+'</p>'+G.hives.map((h,i)=>'<div class="row"><img class="tiny" alt="" src="hive'+i+'.webp"><div class="grow"><h3>Hive '+(i+1)+'</h3><b class="'+(issue(h)?'amber':'up')+'">'+(issue(h)||'Healthy')+'</b><br><small>'+fmt(h.bees)+' bees · '+kg(total(h,'h'))+'</small></div>'+btn('inspect'+i,'Inspect')+'</div>').join('')+'<h3>Winter goals</h3><p>Keep a queen, 12,000 adults, 10 kg of honey and a mite level below 3% in each hive by day 42.</p><div class="row"><b>'+G.hives.filter(ready).length+' / 3 ready</b><b>'+G.harvest.toFixed(1)+' / 6 kg harvested</b></div>')
}
function result(){
 const n=G.hives.filter(ready).length
 panel(n===3&&G.harvest>=6?'A golden season':'Season report','<h3>'+n+' of 3 colonies ready for winter</h3><p>Honey harvested · '+kg(G.harvest)+' of 6 kg</p>'+G.hives.map((h,i)=>'<div class="row"><b>Hive '+(i+1)+'</b><span>'+(ready(h)?'Ready':[(h.bees<12000?'Too few adults':''),(h.queen===null?'No queen':''),(h.mite>=3?'High mites':''),(total(h,'h')<10?'Low stores':'')].filter(Boolean).join(' · '))+'</span></div>').join('')+'<p>Review the hives or begin another season.</p>'+btn('close','Review apiary')+btn('reset','New season','gold'))
}
function journal(i=0){
 let h=G.hives[i]
 const history=h.history.map((a,d)=>'<tr><td>'+(d+1)+'</td>'+a.map((v,k)=>'<td>'+(k<2?fmt(v):v.toFixed(2))+'</td>').join('')+'</tr>').reverse().join('')
 panel('Field journal','<div class="tabs">'+G.hives.map((x,j)=>btn('journal'+j,'Hive '+(j+1),j===i?'gold':'soft')).join('')+'</div><div class="table"><table><thead><tr><th>Day</th><th>Bees</th><th>Brood</th><th>Honey</th><th>Pollen</th><th>Nectar</th></tr></thead><tbody>'+history+'</tbody></table></div><small>Daily colony totals. Stores shown in kilograms.</small><h3>Apiary notes</h3><div class="log">'+G.log.map(([d,m])=>'<p><b>Day '+d+'</b> '+m+'</p>').join('')+'</div>',true)
}


function toolsFor(i){
 toolHive=i;const h=G.hives[i]
 const tabs=active<0?'<div class="tabs">'+G.hives.map((x,j)=>btn('tools'+j,'Hive '+(j+1),j===i?'gold':'soft')).join('')+'</div>':''
 let eligible=!h.recheck&&h.check&&h.count>=9&&!h.treat
 panel('Hive '+(i+1)+' tools',tabs+'<h3 class="amber">'+(issue(h)||'Healthy colony')+'</h3><div class="row"><div><b>Varroa check</b><br><small>'+miteLabel(h)+'</small></div>'+btn('sample','Check','soft',!!h.treat||!h.bees)+'</div><div class="row"><div><b>Mite care</b><br><small>'+(eligible?'Reduces mites over 3 days. Harvest pauses.':'Requires a sample of 3% or higher.')+'</small></div>'+btn('treat','Start care','soft',!eligible||!h.bees)+'</div><div class="row"><div><b>Supplemental feed</b><br><small>'+kg(h.feed)+' in feeder. Bees use feed before honey.</small></div>'+btn('feed','Add 2 kg','soft',h.feed>2||!h.bees)+'</div><div class="row"><div><b>New queen</b><br><small>'+(h.queen===null?'Restart egg laying.':'The queen is present.')+'</small></div>'+btn('queen','Introduce','soft',h.queen!==null||!h.bees)+'</div>')
}
function care(a){
 let h=G.hives[toolHive],msg
 if(a==='treat'){h.treat=3;msg='Started three days of mite care.'}
 if(a==='feed'){h.feed+=2;msg='Added 2 kg of feed.'}
 if(a==='queen'){h.queen=h.frames[4].id;msg='Introduced a new queen.'}
 note('Hive '+(toolHive+1)+' · '+msg);save();closePop()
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
 h.check=G.day;h.recheck=false;h.count=sampleCount;save();if(active>=0)showFrame('');else yard()
 panel('Varroa result','<p>Hive '+(toolHive+1)+' · Day '+G.day+'</p><h2 class="amber">'+v+'% · '+sampleCount+' mites / 300 bees</h2><p>'+(found===sampleCount?'You found every mite. ':'You marked '+found+' of '+sampleCount+'. ')+(sampleCount>=9?'This colony is above the game’s mite limit. Start care and check again in three days.':'Below the game’s 3% limit. Check again as the colony grows.')+'</p>'+(sampleCount>=9?btn('treat','Start 3-day mite care','gold'):'')+btn('close','Done'))
}
function harvest(){
 panel('Honey harvest','<div class="row"><img src="icon3.webp" class="tiny" alt=""><div class="grow"><h3>'+kg(G.harvest)+' collected</h3><small>Season goal · 6 kg</small></div></div><p>Extract brood-free frames with at least 2.5 kg of honey. Leave at least 5 kg in each hive, and aim for 10 kg by winter.</p>'+G.hives.map((h,i)=>{
 let f=h.frames.findIndex(a=>canPick(h,a))
 return '<div class="row"><div><b>Hive '+(i+1)+' · '+kg(total(h,'h'))+'</b><br><small>'+(f<0?'No frames ready':'Frame '+(f+1)+' · '+kg(h.frames[f].h))+'</small></div>'+btn('view'+i,'View frame','soft',f<0)+'</div>'}).join(''))
}
function extract(){
 const h=G.hives[active],f=h.frames[pos]
 if(!canPick(h,f))return
 panel('Extract this frame?','<p>Collect '+kg(f.h)+' of honey from frame '+(pos+1)+'. Hive '+(active+1)+' will have '+kg(total(h,'h')-f.h)+' left. The winter goal is 10 kg per colony.</p>'+btn('take','Extract honey','gold')+btn('close','Cancel'))
}
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePop()}})
document.addEventListener('keydown',e=>{
 if(dialog.open||active<0)return
 if(e.key==='Escape')goHome()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')chooseFrame((pos+(e.key==='ArrowRight'?1:9))%10)
})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return
 let a=el.dataset.act,n=Number(a.slice(-1));chime(a==='mite'?850:480)
 if(a.startsWith('inspect'))return inspect(n)
 if(a.startsWith('view')){const h=G.hives[n];return inspect(n,h.frames.findIndex(f=>canPick(h,f)))}
 if(a.startsWith('frame'))return chooseFrame(n)
 if(a.startsWith('journal'))return journal(n||0)
 if(a.startsWith('tools'))return toolsFor(active>=0?active:isNaN(n)?toolHive:n)
 if(a.startsWith('place')){G.scene=n;closePop();save();yard();flash();return}
 switch(a){
 case 'home':goHome();break
 case 'help':help();break
 case 'close':closePop();break
 case 'scene':landscape();break
 case 'day':advance();break
 case 'forecast':forecast();break
 case 'apiary':overview();break
 case 'harvest':harvest();break
 case 'settings':settings();break
 case 'reset':panel('Start over?','<p>This replaces your current colonies and journal with a new game.</p>'+btn('new','Start new game','gold')+btn('close','Keep playing'));break
 case 'new':G={...startGame(),scene:G.scene,still:G.still};toolHive=1;save();goHome();flash();break
 case 'motion':G.still=!G.still;save();settings();break
 case 'audio':sound??=new (window.AudioContext||window.webkitAudioContext)();muted=!muted;if(!muted){sound.resume();ambience();chime(725,.4)}else sound.suspend();controls();if(dialog.open)settings();break
 case 'flip':side=1-side;move=false;showFrame('turn');break
 case 'zoom':zoom=!zoom;el.classList.toggle('on',zoom);lens=null;break
 case 'move':move=!move;showFrame('');break
 case 'sample':sample();break
 case 'mite':el.classList.add('marked');el.disabled=true;found++;$('count').textContent=found+' marked';if(found===sampleCount)reveal();break
 case 'reveal':reveal();break
 case 'queen':case 'feed':case 'treat':care(a);break
 case 'pick':extract();break
 case 'take':{let h=G.hives[active],f=h.frames[pos],amt=f.h;pick(h,f);save();closePop();showFrame();say(kg(amt)+' harvested');break}
 }
})

