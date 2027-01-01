import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import {
  PI,cos,sin,group,cloth,oak,dark,sp,grid,tube,
  loft,circle,oval,pillow
} from './nido-soft-kit.mjs'

function wrap(g:CostaObject3D,low:CostaDetail) {
  // One continuous swept back gradually drops and thickens at the arms.
  // Each end rolls into a soft cap without repeating the pole vertex.
  const path:number[][]=[]
  function arm(s:number) {
    const knots=low?[[1.007,.361],[.962,.851],[.833,1]]:
      [[1.019,.226],[1.004,.511],[.968,.76],[.913,.924],[.843,1],[.734,1]]
    for(const [z,r] of knots) path.push([s*1.12,z,s,0,r])
    const n=low?6:9
    for(let i=0;i<=n;i++){
      const a=PI*i/(2*n)
      path.push([s*(.696+.424*cos(a)),.604-.424*sin(a),s*cos(a),-sin(a),1])
    }
  }
  arm(-1)
  for(let i=-2;i<=2;i++) path.push([i*.232,.18,0,-1,1])
  const half=path.length
  arm(1)
  path.push(...path.splice(half).reverse())
  const section=([x,z,nx,nz,k]:number[],a:number)=>{
    const rise=.5+.5*cos(PI*Math.min(1,(z-.18)/.774))
    const r=.18*k*sp(cos(a),.751)
    const h=.214+.134*rise
    return [x+nx*r,.204+h+h*k*sp(sin(a),.638),z+nz*r*.978]
  }
  loft(g,cloth.oat,path.map(pt=>circle(low?14:20,a=>section(pt,a))))
  if(!low) {
    for(const a of [.294*PI,.733*PI]) {
      tube(g,cloth.toast,path.map(pt=>section(pt,a)),.004,69,4)
    }
    for(const s of [-1,1]) {
      // Vertical gussets at the start of each curved return.
      const i=path.findIndex(pt=>pt[0]*s>.66&&Math.abs(pt[1]-.18)<1e-4)
      tube(g,cloth.toast,circle(20,a=>section(path[i],a)),.003,26,4,true)
    }
  }
}

function throwBlanket(g:CostaObject3D,low:CostaDetail) {
  const fold=(u:number,v:number,off=0)=>{
    const x=-.56+(u-.5)*.669-.055*sin(v*3.1)+.019*sin(11*v+4*u)
    const wave=.009*sin(29*u+.83*cos(7*v))+.009*sin(14*u-1.4*v)+.004*cos(48*u-2*v)
    const bend=Math.min(1,Math.max(0,(v-.524)/.176))
    const turn=PI/2*bend
    const drop=Math.max(0,v-.7)/.3
    return [
      x,
      .506+.021*(1-v)+(.103+wave+off)*cos(turn)-.103-drop*(.234+.037*sin(u*12)),
      .404+Math.min(v,.524)*1.102+(.103+wave+off)*sin(turn)+.007*sin(6*u)
    ]
  }
  grid(g,cloth.clay,low?20:31,low?16:24,fold)
  if(low) {
    for(const t of [.84,.91])grid(g,cloth.cream,20,1,(u,v)=>fold(u,t+.021*v,.006))
  } else {
    for(const t of [.11,.149,.866,.923]) {
      grid(g,cloth.cream,31,1,(u,v)=>fold(u,t+.015*v,.004))
    }
    for(let i=0;i<28;i++){
      const u=(i+.5)/28
      grid(g,i%4?cloth.clay:cloth.cream,1,3,(a,b)=>{
        const [x,y,z]=fold(u+.016*(a-.5)*(1-.6*b),1)
        return [x+.008*b*sin(i),y-b*(.054+.009*sin(i*8)),z+b*b*.003]
      })
    }
  }
}

export function sofa(root:CostaGroup,low:CostaDetail=false) {
  const base=group(root,'Floating oak platform')
  oval(base,dark,0,.539,2.372,.908,0,.11,low,28,.39)
  oval(base,oak,0,.544,2.474,.964,.067,.071,low,28,.38)
  const shell=group(root,'Cloud frame')
  oval(shell,cloth.oat,0,.523,2.581,1.046,.114,.219,low,36,.47,cloth.toast)
  wrap(shell,low)
  const pillows=group(root,'Seat and cushions')
  for(const s of [-1,1]) {
    oval(pillows,cloth.oat,s*.485,.668,.985,.754,.281,.207,low,28,.421,cloth.toast)
    pillow(pillows,cloth.cream,[s*.486,.653,.423],[-.238,-s*.109,s*.031],
      .987,.507,.247,low,cloth.toast)
  }
  pillow(pillows,cloth.teal,[.786,.678,.568],[-.234,-.568,-.268],.485,.489,.245,low)
  pillow(pillows,cloth.clay,[.459,.606,.679],[-.344,-.18,.153],.458,.413,.205,low)
  pillow(pillows,cloth.sage,[-.762,.688,.598],[-.241,.648,.177],.455,.482,.218,low)
  throwBlanket(group(root,'Striped wool throw'),low)
}
