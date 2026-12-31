// The room recipes share the architectural survey datum. Standalone GLBs are
// ground-centred like every other catalog entry. The exporter records how to
// place their pivots back into the survey frame without hand-trimmed offsets.
import * as T from 'three'
import {shell} from './lumbre-shell.mjs'
import {day} from './lumbre-day.mjs'
import {upper} from './lumbre-up.mjs'
import {land} from './lumbre-land.mjs'
import {stair} from './modules-stair.mjs'
import {finish,group} from './street-kit.mjs'

const floors=[...shell,...day,...upper].map(([id,name,category,build])=>{
  const height=upper.some(([other])=>id===other)?3.24:0
  return [id,name,category,build,{height}]
})

// Coarsen angular samples in place so transformed profiles, UV seams and cap
// normals survive. Skip custom surfaces without the standard vertex layout.
function curves(g){
  const {radialSegments:r,tubularSegments:t,widthSegments:w,heightSegments:h,segments,points}=g.parameters??{}
  const stride=g.type==='CylinderGeometry'?r:
    g.type==='SphereGeometry'?w:g.type==='TubeGeometry'?r:g.type==='TorusGeometry'?t:null
  const rows=g.type==='LatheGeometry'?segments:g.type==='SphereGeometry'?h:
    g.type==='TubeGeometry'?t:g.type==='TorusGeometry'?r:g.type==='CylinderGeometry'?h:null
  if(!rows||!g.index)return g
  const cols=stride??points.length-1
  const side=(cols+1)*(rows+1)
  const extra=g.attributes.position.count-side
  if(extra && !(g.type==='CylinderGeometry'&&[2*r+1,4*r+2].includes(extra)))return g
  const sample=(i,n,min)=>{
    const keep=Math.max(min,Math.ceil(n/2))
    return keep>=n?i:Math.round(Math.round(i*keep/n)*n/keep)
  }
  const remap=i=>{
    if(i>=side){
      const column=(i-side)%(2*r+1)-r
      return column<0?i:i-column+sample(column,r,6)
    }
    const column=i%(cols+1),row=Math.floor(i/(cols+1))
    const y=g.type==='CylinderGeometry'?row:sample(row,rows,g.type==='LatheGeometry'?8:5)
    const x=g.type==='LatheGeometry'?column:sample(column,cols,6)
    return y*(cols+1)+x
  }
  // Adjacent indices may share a point at poles of spheres and lathes.
  const p=g.attributes.position,u=new T.Vector3(),v=new T.Vector3(),w0=new T.Vector3()
  const idx=g.index.array,out=[]
  for(let i=0;i<idx.length;i+=3){
    const a=remap(idx[i]),b=remap(idx[i+1]),c=remap(idx[i+2])
    if(a===b||b===c||c===a)continue
    u.fromBufferAttribute(p,a)
    v.fromBufferAttribute(p,b).sub(u)
    w0.fromBufferAttribute(p,c).sub(u)
    if(v.cross(w0).lengthSq()>1e-20)out.push(a,b,c)
  }
  return g.setIndex(out)
}

// Flatten only small, axis-aligned bevels.
function reduce(g,extent){
  if(g.constructor.name!=='RoundedBoxGeometry')return curves(g)
  const {width,height,depth,radius}=g.parameters
  if(radius>.025||Math.abs(width-extent.x)+Math.abs(height-extent.y)+Math.abs(depth-extent.z)>.0001)return g
  const center=g.boundingBox.getCenter(new T.Vector3())
  return new T.BoxGeometry(width,height,depth).translate(...center.toArray())
}

function compact(root){
  const palette=new Map()
  function shared(m){
    const glow=m.emissive.getHex()!==0
    const type=glow?'Warm light':m.transparent?(m.opacity>.45?'Frosted':'Clear'):
      m.userData.surface??(m.metalness>.28?'Anodized':'Mineral')
    const key=type+' '+m.side
    if(!palette.has(key)){
      const options={vertexColors:true,side:m.side}
      if(m.transparent)Object.assign(options,{transparent:true,opacity:m.opacity,depthWrite:false})
      if(glow)Object.assign(options,{emissive:0xffcd91,emissiveIntensity:.67})
      palette.set(key,finish(key,0xffffff,m.roughness,m.metalness,m.userData.surface,options))
    }
    return palette.get(key)
  }
  for(const [id,,,build,{height}] of [...floors,['stair',null,null,stair,{height:0}]]){
    // Per-room material batches allow frustum culling on indoor views.
    const assembly=group(root,id)
    const source=new T.Group()
    build(source)
    source.position.y=height
    source.updateMatrixWorld(true)
    source.traverse(o=>{
      if(!o.isMesh)return
      o.geometry.computeBoundingBox()
      const ext=o.geometry.boundingBox.getSize(new T.Vector3())
      const size=ext.clone().multiply(new T.Vector3().setFromMatrixScale(o.matrixWorld))
      // Omit sub-7 cm hardware away from close-ups, never the envelope.
      if(id!=='costa-lumbre-shell'&&Math.max(...size.toArray())<.07)return
      const geo=reduce(o.geometry.clone(),ext)
      const rgb=o.material.color.toArray().map(x=>Math.round(255*x))
      const colors=new Uint8Array(geo.attributes.position.count*3)
      for(let i=0;i<colors.length;i+=3)colors.set(rgb,i)
      geo.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true))
      const obj=new T.Mesh(geo,shared(o.material))
      obj.matrixAutoUpdate=false
      obj.matrix.copy(o.matrixWorld)
      assembly.add(obj)
    })
  }
}

export const lumbre=[
  ...floors,[...land[0],{height:0}],
  ['costa-lumbre-home','Casa Lumbre · furnished home','Buildings',compact,{height:0,level:'medium'}],
]
