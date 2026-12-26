importScripts('./meadow.js')
self.onmessage=({data})=>{
 try{
  const pixels=growMeadow(data)
  self.postMessage(pixels,[pixels.buffer])
 }catch{self.postMessage(null)}
 finally{data.close()}
}
