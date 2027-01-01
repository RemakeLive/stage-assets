// Browser-side snapshot of the visible season, with no dependency on the
// animation loop or on GPU instancing support in the destination editor.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'

const stageLimit=8*1024*1024
const white=new T.Color()
const byte=(x:number)=>Math.round(255*Math.min(1,Math.max(0,x)))

// Keep local matrices intact. In particular, wind writes joint matrices
// directly and does not decompose them back into Euler angles every frame.
function woodCopy(node:T.Object3D):T.Object3D{
  const copy=node instanceof T.Mesh?new T.Mesh(node.geometry,node.material):new T.Group()
  copy.name=node.name
  copy.matrixAutoUpdate=false
  if(node.matrixAutoUpdate)copy.matrix.compose(node.position,node.quaternion,node.scale)
  else{
    copy.matrix.copy(node.matrix)
    // Interpolating the end of the wind cycle may introduce a little shear.
    // glTF nodes must be decomposable, so bake that pose on the leaf mesh.
    if(node instanceof T.Mesh&&copy instanceof T.Mesh&&!node.children.length){
      const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3()
      copy.matrix.decompose(p,q,s)
      const trs=new T.Matrix4().compose(p,q,s)
      if(trs.elements.some((n,i)=>Math.abs(copy.matrix.elements[i]-n)>1e-7)){
        copy.geometry=node.geometry.clone().applyMatrix4(copy.matrix)
        copy.matrix.identity()
      }
    }
  }
  for(const child of node.children)if(!(child instanceof T.InstancedMesh))copy.add(woodCopy(child))
  return copy
}

export interface OrnamentRow {
  kind:string;geometry:T.BufferGeometry;material:T.MeshStandardMaterial;matrices:T.Matrix4[];colors:T.Color[]
}
function layer({kind,geometry,material,matrices,colors}:OrnamentRow){
  const {position,normal,uv,color}=geometry.attributes
  const index=geometry.index
  const total=position.count*matrices.length
  const perCopy=index?.count??position.count
  const positions=new Float32Array(3*total)
  const normals=new Float32Array(3*total)
  // All ornament UVs occupy one texture square. Keep tiled UVs unbounded.
  const packed=uv&&uv.array.every(n=>n>=0&&n<=1)
  const texcoords=uv&&(packed?new Uint16Array(total*2):new Float32Array(total*2))
  const rgb=new Uint8Array(3*total)
  const faces=total<65536?new Uint16Array(perCopy*matrices.length):new Uint32Array(perCopy*matrices.length)
  const axis=new T.Vector3(),basis=new T.Matrix3()
  for(let i=0;i<matrices.length;i++){
    const m=matrices[i],tint=colors?.[i]??white,start=i*position.count
    basis.getNormalMatrix(m)
    for(let j=0;j<position.count;j++){
      const at=start+j
      axis.fromBufferAttribute(position,j).applyMatrix4(m).toArray(positions,3*at)
      axis.fromBufferAttribute(normal,j).applyNormalMatrix(basis).toArray(normals,3*at)
      if(uv){
        const u=uv.getX(j),v=uv.getY(j)
        texcoords[at*2]=packed?Math.round(u*65535):u
        texcoords[at*2+1]=packed?Math.round(v*65535):v
      }
      // Shader multiplication happens in linear light. The material still
      // owns its own base color and the base-color texture remains sRGB.
      const vc=material.vertexColors&&color
      rgb[at*3]=byte(tint.r*(vc?color.getX(j):1))
      rgb[at*3+1]=byte(tint.g*(vc?color.getY(j):1))
      rgb[at*3+2]=byte(tint.b*(vc?color.getZ(j):1))
    }
    const reflected=m.determinant()<0
    for(let j=0;j<perCopy;j++){
      const k=reflected?j+2-2*(j%3):j
      faces[i*perCopy+j]=start+(index?index.getX(k):k)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(positions,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3))
  if(texcoords)g.setAttribute('uv',new T.BufferAttribute(texcoords,2,packed))
  g.setAttribute('color',new T.BufferAttribute(rgb,3,true))
  g.setIndex(new T.BufferAttribute(faces,1))
  if(material.normalMap)g.computeTangents()
  const finish=material.clone()
  finish.vertexColors=true
  const mesh=new T.Mesh(g,finish)
  mesh.name=kind
  return mesh
}

export async function exportTree(wood:T.Object3D,rows:OrnamentRow[]){
  const tree=woodCopy(wood)
  tree.name||='Hanami'
  for(const row of rows)if(row.matrices.length)tree.add(layer(row))
  const glb=await new GLTFExporter().parseAsync(tree,{binary:true,onlyVisible:false})
  if(!(glb instanceof ArrayBuffer))throw Error('Expected binary glTF')
  if(glb.byteLength>stageLimit)throw Error('Tree exceeds the 8 MiB Stage limit. Choose light detail or hide a layer.')
  return glb
}
