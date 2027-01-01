import type {Object3D as CostaObject3D,Material as CostaMaterial} from 'three'
// Casa Lumbre. The authored origin is the centre of the stair at finished floor.
import * as T from 'three'
import {m as base,group,mesh,box,cyl,lathe,beam,curve,soft,books,vase,globe} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'

export {T,group,mesh,box,cyl,lathe,beam,curve,soft,books,vase,globe}
export const {PI,cos,sin}=Math
export const sides=[-1,1]
export const m={
  ...base,
  leather:finish('Saddle leather',0xab633d,.51,0,'leather'),
  green:finish('Eucalyptus lacquer',0x7c8976,.47),
  lacquer:finish('Piano black',0x191c1b,.19,.17),
  grille:finish('Woven charcoal',0x403b39,.8,0,'linen'),
  dial:finish('Amber indicator',0xffb953,.36,0,null,{emissive:0xff8f19}),
  rug:finish('Dune wool',0xcdb695,.9,0,'linen'),
  trim:finish('Fumed walnut',0x442818,.49,0,'walnut'),
  stain:finish('Satin stainless',0xb4b6ac,.28,.71),
  jade:finish('Glazed celadon',0x9fae97,.21),
  smoke:finish('Smoky crystal',0xb9cebf,.09,.17,null,{transparent:true,opacity:.35,side:T.DoubleSide}),
}
export function torus(g:CostaObject3D,mat:CostaMaterial,x:number,y:number,z:number,r:number,wall:number,n=20){
  return mesh(g,mat,new T.TorusGeometry(r,wall,5,n),x,y,z)
}
export function disc(g:CostaObject3D,mat:CostaMaterial,x:number,y:number,z:number,r:number,d:number,n=20){
  const o=cyl(g,mat,x,y,z,r,d,r,n)
  o.rotation.x=PI/2
  return o
}
// Closed solid swept along an arc, with separate caps and normals at each crease.
// Profile is an ordered loop in the local radial/height plane.
export function arc(g:CostaObject3D,mat:CostaMaterial,start:number,end:number,steps:number,profile:[number,number][],at:(angle:number,radius:number,height:number)=>number[]){
  const pos:number[]=[],indices:number[]=[]
  for(let k=0;k<profile.length;k++) {
    const offset=pos.length/3
    for(let i=0;i<=steps;i++){
      const t=start+(end-start)*i/steps
      for(const j of [k,(k+1)%profile.length]) pos.push(...at(t,...profile[j]))
      if(!i) continue
      const d=offset+2*i
      indices.push(d-2,d,d-1, d-1,d,d+1)
    }
  }
  for(const t of [start,end]){
    const a=pos.length/3
    for(const row of profile) pos.push(...at(t,...row))
    for(let j=1;j<profile.length-1;j++) {
      if(t===start) indices.push(a,a+j,a+j+1)
      else indices.push(a,a+j+1,a+j)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g,mat,geo,0,0,0)
}
