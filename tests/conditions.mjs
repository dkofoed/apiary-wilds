import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seasonLight,seasonArt,sun} from '../dist/grove-art.mjs'

const spring={season:'Spring',icon:'sun'},autumn={season:'Autumn',icon:'cloud'}
const before=JSON.stringify(sun)
const low=seasonLight(sun[1],autumn)
assert(low.alt<seasonLight(sun[1],spring).alt)
assert(low.shade<sun[1].shade)
assert.equal(JSON.stringify(sun),before)
const paints=[]
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},fillRect(){paints.push(this.fillStyle)}})})}
const image={width:60,height:100}
const base={fir:image,tuft:image,shrub:image,rush:image,small:{tuft:image,shrub:image,rush:image}}
const fall=seasonArt(base,autumn)
assert.equal(base.fir,fall.fir)
assert.notEqual(base.tuft,fall.tuft)
assert.notEqual(base.small.shrub,fall.small.shrub)
assert(paints.length>=6)
const src=['colony','sound','ecology'].map(k=>readFileSync(new URL('../dist/'+k+'.js',import.meta.url),'utf8')).join('\n')
new Function('assert','matchMedia',src+`
let G=startGame(831)
const h=G.hives[0]
h.alarm=0;h.queen=4;h.caged=false;h.workers[3]=85
h.bees=28000
const spring=entranceSound(h)
assert.equal(spring.cue,'Full hum')
h.bees=9000
assert.equal(entranceSound(h).cue,'Faint hum')
h.bees=28000
h.alarm=7
const alarm=entranceSound(h)
assert(alarm.pitch>spring.pitch&&alarm.brightness>spring.brightness)
assert.notEqual(alarm.cue,spring.cue)
h.alarm=0
G.forecast[0]={...G.forecast[0],season:'Autumn',icon:'rain',temp:10}
const rain=entranceSound(h)
assert(rain.pitch<spring.pitch)
assert(rain.brightness<spring.brightness)
assert(ecology.restChance(G.forecast[0])>ecology.restChance({season:'Summer',icon:'sun',temp:22}))
h.bees=0
assert.equal(entranceSound(h).cue,'Silent')
assert.equal(traffic(h),0)
`)(assert,()=>({matches:false}))
console.log('Seasonal light and vegetation, weather response, defensive buzz and silent deadout passed.')
