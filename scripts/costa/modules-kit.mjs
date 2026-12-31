// Joinery details shared by the Mirador modules. Dimensions in metres.
import * as T from 'three'
import {m,pi,mesh,box,cyl} from './villa-kit.mjs'

export const clear=new T.MeshStandardMaterial({
  name:'Laminated aqua glass',color:0x83b6bb,roughness:.138,metalness:.12,
  transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide,
})
export const steel=new T.MeshStandardMaterial({
  name:'Brushed stainless steel',color:0xc9c7bd,roughness:.28,metalness:.73,
})
export const enamel=new T.MeshStandardMaterial({
  name:'Black enamel',color:0x1e2223,roughness:.21,metalness:.19,
})
export const edge=new T.MeshStandardMaterial({
  name:'Polished glass edge',color:0x446664,roughness:.26,metalness:.28,
})

// Hexagonal socket screw on the +Z face.
export function screw(g,x,y,z,r=.009) {
  cyl(g,steel,x,y,z+.002,r,.004,r,10).rotation.x=pi/2
  cyl(g,m.dark,x,y,z+.0044,r*.46,.001,r*.46,6).rotation.x=pi/2
}

// The profile lies in XY. It is extruded about its midpoint in Z.
export function profile(g,mat,points,z,depth) {
  const shape=new T.Shape(points.map(p=>new T.Vector2(...p)))
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth})
  return mesh(g,mat,geo,0,0,z-depth/2)
}

// Separate edge material makes the polished cut visible at glancing angles.
export function pane(g,x,y,z,w,h,d=.014) {
  box(g,clear,x,y,z,w,h,d)
  for(const side of [-1,1])
    box(g,edge,x+side*w*.5,y,z,.003,h,d+.001)
}
