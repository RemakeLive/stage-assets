import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Material as CostaMaterial} from 'three'
// Lithic forms shared between the outer landscape and the tsubo-niwa.
import * as T from 'three'
import {group,mesh,box,cyl,finish,m} from './street-kit.mjs'
import {lathe} from './villa-kit.mjs'
import {botany} from './kiri-garden-maple.mjs'

const {cos,sin,PI}=Math
const tau=2*PI
export const rock=[0x736f63,0x545255,0x8f8879,0x585953].map((c,i)=>finish('Weathered slate '+i,c,.8,0,'gneiss'))
export const moss=[0x677438,0x7d8b39,0x556534,0x41552d].map((c,i)=>finish('Moss '+i,c,.95,0,'grass'))
export const rake=finish('Raked quartz',0xd8cfbf,.96,0,'asphalt')
export const basalt=finish('Bush hammered basalt',0x494945,.74,0,'stone')
export const opal=finish('Paper light',0xffd38b,.65,0,null,{emissive:0xff954a,emissiveIntensity:1.35})
export const bamboo=finish('Split bamboo',0xab8c55,.72,0,'oak')
const sedge=[0x374826,0x5d6b2c,0x849b36,0xaab657].map((c,i)=>finish('Carex '+i,c,.73,0,null,{side:T.DoubleSide}))

export function surface(g:CostaObject3D,mat:CostaMaterial,p:number[],f:number[],smooth=true){
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(f)
  if(!smooth)geo=geo.toNonIndexed()
  geo.computeVertexNormals()
  return mesh(g,mat,geo)
}

// Irregular shoulders, seam-free. Radius changes are correlated
// across the strata so the upper split follows the foot of the rock.
export function slab(g:CostaObject3D,lite:CostaDetail,mat:CostaMaterial,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
  const far=lite==='distant',n=far?5:lite?6:8
  const p=[],f=[],phase=x*5.21+z*2.09
  const rings=far?[[1,0],[.63,.88]]:lite?[[.96,0],[1,.59],[.67,.91]]:
    [[.84,0],[1,.33],[.88,.731],[.65,.934]]
  for(const [j,[r,b]] of rings.entries())for(let i=0;i<n;i++){
    const a=i*tau/n
    const t=r*(1+.11*sin(a*3+phase)+.07*sin(a*4+j*.21))
    const k=j*n+i,l=j*n+(i+1)%n
    p.push(w*(cos(a)*t+.124*b),h*b*(1+.129*cos(a+phase)+.087*sin(2*a+.85*j)),d*(sin(a)*t-.067*b))
    if(j)f.push(k-n,k,l,k-n,l,l-n)
  }
  const top=p.length/3
  p.push(w*.084,h,-.077*d,0,0,0)
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    f.push(top,top-n+j,top-n+i,top+1,i,j)
  }
  const o=surface(g,mat,p,f,false)
  o.rotation.y=angle
  o.position.set(x,y,z)
}

export function cushion(g:CostaObject3D,lite:CostaDetail,mat:CostaMaterial,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
  const far=lite==='distant',n=far?6:lite?8:12
  const rings=far?[0]:lite?[.04,.97]:[.035,.526,1.01,1.32]
  const p=[],f=[]
  for(const [j,b] of rings.entries())for(let i=0;i<n;i++){
    const a=i*tau/n,r=cos(b)*(1+.075*sin(a*3+x)+.046*sin(a*5+z))
    p.push(w*cos(a)*r,h*sin(b)*(1+.076*sin(3*a+z)*cos(b)),d*sin(a)*r)
    const k=j*n+i,l=j*n+(i+1)%n
    if(j)f.push(k-n,k,l,k-n,l,l-n)
  }
  const top=p.length/3
  p.push(0,h,0)
  for(let i=0;i<n;i++)f.push(top,top-n+(i+1)%n,top-n+i)
  const o=surface(g,mat,p,f)
  o.rotation.y=angle
  o.position.set(x,y,z)
}
export function grasses(g:CostaObject3D,lite:CostaDetail,groups:number[][],blades=17){
  if(lite==='distant')return
  const {sheet,flush}=botany(g)
  for(const [x,y,z,h] of groups){
    const n=lite?5:blades
    for(let i=0;i<n;i++){
      const a=2.3999*i+x*.14+z*.21,t=i/n,l=h*(.72+.28*sin(i*1.6+z))
      const v=(u:number,w=0)=>new T.Vector3(x+l*(cos(a)*u*(.844-.56*t)-sin(a)*w),
        y+l*u*(2.04-u*(1.77-.69*t)),z+l*(sin(a)*u*(.844-.56*t)+cos(a)*w))
      if(lite)sheet(sedge[i%4],[v(0,-.1),v(.57,-.067),v(1),v(.57,.067)],[0,1,3,1,2,3])
      else sheet(sedge[i%4],[v(0,-.043),v(0,.043),v(.53,-.042),v(.53,.042),v(1)],
        [0,1,2,1,3,2,2,3,4])
    }
  }
  flush()
}

export function stoneLight(parent:CostaObject3D,lite:CostaDetail,x:number,y:number,z:number,scale:number){
  const g=group(parent,'Snow-viewing lantern',x,y,z,.39)
  g.scale.setScalar(scale)
  const far=lite==='distant'
  for(const a of [0,tau/3,2*tau/3]){
    const leg=group(g,'Splayed foot',0,0,0,a)
    box(leg,basalt,0,.073,.123,.067,.171,.084).rotation.x=-.37
  }
  const n=far?6:lite?8:12
  cyl(g,rock[2],0,.174,0,.219,.069,.221,n)
  box(g,opal,0,.319,0,.216,.221,.216)
  box(g,basalt,0,.211,0,.277,.029,.277)
  for(const i of [-1,1])for(const j of [-1,1])box(g,basalt,i*.119,.324,j*.119,.037,.212,.037)
  if(!lite)for(const k of [-1,1]){
    for(const y of [.291,.372]){
      box(g,m.dark,0,y,.116*k,.223,.009,.011)
      box(g,m.dark,.116*k,y,0,.011,.009,.223)
    }
    box(g,m.dark,0,.325,.116*k,.013,.212,.013)
    box(g,m.dark,.116*k,.325,0,.013,.212,.013)
  }
  lathe(g,rock[2],0,0,0,lite?[[0,.424],[.341,.423],[.074,.581],[0,.613]]:
    [[0,.424],[.314,.417],[.361,.462],[.31,.458],[.242,.474],[.105,.539],[.072,.583],[0,.583]],n)
  if(!lite)lathe(g,basalt,0,0,0,[[.063,.576],[.075,.604],[.042,.629],[.058,.662],[.047,.704],[0,.752]],n)
}
