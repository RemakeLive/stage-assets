import {deflateSync} from 'node:zlib'
import {chunk} from '../pixel-glb.mjs'

const tau=Math.PI*2
export function noise(x:number,y:number,z:number,seed:number){
  let n=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)^seed
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}

// Draw periodic pixel motifs at source resolution. Materials and vertex
// tints handle species, changing seasons, light exposure and local shade.
function tile(kind:string){
  const size=32,stride=size*3+1,raw=Buffer.alloc(size*stride)
  const dot=(x:number,y:number,r:number,g=r,b=r)=>{
    const k=(y&31)*stride+1+(x&31)*3
    raw[k]=r;raw[k+1]=g;raw[k+2]=b
  }
  const rand=(x:number,y:number,s=0)=>noise(x,y,s,5317)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const a=rand(x,y),b=rand(x>>1,y>>1)
    if(kind==='bark'){
      const column=x+Math.floor(1.2*Math.sin(tau*y/size)+.5)
      const grain=rand(column,0,1)
      dot(x,y,151+69*grain+20*b+14*a)
    }else if(kind==='rings'){
      const ring=Math.hypot((x&15)-7,(y&15)-7)+a*.85
      dot(x,y,Math.floor(ring)%3===0?155+25*b:205+27*a)
    }else if(kind==='blossom'){
      const v=rand(x>>2,y>>2,1)*.42+b*.4+a*.18
      dot(x,y,218+37*v,113+100*v,141+84*v)
    }else dot(x,y,155+54*b+32*a)
  }
  for(let i=0;i<68;i++){
    const x=Math.floor(32*rand(i,5)),y=Math.floor(32*rand(i,6)),v=rand(i,7)
    const s=i%2?1:-1
    if(kind==='bark'){
      const len=3+Math.floor(v*9)
      for(let j=0;j<len;j++){
        const u=x+(j>len*.66?s:0)
        dot(u,y+j,112+v*84)
        if(j<4)dot(u+1,y+j,237+v*17)
      }
    }else if(kind==='pine'){
      for(let j=0;j<6;j++){
        dot(x+s*(j>>1),y+j,129+v*62)
        dot(x+s*(j>>1),y+j-1,195+v*60)
      }
    }else if(kind==='leaf'||kind==='snow'){
      for(let j=0;j<4;j++){
        dot(x+s*j,y+j,194+60*v)
        dot(x+s*j,y+j+1,167+61*v)
        if(j===1||j===2)dot(x+s*j,y+j-1,228+27*v)
      }
    }
  }
  if(kind==='blossom'){
    // The split petals leave notches between adjacent blossoms.
    for(let i=0;i<16;i++){
      const x=(i%4)*8+Math.floor(4*rand(i,12))
      const y=(i>>2)*8+Math.floor(4*rand(i,13))
      const pink=rand(i,14)*42
      for(const [u,v] of [[0,-2],[-2,0],[2,0],[-1,2],[1,2]]){
        dot(x+u,y+v+1,214,95,129)
        dot(x+u,y+v,255,242-pink,237-pink*.5)
        dot(x+u+(v<0?1:-1),y+v,255,224-pink,236-pink*.75)
        dot(x+Math.sign(u),y+Math.sign(v),242,147,162)
      }
      dot(x,y,255,188,77)
    }
  }
  const h=Buffer.alloc(13)
  h.writeUInt32BE(size);h.writeUInt32BE(size,4);h[8]=8;h[9]=2
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),
    chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
export const tiles=Object.fromEntries(['bark','rings','pine','leaf','snow','blossom','stone']
  .map(kind=>['hanami-pixel-'+kind,tile(kind)]))
