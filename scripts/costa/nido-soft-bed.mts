import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import {
  PI,cos,sin,group,box,cyl,cloth,oak,dark,brass,hide,grid,tube,loft,
  circle,oval,pillow,sp
} from './nido-soft-kit.mjs'

function headboard(g:CostaObject3D,low:CostaDetail) {
  box(g,dark,0,.613,.033,1.817,1.198,.066)
  for(const s of [-1,1]) {
    // Two softly crowned backs on one frame. Padding narrows at the outer edges.
    const p=group(g,'Wing',.473*s,.716,.121)
    p.rotation.x=-PI/2
    const rings=low?[[.874,0],[1,.32],[1,.67],[.839,1]]:
      [[.902,0],[.984,.085],[1,.293],[1,.57],[.974,.811],[.91,.927],[.611,1]]
    const loop=(w:number,v:number)=>circle(low?16:32,a=>{
      const x=.477*w*sp(sin(a),.491)
      return [x,.11-.161*v-.024*(1-w),.669*w*sp(cos(a),.435)-.092*s*x]
    })
    const contours=rings.map(([w,v])=>loop(w,v)).reverse()
    loft(p,cloth.teal,contours)
    if(!low)tube(p,cloth.sage,contours[2],.005,47,4,true)
    for(const shift of [-.23,.23]) {
      const x=.47*s+shift
      const top=1.37-.092*s*shift
      const strap=group(g,'Saddle strap',x,top,.124)
      box(strap,hide,0,-.124,.067,.072,.224,.019,low?0:.008)
      box(strap,hide,0,-.045,-.098,.072,.114,.019)
      grid(strap,cloth.clay,1,low?4:10,(u,v)=>{
        const a=PI*v
        return [(u-.5)*.072,.034*sin(a)-.015,.088*cos(a)-.015]
      })
      cyl(strap,brass,0,-.194,.084,.018,.024,.018,low?6:12).rotation.x=PI/2
    }
  }
}

function duvet(g:CostaObject3D,low:CostaDetail) {
  const field=(u:number,v:number)=>{
    const t=u*2-1,a=Math.abs(t),side=Math.max(0,(a-.784)/.216)
    const foot=Math.max(0,(v-.828)/.172)
    const wave=.012*sin(21*u+13*v)+.009*cos(39*u-14*v)+.006*cos(56*u+2*v)
    return [
      t*(1.026-.108*side*side)+.008*side*sin(36*v),
      .627+wave+.046*Math.exp(-((v-.056)**2)/.003)
        -.36*side**1.58-.312*foot**1.53+.212*side*foot,
      .714+1.651*v-.146*foot*foot+.022*foot*sin(27*u)+.04*(1-v)*cos(8*u)
    ]
  }
  const n=low?24:44
  grid(g,cloth.cream,n,low?18:33,field)
  // Rolled turnback and contrast binding.
  const cuff=(u:number,v:number,offset=0)=>{
    const [x,y,z]=field(u,.017+.132*v)
    return [x*1.009,y+.039+.02*sin(v*PI)+offset,z-.052]
  }
  grid(g,cloth.toast,n,low?3:7,cuff)
  if(!low)grid(g,cloth.cream,n,1,(u,v)=>cuff(u,.821+.053*v,.005))
  // A woven runner follows the same underlying fold, then gathers on each side.
  const runner=(u:number,v:number,off=0)=>{
    const [x,y,z]=field(u,.473+.266*v+.048*sin(5*u)-.027*u)
    return [x*1.013,y+.031+.008*cos(v*17+13*u)+off,z+.013*cos(u*16)]
  }
  grid(g,cloth.clay,n,low?7:15,runner)
  if(low){
    for(const t of [.073,.923])grid(g,cloth.toast,n,1,(u,v)=>runner(u,t+.032*v,.009))
    return
  }
  for(const t of [.054,.108,.872,.924])grid(g,cloth.toast,n,1,(u,v)=>runner(u,t+.017*v,.006))
  for(const s of [0,1]) for(let i=0;i<21;i++){
    grid(g,cloth.clay,1,2,(a,b)=>{
      const [x,y,z]=runner(s,(i+.32+a*.42)/21)
      return [x+(s-.5)*.014*b,y-b*(.063+.014*sin(i*9)),z+b*.013*sin(i)]
    })
  }
}

export function bed(root:CostaGroup,low:CostaDetail=false) {
  const g=group(root,'Oak frame')
  oval(g,dark,0,1.094,1.575,1.953,0,.167,low,24,.27)
  oval(g,oak,0,1.102,1.881,2.174,.128,.132,low,28,.288)
  oval(g,cloth.oat,0,1.146,1.817,2.012,.228,.166,low,28,.34)
  oval(g,cloth.cream,0,1.138,1.731,1.931,.345,.217,low,28,.311)
  headboard(group(root,'Suspended velvet headboard'),low)
  duvet(group(root,'Turned duvet and runner'),low)
  const p=group(root,'Pillow set')
  for(const s of [-1,1]) {
    pillow(p,cloth.cream,[.421*s,.757,.385],[-.411,-s*.048,.021*s],.847,.619,.264,low)
    pillow(p,cloth.toast,[.419*s,.694,.587],[-.683,.03*s,.014*s],.767,.512,.24,low)
  }
  pillow(p,cloth.teal,[.018,.828,.863],[-.272,.089,-.013],.813,.338,.211,low,cloth.sage,true)
}
