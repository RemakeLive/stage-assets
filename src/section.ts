import * as T from 'three'

// Intersect actual triangles with the horizontal cutting plane. Join
// coincident endpoints across UV seams and leave open surfaces unfilled.
interface Edge {points: T.Vector2[]; used: boolean}
export function section(model: T.Object3D,cut=1.4973){
  const result: number[]=[],a=new T.Vector3(),b=new T.Vector3()
  const key=(p: T.Vector2)=>Math.round(p.x*1e5)+','+Math.round(p.y*1e5)
  model.updateMatrixWorld(true)
  model.traverse(node=>{
    if(!(node instanceof T.Mesh)||(!Array.isArray(node.material)&&node.material.transparent))return
    const geom=node.geometry,pos=geom.attributes.position,index=geom.index
    if(!geom.boundingBox)geom.computeBoundingBox()
    if(!geom.boundingBox)return
    const bounds=geom.boundingBox.clone().applyMatrix4(node.matrixWorld)
    if(bounds.max.y<=cut||bounds.min.y>=cut)return
    const byPoint=new Map<string,Edge[]>()
    const edges: Edge[]=[]
    function connect(p: T.Vector2,edge: Edge){
      const k=key(p)
      const list=byPoint.get(k)??[]
      list.push(edge)
      byPoint.set(k,list)
    }
    function read(i: number,p: T.Vector3){
      return p.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(node.matrixWorld)
    }
    for(let i=0;i<(index?.count??pos.count);i+=3){
      const points=[]
      read(i,a)
      for(let j=1;j<=3;j++){
        read(i+j%3,b)
        if((a.y<cut)!==(b.y<cut)){
          const t=(cut-a.y)/(b.y-a.y)
          points.push(new T.Vector2(a.x+t*(b.x-a.x),a.z+t*(b.z-a.z)))
        }
        a.copy(b)
      }
      if(points.length===2&&key(points[0])!==key(points[1])){
        const edge={points,used:false}
        for(const p of points)connect(p,edge)
        edges.push(edge)
      }
    }
    for(const start of edges){
      if(start.used)continue
      const ring=[...start.points]
      start.used=true
      while(key(ring[0])!==key(ring[ring.length-1])){
        const end=key(ring[ring.length-1])
        const next=byPoint.get(end)?.find(e=>!e.used)
        if(!next)break
        next.used=true
        ring.push(next.points[key(next.points[0])===end?1:0])
      }
      if(key(ring[0])!==key(ring[ring.length-1]))continue
      ring.pop()
      if(ring.length<3||Math.abs(T.ShapeUtils.area(ring))<.0001)continue
      for(const face of T.ShapeUtils.triangulateShape(ring,[]))
        for(const i of face)result.push(ring[i].x,cut,ring[i].y)
    }
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(result,3))
  const caps=new T.Mesh(geometry,new T.MeshBasicMaterial({
    color:'#183f40',side:T.DoubleSide,toneMapped:false,depthTest:false,
  }))
  caps.renderOrder=100
  return caps
}
