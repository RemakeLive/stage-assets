// Distances are physical. Keep an open 32 m radius for architecture, then
// irregular shoals and a far headland so the horizon moves in parallax.
import * as T from 'three'
import {group,mesh,beam,box,finish,seed} from './street-kit.mjs'
const double={side:T.DoubleSide}
const sea=finish('Turquoise bay',0x418d99,.37,.03)
const hull=finish('Lacquered hull',0x385058,.46,.18)
const cloth=finish('Mainsail',0xfff2df,.74,0,null,double)
const ochre=finish('Ochre jib',0xd97946,.81,0,null,double)
const light=finish('Foam',0xc4dcda,.54)
const rock=finish('Sandstone',0xba9365,.9,0,'stone',double)
const scrub=finish('Coastal scrub',0x748151,.94,0,'grass',double)
const ridge=finish('Distant headland',0x4f7174,.95,0,null,double)

function sheet(g,mat,points){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  geo.computeVertexNormals()
  mesh(g,mat,geo)
}
function skiff(g,x,z,yaw){
  const boat=group(g,'Sloop',x,.05,z,yaw)
  beam(boat,hull,[-1.93,.16,0],[1.96,.16,0],.26,.064,7)
  box(boat,cloth,-.43,.33,0,2.6,.16,.56)
  beam(boat,hull,[0,0,0],[0,4.77,0],.035,.017,6)
  for(const sign of [-1,1]){
    const a=[.07*sign,.58,0],b=[1.73*sign,.63,.18]
    const c=[.08*sign,sign<0?4.71:3.83,0],d=[.6*sign,1.44,.38]
    sheet(boat,sign<0?cloth:ochre,[a,b,d,b,c,d,c,a,d])
    beam(boat,hull,a,b,.017,.013,5)
  }
}
function island(g,rng,x,z,w,d,h,far=false){
  const points=[],sides=25
  for(let k=0;k<sides;k++){
    const a=2*Math.PI*k/sides,b=.85+.3*rng()
    points.push([w*b*Math.cos(a),.7+.35*rng(),d*b*Math.sin(a)])
  }
  const rings=[[1,.001],[.89,.108],[.63,.51],[.22,.88]]
  const at=(i,n)=>{
    if(n===rings.length)return [x+w*.12,h,z+d*.15]
    const [u,v,j]=points[i%sides], [r,t]=rings[n]
    return [x+u*r+w*.12*t,.035+v*h*t,z+j*r+d*.15*t]
  }
  for(let n=0;n<rings.length;n++){
    const vertices=[]
    for(let i=0;i<sides;i++){
      vertices.push(at(i,n),at(i,n+1),at(i+1,n))
      if(n+1<rings.length)vertices.push(at(i+1,n),at(i,n+1),at(i+1,n+1))
    }
    sheet(g,far?ridge:n===0?rock:scrub,vertices)
  }
}
function build(root){
  const rng=seed(194)
  const g=group(root,'Bahía')
  mesh(g,sea,new T.PlaneGeometry(180,180).rotateX(-Math.PI/2))
  const glitter=[]
  for(let i=0;i<950;i++){
    const t=rng()*Math.PI*2,r=14+40*rng(),w=.18+.79*rng()
    const x=r*Math.cos(t),z=r*Math.sin(t)
    glitter.push([x-w,.024,z],[x,.024,z+.032+rng()*.09],[x+w,.024,z])
  }
  sheet(g,light,glitter)
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5+.14
    island(g,rng,62*Math.cos(t),62*Math.sin(t),13+7*rng(),11+8*rng(),5+9*rng(),true)
  }
  for(const [x,z] of [[-32,-34],[-46,6],[13,-41],[44,12],[19,39],[-17,42]]){
    island(g,rng,x,z,8,6,3.9)
    island(g,rng,x+5,z-3,3,2,1.3)
  }
  skiff(g,-22,-9,.18)
  skiff(g,-14,-31,1.26)
  skiff(g,23,19,.69)
  skiff(g,-31,22,-1.02)
}
export const bay=[['costa-bay','Bahía · islands and sailboats','Landscape',build]]
