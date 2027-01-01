// Hanami · understory. Original CC0 geometry in the same local metres as
// landscape(). Restore the exported placement before stacking the two layers.
import * as T from 'three'
import {seed,finish,mesh} from '../costa/street-kit.mjs'
import {landscape} from './park-land.mjs'

const {sin,cos,abs,min,max,PI,round}=Math, tau=2*PI
const moss=[0x69883b,0x849b39,0x96af4d,0x5b8336]
const sedge=[0x6f9937,0x849f45,0xa4b84c,0x617435,0x9eae44]
const foliage=[0x629441,0x437439,0x43673b,0x758b38,0x8eaa3f]
const azalea=[0xd7335d,0xe85975,0xff8c90,0xffbacb,0xfff3e9]
const meadowMix=[0xfaf6df,0xfcde67,0xc4a5fa,0xffc4d9,0xfffaf3]
const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const offset=(p:T.Vector3,a:number,d:number,h:number)=>vector(p.x+cos(a)*d,p.y+h,p.z+sin(a)*d)

// Lift the actual garden's shoreline and paving sections. In particular the
// path edges interpolate linearly between pavers, not along an ideal spline.
function survey(){
  const root=new T.Group(),bank:T.Vector3[]=[],sections=new Map<number,{z:number;lo:number;hi:number}>(),plants:T.Mesh[]=[],stones:T.Mesh[]=[]
  landscape(root)
  root.updateMatrixWorld()
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const geo:T.BufferGeometry=o.geometry,pos=geo.attributes.position
    if(o.material.name==='Moss lawn'){
      // The first level ring marks the break from the sloped waterline.
      if(!geo.index)throw Error('Missing lawn indices')
      const ring=new Set<number>()
      for(let i=0;i<geo.index.count;i+=3){
        const tri=Array.from(geo.index.array.subarray(i,i+3))
        if(tri.some(j=>pos.getY(j)<0))for(const j of tri)if(pos.getY(j)===0)ring.add(j)
      }
      for(const i of [...ring].sort((a,b)=>a-b))bank.push(vector(pos.getX(i),0,pos.getZ(i)))
    }
    if(geo.type==='BoxGeometry'){
      for(let i=0;i<pos.count;i++){
        const p=vector().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)
        const key=round(p.z*1000),range=sections.get(key)??{z:p.z,lo:Infinity,hi:-Infinity}
        range.lo=min(range.lo,p.x);range.hi=max(range.hi,p.x)
        sections.set(key,range)
      }
    }
    if(geo.type==='IcosahedronGeometry'){
      const center=vector().setFromMatrixPosition(o.matrixWorld)
      if(o.material.userData.surface==='stone'){
        if(abs(center.z)<5&&abs(center.x)<10.5)stones.push(o)
      }
      else if(abs(center.x)<7.6&&center.z> -8.2&&center.z<14.7)plants.push(o)
    }
  })
  if(!bank.length||!sections.size)throw Error('Missing Hanami terrain contours')
  const edge=[...sections.values()].sort((a,b)=>a.z-b.z)
  function path(z:number){
    const i=edge.findIndex(p=>p.z>=z)
    if(i<=0)return null
    const a=edge[i-1],b=edge[i]
    if(b.z-a.z>1)return null
    const t=(z-a.z)/(b.z-a.z)
    return [a.lo+(b.lo-a.lo)*t,a.hi+(b.hi-a.hi)*t]
  }
  // Horizontal signed distance. Positive values are on level ground.
  function dry(x:number,z:number){
    let d=Infinity,inside=false
    for(let i=0,j=bank.length-1;i<bank.length;j=i++){
      const a=bank[i],b=bank[j],u=b.x-a.x,v=b.z-a.z
      const t=max(0,min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v)))
      d=min(d,(x-a.x-u*t)**2+(z-a.z-v*t)**2)
      if((a.z>z)!==(b.z>z)&&x<a.x+u*(z-a.z)/v)inside=!inside
    }
    return (inside?-1:1)*Math.sqrt(d)
  }
  function setback(p:T.Vector3){
    const range=path(p.z)
    if(!range)return Infinity
    const [left,right]=range
    // Leave room for the angled northern flagstones.
    return max(left-p.x,p.x-right)*(p.z<0?.458:.9)
  }
  return {bank,path,dry,setback,plants,stones}
}

function layer(name:string,roughness:number,surface?:string|null,shadow=false){
  const positions:number[]=[],rgb:number[]=[],indices:number[]=[]
  function vertex(p:T.Vector3,hex:T.ColorRepresentation,gain=1,opacity=1){
    positions.push(...p.toArray())
    const c=new T.Color(hex).multiplyScalar(gain)
    rgb.push(...c.toArray().map(v=>round(255*min(1,v))))
    if(shadow)rgb.push(round(255*opacity))
    return positions.length/3-1
  }
  function assemble(group:T.Group){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Uint8BufferAttribute(rgb,shadow?4:3,true))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mat=finish(name,0xffffff,roughness,0,surface,{
      vertexColors:true,side:shadow?T.FrontSide:T.DoubleSide,
      transparent:shadow,depthWrite:!shadow,
    })
    mesh(group,mat,geo)
  }
  return {vertex,indices,assemble}
}

export function meadow(){
  const group=new T.Group(),rng=seed(904283)
  group.name='Water garden · understory'
  const pick=<A,>(l:A[])=>l[Math.floor(rng()*l.length)]
  const grasses=layer('Bending sedges',.84)
  const leaves=layer('Evergreen azalea',.73,'grass')
  const flowers=layer('Azalea and meadow florets',.61)
  const pillows=layer('Cushion moss',.95,'grass')
  const shade=layer('Soft ground occlusion',1,null,true)
  const {bank,path,dry,setback,plants,stones}=survey()

  // Only the inner point has alpha. The edge is transparent and the
  // underlying grass texture stays visible all the way to the stem.
  function shadow(p:T.Vector3,r:number,alpha:number){
    const ink=0x16281a
    r=min(r,.9*dry(p.x,p.z),.9*setback(p))
    if(r<.057)return
    const j=shade.vertex(vector(p.x,.003,p.z),ink,1,alpha)
    for(let i=0;i<8;i++){
      shade.vertex(offset(vector(p.x,.003,p.z),i*tau/8,r*(.9+.18*rng()),0),ink,1,0)
      shade.indices.push(j,j+1+(i+1)%8,j+1+i)
    }
  }
  function blade(p:T.Vector3,a:number,w:number,h:number,d:number,tint:T.ColorRepresentation){
    const b=a+PI/2
    const q=offset(p,a,d*.32,h*.66)
    const j=grasses.vertex(offset(p,b,-w,0),tint,.28)
    grasses.vertex(offset(p,b,w,0),tint,.28)
    grasses.vertex(offset(q,b,-w*.69,0),tint,.91)
    grasses.vertex(offset(q,b,w*.69,0),tint,.91)
    grasses.vertex(offset(p,a,d,h),tint,1.39)
    grasses.indices.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4)
  }
  function leaf(p:T.Vector3,a:number,r:number,up:number){
    const tint=pick(foliage),q=offset(p,a,r*.52,up*.63+.007),w=r*.246
    const j=leaves.vertex(p,tint,.48)
    leaves.vertex(offset(q,a+PI/2,-w,0),tint,.96)
    leaves.vertex(offset(p,a,r,up),tint,1.41)
    leaves.vertex(offset(q,a+PI/2,w,0),tint,.84)
    leaves.indices.push(j,j+1,j+2,j,j+2,j+3)
  }
  function bloom(p:T.Vector3,r:number,tint:T.ColorRepresentation,normal=vector(0,1,0)){
    const q=new T.Quaternion().setFromUnitVectors(vector(0,1,0),normal)
    const turn=tau*rng(),dx=rng()-.5,dz=rng()-.5
    const center=flowers.vertex(p,0xffc236)
    for(let i=0;i<15;i++){
      const a=turn+i*tau/15
      const l=r*(i%3?.87+.18*rng():.48)
      const rise=r*(.31+.22*rng())+(dx*cos(a)+dz*sin(a))*l
      const vertex=offset(vector(),a,l,rise).applyQuaternion(q).add(p)
      flowers.vertex(vertex,tint,i%3?1.23:.88)
      flowers.indices.push(center,center+1+(i+1)%15,center+1+i)
    }
  }
  function tuft(p:T.Vector3,h:number,withBloom:boolean){
    const n=6+Math.floor(4*rng()),turn=tau*rng()
    for(let i=0;i<n;i++){
      const a=turn+i*2.4,k=rng()
      blade(offset(p,a,.008+rng()*.034,-.004),a,.004+.006*rng(),
        h*(.51+.7*k),h*(.89-.46*k),pick(sedge))
    }
    if(withBloom){
      const a=turn+1.1,y=h*1.44,tip=offset(p,a,.038,y)
      const j=grasses.vertex(offset(p,a+PI/2,-.003,-.003),0x48672c)
      grasses.vertex(offset(p,a+PI/2,.003,-.003),0x48672c)
      grasses.vertex(offset(tip,a+PI/2,.003,0),0x82a446)
      grasses.vertex(offset(tip,a+PI/2,-.003,0),0x82a446)
      grasses.indices.push(j,j+1,j+2,j,j+2,j+3)
      leaf(p.clone().lerp(tip,.56),a+1.1,.053,.021)
      leaf(p.clone().lerp(tip,.37),a-2.1,.061,.035)
      bloom(tip,.023+.019*rng(),pick(meadowMix))
    }
  }
  function pillow(p:T.Vector3,r:number,normal=vector(0,1,0)){
    const q=new T.Quaternion().setFromUnitVectors(vector(0,1,0),normal)
    const sample=(a:number,d:number,h:number)=>offset(vector(),a,d,h).applyQuaternion(q).add(p)
    const tint=pick(moss),n=8,a=tau*rng()
    const j=pillows.vertex(sample(a,.008,r*.56),tint,1.24)
    for(let i=0;i<n;i++){
      const u=i*tau/n+a,d=r*(.74+.46*rng())
      pillows.vertex(sample(u,d*.66,r*(.2+.25*rng())),tint,1)
      pillows.vertex(sample(u,d,-.008),tint,.34)
      const l=j+1+2*i,m=j+1+2*((i+1)%n)
      pillows.indices.push(j,m,l,l,m,l+1,m,m+1,l+1)
    }
  }

  // Patches leave bare intervals, especially on the inside of turns.
  function patch(p:T.Vector3){
    if(dry(p.x,p.z)<.161||setback(p)<.069)return
    const h=.098+rng()*.123
    shadow(p,.233,.54)
    for(let i=0;i<5;i++){
      const q=offset(p,tau*rng(),.201*rng(),0)
      const inset=setback(q)
      if(inset<.101||dry(q.x,q.z)<.085)continue
      tuft(q,min((inset-.047)*1.04,h*(.64+.54*rng())),rng()<.21)
    }
    if(rng()<.58)pillow(p,min(.086+rng()*.13,.79*dry(p.x,p.z),.79*setback(p)))
  }
  for(const sign of [-1,1])for(let i=0;i<43;i++){
    const z=i<14?-4.04-rng()*4:4.04+rng()*11.32
    const edge=path(z)
    if(!edge)throw Error("Missing path edge")
    const x=(sign<0?edge[0]:edge[1])+sign*(.21+.68*rng()**2)
    patch(vector(x,0,z))
  }
  for(let i=0;i<bank.length;i+=3){
    const p=bank[i]
    if(abs(p.x)<1.58)continue
    patch(p.clone().addScaledVector(p.clone().normalize(),.32+.55*rng()))
  }

  // Seat the rosettes on the actual upward faces of the park's azaleas
  // and mossy stones. Barycentric attachment keeps the shoots connected
  // despite the irregular deformation of each specimen.
  function dress(o:T.Mesh,stone:boolean){
    const center=vector().setFromMatrixPosition(o.matrixWorld)
    const pos=o.geometry.attributes.position
    const point=(i:number)=>vector().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld)
    const tint=pick(azalea),phase=tau*rng()
    const r=new T.Box3().setFromObject(o).getSize(vector()).x
    if(!stone&&dry(center.x,center.z)>.22)shadow(center,r*.91,.7)
    for(let i=0;i<pos.count;i+=3){
      const a=point(i),b=point(i+1),c=point(i+2)
      const face=new T.Triangle(a,b,c)
      const n=face.getNormal(vector())
      if(n.y<.14||rng()>(stone?.27:.59))continue
      const p=face.getMidpoint(vector()).lerp(b,.32*rng())
      if(p.y<.04||setback(p)<.15)continue
      const turn=phase+i*2.4
      if(stone){
        // Bound the skirt inside its host triangle.
        const radius=.8*min(...[[a,b],[b,c],[c,a]].map(([u,v])=>
          p.distanceTo(new T.Line3(u,v).closestPointToPoint(p,true,vector()))))
        if(n.y>.51&&radius>.019)pillow(p,min(.15,radius),n)
        continue
      }
      const span=.073+.049*rng()
      for(let k=0;k<3;k++)leaf(p,turn+k*2.13,span*(.72+rng()*.46),span*(rng()*.57+.09))
      if(rng()<.35)bloom(p,.04+rng()*.022,tint,n)
    }
  }
  plants.forEach(o=>dress(o,false))
  stones.forEach(o=>dress(o,true))
  for(const layer of [grasses,leaves,flowers,pillows,shade])layer.assemble(group)
  return group
}
