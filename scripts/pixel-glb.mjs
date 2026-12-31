import {deflateSync} from 'node:zlib'
const table=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0})
const crc=b=>{let n=0xffffffff;for(const x of b)n=table[(n^x)&255]^(n>>>8);return (n^0xffffffff)>>>0}
export function chunk(type,data){const name=Buffer.from(type),h=Buffer.alloc(8),c=Buffer.alloc(4);h.writeUInt32BE(data.length);name.copy(h,4);c.writeUInt32BE(crc(Buffer.concat([name,data])));return Buffer.concat([h,data,c])}
function pixelTexture(name){
 const w=16,raw=Buffer.alloc((w*3+1)*w),seed=[...name].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0);const rand=(x,y)=>{const n=Math.sin(x*127.1+y*311.7+seed*.001)*43758.5453;return n-Math.floor(n)}
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
  let v=.78+rand(x,y)*.2;
  if(/oak|roof|door|log/.test(name)){const vertical=name.includes('log')||name.includes('door');const p=vertical?x:y;const q=vertical?y:x;if(p%4===0)v*=.76;if((p%4===2)&&q%7<4)v*=.88}
  if(/stone|moss/.test(name)){if((y%5===0)||(x+(Math.floor(y/5)%2)*3)%6===0)v*=.78;else v+=.03}
  if(/glass/.test(name)){if(x===0||x===15||y===0||y===15)v*=.73;else if((x+y)%11===0)v*=1.08}
  if(/soil|leaf|hay/.test(name))v*=.85+rand(Math.floor(x/2),Math.floor(y/2))*.15
  const i=y*(w*3+1)+1+x*3;raw.fill(Math.min(255,Math.round(v*255)),i,i+3)
 }
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w);ih.writeUInt32BE(w,4);ih[8]=8;ih[9]=2
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
export function embedPixelTextures(glb){
 const len=glb.readUInt32LE(12),j=JSON.parse(glb.subarray(20,20+len).toString()),bin=glb.subarray(28+len),parts=[bin]
 let offset=bin.length
 for(const m of j.materials??[]){if(!m.name?.startsWith('stage-pixel-'))continue
  const png=pixelTexture(m.name),pad=Buffer.alloc((4-png.length%4)%4),index=(j.bufferViews??=[]).length
  j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:png.length});parts.push(png,pad);offset+=png.length+pad.length
  const image=(j.images??=[]).length;j.images.push({bufferView:index,mimeType:'image/png',name:m.name})
  if(!j.samplers)j.samplers=[];const sampler=j.samplers.length;j.samplers.push({magFilter:9728,minFilter:9728,wrapS:10497,wrapT:10497})
  const texture=(j.textures??=[]).length;j.textures.push({source:image,sampler});(m.pbrMetallicRoughness??={}).baseColorTexture={index:texture}
 }
 j.buffers[0].byteLength=offset
 const str=Buffer.from(JSON.stringify(j)),jp=Buffer.alloc((4-str.length%4)%4,32),head=Buffer.alloc(20),bh=Buffer.alloc(8)
 head.writeUInt32LE(0x46546c67);head.writeUInt32LE(2,4);head.writeUInt32LE(20+str.length+jp.length+8+offset,8);head.writeUInt32LE(str.length+jp.length,12);head.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(offset);bh.writeUInt32LE(0x004e4942,4)
 return Buffer.concat([head,str,jp,bh,...parts])
}
