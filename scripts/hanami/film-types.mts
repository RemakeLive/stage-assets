// Narrow surface of the optional MP4 writer used in the two offline proof scripts.
export interface EncodedSample {
  data:string;type:EncodedVideoChunkType;time:number;duration:number;description:string|null
}
interface Target {buffer:ArrayBuffer}
export interface MP4Writer {
  ArrayBufferTarget:new()=>Target
  Muxer:new(options:{
    target:Target;video:{codec:'avc';width:number;height:number;frameRate:number};fastStart:'in-memory'
  })=>{
    addVideoChunkRaw(data:Uint8Array,type:EncodedVideoChunkType,timestamp:number,duration:number,metadata?:EncodedVideoChunkMetadata):void
    finalize():void
  }
}
