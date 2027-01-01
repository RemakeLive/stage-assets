import type {Plant,Branch} from './types.mjs'
export type Wind=(t:number,x:number,y:number,z:number)=>number[]
type Numeric=number[]|Float32Array|Float64Array
import {Matrix4,Euler,Vector3} from 'three'
export const duration=22,hz=60
const {cos,sin,min,max,exp,PI}=Math
const clamp=(x:number,a:number,b:number)=>min(b,max(a,x))
const bell=(x:number)=>exp(-x*x)
export function breeze(mode='gust'):Wind{
  if(mode==='off')return ()=>[0,0,0]
  if(!['gust','steady'].includes(mode))throw Error('Wind mode')
  return (t,x,y,z)=>{
    const s=t-.145*x-.037*z,phase=s*2.34+.31*z
    const pulse=mode==='steady'?0:
      2.75*bell((s-2.38)/.81)+3.7*bell((s-6.3)/1.14)+3.8*bell((s-10.36)/.63)+
      2.2*bell((s-13.8)/.87)+3.5*bell((s-16)/.95)+2.66*bell((s-20)/1.34)
    const exposure=clamp((y+.33)/4,.08,1.32)**.47
    const speed=(1.1+.33*sin(phase)+.215*cos(.56*y+5.08*s)+pulse)*exposure
    return [speed,.14*speed*sin(phase*1.4+y*.94),speed*(.31*cos(1.48*s+z*.2)+.12*sin(phase*2.28)-.13)]
  }
}
// Tapered cantilever with crown load, calibrated for visible motion.
// Stiffness scales with r^4/L. Bound frequency for stable semi-implicit steps.
export function material(radius:number,length:number){
  const r=clamp(radius,.014,.18),l=clamp(length,.22,4)
  const stiffness=120*(r/.055)**4/l
  const inertia=(.25+3.8*(r/.055)**2*l)*l*l/3
  const omega=clamp(Math.sqrt(stiffness/inertia),3.3,13)
  return {stiffness,inertia,omega,damping:clamp(.32+1.48*r,.32,.65),
    compliance:clamp(.0058*(.052/r)**1.45*l**.6,.00075,.015)}
}
export function springs(parts:Branch[],plant:Plant,wind=breeze()){
  const [,x,y,z,yaw,scale]=plant,angle=yaw*PI/180,cs=cos(angle),sn=sin(angle)
  const width=parts.length*2,N=duration*hz
  const data=new Float32Array((N+1)*width),q=new Float64Array(width),v=q.slice(),acc=q.slice()
  const joints=parts.map(({parent,anchor:[a,b,c],radius,length},i)=>{
    if(parent>=i||parent< -1||!Number.isInteger(parent)||!Number.isFinite(radius+length))throw Error('Invalid fork')
    return {...material(radius*scale,length*scale),parent,X:x+(cs*a+sn*c)*scale,
      Y:y+b*scale+length*.47*scale,Z:z+(cs*c-sn*a)*scale}
  })
  for(let step=-hz*3;step<=N;step++){
    for(let i=0;i<parts.length;i++){
      const {parent,X,Y,Z,omega,damping,compliance}=joints[i]
      if(parent<0)continue
      const [wx,wy,wz]=wind(step/hz,X,Y,Z)
      const force=Math.hypot(wx,wz)*compliance
      for(let a=0;a<2;a++){
        const j=2*i+a
        const flow=a?-(cs*wx-sn*wz):sn*wx+cs*wz
        const target=clamp(force*(flow+wy*sin(i*3.1+a)),-.245,.245)
        const drive=omega*omega*(target-q[j])-2*omega*damping*v[j]
        acc[j]=drive-.32*acc[parent*2+a]
        v[j]=clamp(v[j]+acc[j]/hz,-2.8,2.8)
        q[j]=clamp(q[j]+v[j]/hz,-.3,.3)
        if(Math.abs(q[j])>=.3)v[j]=0
      }
    }
    if(step>=0)data.set(q,step*width)
  }
  function sample(t:number,out:Numeric){
    const p=clamp(t*hz,0,N),i=Math.floor(p),frac=p-i
    for(let j=0;j<width;j++)out[j]=data[width*i+j]*(1-frac)+data[width*min(N,i+1)+j]*frac
    return out
  }
  const pose=new Float32Array(width),euler=new Euler(),point=new Vector3()
  const transforms=parts.map(()=>new Matrix4())
  // Parent * T(pivot) * R * T(-pivot) applies to absolute rest positions.
  function matrices(t:number,buffer:Numeric,offset=0){
    sample(t,pose)
    for(let i=0;i<parts.length;i++){
      const {anchor,parent}=parts[i],m=transforms[i]
      m.makeRotationFromEuler(euler.set(pose[i*2],0,pose[i*2+1]))
      point.fromArray(anchor).negate().applyMatrix4(m)
      m.setPosition(point.x+anchor[0],point.y+anchor[1],point.z+anchor[2])
      if(parent>=0)m.premultiply(transforms[parent])
      m.toArray(buffer,offset+i*16)
    }
    return buffer
  }
  return {data,sample,matrices}
}

// The emitter follows its simulated branch up to release. Thereafter it
// belongs to the air solver, even if its original branch springs back.
export function emitter(plant:Plant,solver:ReturnType<typeof springs>){
  const [,x,y,z,yaw,k]=plant
  const placement=new Matrix4().makeRotationY(yaw*Math.PI/180).scale(new Vector3(k,k,k)).setPosition(x,y,z)
  const matrices=new Float32Array(solver.data.length/(duration*hz+1)*8)
  const point=new Vector3(),matrix=new Matrix4()
  return (tip:number[],joint:number,time:number)=>{
    if(joint<0)return point.fromArray(tip).applyMatrix4(placement).toArray()
    solver.matrices(time,matrices)
    return point.fromArray(tip).applyMatrix4(matrix.fromArray(matrices,joint*16)).applyMatrix4(placement).toArray()
  }
}
