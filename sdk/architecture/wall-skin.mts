import type {Group,MeshStandardMaterial as Mat} from 'three'
import type {Detail} from '../shared/types.mjs'
import type {Palette,Wall,Cut} from './types.mjs'
import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,Mesh} from 'three'
import {insetBox as box} from '../shared/geometry.mjs'

// Clip each individual course, batten or core rectangle against the apertures.
// A board crossing a window keeps its original module and joint position on
// the other side. The narrow discard tolerance only absorbs floating point
// roundoff where a grid line lands exactly on an opening edge.
const eps=.00001
function patches(cuts:Cut[],lo:number,hi:number,bottom:number,top:number,emit:(x:number,v:number,width:number,height:number)=>void,index=0):void {
  if(hi-lo<=eps||top-bottom<=eps)return
  for(let i=index;i<cuts.length;i++){
    const e=cuts[i]
    const a=Math.max(lo,e.a),b=Math.min(hi,e.b)
    const y=Math.max(bottom,e.sill),t=Math.min(top,e.top)
    if(b-a<=eps||t-y<=eps)continue
    patches(cuts,lo,a,bottom,top,emit,i+1)
    patches(cuts,b,hi,bottom,top,emit,i+1)
    patches(cuts,a,b,bottom,y,emit,i+1)
    patches(cuts,a,b,t,top,emit,i+1)
    return
  }
  emit((lo+hi)/2,(bottom+top)/2,hi-lo,top-bottom)
}

// Sawn stone with a 4 mm weathered arris. Limit the bevel on small
// fragments at window corners so that every emitted face has positive area.
function ashlar(frame:Group,mat:Mat,x:number,y:number,z:number,w:number,h:number,d:number) {
  const b=Math.min(.004,w*.19,h*.19)
  if(b<.0002)return box(frame,mat,x,y,z,w,h,d)
  const ring=(z:number,k=0)=>[
    [-w/2+k,-h/2+k,z],[w/2-k,-h/2+k,z],
    [w/2-k,h/2-k,z],[-w/2+k,h/2-k,z],
  ]
  const rear=ring(-d/2),mid=ring(d/2-b),top=ring(d/2,b)
  const positions:number[]=[],uv:number[]=[],indices:number[]=[]
  function face(pts:number[][]){
    const i=positions.length/3
    for(const p of pts){
      positions.push(...p)
      uv.push(p[0],p[1])
    }
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  face(top)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    face([rear[i],rear[j],mid[j],mid[i]])
    face([mid[i],mid[j],top[j],top[i]])
  }
  face(rear.reverse())
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const block=new Mesh(geo,mat)
  block.position.set(x,y,z)
  frame.add(block)
  return block
}

export function envelope(frame:Group,w:number,h:number,d:number,cladding:Wall['cladding'],cuts:Cut[],p:Palette,lite:Detail) {
  const left=-w/2,right=w/2,front=d/2
  const sky=lite==='distant'
  const skin=sky?0:{plaster:.012,stone:.035,timber:.028,fins:.058}[cladding]
  const base=front-skin
  function lay(mat:Mat,l:number,r:number,y:number,t:number,z0=base,z1=front,tone?:number) {
    patches(cuts,l,r,y,t,(x,v,width,height)=>{
      const shape=!lite&&tone!==undefined&&cladding==='stone'?ashlar:box
      const piece=shape(frame,mat,x,v,(z0+z1)/2,width,height,z1-z0)
      if(tone!==undefined){
        const rgb=new Uint8Array(piece.geometry.attributes.position.count*3)
        rgb.fill(tone)
        piece.geometry.setAttribute('color',new Uint8BufferAttribute(rgb,3,true))
      }
    })
  }
  const finish={plaster:p.plaster,stone:p.stone,timber:p.timber,fins:p.timber}[cladding]
  const bedding=cladding==='plaster'?p.stone:cladding==='stone'?p.plaster:p.shade
  if(sky) {
    lay(finish,left,right,0,h,-front,front)
    return
  }
  // Keep the inner face plastered even behind cedar or rubble. A shallow
  // backing darkens joints and the narrow slots between timber fins.
  lay(p.plaster,left,right,0,h,-front,base-.007)
  lay(bedding,left,right,0,h,base-.007,base)
  const skirt=Math.min(.138,h*.09),crown=h-Math.min(.061,h*.063)
  lay(cladding==='stone'||cladding==='plaster'?p.stone:p.shade,left,right,0,skirt-.008)
  lay(cladding==='timber'||cladding==='fins'?p.shade:p.plaster,left,right,crown,h)
  if(cladding==='plaster'){
    lay(p.plaster,left,right,skirt,crown-.008)
    if(!lite)lay(p.shade,left,right,crown-.008,crown,base,front-.005)
    if(!lite)lay(p.accent,left,right,skirt-.006,skirt-.002,base,front-.003)
    return
  }
  // Tone variation is vertex data, not a separate draw per board. Keep
  // the caller's material reusable for the other faces of the building.
  const face=finish.clone()
  face.name=finish.name+' · '+cladding
  face.vertexColors=true
  if(cladding==='stone'){
    const rows=Math.max(1,Math.round((crown-skirt)/(lite?.626:.369)))
    const step=(crown-skirt)/rows
    const bond=w/Math.max(1,Math.round(w/(lite?1.916:1.132)))
    for(let j=0;j<rows;j++){
      const y=skirt+j*step
      for(let i=0,x=left;i<Math.ceil(w/bond)+1&&x<right-eps;i++){
        const b=Math.min(right,x+(i===0&&j%2?bond/2:bond))
        const inset=.0017*((i*7+j*2)%4)
        lay(face,x,b-(b===right?0:.008),y,y+step-.009,base,front-inset,253-((i+3*j)*13)%36)
        x=b
      }
    }
    return
  }
  // Square-ended vertical boards strictly inside the declared envelope.
  // A deeper cavity and doubled cadence distinguish the fin screen.
  const fins=cladding==='fins',pitch=fins?.146:.138
  const n=Math.max(2,Math.round(w/pitch/(lite?2:1)))
  const step=w/n
  if(fins&&!lite){
    for(const y of [skirt+.052,(skirt+crown)/2,crown-.061])
      lay(p.metal,left,right,y-.013,y+.013,base,base+.021)
  }
  for(let i=0;i<n;i++){
    const x=left+i*step
    const broad=fins&&i%5===0
    const width=fins?step*(broad?.661:.408):step-.009
    const a=i===0?x:x+(step-width)/2
    const b=i===n-1?right:x+(step+width)/2
    const tone=253-(i*19+i*i*7)%47
    if(!lite&&broad){
      lay(face,a,a+.021,skirt,crown-.008,base,front,tone)
      lay(face,a+.032,b,skirt,crown-.008,base,front,tone)
    }else lay(face,a,b,skirt,crown-.008,base,front,tone)
  }
}
