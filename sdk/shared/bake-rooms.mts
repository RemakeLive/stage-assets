import {must,type Builder,type Detail,type Part} from './types.mjs'
import * as T from 'three'
import {group,finish} from './geometry.mjs'

export function bakeRooms(root:T.Group,recipes:ReadonlyMap<string,Builder>,plan:Part[],zoneFor:(slug:string,x:number,y:number,z:number)=>string,lite:Detail=true){
  const palette=new Map<string,T.MeshStandardMaterial>(),rooms=new Map<string,T.Group>()
  function finishFor(m:T.MeshStandardMaterial){
    const glow=m.emissive.getHex()!==0
    const surface:string|undefined=m.userData.surface
    const kind=glow?'Opal':m.transparent?(m.opacity>.58?'Frosted':m.opacity>.23?'Tint':'Glass'):
      surface??(m.metalness>.32?'Metal':m.roughness<.4?'Glaze':'Matte')
    const key=kind+' '+m.side
    if(!palette.has(key)){
      const extra={vertexColors:true,side:m.side}
      if(m.transparent)Object.assign(extra,{transparent:true,opacity:m.opacity,depthWrite:false})
      if(glow)Object.assign(extra,{emissive:0xffc889,emissiveIntensity:.82})
      palette.set(key,finish(key,0xffffff,m.roughness,m.metalness,surface,extra))
    }
    return must(palette.get(key),key)
  }
  for(const [slug,x,y,z,yaw=0] of plan){
    const zone=zoneFor(slug,x,y,z)
    const src=new T.Group()
    must(recipes.get(slug),slug)(src,lite)
    src.position.set(x,y,z)
    src.rotation.y=yaw*Math.PI/180
    src.updateMatrixWorld(true)
    src.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      if(!(o.material instanceof T.MeshStandardMaterial))throw Error('Expected one PBR material')
      const room=o.parent?.name==='Roof and lighting'?'Roof and lighting':zone
      if(!rooms.has(room))rooms.set(room,group(root,room))
      const g=o.geometry.clone()
      const rgb=o.material.color.toArray().map(c=>Math.round(c*255))
      const color=new Uint8Array(g.attributes.position.count*3)
      for(let i=0;i<color.length;i+=3)color.set(rgb,i)
      g.setAttribute('color',new T.Uint8BufferAttribute(color,3,true))
      const item=new T.Mesh(g,finishFor(o.material))
      item.matrixAutoUpdate=false
      item.matrix.copy(o.matrixWorld)
      must(rooms.get(room),room).add(item)
    })
  }
}
