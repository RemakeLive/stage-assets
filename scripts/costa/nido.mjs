import * as T from 'three'
import {nidoBath} from './nido-bath.mjs'
import {nidoKitchen} from './nido-kitchen.mjs'
import {nidoSoft} from './nido-soft.mjs'
import {nidoEnvelope} from './nido-envelope.mjs'
import {nidoPlan} from './nido-plan.mjs'
import {dining} from './villa-social.mjs'
import {group} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'

const parts=[...nidoEnvelope,...nidoKitchen,...nidoBath,...nidoSoft]
const recipes=new Map(parts.map(([id,,,fn])=>[id.slice(6),fn]))
recipes.set('dining',dining)

// Keep the silhouette and every placement. Separate finishes by room so
// looking into the spa does not submit every piece of bedroom furniture.
function compact(root){
  const palette=new Map(),rooms=new Map()
  function finishFor(m){
    const glow=m.emissive.getHex()!==0
    const surface=m.userData.surface
    const kind=glow?'Opal':m.transparent?(m.opacity>.58?'Frosted':m.opacity>.23?'Tint':'Glass'):
      surface??(m.metalness>.32?'Metal':m.roughness<.4?'Glaze':'Matte')
    const key=kind+' '+m.side
    if(!palette.has(key)){
      const extra={vertexColors:true,side:m.side}
      if(m.transparent)Object.assign(extra,{transparent:true,opacity:m.opacity,depthWrite:false})
      if(glow)Object.assign(extra,{emissive:0xffc889,emissiveIntensity:.82})
      palette.set(key,finish(key,0xffffff,m.roughness,m.metalness,surface,extra))
    }
    return palette.get(key)
  }
  for(const [slug,x,y,z,yaw=0] of nidoPlan){
    const zone=slug==='nido-shell'||slug==='nido-slider'||slug==='nido-veranda'?'Envelope':
      z>4.1?'Terrace':x>1?z<-.5?'Spa':'Suite':z<0?'Kitchen':'Salon'
    const src=new T.Group()
    recipes.get(slug)(src,true)
    src.position.set(x,y,z)
    src.rotation.y=yaw*Math.PI/180
    src.updateMatrixWorld(true)
    src.traverse(o=>{
      if(!o.isMesh)return
      const room=o.parent.name==='Roof and lighting'?'Roof and lighting':zone
      if(!rooms.has(room))rooms.set(room,group(root,room))
      const g=o.geometry.clone()
      const rgb=o.material.color.toArray().map(c=>Math.round(c*255))
      const color=new Uint8Array(g.attributes.position.count*3)
      for(let i=0;i<color.length;i+=3)color.set(rgb,i)
      g.setAttribute('color',new T.Uint8BufferAttribute(color,3,true))
      const item=new T.Mesh(g,finishFor(o.material))
      item.matrixAutoUpdate=false
      item.matrix.copy(o.matrixWorld)
      rooms.get(room).add(item)
    })
  }
}
export const nido=[...parts,
  ['costa-nido-flat','Nido · furnished apartment','Buildings',compact,{source:'costa-nido',height:0,level:'medium'}],
]
