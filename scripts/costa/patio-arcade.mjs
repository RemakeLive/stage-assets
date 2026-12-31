import * as T from 'three'
import {box,group,mesh,beam,cyl,m,pi} from './villa-kit.mjs'
import {stone,teal,clay,terracotta} from './patio-upper-kit.mjs'

// The fanlight springs from the top of the clear opening. Drive the
// spandrel, intrados, glazing beads and radial joints from the same curve.
const r=1.32, spring=2.22
function point(angle,radius){
  return [Math.cos(angle)*radius,spring+Math.sin(angle)*radius]
}
function extrude(parent,finish,points,back,depth){
  const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  mesh(parent,finish,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),0,0,back)
}
function fan(g,lite,open){
  const n=lite?12:25
  const inner=Array.from({length:n+1},(_,i)=>point(i*pi/n,r))
  extrude(g,stone,[...inner,[-r,3.79],[r,3.79]],-.12,.24)
  const glass=lite==='distant'?m.art:m.glass
  extrude(g,glass,inner,-.012,.024)
  for(let i=0;i<n;i++){
    const a=i*pi/n,b=a+pi/n
    extrude(g,i%3===1?clay:terracotta,
      [point(a,r),point(b,r),point(b,r+.16),point(a,r+.16)],.12,.087)
    if(!lite){
      beam(g,m.brass,[...point(a,r),.208],[...point(a,r+.16),.208],.005)
      beam(g,teal,[...point(a,.494),.036],[...point(b,.494),.036],.021)
    }
  }
  for(let i=1;i<10;i++)beam(g,teal,[0,spring,.036],[...point(i*pi/10,r),.036],.015)
  box(g,teal,0,spring,0,2*r,.068,.14)
  if(!open)box(g,glass,0,spring/2,0,2*r,spring,.024)
  for(const s of [-1,1]){
    box(g,terracotta,s*(r+.08),spring/2,.169,.16,spring,.092)
    box(g,teal,s*r,spring/2,.026,.065,spring,.112)
    box(g,m.brass,s*(r+.08),spring-.03,.174,.21,.059,.147)
    if(!open)box(g,teal,s*.44,spring/2,.026,.042,spring,.112)
    if(!lite){
      for(let i=1;i<9;i++)box(g,m.walnut,s*(r+.08),i*.243,.215,.16,.009,.003)
      if(open){
        const leaf=group(g,'Open leaf',s*(r-.06),0,0,s*pi/2)
        box(leaf,m.glass,-s*.633,spring/2,0,1.263,2.155,.018)
        for(const y of [.05,2.131])box(leaf,teal,-s*.633,y,0,1.265,.096,.062)
        for(const x of [.032,1.232])box(leaf,teal,-s*x,1.09,0,.064,2.149,.062)
        for(const z of [-.08,.08]){
          cyl(leaf,m.brass,-s*1.232,1.075,z,.018,.89)
          for(const y of [.71,1.44])beam(leaf,m.brass,[-s*1.232,y,0],[-s*1.232,y,z],.012)
        }
      }
    }
  }
}
// Eight-metre storefront. Closed version is a matched glazed bay.
export function arcade(root,lite=false,open=true){
  const g=group(root,'Colonnade')
  fan(g,lite,open)
  for(const s of [-1,1]){
    box(g,stone,s*1.6,1.895,0,.56,3.79,.24)
    box(g,stone,s*3.79,1.895,0,.42,3.79,.24)
    box(g,stone,s*2.73,3.535,0,1.7,.51,.24)
    box(g,teal,s*2.73,.086,0,1.7,.172,.18)
    box(g,lite==='distant'?m.art:m.glass,s*2.73,1.725,0,1.7,3.11,.024)
    for(const x of [1.91,2.73,3.55])box(g,teal,s*x,1.73,0,.056,3.12,.133)
    box(g,teal,s*2.73,2.22,0,1.7,.053,.145)
    box(g,m.brass,s*2.73,2.298,.249,1.85,.041,.512)
    box(g,terracotta,s*2.73,2.232,.25,1.85,.101,.51)
    if(!lite){
      for(let j=0;j<5;j++)box(g,m.travertine,s*(3.62+.073*j),1.868,.143,.038,3.73,.075)
      for(let j=0;j<10;j++)box(g,m.oak,s*(1.944+.175*j),2.806,.151,.055,.926,.174)
      box(g,m.basalt,s*3.79,.14,.141,.42,.28,.116)
    }
  }
}
export const arcadeParts=[
  ['costa-patio-portal','Patio Sur · radial fanlight entrance','Buildings',arcade,{height:0}],
  ['costa-patio-bay','Patio Sur · glazed fanlight bay','Buildings',(g,l)=>arcade(g,l,false),{height:0}],
]
