const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const src=fs.readFileSync(path.join(__dirname,'../dist/field-session.js'),'utf8')
let hidden=false
const listeners={},doc={get hidden(){return hidden},addEventListener:(k,f)=>listeners[k]=f}
const session=new Function('document','performance',src+';return fieldSession')(doc,{})
const start={name:'Canvas',w:640,h:440,quality:1}
session.start(start)
let t=0
const frame=()=>session.frame(t,844,390)
frame()
for(let i=0;i<108000;i++){t+=1000/60;frame()}
for(let i=0;i<50;i++){
 session.open();session.open()
 t+=6000
 session.close();session.close()
 frame()
}
hidden=true;listeners.visibilitychange()
t+=30000
hidden=false;listeners.visibilitychange()
session.frame(t,390,844);t+=132;session.frame(t,390,844)
const r=session.read()
assert.equal(r.inspections,50)
assert.equal(r.backgrounds,1)
assert.equal(r.rotations,1)
assert.equal(r.frames,108001)
assert.equal(r.stalls,1)
assert.equal(r.fps,60)
assert.equal(r.p95,16.7)
assert.equal(r.seconds,1800)
assert.equal(r.memory,null)
session.stop()
assert.equal(session.running,false)
t+=1000;frame()
assert.deepEqual(session.read(),r)
session.start(start)
assert.equal(session.read().frames,0)
assert.equal(session.read().inspections,0)
assert.equal(session.read().fps,null)
console.log('Thirty synthetic minutes, 50 inspection cycles, rotation, pause and reset passed.')
