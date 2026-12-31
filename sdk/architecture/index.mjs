// Trazo · CC0-1.0 assets. The compile step is independent of the filesystem.
import {finish} from '../../scripts/costa/street-kit.mjs'
import {m} from '../../scripts/costa/villa-kit.mjs'
import {bakeRooms} from '../../scripts/costa/bake-rooms.mjs'
import {wall} from './wall.mjs'
import {floor,roof} from './slab.mjs'
import {stair,rail} from './stair.mjs'
import {library as defaults} from './library.mjs'
import {resolveRecipe,add,rotate} from './recipe.mjs'
export {defaults as library}
const builders={wall,floor,roof,stair,rail}
const swatches={
  plaster:['Chalk',0xeee4d3,.78,0,'concrete'],
  timber:['Ash',0xc08857,.56,0,'oak'],
  shade:['Shadow',0x684128,.52,0,'walnut'],
  stone:['Travertine',0xbba78f,.71,0,'stone'],
  metal:['Ink',0x383739,.45,.51],
  trim:['Satin brass',0xcc9c5e,.37,.62],
  accent:['Oxide',0xa65034,.55,.21],
  floor:['Flake',0xd9ccb4,.46,0,'terrazzo'],
}
function materials(colors){
  const palette={glass:m.glass,glow:m.lamp}
  for(const [id,[name,color,...rest]] of Object.entries(swatches))
    palette[id]=finish(name,colors[id]??color,...rest)
  return palette
}

export function compile(input,{library=defaults,variant}={}){
  const catalog=new Map(library.map(def=>[def[0],def]))
  const resolved=resolveRecipe(input,new Set(catalog.keys()),variant)
  const {recipe,items}=resolved
  const id='costa-'+recipe.id,name=recipe.name,palette=materials(recipe.colors)
  const definitions=[],sources=new Map(),used=[]
  for(const ref of new Set(items.map(i=>i.ref))){
    if(Object.hasOwn(recipe.parts,ref)){
      const spec=recipe.parts[ref],build=(root,lite)=>builders[spec.type](root,spec,palette,lite)
      const asset=id+'-'+ref
      if(catalog.has(asset)||['medium','distant'].includes(ref))throw Error('Reserved asset ID '+asset)
      const def=[asset,name+' · '+ref.replaceAll('-',' '),'Architecture',build,{height:0}]
      definitions.push(def)
      sources.set(ref,def)
    }else{
      used.push(catalog.get(ref))
      sources.set(ref,catalog.get(ref))
    }
  }
  const functions=new Map([...sources].map(([key,d])=>[key,d[3]]))
  for(const level of ['medium','distant']){
    const distant=level==='distant'
    const plan=items.filter(i=>!distant||i.exterior||Object.hasOwn(recipe.parts,i.ref))
      .map(({ref,at,yaw})=>[ref,...at,yaw])
    if(!plan.length)continue
    const build=root=>bakeRooms(root,functions,plan,()=>name,distant?'distant':true)
    definitions.push([id+'-'+level,name+' · '+level,'Buildings',build,{source:id,level,height:0}])
  }
  const placements=rows=>items.map(({ref,at,yaw})=>{
    const asset=sources.get(ref)[0],row=rows.find(r=>r.id===asset)
    if(!row)throw Error('Missing '+asset)
    return {asset,position:add(at,rotate(row.placement??[0,0,0],yaw)),rotation:[0,yaw,0],scale:[1,1,1]}
  })
  return {...resolved,id,name,definitions,used,placements,sources}
}
