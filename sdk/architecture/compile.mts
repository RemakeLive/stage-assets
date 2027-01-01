import {must,type Definition,type Builder,type Part as RoomPart,type Placement} from '../shared/types.mjs'
import type {Options,Plan,Palette,Colors,ColorKey} from './types.mjs'
import type {Group} from 'three'
// Trazo · CC0-1.0 assets. The compile step is independent of the filesystem.
import {finish,glass,lamp} from '../shared/geometry.mjs'
import {bakeRooms} from '../shared/bake-rooms.mjs'
import {wall} from './wall.mjs'
import {floor,roof} from './slab.mjs'
import {stair,rail} from './stair.mjs'
import {resolveRecipe,add,rotate} from './recipe.mjs'

const swatches:Record<ColorKey,[string,number,number,number,string?]>={
  plaster:['Chalk',0xeee4d3,.78,0,'concrete'],
  timber:['Ash',0xc08857,.56,0,'oak'],
  shade:['Shadow',0x684128,.52,0,'walnut'],
  stone:['Travertine',0xbba78f,.71,0,'stone'],
  metal:['Ink',0x383739,.45,.51],
  trim:['Satin brass',0xcc9c5e,.37,.62],
  accent:['Oxide',0xa65034,.55,.21],
  floor:['Flake',0xd9ccb4,.46,0,'terrazzo'],
}
function materials(colors:Colors):Palette{
  const swatch=(id:ColorKey)=>{
    const [name,color,...rest]=swatches[id]
    return finish(name,colors[id]??color,...rest)
  }
  return {glass,glow:lamp,plaster:swatch('plaster'),timber:swatch('timber'),shade:swatch('shade'),
    stone:swatch('stone'),metal:swatch('metal'),trim:swatch('trim'),accent:swatch('accent'),floor:swatch('floor')}

}

export function compile(input:unknown,{library=[],context,variant}:Options={}):Plan{
  const catalog=new Map(library.map(def=>[def[0],def]))
  const resolved=resolveRecipe(input,new Set(catalog.keys()),variant)
  const {recipe,items}=resolved
  const id='costa-'+recipe.id,name=recipe.name,palette=materials(recipe.colors)
  const definitions:Definition[]=[],sources=new Map<string,Definition>(),used:Definition[]=[]
  for(const ref of new Set(items.map(i=>i.ref))){
    if(Object.hasOwn(recipe.parts,ref)){
      const spec=recipe.parts[ref]
      const build:Builder=(root,lite)=>{
        switch(spec.type){
          case 'wall':return wall(root,spec,palette,lite)
          case 'floor':return floor(root,spec,palette,lite)
          case 'roof':return roof(root,spec,palette,lite)
          case 'stair':return stair(root,spec,palette,lite)
          case 'rail':return rail(root,spec,palette,lite)
        }
      }
      const asset=id+'-'+ref
      if(catalog.has(asset)||['medium','distant'].includes(ref))throw Error('Reserved asset ID '+asset)
      const def:Definition=[asset,name+' · '+ref.replaceAll('-',' '),'Architecture',build,{height:0}]
      definitions.push(def)
      sources.set(ref,def)
    }else{
      const definition=must(catalog.get(ref),ref)
      used.push(definition)
      sources.set(ref,definition)
    }
  }
  const functions=new Map([...sources].map(([key,d])=>[key,d[3]]))
  for(const level of ['medium','distant']){
    const distant=level==='distant'
    const plan=items.filter(i=>!distant||i.exterior||Object.hasOwn(recipe.parts,i.ref))
      .map<RoomPart>(({ref,at,yaw})=>[ref,...at,yaw])
    if(!plan.length)continue
    if(catalog.has(id+'-'+level))throw Error('Reserved asset ID '+id+'-'+level)
    const build=(root:Group)=>bakeRooms(root,functions,plan,()=>name,distant?'distant':true)
    definitions.push([id+'-'+level,name+' · '+level,'Buildings',build,{source:id,level,height:0}])
  }
  const placements:Plan['placements']=rows=>items.map<Placement>(({ref,at,yaw})=>{
    const asset=must(sources.get(ref),ref)[0],row=rows.find(r=>r.id===asset)
    if(!row)throw Error('Missing '+asset)
    return {asset,position:add(at,rotate(row.placement??[0,0,0],yaw)),rotation:[0,yaw,0],scale:[1,1,1]}
  })
  return {...resolved,id,name,definitions,used,placements,sources,context}
}
