import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export function finish(name,color,roughness=.75,metalness=0,surface,extra={}) {
  const m=new T.MeshStandardMaterial({name,color,roughness,metalness,...extra})
  if(surface) m.userData.surface=surface
  return m
}
export const m={
  iron:finish('Cast iron',0x474843,.58,.51,'concrete'),
  brass:finish('Brushed bronze',0xba8247,.38,.67),
  steel:finish('Bead blasted stainless',0xb5b4ad,.35,.66),
  dark:finish('Graphite powder coat',0x262f30,.42,.33),
  wood:finish('Iroko',0xb37643,.51,0,'oak'),
  end:finish('Oiled heartwood',0x8f5932,.46,0,'walnut'),
  diffuser:finish('Frosted lamp',0xffefc7,.38,0,null,{emissive:0xffd896}),
  road:finish('Bitumen and grey aggregate',0x5d6063,.86,0,'asphalt'),
  stripe:finish('Reflective white',0xfaf8e9,.5,0,'concrete'),
  yellow:finish('Ochre safety tactile',0xe3ad4f,.7,0,'stone'),
  stone:finish('Cement',0xbebbb1,.82,0,'concrete'),
  edge:finish('Cut granite',0xdbd6ce,.7,0,'stone'),
  sand:finish('Honed sand',0xdacdb7,.7,0,'stone'),
  grout:finish('Basalt grout',0x67615a),
  rust:finish('Weathering steel',0xa25134,.69,.18,'concrete'),
  grass:finish('Coastal meadow',0x82904b,.97,0,'grass'),
  earth:finish('Shredded bark',0x594033,.95,0,'asphalt'),
}
export function group(parent,name,x=0,y=0,z=0,yaw=0) {
  const g=new T.Group()
  g.name=name
  g.position.set(x,y,z)
  g.rotation.y=yaw
  parent.add(g)
  return g
}
export function mesh(g,mat,geo,x=0,y=0,z=0) {
  const o=new T.Mesh(geo,mat)
  o.position.set(x,y,z)
  g.add(o)
  return o
}
export function box(g,mat,x,y,z,w,h,d,bevel=0) {
  const geo=bevel?new RoundedBoxGeometry(w,h,d,1,bevel):new T.BoxGeometry(w,h,d)
  return mesh(g,mat,geo,x,y,z)
}
export function cyl(g,mat,x,y,z,r,h,rt=r,n=16) {
  return mesh(g,mat,new T.CylinderGeometry(rt,r,h,n),x,y,z)
}
export function beam(g,mat,start,end,r,rt=r,n=8) {
  const a=new T.Vector3(...start),b=new T.Vector3(...end)
  const o=cyl(g,mat,...a.clone().lerp(b,.5).toArray(),r,a.distanceTo(b),rt,n)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return o
}
export function seed(s) {
  return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
}
