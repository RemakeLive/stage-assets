// SPDX-License-Identifier: MIT
// Periodic value noise. Both profiles use the same seed, volume and scale so
// reducing the integration budget leaves cloud features in the same place.
export const size=96
function lattice(n: number,random: () => number) {
  const data=Float32Array.from({length:n**3},random)
  const base=new Uint32Array(size),next=new Uint32Array(size),weight=new Float32Array(size)
  for (let i=0;i<size;i++) {
    const x=i*n/size, t=x%1
    base[i]=Math.floor(x)
    next[i]=(base[i]+1)%n
    weight[i]=t*t*(3-2*t)
  }
  return (x: number,y: number,z: number)=>{
    const a=base[x],b=next[x],c=base[y]*n,d=next[y]*n,e=base[z]*n*n,f=next[z]*n*n
    const i=weight[x],j=weight[y],k=weight[z]
    return (1-k)*((1-j)*((1-i)*data[a+c+e]+i*data[b+c+e])+j*((1-i)*data[a+d+e]+i*data[b+d+e]))+
           k*((1-j)*((1-i)*data[a+c+f]+i*data[b+c+f])+j*((1-i)*data[a+d+f]+i*data[b+d+f]))
  }
}

export function volume(seed: number) {
  let state=seed
  function rnd() {
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return state/4294967296
  }
  const [a,b,c,d,e]=[5,9,16,29,53].map(n=>lattice(n,rnd))
  const rgb=new Uint8Array(size**3*2)
  let i=0
  for (let z=0;z<size;z++) for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const p=a(x,y,z),q=b(x,y,z),r=c(x,y,z),s=d(x,y,z),t=e(x,y,z)
    rgb[i++]=Math.round(255*(.53*p+.26*q+.13*r+.06*s+.02*t))
    rgb[i++]=Math.round(255*(1-Math.abs(.47*r+.29*s+.16*t+.08*q-.5)*2))
  }
  return rgb
}

// CPU counterpart of the trilinear RG8 sampler. Used for one key light per frame.
function texel(data: Uint8Array,u: number,v: number,w: number,ch: number) {
  const x=u*size-.5,y=v*size-.5,z=w*size-.5
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  const dx=x-i,dy=y-j,dz=z-k
  const wrap=(a: number)=>((a%size)+size)%size
  const a=wrap(i),b=wrap(i+1),c=wrap(j)*size,d=wrap(j+1)*size
  const e=wrap(k)*size*size,f=wrap(k+1)*size*size
  const pair=(n: number)=>data[2*(a+n)+ch]*(1-dx)+data[2*(b+n)+ch]*dx
  return ((1-dz)*((1-dy)*pair(c+e)+dy*pair(d+e))+dz*((1-dy)*pair(c+f)+dy*pair(d+f)))/255
}

import {smooth, type SkyFrame} from './atmosphere.mjs'

// Keep this density profile in sync with cloud() in shading.mjs. Use one fixed
// quadrature budget across profiles so lighting does not jump on a quality change.
export function visibility(data: Uint8Array,frame: SkyFrame) {
  const {settings:{density,coverage},drift,lightDirection:[dx,dy,dz],grey}=frame
  if(dy<=.008||density===0||coverage===0)return 1
  const curve=.000092*(1-dy*dy)
  const distance=(alt: number)=>2*alt/(dy+Math.sqrt(dy*dy+4*curve*alt))
  const start=distance(1.55),step=(distance(2.9)-start)/64
  let tau=0
  for(let i=0;i<64 && tau<7;i++) {
    const t=start+(i+.5)*step
    const h=(t*(dy+curve*t)-1.55)/1.35
    let x=(dx*t+drift[0])*.057
    const y=dy*t*.13
    let z=(dz*t+drift[1])*.065+x*.37
    x+=h*.021
    const noise=(scale: number,offset: number,ch: number)=>texel(data,x*scale+offset,y*scale+offset,z*scale+offset,ch)
    const warpX=noise(2.54,.37,0),warpZ=noise(2.54,.37,1)
    x+=(warpX-.5)*.061
    z+=(warpZ-.68)*.061
    const edge=(ch: number)=>texel(data,x*8.1+.63,y*8.1+.47,z*8.1+.21,ch)
    const value=noise(1,0,0)+.41*(noise(.48,.65,0)-.48)+.085*(noise(1,0,1)-.7)+
      .127*(noise(3.2,.23,1)-.7)+.075*(edge(1)-.7)+.132*(edge(0)-.51)+.078*(noise(26.7,0,0)-.5)
    const falloff=.25*Math.max(0,h-.16)**1.39+.14*(1-smooth(0,.23,h))
    const base=value-falloff-(.826-coverage*.628)
    const vapor=density*smooth(0,.065,h)*(1-smooth(.78,1,h))*smooth(-.02,.22,base)
    tau+=step*14.4*vapor
  }
  const fade=smooth(.008,.126,dy)*(1-grey)+grey
  return 1-fade*(1-Math.exp(-tau))
}
