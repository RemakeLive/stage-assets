// Baked alternatives for the 30-part promenade. The source builders and their
// individual PBR models stay intact for hero views and furniture editing.
import * as T from 'three'
import {paseo} from './scenes.mjs'
import {street} from './street.mjs'
import {villa} from './villa.mjs'
import {urban} from './urban.mjs'
import {cars} from './cars.mjs'
import {group,mesh,beam,box,finish,seed} from './street-kit.mjs'

const recipes=new Map([...street,...villa,...urban,...cars].map(([id,,,build])=>[id,build]))
const PI=Math.PI
const leaf=finish('Date palm',0x688139,.87,0,null,{side:T.DoubleSide})
const shade=finish('Deep palm',0x385e30,.79,0,null,{side:T.DoubleSide})
const trunk=finish('Bark',0x825839,.75,0,'walnut')

// Sample the actual date-palm crown. Each leaflet tapers to a single
// triangle. Two points on each tube ring keep the connecting stem intact.
function feather(g,crown){
  const branches=group(g,'Crown',...crown.position.toArray())
  for(const part of crown.children){
    const source=part.geometry,pos=source.attributes.position
    const geo=source.clone()
    if(source.type==='TubeGeometry'){
      const {radialSegments:n,tubularSegments:k}=source.parameters,ix=[]
      const stride=n+1,opposite=Math.floor(n/2)
      for(let j=0;j<k;j++){
        const v=j*stride,r=v+opposite
        ix.push(v,r,v+stride,v+stride,r,r+stride)
      }
      geo.setIndex(ix)
    }else{
      const base=new T.Vector3().fromBufferAttribute(pos,1)
      for(const i of [0,2]){
        const vertex=new T.Vector3().fromBufferAttribute(pos,i).lerp(base,-1.34)
        geo.attributes.position.setXYZ(i,...vertex.toArray())
      }
      geo.setIndex([0,2,pos.count-2])
    }
    mesh(branches,part.material,geo)
  }
}

// A folded, scalloped strip replaces the hundreds of individual pinnae.
export function grove(g,far,src) {
  const rng=seed(498)
  beam(g,trunk,[0,0,0],[.09,2.4,.12],.234,.148,7)
  beam(g,trunk,[.09,2.4,.12],[.26,4.31,0],.151,.224,7)
  if(!far)return feather(g,src.getObjectByName('Feather crown'))
  const count=14,steps=5
  for(let i=0;i<count;i++){
    const a=2.4*i,t=i/count, r=(1.8+.8*Math.sin(t*PI))*(.84+.16*rng())*(1-t**8)
    const positions=[],indices=[]
    for(let k=0;k<=steps;k++){
      const s=k/steps
      const w=(.13+.26*Math.sin(PI*s))*(1-s**5)*(k%2?.77:1.06)
      const y=4.3+(3.9*t-1.62)*s+(.8-.43*t)*4*s*(1-s)
      for(const side of [-1,0,1]){
        positions.push(.26+Math.cos(a)*r*s+Math.sin(a)*w*side,
          y-Math.abs(side)*w*.68,Math.sin(a)*r*s-Math.cos(a)*w*side)
      }
      if(k){
        const j=k*3
        indices.push(j-3,j-2,j,j-2,j-1,j+2)
        if(k!==steps)indices.push(j,j-2,j+1,j+1,j-2,j+2)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    mesh(g,i%3?leaf:shade,geo)
  }
}

// Long shots use a closed body loft and two nested concentric wheel profiles.
// Preserve the foreground fastback's actual sheet metal in the medium shot.
function traffic(g,asset){
  const van=asset==='costa-vela',suv=asset==='costa-brasa'
  const paint=finish('Enamel',van?0xe9e0cb:suv?0xd56728:0x117b87,.27,.38)
  const tire=finish('Tread',0x1d2125)
  const glass=finish('Dark glass',0x253748,.25,.32)
  const alloy=finish('Satin alloy',0xabb3b8,.38,.52)
  const tail=finish('Tail lights',0xb02014)
  const lens=finish('Headlamps',0xe4f5ff)
  const w=van?.994:suv?.95:.934,L=van?2.584:2.31,r=van?.357:suv?.368:.346
  const belt=van?1.06:suv?.99:.86,top=van?2.3:suv?1.69:1.39
  const loft=(mat,sections)=>{
    const vertices=[],indices=[]
    for(const [z,b,h,x,t] of sections){
      const i=vertices.length/3
      for(const [u,y] of [[-x,b],[x,b],[t,h],[-t,h]])vertices.push(u,y,z)
      if(i)for(let j=0;j<4;j++){
        const a=i+j,c=i+(j+1)%4
        indices.push(a-4,c-4,c,c,a,a-4)
      }
    }
    const n=vertices.length/3
    indices.push(0,2,1,0,3,2,n-4,n-3,n-2,n-4,n-2,n-1)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setIndex(indices)
    const flat=geo.toNonIndexed()
    flat.computeVertexNormals()
    mesh(g,mat,flat)
  }
  loft(paint,[[-L,.23,belt-.06,w*.86,w*.83],[-L+.22,.18,belt,w*.94,w],
    [L-.52,.18,belt-.06,w*.94,w],[L,.24,belt-.17,w*.8,w*.82]])
  const rear=van?-L+.05:suv?-1.96:-1.86,roof=van?-L+.21:suv?-1.63:-.76
  const front=van?.98:.32,hood=van?1.94:1.15
  loft(glass,[[rear,belt-.12,belt+.03,w*.95,w*.86],[roof,belt-.12,top-.05,w*.94,w*.8],
    [front,belt-.12,top-.05,w*.94,w*.8],[hood,belt-.12,belt+.02,w*.94,w*.92]])
  box(g,paint,0,top-.036,(front+roof)/2,w*1.64,.077,front-roof)
  if(van)box(g,paint,0,1.61,-1.05,w*1.94,1.38,2.86)
  for(const side of [-1,1]){
    box(g,tail,side*w*.62,belt-.21,-L,.35,.14,.032)
    box(g,lens,side*w*.57,belt-.27,L,.38,.1,.032)
    for(const z of [-1,1]){
      const axle=z*(van?1.551:suv?1.366:1.412)
      for(const [mat,f,d] of [[tire,1,0],[alloy,.64,.013],[tire,.32,.021]])
        beam(g,mat,[side*(w-.18),r,axle],[side*(w+.04+d),r,axle],f*r,f*r,16)
    }
  }
}

// Collapse small local patches of a curved sheet without welding adjacent
// panels. Keep the original surface positions and unit normals at hard seams.
function cluster(geo,step) {
  const {position:p,normal:n}=geo.attributes
  if(!geo.index || !n || p.count<24)return geo
  const groups=new Map(),to=[]
  for(let i=0;i<p.count;i++){
    const v=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x/step))
    const key=v.join('/')
    if(!groups.has(key))groups.set(key,i)
    to.push(groups.get(key))
  }
  const indices=[],ix=geo.index.array
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(let i=0;i<ix.length;i+=3){
    const x=to[ix[i]],y=to[ix[i+1]],z=to[ix[i+2]]
    if(x===y||y===z||x===z)continue
    a.fromBufferAttribute(p,x)
    b.fromBufferAttribute(p,y).sub(a)
    c.fromBufferAttribute(p,z).sub(a)
    if(b.cross(c).lengthSq()>1e-15)indices.push(x,y,z)
  }
  if(!indices.length)return null
  const reduced=geo.clone()
  reduced.setIndex(indices)
  return reduced
}

export function simplify(o,asset,far) {
  const geo=o.geometry,p=geo.parameters
  geo.computeBoundingBox()
  const ext=geo.boundingBox.getSize(new T.Vector3())
  const scale=new T.Vector3().setFromMatrixScale(o.matrixWorld)
  const [thin,mid,long]=ext.clone().multiply(scale).toArray().sort((a,b)=>a-b)
  if(['costa-nacar','costa-brasa','costa-vela'].includes(asset))return geo
  const limit=far?.54:.231
  if(asset==='costa-palm')return geo
  if(asset==='costa-bench'||asset==='costa-lamp'){
    if(long<.21)return null
  }else if(long<limit || (long<limit*2.5 && mid<(far?.123:.049)))return null
  const kind=geo.constructor.name
  if(kind==='RoundedBoxGeometry'||kind==='BoxGeometry'){
    const [x,y,z]=ext.toArray()
    const center=geo.boundingBox.getCenter(new T.Vector3())
    // Replace broad, thin paving and cladding by one double-sided surface.
    if(thin<(far?.123:.064)&&mid>thin*3) {
      let plane
      if(y<=x&&y<=z){
        plane=new T.PlaneGeometry(x,z).rotateX(-PI/2)
        center.y+=y/2
      }else if(x<=z)plane=new T.PlaneGeometry(z,y).rotateY(PI/2)
      else plane=new T.PlaneGeometry(x,y)
      return plane.translate(...center.toArray())
    }
    return kind==='BoxGeometry'?geo:new T.BoxGeometry(x,y,z).translate(...center.toArray())
  }
  if(kind==='CylinderGeometry') {
    if(mid<(far?.14:.056))return null
    return new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,far?5:6,1,p.openEnded,p.thetaStart,p.thetaLength)
  }
  if(kind==='LatheGeometry'){
    if(far&&long<1.1)return null
    const lathe=new T.LatheGeometry(p.points,far?6:9,p.phiStart,p.phiLength)
    // At a zero-radius pole the two adjacent rings share a vertex. Keep
    // the triangular fan and omit each sector's collapsed second face.
    const ix=lathe.index.array,faces=[]
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i],b=ix[i+1]
      if(p.points[a%p.points.length].x || p.points[b%p.points.length].x)
        faces.push(a,b,ix[i+2])
    }
    lathe.setIndex(faces)
    return lathe
  }
  if(kind==='TubeGeometry'&&mid<.06)return null
  if(kind==='PlaneGeometry'&&geo.attributes.position.count>25){
    // Drape and stone relief flatten onto their dominant plane.
    const c=geo.boundingBox.getCenter(new T.Vector3())
    const {x,y,z}=ext
    const plane=y<z?new T.PlaneGeometry(x,z).rotateX(-PI/2):new T.PlaneGeometry(x,y)
    return plane.translate(...c.toArray())
  }
  if(kind==='BufferGeometry'&&o.material.side===T.DoubleSide&&long<1.05) {
    const pos=geo.attributes.position
    if(pos.count>=9&&pos.count%3===0){
      const g=geo.clone(),a=(Math.floor(pos.count/6))*3
      g.setIndex([0,a+2,a,a,a+2,pos.count-2])
      return g
    }
  }
  if(kind==='SphereGeometry'||kind==='TubeGeometry'||kind==='TorusGeometry') {
    return cluster(geo,(far?.18:.075)/Math.max(...scale.toArray()))
  }
  return geo
}

function assembleDistrict(root,far) {
  const fixed=group(root,'Street and buildings')
  const palette=new Map(),sources=new Map()
  function finishFor(m,flat) {
    const timber=['walnut','oak'].includes(m.userData.surface)
    const rough=timber?'oak':['stone','concrete','asphalt','grass'].includes(m.userData.surface)?m.userData.surface:null
    const surface=far&&rough!=='asphalt'?null:rough
    const side=m.side===T.DoubleSide||flat?T.DoubleSide:T.FrontSide
    const glass=m.transparent&&m.opacity<.7
    const key=glass?'Glass '+(m.opacity>.4?'smoke':'clear'):surface??(m.metalness>.2?'Metal':'Matte')
    const id=key+' '+side
    if(!palette.has(id)){
      const opts={vertexColors:true,side}
      if(glass)Object.assign(opts,{transparent:true,opacity:m.opacity>.4?.62:.23,depthWrite:false})
      const material=finish(id,0xffffff,glass?.16:key==='Metal'?.36:.74,key==='Metal'?.41:.03,surface,opts)
      palette.set(id,material)
    }
    return palette.get(id)
  }
  for(const part of paseo) {
    const {asset,position,rotation,scale}=part
    if(!sources.has(asset)) {
      const src=new T.Group()
      recipes.get(asset)(src)
      const bounds=new T.Box3().setFromObject(src,true)
      const pivot=bounds.getCenter(new T.Vector3())
      pivot.y=bounds.min.y
      const prefab=new T.Group()
      if(asset==='costa-palm')grove(prefab,far,src)
      else if(far&&asset==='costa-villa')recipes.get('costa-villa-shell')(prefab)
      else if(asset==='costa-vela'||asset==='costa-brasa'||far&&asset==='costa-nacar')traffic(prefab,asset)
      else prefab.add(src)
      prefab.position.copy(pivot).negate()
      prefab.updateMatrixWorld(true)
      const meshes=[]
      prefab.traverse(o=>{
        if(!o.isMesh)return
        const simplified=simplify(o,asset,far)
        if(!simplified)return
        const material=finishFor(o.material,simplified.type==='PlaneGeometry')
        const geo=simplified.clone()
        const normal=geo.attributes.normal
        if(normal)for(let j=0;j<normal.count;j++){
          if(normal.getX(j)**2+normal.getY(j)**2+normal.getZ(j)**2<1e-12)normal.setXYZ(j,0,1,0)
        }
        const color=o.material.color.clone()
        if(o.material.userData.surface&&!material.userData.surface)color.multiplyScalar(.82)
        const rgb=color.toArray().map(x=>Math.round(255*x))
        const colors=new Uint8Array(3*geo.attributes.position.count)
        for(let i=0;i<colors.length;i+=3)colors.set(rgb,i)
        geo.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true))
        meshes.push({geo,material,transform:o.matrixWorld.clone()})
      })
      sources.set(asset,meshes)
    }
    const place=group(fixed,asset,...position,rotation[1]*PI/180)
    place.scale.fromArray(scale)
    for(const {geo,material,transform} of sources.get(asset)){
      const obj=mesh(place,material,geo)
      obj.matrixAutoUpdate=false
      obj.matrix.copy(transform)
    }
  }
}
export const district=[
  ['costa-paseo-medium','Paseo · medium','Streets',g=>assembleDistrict(g,false),'medium'],
  ['costa-paseo-distant','Paseo · distant','Streets',g=>assembleDistrict(g,true),'distant'],
]
