export const repeatMeters: Readonly<Record<string,number>> = {
  washi:.61, sumi:1.37,
  canopy:14.3, gneiss:1.8, onyx:1.84, fired:.82, oak:1.5, walnut:1.25, concrete:2, stone:1.6, terrazzo:.72,
  grass:1.4, asphalt:1.8, water:2.9, rubber:.34, leather:.23, linen:.28,
}

// Share the GLB assembly path between Node and a browser worker. The worker
// carries the same precomputed procedural PNGs, so it needs no PNG encoder.
export function embed(glb:Uint8Array,tile:(surface:string,isRoughness:boolean)=>Uint8Array) {
  const view=new DataView(glb.buffer,glb.byteOffset,glb.byteLength)
  const len=view.getUint32(12,true)
  const json:SurfaceDocument=JSON.parse(new TextDecoder().decode(glb.subarray(20,20+len)))
  const parts=[glb.subarray(28+len)], maps=new Map<string,{index:number}>()
  let offset=parts[0].length
  function texture(surface:string,isRoughness:boolean) {
    const name=surface+(isRoughness?'-roughness':'-grain')
    const previous=maps.get(name)
    if(previous)return previous
    const png=tile(surface,isRoughness), pad=new Uint8Array((4-png.length%4)%4)
    const bufferView=json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:png.length})-1
    parts.push(png,pad)
    offset+=png.length+pad.length
    const source=(json.images??=[]).push({name,mimeType:'image/png',bufferView})-1
    json.samplers??=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}]
    const index=(json.textures??=[]).push({source,sampler:0})-1
    maps.set(name,{index})
    return {index}
  }
  for(const material of json.materials) {
    const surface=material.extras?.surface
    if(!surface) continue
    const pbr=material.pbrMetallicRoughness
    pbr.baseColorTexture=texture(surface,false)
    pbr.metallicRoughnessTexture=texture(surface,true)
  }
  json.buffers[0].byteLength=offset
  const str=new TextEncoder().encode(JSON.stringify(json))
  const length=str.length+(4-str.length%4)%4
  const bytes=new Uint8Array(28+length+offset)
  bytes.set(glb.subarray(0,20))
  bytes.set(str,20)
  bytes.fill(32,20+str.length,20+length)
  const head=new DataView(bytes.buffer)
  head.setUint32(8,bytes.length,true)
  head.setUint32(12,length,true)
  head.setUint32(20+length,offset,true)
  head.setUint32(24+length,0x004e4942,true)
  let cursor=28+length
  for(const part of parts){bytes.set(part,cursor);cursor+=part.length}
  return bytes
}

interface SurfaceDocument {
  buffers: {byteLength:number}[]
  bufferViews: {buffer:number;byteOffset:number;byteLength:number}[]
  images?: {name:string;mimeType:string;bufferView:number}[]
  samplers?: {magFilter:number;minFilter:number;wrapS:number;wrapT:number}[]
  textures?: {source:number;sampler:number}[]
  materials: {extras?:{surface?:string};pbrMetallicRoughness:{baseColorTexture?:{index:number};metallicRoughnessTexture?:{index:number}}}[]
}
