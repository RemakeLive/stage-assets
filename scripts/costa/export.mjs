import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {createHash} from 'node:crypto'
import {embedSurfaces,repeatMeters} from './surfaces.mjs'

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
}
export const style='Costa / Architecture'
export const sha256=b=>createHash('sha256').update(b).digest('hex')
const point=new T.Vector3(), normal=new T.Vector3()
function prepare(mesh,transform) {
  const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()
  for(const key of Object.keys(geo.attributes)) {
    if(!['position','normal','uv','color'].includes(key)) geo.deleteAttribute(key)
  }
  if(!geo.attributes.normal) geo.computeVertexNormals()
  const surface=mesh.material.userData.surface
  if(surface && !repeatMeters[surface]) throw Error('Unknown material surface '+surface)
  if(surface || !geo.attributes.uv) {
    const {position,normal:n}=geo.attributes
    const uv=new T.Float32BufferAttribute(new Float32Array(position.count*2),2)
    // Project in object space so board grain follows the local long axis.
    const scale=new T.Vector3().setFromMatrixScale(transform)
    geo.computeBoundingBox()
    const {x,y,z}=geo.boundingBox.getSize(point).multiply(scale)
    const timber=surface==='oak'||surface==='walnut'
    const size=repeatMeters[surface]??1
    for(let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i).multiply(scale)
      normal.fromBufferAttribute(n,i)
      const dx=Math.abs(normal.x),dy=Math.abs(normal.y),dz=Math.abs(normal.z)
      const side=dx>dy&&dx>dz, top=!side&&dy>dz
      const u=side?point.z:point.x,v=top?point.z:point.y
      const vertical=timber&&(top?z:y)>(side?z:x)
      uv.setXY(i,(vertical?v:u)/size,(vertical?u:v)/size)
    }
    geo.setAttribute('uv',uv)
  }
  geo.applyMatrix4(transform)
  if(transform.determinant()<0) {
    for(const a of Object.values(geo.attributes)) {
      const tmp=new Float32Array(a.itemSize)
      for(let i=0;i<a.count;i+=3) {
        const start=i*a.itemSize, next=start+a.itemSize
        tmp.set(a.array.subarray(start,next))
        a.array.copyWithin(start,next,next+a.itemSize)
        a.array.set(tmp,next)
      }
    }
  }
  return geo
}
// Retain local pivots for named assemblies (doors, wheels, roof). Within each
// assembly, weld the triangles for each finish into a single indexed draw.
export function batch(root) {
  const model=new T.Group()
  model.name=root.name
  const base=new T.Group()
  base.name='Body'
  for(const child of [...root.children]) if(!child.isGroup) base.add(child)
  if(base.children.length) root.add(base)
  root.updateMatrixWorld(true)
  for(const child of root.children) {
    const batches=new Map(), part=new T.Group()
    part.name=child.name||'Assembly'
    child.matrixWorld.decompose(part.position,part.quaternion,part.scale)
    const inverse=child.matrixWorld.clone().invert()
    child.traverse(mesh=>{
      if(!mesh.isMesh) return
      const mat=mesh.material
      if(!mat.isMeshStandardMaterial) throw Error(root.name+': expected one PBR material')
      if(!batches.has(mat)) batches.set(mat,[])
      batches.get(mat).push(prepare(mesh,new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)))
    })
    for(const [material,geos] of batches) {
      const geo=mergeVertices(mergeGeometries(geos),1e-6)
      const mesh=new T.Mesh(geo,material)
      mesh.name=part.name+' • '+material.name
      part.add(mesh)
    }
    if(part.children.length) model.add(part)
  }
  return model
}
export async function serialize(model){
  return embedSurfaces(Buffer.from(await new GLTFExporter().parseAsync(model,{binary:true})))
}
export async function generateAsset([id,name,category,build,level]) {
  const g=new T.Group()
  g.name=name
  build(g)
  const model=batch(g)
  const bounds=new T.Box3().setFromObject(model,true)
  const center=bounds.getCenter(new T.Vector3())
  model.position.set(-center.x,-bounds.min.y,-center.z)
  const size=bounds.getSize(new T.Vector3()).toArray().map(n=>+n.toFixed(3))
  let triangles=0,draws=0
  model.traverse(m=>{if(m.isMesh){triangles+=m.geometry.index.count/3;draws++}})
  const glb=await serialize(model)
  const entry={id,name,category,style,unit:'meter',metersPerUnit:1,license:'CC0-1.0',
    model:id+'.glb',preview:id+'.webp',bytes:glb.length,triangles,draws,size,sha256:sha256(glb)}
  const anchor=y=>[center.x,bounds.min.y+y,center.z].map(x=>+x.toFixed(6)||0)
  if(typeof level==='string')entry.lod={source:'costa-paseo',level,position:anchor(0)}
  else if(level?.level)entry.lod={source:level.source??'costa-lumbre',level:level.level,position:anchor(level.height)}
  else if(level)entry.placement=anchor(level.height)
  return {entry,glb}
}
