import {groundTexture} from './grove-art.mjs'
self.onmessage=({data})=>{
 try{
  const bitmap=groundTexture(data).transferToImageBitmap()
  self.postMessage(bitmap,[bitmap])
 }catch{self.postMessage(null)}
 finally{data.close()}
}
