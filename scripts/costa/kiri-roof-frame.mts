import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup,Material as CostaMaterial} from 'three'
// Kiri · a flat court roof assembled about the house survey point. All
// soffits are at or above 2.80 m. Keep the inner trim outside the tree well.
import * as T from 'three'
import {group,mesh,box,pi} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'

const ash=finish('Pearl ash ceiling',0xf1d2a2,.59,0,'oak')
const cedar=finish('Oiled hinoki',0xd29a65,.54,0,'oak')
const timber=finish('Rift sawn cedar',0xb67a46,.58,0,'oak')
const key=finish('Dark heartwood spline',0x73422c,.53,0,'walnut')
const screen=finish('Charred fascia',0x463d34,.66,0,'walnut')
const metal=finish('Charcoal bronze',0x363431,.46,.49)
const edge=finish('Rubbed reveal',0x76604b,.36,.64)
const flash=finish('Amber edge',0xc58f5b,.39,.65)
const gravel=finish('Filter gravel',0xaaa397,.89,0,'asphalt')
const glow=finish('Cove strip',0xffdda6,.46,0,null,{emissive:0xffbc72,emissiveIntensity:.51})

const court=2.005
export const outletX=8.14, outletZ=5.71
// The four roof planes fall towards the four outlets. The restrained
// 1:100 gradient is carried through into the planting substrate.
export const waterLine=(x:number,z:number)=>2.993+.01*Math.hypot(Math.abs(x)-outletX,Math.abs(z)-outletZ)

// Construct a rectangular ring with a square or rectangular opening.
export function course(g:CostaObject3D,mat:CostaMaterial,x:number,z:number,u:number,v:number,y:number,h:number){
  for(const s of [-1,1]){
    box(g,mat,0,y+h/2,s*(z+v)/2,x*2,h,z-v)
    box(g,mat,s*(x+u)/2,y+h/2,0,x-u,h,v*2)
  }
}

function ceiling(g:CostaObject3D,lite:CostaDetail){
  // The inner and outer bearing rails run continuously above the walls.
  course(g,cedar,7.5,5.5,7.283,5.283,2.80,.14)
  course(g,timber,2.202,2.202,court,court,2.8,.14)
  course(g,ash,7.283,5.283,2.202,2.202,2.805,.135)
  course(g,cedar,8.061,6.061,7.5,5.5,2.896,.044)
  if(lite==='distant')return
  course(g,key,7.274,5.274,7.246,5.246,2.801,.017)
  course(g,key,2.241,2.241,2.211,2.211,2.801,.017)
  if(lite)return
  // Alternate the direction of the recessed board joints across the
  // four wings. The corners terminate on the continuous inner band.
  for(const s of [-1,1]){
    for(let i=0;i<17;i++){
      box(g,timber,0,2.805,s*(2.318+i*.177),14.489,.006,.005)
    }
    for(let i=0;i<28;i++){
      box(g,timber,s*(2.337+i*.177),2.805,0,.005,.006,4.409)
    }
    box(g,cedar,0,2.805,s*2.217,14.449,.009,.041)
    for(let i=0;i<5;i++){
      box(g,timber,s*(7.541+i*.112),2.896,0,.007,.006,10.991)
      box(g,timber,0,2.896,s*(5.541+i*.112),16.101,.006,.007)
    }
  }
}

// Each rail carries the upper half of the lap, each rafter the lower.
// The end spline, timber cheek and bronze pin remain visible below the lip.
function eave(root:CostaObject3D,side:number,length:number,wall:number,turn:boolean,lite:CostaDetail){
  const g=group(root,'Half-lap eave',turn?wall*side:0,0,turn?0:wall*side,
    turn?side*pi/2:side>0?0:pi)
  const full=length+.896
  box(g,timber,0,2.868,.359,full,.058,.123)
  box(g,screen,0,2.916,.533,full+.137,.037,.068)
  if(lite==='distant')return
  const n=(turn?22:30)/(lite?2:1)
  const stride=length/n
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*stride
    const width=lite?.113:i%2?.069:.098
    if(lite){
      box(g,cedar,x,2.852,.287,width,.104,.583)
      continue
    }
    box(g,cedar,x,2.82,.293,width,.04,.586)
    box(g,cedar,x,2.868,.149,width,.056,.298)
    box(g,cedar,x,2.868,.508,width,.056,.174)
    box(g,key,x,2.847,.601,width*.47,.038,.042)
    if(i%2)continue
    box(g,timber,x,2.862,.099,width+.047,.063,.194)
    box(g,flash,x,2.847,.624,.013,.027,.007)
    // The slot sits between the beams to keep their end faces unlit.
    box(g,metal,x+stride/2,2.871,.179,.306,.053,.055)
    box(g,glow,x+stride/2,2.841,.179,.283,.011,.027)
  }
}

function soffit(g:CostaObject3D,lite:CostaDetail){
  ceiling(g,lite)
  for(const s of [-1,1]){
    eave(g,s,15,5.5,false,lite)
    eave(g,s,11,7.5,true,lite)
    if(lite)continue
    for(const t of [-1,1]){
      // Corner blocks and two perpendicular tenon ends.
      box(g,cedar,7.858*s,2.821,5.858*t,.203,.042,.203)
      box(g,key,7.969*s,2.86,5.858*t,.089,.036,.062)
      box(g,key,7.858*s,2.86,5.969*t,.062,.036,.089)
      box(g,flash,7.859*s,2.806,5.859*t,.059,.011,.059)
    }
  }
  if(lite==='distant')return
  // Recessed slots on the four exposed courtyard reveals.
  for(const s of [-1,1]){
    for(const side of [false,true]){
      const r=group(g,'Court reveal',side?s*2.01:0,0,side?0:s*2.01,
        side?s*pi/2:s>0?0:pi)
      box(r,screen,0,2.892,0,4.008,.095,.011)
      box(r,glow,0,2.86,-.004,3.421,.017,.006)
      if(lite)continue
      for(const u of [-1,1]){
        box(r,key,1.848*u,2.865,-.002,.122,.098,.009)
        box(r,flash,1.848*u,2.867,-.004,.046,.023,.008)
      }
    }
  }
}

function gravelBed(g:CostaObject3D){
  // The drain throat is physically open through the deck and gravel bed.
  const reflect=(a:number[])=>[...a.slice(1).reverse().map(x=>-x),...a]
  const xs=reflect([0,court,4,6,8.088,8.192,8.35])
  const zs=reflect([0,court,4,5.658,5.762,6.35])
  const positions:number[]=[],faces:number[]=[]
  for(const z of zs)for(const x of xs)positions.push(x,waterLine(x,z),z)
  for(let j=1;j<zs.length;j++)for(let i=1;i<xs.length;i++){
    const x=Math.abs(xs[i-1]+xs[i])/2,z=Math.abs(zs[j-1]+zs[j])/2
    if(x<court&&z<court)continue
    if(Math.abs(x-outletX)<.052&&Math.abs(z-outletZ)<.052)continue
    const k=i+xs.length*j
    faces.push(k-xs.length-1,k-1,k,k,k-xs.length,k-xs.length-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  mesh(g,gravel,geo,0,0,0)
}

function drainage(g:CostaObject3D,lite:CostaDetail){
  // Independent port and starboard strips leave room for the rain chains.
  course(g,metal,8.088,6.346,court,court,2.94,.052)
  for(const s of [-1,1]){
    box(g,metal,8.269*s,2.966,0,.154,.052,12.692)
    box(g,metal,outletX*s,2.966,0,.104,.052,11.316)
    for(const t of [-1,1]){
      box(g,metal,outletX*s,2.966,6.054*t,.104,.052,.584)
      if(lite==='distant')continue
      const p=group(g,'Scupper',outletX*s,2.994,outletZ*t)
      for(const k of [-1,1]){
        box(p,edge,k*.054,.003,0,.018,.026,.13)
        box(p,edge,0,.003,k*.055,.091,.026,.015)
      }
      for(let i=-2;i<=2;i++)box(p,metal,0,.01,i*.019,.097,.015,.006)
    }
  }
  gravelBed(g)
  // Stepped roof profile. The narrow lower fold casts a shadow below
  // the raised seam, so the planted buildup recedes behind a thin edge.
  course(g,metal,8.35,6.35,8.333,6.333,2.992,.091)
  course(g,metal,8.278,6.278,8.213,6.213,2.992,.183)
  course(g,metal,2.091,2.091,2.011,2.011,2.992,.255)
  course(g,metal,8.305,6.305,8.19,6.19,3.175,.024)
  course(g,metal,2.118,2.118,court,court,3.247,.026)
  if(lite==='distant')return
  course(g,edge,8.35,6.35,8.324,6.324,2.939,.019)
  course(g,flash,8.35,6.35,8.313,6.313,3.083,.009)
  course(g,edge,2.034,2.034,court,court,3.049,.021)
  if(lite)return
  for(const s of [-1,1]){
    for(let i=-5;i<=5;i++){
      box(g,edge,i*1.5,3.2,6.245*s,.023,.009,.125)
      if(Math.abs(i)<5)box(g,edge,8.245*s,3.2,i*1.422,.125,.009,.023)
    }
  }
}

export function canopy(root:CostaGroup,lite:CostaDetail=false){
  soffit(group(root,'Cedar ceiling and exposed joinery'),lite)
  drainage(group(root,'Gravel falls and bronze caps'),lite)
}
