type Height=number|((x:number,z:number)=>number)
interface Batch {xyz:number[];uv:number[];index:number[];color:number[]}
// Trazo · original CC0-1.0 geometry. One indexed draw per finish, including
// the details on a long edge. All coordinates and UV lengths are in metres.
import * as T from 'three'

const ring=([a,b,c,d]:number[],y:Height,r=0)=>[
  [a+r,c+r],[a+r,d-r],[b-r,d-r],[b-r,c+r],
].map(([x,z])=>[x,typeof y==='function'?y(x,z):y,z])

export function forms(root:T.Group,name:string){
  const batches=new Map<T.MeshStandardMaterial,Batch>()
  function face(material:T.MeshStandardMaterial,corners:number[][],tone=1){
    let batch=batches.get(material)
    if(!batch){batch={xyz:[],uv:[],index:[],color:[]};batches.set(material,batch)}
    const {xyz,uv,index,color}=batch
    const start=xyz.length/3
    const [a,b,c]=corners
    const normal=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a))
      .cross(new T.Vector3().fromArray(c).sub(new T.Vector3().fromArray(a)))
    const u=Math.abs(normal.x),v=Math.abs(normal.y),w=Math.abs(normal.z)
    for(const [x,y,z] of corners){
      xyz.push(x,y,z)
      uv.push(u>v&&u>w?z:x,v>u&&v>w?z:y)
      if(material.vertexColors)color.push(tone,tone,tone)
    }
    index.push(start,start+1,start+2,start,start+2,start+3)
  }
  function skirt(m:T.MeshStandardMaterial,upper:number[][],lower:number[][],tone?:number){
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(m,[upper[i],lower[i],lower[j],upper[j]],tone)
    }
  }
  // A prism may follow ramps. The optional bevel cuts only the upper rim.
  function solid(m:T.MeshStandardMaterial,bounds:number[],base:Height,top:Height,bevel=0){
    const lower=ring(bounds,base),upper=ring(bounds,top,bevel)
    face(m,upper)
    if(bevel){
      const mid=ring(bounds,top).map(([x,y,z])=>[x,y-bevel,z])
      skirt(m,upper,mid)
      skirt(m,mid,lower)
    }else skirt(m,upper,lower)
    face(m,lower.reverse())
  }
  // A five-face wearing layer with its bevel meeting the grout bed exactly.
  function surface(m:T.MeshStandardMaterial,bounds:number[],depth:number,bevel:number,tone:number){
    const upper=ring(bounds,0,bevel)
    face(m,upper,tone)
    skirt(m,upper,ring(bounds,-depth),tone)
  }
  function finish(){
    const part=new T.Group()
    part.name=name
    for(const [m,{xyz,uv,index,color}] of batches){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      if(color.length)geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
      geo.setIndex(index)
      geo.computeVertexNormals()
      const item=new T.Mesh(geo,m)
      item.name=name+' · '+m.name
      part.add(item)
    }
    root.add(part)
    return part
  }
  return {solid,surface,finish}
}

// Clip the blank against the well rather than masking it with a dark face.
// Each remaining rectangle belongs to exactly one of the four strips.
export function cut(bounds:number[],hole:number[]|null,emit:(bounds:number[])=>void){
  if(!hole)return emit(bounds)
  const [x0,x1,z0,z1]=bounds
  const a=Math.max(x0,hole[0]),b=Math.min(x1,hole[1])
  const c=Math.max(z0,hole[2]),d=Math.min(z1,hole[3])
  if(a>=b||c>=d)return emit(bounds)
  if(c-z0>.00001)emit([x0,x1,z0,c])
  if(z1-d>.00001)emit([x0,x1,d,z1])
  if(a-x0>.00001)emit([x0,a,c,d])
  if(x1-b>.00001)emit([b,x1,c,d])
}
