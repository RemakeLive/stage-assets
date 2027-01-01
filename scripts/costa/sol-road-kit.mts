// Costa / Sol • local datum in metres. Each arm runs toward +Z, with
// approaching right-hand traffic in the +X lane, heading toward the origin.
import * as T from 'three'
import {m,finish,group,mesh,box,cyl,beam} from './street-kit.mjs'

const halfPi=Math.PI/2
const radial:[label:string,end:number,yaw:number,eastWest:boolean][]=[
  ['South',20,0,false],
  ['East',24,halfPi,true],
  ['North',20,Math.PI,false],
  ['West',24,-halfPi,true]
]
const paint=finish('Sun yellow marking',0xf6c144,.54,0,'concrete')
const joint=finish('Shadow joint',0x877f73,.86,0,'stone')
const gutter=finish('Channel concrete',0x92928d,.77,0,'concrete')
const grip=finish('Ramp broom finish',0xb9b1a3,.78,0,'concrete')
const pebble=finish('Limestone pavers',0xc9c6bc,.82,0,'stone')
const teal=finish('Sol enamel',0x155254,.37,.18)
const white=finish('Porcelain white',0xf6f4e7,.45,.08)
const red=finish('Traffic red',0xba3428,.43,.07)

// Planar, convex faces. A fan rather than a box permits true shared edges
// between slopes, flares and the curving gutter. UVs are projected at export.
function face(g:T.Object3D,m:T.Material,points:number[][],normal=[0,1,0]) {
  const vec=points.map(p=>new T.Vector3(...p))
  const order=[]
  const axis=new T.Vector3(...normal)
  for(let j=2;j<points.length;j++) {
    const n=vec[j-1].clone().sub(vec[0]).cross(vec[j].clone().sub(vec[0]))
    if(n.dot(axis)>0) order.push(0,j-1,j)
    else order.push(0,j,j-1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  geometry.setIndex(order)
  geometry.computeVertexNormals()
  return mesh(g,m,geometry)
}

function horizontal(g:T.Group,m:T.Material,y:number,points:number[][],up=true) {
  return face(g,m,points.map(([x,z])=>[x,y,z]),[0,up?1:-1,0])
}

export {T,m,finish,group,mesh,box,cyl,beam,halfPi,radial,paint,joint,gutter,grip,pebble,teal,white,red,face,horizontal}
