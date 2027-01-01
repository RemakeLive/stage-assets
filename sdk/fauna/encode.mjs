// SPDX-License-Identifier: MIT
import {zlibSync} from 'three/addons/libs/fflate.module.js'

const utf8=new TextEncoder()
function join(parts) {
  const out=new Uint8Array(parts.reduce((sum,p)=>sum+p.length,0))
  let i=0
  for(const p of parts) {out.set(p,i); i+=p.length}
  return out
}
function uint(value,little=false) {
  const bytes=new Uint8Array(4)
  new DataView(bytes.buffer).setUint32(0,value,little)
  return bytes
}
function chunk(type,data) {
  const buf=join([utf8.encode(type),data])
  let crc=-1
  for (const byte of buf) {
    crc^=byte
    for(let k=0;k<8;k++) crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  return join([uint(data.length),buf,uint(~crc)])
}
export function png(size,rgb) {
  const stride=size*3
  const raw=new Uint8Array((stride+1)*size)
  for(let y=0;y<size;y++) raw.set(rgb.subarray(y*stride,(y+1)*stride),y*(stride+1)+1)
  return join([new Uint8Array([137,80,78,71,13,10,26,10]),
    chunk('IHDR',join([uint(size),uint(size),new Uint8Array([8,2,0,0,0])])),
    chunk('IDAT',zlibSync(raw,{level:6})),chunk('IEND',new Uint8Array())])
}

// Small deterministic writer for static indexed meshes, shared by browser and
// Node. UV (0,0) is the PNG's top left. No canvas recompression or data URL.
export function writeGLB(model,atlas,texture,recipe,material) {
  const filter=atlas.voxel?9728:9729
  const doc={
    asset:{version:'2.0',generator:'Stage Pets 1',copyright:'CC0-1.0'},
    scene:0,scenes:[{nodes:[0]}],nodes:[],meshes:[],accessors:[],bufferViews:[],
    materials:[{name:material,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.92}}],
    samplers:[{magFilter:filter,minFilter:filter,wrapS:33071,wrapT:33071}],
    textures:[{sampler:0,source:0}],extras:{recipe,version:1}
  }
  const blocks=[]
  let bytes=0, triangles=0
  function view(data,target) {
    const id=doc.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:data.byteLength,target})-1
    const padding=new Uint8Array((4-data.byteLength%4)%4)
    blocks.push(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),padding)
    bytes+=data.byteLength+padding.length
    return id
  }
  function attribute(data,type,bounds) {
    const indices=type==='SCALAR'
    const bufferView=view(data,indices?34963:34962)
    const row={bufferView,type,componentType:indices?5123:5126,count:data.length/(indices?1:type==='VEC2'?2:3)}
    if(bounds) Object.assign(row,{min:bounds.min.toArray(),max:bounds.max.toArray()})
    return doc.accessors.push(row)-1
  }
  const uvs=new Map(atlas.charts.map(c=>[c.mesh,c.uv]))
  function node(o) {
    const item={name:o.name}
    const id=doc.nodes.push(item)-1
    if(o.isMesh) {
      item.translation=o.position.toArray()
      const g=o.geometry
      g.computeBoundingBox()
      if(!(g.index.array instanceof Uint16Array)) throw Error('Part exceeds 16-bit index budget')
      const attributes={
        POSITION:attribute(g.attributes.position.array,'VEC3',g.boundingBox),
        NORMAL:attribute(g.attributes.normal.array,'VEC3'),
        TEXCOORD_0:attribute(uvs.get(o),'VEC2')
      }
      const indices=attribute(g.index.array,'SCALAR')
      triangles+=g.index.count/3
      item.mesh=doc.meshes.push({name:o.name,primitives:[{attributes,indices,material:0}]})-1
    }
    if(o.children.length) item.children=o.children.map(node)
    return id
  }
  node(model)
  doc.images=[{name:material,mimeType:'image/png',bufferView:view(texture)}]
  doc.buffers=[{byteLength:bytes}]
  const json=utf8.encode(JSON.stringify(doc))
  const padding=new Uint8Array((4-json.length%4)%4).fill(32)
  const len=json.length+padding.length
  const glb=join([utf8.encode('glTF'),uint(2,true),uint(28+len+bytes,true),
    uint(len,true),utf8.encode('JSON'),json,padding,uint(bytes,true),uint(0x004e4942,true),...blocks])
  return {glb,triangles,draws:doc.meshes.length}
}
