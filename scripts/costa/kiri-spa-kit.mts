import type {Object3D as CostaObject3D,Material as CostaMaterial} from 'three'
// Kiri • timber, washi paper, stoneware and weathered metals.
import * as T from 'three'
import {group,mesh,box,cyl,beam,curve,lathe,m,pi} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'
export {T,group,mesh,box,cyl,beam,curve,lathe,m,pi,finish}
export const {sin,cos}=Math
export const cedar=finish('Hinoki heartwood',0xe3b378,.53,0,'oak')
export const straw=finish('Hinoki sapwood',0xf1cb94,.57,0,'oak')
export const amber=finish('Steamed cypress',0xd49a62,.5,0,'oak')
export const dark=finish('Burnt cedar',0x453a31,.58,0,'walnut')
export const iron=finish('Patinated bronze',0x49453c,.31,.53)
export const bronze=finish('Satin aged brass',0xd89650,.33,.66)
export const brass=finish('Burnished lip',0xe7c084,.26,.63)
export const salt=finish('Salt glaze',0xebe5d1,.29,0,'fired')
export const celadon=finish('Celadon',0x80a59b,.26,0,'fired')
export const ink=finish('Black glaze',0x243d3e,.22,0,'fired')
export const stone=finish('Smoked andesite',0x4d514c,.61,0,'stone')
export const opal=finish('Warm shoji paper',0xffecc8,.72,0,'linen',
  {emissive:0xffc27a,emissiveIntensity:.52,side:T.DoubleSide})
export const white=finish('Seed paper',0xfff0dc,.82,0,'linen')
export const foliage=finish('Olive leaf',0x59714f,.63,0,null,{side:T.DoubleSide})
export const newLeaf=finish('Spring tip',0xa4ac62,.58,0,null,{side:T.DoubleSide})

// Sweep a sequence of cross-sections around the Y axis. Column is angular
// progress, row is profile index. Going up the outside and down the return
// gives front-facing triangles across the lip, inside and out.
export function sweep(g:CostaObject3D,mat:CostaMaterial,segments:number,rows:number,at:(u:number,j:number)=>number[],closed=true,reverse=false){
  const points=[],indices:number[]=[]
  const n=closed?segments:segments+1
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    points.push(...at(i/segments,j))
    if(!j||(!closed&&i===segments))continue
    const c=j*n+i,d=j*n+(i+1)%n,a=c-n,b=d-n
    if(reverse)indices.push(a,b,c,b,d,c)
    else indices.push(a,c,b,b,c,d)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g,mat,geo,0,0,0)
}

// Broad lanceolate leaves bend along a central fold. The two halves
// face slightly different directions so they can catch grazing light.
export function leaf(g:CostaObject3D,mat:CostaMaterial,x:number,y:number,z:number,a:number,pitch:number,length:number,width:number,fall=.33) {
  const o=group(g,'Leaf',x,y,z,a)
  o.rotation.order='YXZ'
  o.rotation.z=pitch
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0, .34*length,.028*length,width, .34*length,.079*length,0,
    .34*length,.028*length,-width, .71*length,-.053*length,width*.67,
    .71*length,0,0, .71*length,-.053*length,-width*.67,
    length,-fall*length,0,
  ],3))
  geo.setIndex([0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6])
  geo.computeVertexNormals()
  mesh(o,mat,geo,0,0,0)
}
