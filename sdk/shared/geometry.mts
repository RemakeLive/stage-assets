import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export function finish(name:string,color:T.ColorRepresentation,roughness=.75,metalness=0,surface?:string|null,extra:T.MeshStandardMaterialParameters={}) {
  const m=new T.MeshStandardMaterial({name,color,roughness,metalness,...extra})
  if(surface) m.userData.surface=surface
  return m
}
export function group(parent:T.Object3D,name:string,x=0,y=0,z=0,yaw=0) {
  const g=new T.Group()
  g.name=name
  g.position.set(x,y,z)
  g.rotation.y=yaw
  parent.add(g)
  return g
}
export function mesh(g:T.Object3D,mat:T.Material,geo:T.BufferGeometry,x=0,y=0,z=0) {
  const o=new T.Mesh(geo,mat)
  o.position.set(x,y,z)
  g.add(o)
  return o
}
export function box(g:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,bevel=0) {
  const geo=bevel?new RoundedBoxGeometry(w,h,d,1,bevel):new T.BoxGeometry(w,h,d)
  return mesh(g,mat,geo,x,y,z)
}
export function cyl(g:T.Object3D,mat:T.Material,x:number,y:number,z:number,r:number,h:number,rt=r,n=16) {
  return mesh(g,mat,new T.CylinderGeometry(rt,r,h,n),x,y,z)
}
export function beam(g:T.Object3D,mat:T.Material,start:number[],end:number[],r:number,rt=r,n=8) {
  const a=new T.Vector3(...start),b=new T.Vector3(...end)
  const o=cyl(g,mat,...a.clone().lerp(b,.5).toArray(),r,a.distanceTo(b),rt,n)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return o
}
export function seed(s:number) {
  return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
}

// Architectural reveals use a radius slightly smaller than the thinnest face.
export function insetBox(g:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,bevel=0) {
  return box(g,mat,x,y,z,w,h,d,bevel?Math.min(w*.49,h*.49,d*.49,bevel):0)
}

export const glass=finish('Low iron glazing',0x9ccbd5,.14,.18,null,
  {transparent:true,opacity:.125,side:T.DoubleSide,depthWrite:false})
export const lamp=finish('Warm opal',0xffefd1,.35,0,null,
  {emissive:0xffd89c,emissiveIntensity:.92})
