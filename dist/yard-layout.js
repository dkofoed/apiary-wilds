// Shared by the classic trail scripts and the lazy-loaded 3D yard.
globalThis.cedarLayout??=Object.freeze({
 stands(count){
  return Array.from({length:count},(_,i)=>{
   const col=i%3-(Math.min(3,count-3*Math.floor(i/3))-1)/2
   return {x:col*1.66+(i>=3&&count!==5?.83:0),z:.22*Math.abs(col)-Math.floor(i/3)*2.24,a:-col*.19}
  })
 },
 path:z=>1.18*Math.sin(.42*z)-.26,
 // Two thresholds keep a single step from immediately switching back.
 gate(x,z){return Math.abs(x-this.path(z))<1.35},
 leaving(x,z,prev){return prev<9&&z>=9&&this.gate(x,z)},
 arriving(x,z,prev){return prev>8&&z<=8&&this.gate(x,z)}
})
