// Original periodic finishes. Different tints share the same pair of maps.
import {deflateSync} from 'node:zlib'
import {chunk} from '../pixel-glb.mjs'
export const repeatMeters = {
  washi:.61, sumi:1.37,
  canopy:14.3, gneiss:1.8, onyx:1.84, fired:.82, oak:1.5, walnut:1.25, concrete:2, stone:1.6, terrazzo:.72,
  grass:1.4, asphalt:1.8, water:2.9, rubber:.34, leather:.23, linen:.28,
}
const width=128
const fract=n=>n-Math.floor(n)
function hash(x,y) {
  let n=Math.imul(x+29,321739)^Math.imul(y+83,8675309)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}
function noise(x,y,w,h=w) {
  const i=Math.floor(fract(x)*w), j=Math.floor(fract(y)*h)
  const u=fract(x*w),v=fract(y*h),a=u*u*(3-2*u),b=v*v*(3-2*v)
  const row=k=>hash(i,k)*(1-a)+hash((i+1)%w,k)*a
  return (1-b)*row(j)+b*row((j+1)%h)
}
const shades={
  washi(u,v,r){
    const pulp=noise(u,v,9,7)+.4*noise(u,v,19,23)
    const strand=noise(u,v+.026*noise(u,v,5),6,82)
    return .79+.125*pulp+.065*r+.058*strand-(strand<.21?.09:0)
  },
  sumi(u,v,r){
    const ridge=noise(u+.023*noise(u,v,5),v,45,3)
    const cracks=noise(u+.021*noise(u,v,8),v,76,6)
    return .49+.48*ridge+.12*r-.21*Math.max(0,1-18*Math.abs(cracks-.5))
  },
  canopy(u,v,r){
    const crown=noise(u,v,6,7)+.56*noise(u,v,12)+.38*noise(u,v,24)
    return .44+.42*crown+.12*r-.08*Math.cos(24*crown)
  },
  gneiss(u,v,r){
    const flow=v+.09*noise(u,v,4,6)+.019*noise(u,v,17,23)
    const stratum=Math.abs(Math.sin(Math.PI*(flow*12+noise(u,v,6,8))))
    return .68+.19*noise(u,flow,7,38)+.11*r+.16*stratum-.19*Math.exp(-stratum*12)
  },
  onyx(u,v,r){
    const vein=noise(u,v,4)+.11*noise(u,v,11)+.055*noise(u,v,27)
    const line=Math.abs(Math.sin(vein*10))
    return .83+.1*noise(u,v,3)+.07*r-.26*Math.exp(-line*9)
  },
  fired(u,v,r){
    const pool=noise(u,v,7,17)
    return .73+.16*pool+.07*noise(u,v,32)+.04*r-(r<.033?.29:0)
  },
  water(u,v,r){
    const x=u+noise(u,v,4)*.14,y=v+noise(u,v,3,6)*.2
    const contour=Math.abs(noise(x,y,7,11)-.5)
    return .65+.18*noise(x,y,9,12)+.25*Math.exp(-contour*29)+.03*r
  },
  concrete:(u,v,r)=>.87+.08*noise(u,v,5)+.05*noise(u,v,14)+.04*r-(r<.012?.18:0),
  stone:(u,v,r)=>.85+.09*noise(u,v,3,8)+.06*noise(u,v+.06*noise(u,v,3),7,51)+.04*r,
  asphalt:(u,v,r)=>.74+.08*noise(u,v,8)+.20*r+(r>.935?.12:0),
  grass:(u,v,r)=>.58+.23*noise(u,v,5)+.1*noise(u,v,19)+.25*r,
  rubber:(u,v,r)=>.92+.06*r+.03*noise(u,v,21),
  leather:(u,v,r)=>.86+.06*r+.09*noise(u,v,44),
  linen:(u,v,r)=>.81+.08*r+.06*Math.cos(64*Math.PI*u)+.06*Math.sin(64*Math.PI*v),
  terrazzo(u,v,r) {
    const chips=noise(u,v,46)
    return chips>.76?.58+.19*r:chips<.18?.99:.9+.045*r
  },
  oak(u,v,r) {
    const grain=v+.042*noise(u,v,3)+.012*noise(u,v,5,12)
    const lines=Math.sin(Math.PI*2*(grain*28+noise(u,v,4,9)))
    return .8+.13*noise(u,grain,5,55)+.07*noise(u,v,2,8)+.06*r-.11*Math.max(0,lines)**4
  },
  walnut:(u,v,r)=>1.35*shades.oak(u,v,r)-.345,
}
const cache=new Map()
function tile(name,roughness) {
  const key=name+roughness
  if(cache.has(key)) return cache.get(key)
  const stride=width*(roughness?3:1)+1
  const raw=Buffer.alloc(stride*width)
  for(let y=0;y<width;y++) for(let x=0;x<width;x++) {
    const shade=shades[name](x/width,y/width,hash(x,y))
    const i=1+y*stride+x*(roughness?3:1)
    // Roughness is G. Keep B at 1 to retain the metallic factor.
    if(roughness) {
      raw[i+1]=Math.max(144,Math.min(248,8*Math.round(29+(shade-.9)*29)))
      raw[i+2]=255
    } else raw[i]=Math.max(0,Math.min(255,Math.round(shade*255)))
  }
  const header=Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(width,4)
  header[8]=8
  header[9]=roughness?2:0
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
  cache.set(key,png)
  return png
}
export function embedSurfaces(glb) {
  const len=glb.readUInt32LE(12), json=JSON.parse(glb.subarray(20,20+len))
  const parts=[glb.subarray(28+len)], maps=new Map()
  let offset=parts[0].length
  function texture(surface,isRoughness) {
    const name=surface+(isRoughness?'-roughness':'-grain')
    if(maps.has(name)) return maps.get(name)
    const png=tile(surface,isRoughness), pad=Buffer.alloc((4-png.length%4)%4)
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
  const str=Buffer.from(JSON.stringify(json)), pad=Buffer.alloc((4-str.length%4)%4,32)
  const head=Buffer.from(glb.subarray(0,20)), bin=Buffer.alloc(8)
  head.writeUInt32LE(28+str.length+pad.length+offset,8)
  head.writeUInt32LE(str.length+pad.length,12)
  bin.writeUInt32LE(offset)
  bin.writeUInt32LE(0x004e4942,4)
  return Buffer.concat([head,str,pad,bin,...parts])
}
