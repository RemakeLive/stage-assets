// Patio Sur · finishes shared by both elevations. One unit is one metre.
import * as T from 'three'
import {box,finish,geometry,group,mesh} from './urban-kit.mjs'

export const stone=finish('Sand travertine',0xe4caae,.73,0,'stone')
export const ivory=finish('Clotted cream lime',0xf7e9d6,.81)
export const terracotta=finish('Burnished terra cotta',0xad5739,.71)
export const clay=finish('Sun bleached tile',0xd78257,.65)
export const teal=finish('Petrol aluminium',0x214542,.39,.51)
export const brass=finish('Pale brass',0xd59a58,.38,.62)
export const velvet=finish('Aubergine shadow',0x493b37,.71)
export const dusk=finish('Evening glow',0xa37555,.76,0,null,{emissive:0x492812})
export const cool=finish('Shaded reveal',0x314947,.63)
export const blind=finish('Oyster weave',0xf5dec1,.91,0,null,{side:T.DoubleSide})
export const sage=finish('Olive cotton',0x82926b,.82,0,null,{side:T.DoubleSide})
export const sky=finish('Reflecting window',0x416766,.25,.29)
export const glass=finish('Grey green float',0x96bdba,.12,.19,null,
  {side:T.DoubleSide,transparent:true,opacity:.24,depthWrite:false})
export const jade=finish('Dark frond',0x386342,.83,0,null,{side:T.DoubleSide})
export const lime=finish('Lime frond',0x82933f,.79,0,null,{side:T.DoubleSide})
export const lamp=finish('Warm alabaster',0xffedc3,.32,0,null,{emissive:0xffcc92,emissiveIntensity:.76})

export function pane(g,m,x,y,z,w,h,angle=0){
  mesh(g,m,new T.PlaneGeometry(w,h),x,y,z).rotation.y=angle
}

// Draw a flat-fold drape with a wider hem and alternating light-catching ridges.
export function drape(g,x,y,z,w,h,n,mat=blind){
  const pts=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){
    const t=i/n, px=x+(t-.5)*w, pz=z+.037*Math.cos(i*2.63)
    pts.push(px,y,pz,x+(px-x)*.86,y+h,pz)
    uv.push(t,0,t,1)
    if(i)idx.push(2*i-2,2*i,2*i+1,2*i-2,2*i+1,2*i-1)
  }
  geometry(g,mat,pts,uv,idx)
}

export function trough(g,x,y,z,w,h,n=10){
  const p=group(g,'Agave',x,y,z)
  box(p,stone,0,h/2,0,w,h,.35)
  box(p,velvet,0,h,0,w-.06,.012,.296)
  for(let j=0;j<2;j++){
    const pts=[],uv=[],idx=[]
    for(let i=0;i<n;i++){
      const a=i*2.4+j, tx=.24*Math.cos(a), tz=.257*Math.sin(a)
      const start=w*.392*Math.sin(7*a), top=.29+.167*Math.cos(9*a)
      const k=pts.length/3
      pts.push(start,h,0,start+.53*tx-.23*tz,h+.8*top,.53*tz+.23*tx,
        start+.53*tx+.23*tz,h+.8*top,.53*tz-.23*tx,start+tx,h+top,tz)
      uv.push(.5,0,0,.58,1,.58,.5,1)
      idx.push(k,k+1,k+2,k+1,k+3,k+2)
    }
    geometry(p,j?lime:jade,pts,uv,idx)
  }
}

// Three cascading tendrils drape over a projecting sill or planter front.
export function cascade(g,x,y,z,width,drop){
  for(let k=0;k<2;k++){
    const points=[],uv=[],faces=[]
    for(let i=0;i<3;i++){
      const length=drop*(.79+.2*Math.cos(i*3.52))
      const u=x+width*(i-1)*.397
      // A folded ribbon starts in the soil and loops over the planter lip.
      if(!k){
        const start=points.length/3
        for(let j=-2;j<7;j++){
          const a=u+.037*Math.sin(Math.max(0,j)*7/6+i*.856)
          const b=y-length*Math.max(0,j)/6+(j<0?.06:0)
          const c=j<0?z+(j===-2?-.167:.012):z+.036*Math.cos(j*11/6)
          points.push(a-.008,b,c,a+.008,b,c)
          uv.push(0,(j+2)/8,1,(j+2)/8)
          const t=start+2*(j+2)
          if(j>-2)faces.push(t-2,t,t+1,t-2,t+1,t-1)
        }
      }
      for(let j=0;j<7;j++){
        const t=j/6, sign=k?1:-1
        const a=u+.037*Math.sin(t*7+i*.856)
        const b=y-length*t
        const c=z+.036*Math.cos(t*5+j)
        const dx=(.043+.065*(1-t))*sign
        const m=points.length/3
        points.push(a,b,c, a+dx*.52,b-.077,c-.009, a+dx,b-.066,c+.05, a+dx*.51,b+.009,c+.026)
        uv.push(0,0,1,0,1,1,0,1)
        faces.push(m,m+1,m+2,m,m+2,m+3)
      }
    }
    geometry(g,k?jade:lime,points,uv,faces)
  }
}
