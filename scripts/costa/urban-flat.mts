// Ola 4 • the top storey follows the same slab perimeter and façade grid as
// the original apartment block. All heights are relative to its structural slab.
import * as T from 'three'
import {
  halfPi, finish, shell, plaster, paving, bronze, brass, timber,
  walnut, linen, glazing, group, mesh, box, post,
  geometry, curve, offset, band, rim, slab, curtainWall, garden,
  bistro, verticalGarden
} from './urban-kit.mjs'
import { balconyGuard } from './urban.mjs'

export const floor = .044
export const soffit = 2.86
export const clear = soffit-floor
export const ash = finish('Blonde ash',0xdcae7a,.52,0,'oak')
const oak = finish('Honey oak',0xd1a679,.49,0,'oak')
export const ecru = finish('Lime velvet',0xf5efdf,.94,0,'linen')
export const jade = finish('Verdigris',0x38615e,.53,.1)
export const chalk = finish('Chalk porcelain',0xfff8ed,.26)
export const ink = finish('Graphite lacquer',0x262729,.33,.23)
export const sienna = finish('Burnt sienna',0xb15437,.84,0,'linen')
export const textile = finish('Pale eucalyptus',0x82978a,.89,0,'linen')
export const pale = finish('Sea mist',0xf4efe6,.64,0,'stone')
const frosted = finish('Reeded glass',0xa5bdbc,.59,.09,undefined,{transparent:true,opacity:.83,side:T.DoubleSide})
const voile = finish('Cotton voile',0xfff1d4,.9,0,'linen',{side:T.DoubleSide})

function boards(g:T.Group) {
  // Stagger joints rather than scaling one image over the whole master suite.
  box(g,walnut,-4.261,.017,1.779,7.466,.034,5.238)
  for (let i=0;i<28;i++) {
    const z = -.827+(i+.5)*.187
    for (let start = -8-(i%3)*.73;start<-.46;start+=2.394) {
      const a = Math.max(-8,start), b = Math.min(-.46,start+2.394)
      if (b-a>.01) box(g,Math.cos(start+i*3.78)>.22 ? oak : ash,(a+b)/2,.039,z,b-a-.003,.01,.184)
    }
  }
  for (let i=0;i<9;i++) box(g,ash,-6.656,.039,4.394+(i+.5)*.178,2.664,.01,.175)
  box(g,walnut,-6.656,.017,5.187,2.676,.034,1.61)
}

function finishes(g:T.Group) {
  // Convex stone floor at the curved corner, separate wings at either end.
  const outline = [[-.501,4.425],...curve(1.475,6),[6.675,-5.806],[-.501,-5.806]]
  const v:number[] = [],uv:number[] = [],indices:number[] = []
  outline.forEach(([x,z],i)=>{
    v.push(x,floor,z)
    uv.push(x,z)
    if (i>=2) indices.push(0,i-1,i)
  })
  geometry(g,pale,v,uv,indices)
  box(g,pale,7.384,.022,-4.175,1.464,.044,3.216)
  box(g,paving,-4.226,.022,-3.325,7.45,.044,4.938)
  for (let i=0;i<8;i++) {
    const z = -5.044+i*1.202
    box(g,paving,2.851,.0442,z,6.686,.0009,.005)
  }
  for (let i=0;i<5;i++) box(g,paving,.369+i*1.202,.0444,-.693,.005,.0009,10.223)
  boards(g)
}

// Interior partition with a 2.30 m clear portal, framed returns and skirting.
// Endpoints are expressed along X, or along Z on the perpendicular walls.
function partition(g:T.Group,a:number,b:number,at:number,alongZ:boolean,door?:number,width=1.092) {
  const p = group(g,'Partition',alongZ ? at : 0,0,alongZ ? 0 : at,alongZ ? -halfPi : 0)
  function segment(lo:number,hi:number) {
    box(p,plaster,(lo+hi)/2,soffit/2,0,hi-lo,soffit,.133)
    box(p,walnut,(lo+hi)/2,.087,0,hi-lo,.098,.154)
  }
  if (door===undefined) return segment(a,b)
  const lo = door-width/2, hi = door+width/2
  segment(a,lo)
  segment(hi,b)
  box(p,plaster,door,2.61,0,width,.50,.133)
  for (const u of [lo,hi]) box(p,walnut,u,1.203,0,.047,2.319,.161)
  box(p,walnut,door,2.344,0,width+.05,.04,.163)
  box(p,brass,door,floor+.0015,0,width,.003,.163)
}

// Negative local Z faces the interior. Openings run all the way through the
// structural wall. Window glass is a single sheet, avoiding doubled opacity.
function windowRun(g:T.Group,a:number,b:number,windows:[x:number,width:number,sill?:number,privacy?:boolean][]) {
  let previous = a
  function wall(lo:number,hi:number,bottom:number,top:number) {
    if (hi>lo) box(g,plaster,(lo+hi)/2,(bottom+top)/2,-.094,hi-lo,top-bottom,.188)
  }
  for (const [x,w,sill=.467,privacy=false] of windows) {
    const l = x-w/2, r = x+w/2, h = 2.535-sill
    wall(previous,l,0,soffit)
    wall(l,r,0,sill)
    wall(l,r,2.535,soffit)
    for (const y of [sill,2.535]) {
      box(g,shell,x,y,.05,w+.144,.075,.535)
      box(g,bronze,x,y+(y===sill ? .059 : -.059),.018,w,.049,.137)
    }
    for (const dx of [l,r]) box(g,shell,dx,sill+h/2,.045,.089,h,.482)
    for (const dx of [l+.067,x,r-.067]) box(g,bronze,dx,sill+h/2,.017,.052,h,.123)
    mesh(g,privacy ? frosted : glazing,new T.PlaneGeometry(w-.119,h-.109),x,sill+h/2,-.008)
    if (privacy) {
      for (let i=0;i<19;i++) box(g,brass,x+(i-9)*w/20,sill+h/2,.07,.012,h-.147,.021)
    }
    previous = r
  }
  wall(previous,b,0,soffit)
}

function envelope(g:T.Group) {
  const rear = group(g,'Lane windows',0,0,-5.881,Math.PI)
  windowRun(rear,-8.258,8.087,[
    [-6.496,2.126,1.24,true],[-3.389,2.126,1.168],[-.494,1.587,1.168],
    [2.882,2.126,1.274,true],[6.006,1.412,.467,true]
  ])
  const west = group(g,'West windows',-8.087,0,0,-halfPi)
  windowRun(west,-5.696,6.086,[[-4.41,1.798,.467,true],[-1.731,1.707],[1.081,1.798],[3.841,1.798]])
  box(g,bronze,-8.127,1.43,5.558,.082,2.86,.972)
  for (let j=0;j<7;j++) box(g,timber,-8.212,1.43,5.021+.174*j,.163,2.86,.059)
  box(g,shell,-5.243,1.43,5.239,.174,2.86,1.725)
  const nook = [[-8.039,6.074,0,1],[-6.664,6.074,0,1],[-5.244,6.074,0,1]]
  curtainWall(g,nook,0,soffit)
  for (let i=0;i<15;i++) box(g,i%4 ? timber : walnut,-8.027+.184*i,1.43,6.193,.061,2.86,.189).rotation.y = -.36
  const east = group(g,'Laundry window',8.174,0,0,halfPi)
  windowRun(east,2.49,5.712,[[4.721,1.153,.753,true]])
  for (let i=0;i<6;i++) box(g,walnut,8.456,1.43,-5.171+.18*i,.063,2.86,.051)
  for (const y of [.069,2.801]) box(g,bronze,8.312,y,-4.728,.296,.096,1.066)
  for (const x of [.307,3.389]) box(g,brass,x,1.129,-6.1835,2.27,.019,.15)
  box(g,shell,7.404,1.43,-2.553,1.688,2.86,.192)
  for (let j=0;j<8;j++) box(g,timber,5.274+.152*j,1.427,-6.146,.055,2.846,.181).rotation.y = .33
  // Private lift hall, bath, suite, rear laundry, then open living/dining.
  partition(g,-5.704,-.836,-4.916,true,-1.592,1.106)
  partition(g,-7.906,-.468,-.82,false,-1.452,1.148)
  partition(g,-4.856,-.459,-2.344,false,-2.728,1.056)
  partition(g,-5.703,-2.381,-.454,true)
  partition(g,-.885,4.449,-.454,true)
  partition(g,-5.714,-2.481,4.778,true,-3.342,1.033)
  partition(g,4.719,6.588,-2.551,false)
}

function sheers(g:T.Group,x:number,z:number,w:number,angle=0) {
  const p = group(g,'Pleated sheers',x,0,z,angle)
  const vertices=[],uv=[],indices=[]
  const n = 56
  for (let j=0;j<=4;j++) {
    const v = j/4
    for (let i=0;i<=n;i++) {
      const u = i/n
      const wave = Math.sin(u*14*Math.PI)
      vertices.push((u-.5)*w*(1-v*.16),.07+2.584*v+(1-v)*.012*wave,.042*wave)
      uv.push(u,v)
      if (j&&i) {
        const k = vertices.length/3-1
        indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
      }
    }
  }
  geometry(p,voile,vertices,uv,indices)
  box(p,bronze,0,2.671,0,w,.041,.102)
}

function terrace(g:T.Group) {
  // Sliding panels on separate tracks leave two actual walk-through openings.
  const path = [-5.256,-3.956,-2.606,-1.256,.044,1.333,2.622,3.911].map(x=>[x,4.45,0,1])
  path.push(...curve(1.5,6),...[1.587,.225,-1.137,-2.5].map(z=>[6.7,z,1,0]))
  curtainWall(g,path.slice(0,3),.018,2.668)
  curtainWall(g,path.slice(3,6),.018,2.668)
  curtainWall(g,path.slice(6),.018,2.668)
  for (const [x,w] of [[-1.931,1.35],[1.978,1.289]]) {
    box(g,bronze,x,2.65,4.45,w,.072,.118)
    box(g,bronze,x,.039,4.45,w,.037,.174)
    for (const s of [-1,1]) box(g,brass,x,.063,4.45+s*.043,w,.011,.018)
    const u = x+w*.5*(x<0 ? -1 : 1)
    for (const s of [-1,1]) box(g,brass,u,1.092,4.45+s*.073,.026,.428,.039)
  }
  band(g,walnut,path,2.773,.246,.174)
  for (const x of [-5.185,.05]) box(g,shell,x,1.43,4.294,.212,2.86,.821)
  box(g,shell,6.551,1.43,-2.434,.76,2.86,.192)
  post(g,shell,6.482,1.43,4.337,.133,2.86,20)
  for (const [x,w] of [[-4.624,.883],[-.928,.573],[.697,.864],[4.724,.624]]) sheers(g,x,4.26,w)
  sheers(g,6.492,-1.814,.796,halfPi)
  box(g,walnut,-2.484,2.754,4.244,5.359,.147,.167)
  box(g,walnut,2.633,2.754,4.248,4.942,.147,.171)
  box(g,walnut,6.515,2.754,.189,.154,.147,5.037)
  box(g,walnut,-7.727,2.754,2.33,.164,.147,4.794)
  for (const z of [.263,1.883,3.029,4.482]) sheers(g,-7.73,z,.536,-halfPi)
  const guard = [-5.29,-3.979,-2.668,-1.357,-.046,1.265,2.576,3.887].map(x=>[x,6.097,0,1])
  guard.push(...curve(3.147),...[1.587,.225,-1.137,-2.5].map(z=>[8.347,z,1,0]))
  balconyGuard(g,guard)
  for (let j=0;j<9;j++) box(g,timber,-1.341+.145*j,1.43,5.906,.06,2.86,.167).rotation.y=.47
  for (const y of [.034,2.802]) box(g,bronze,-.003,y,5.91,3.057,.067,.133)
  for (let j=0;j<7;j++) box(g,walnut,.049,1.43,4.736+.154*j,.168,2.86,.058)
  garden(group(g,'Return planter',7.596,0,.275,halfPi),.543,0,.249,1.982,4)
  garden(g,1.416,0,5.766,2.248,3)
  garden(g,5.948,0,5.456,1.162,5)
  verticalGarden(g,4.292,0,5.212,3)
  bistro(g,-3.609,0,5.219,.152,linen)
}

export function buildFlat(g:T.Group) {
  slab(g,rim,0,.32)
  band(g,bronze,offset(rim,-.067),-.326,.071,.028,true)
  finishes(g)
  envelope(g)
  terrace(g)
}
