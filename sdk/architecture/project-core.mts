import {must,type XYZ,type Definition,type ModelEntry} from '../shared/types.mjs'
import type {Plan} from './types.mjs'
import type {Group} from 'three'

type Generated<B>={entry:ModelEntry;glb:B}
export interface ProjectOptions<B extends Uint8Array=Buffer>{
  lite?:boolean
  variant?:string
  camera?:boolean
  readModel?:(id:string)=>Promise<Generated<B>>
}
interface Key {at:number;position:XYZ;rotation:XYZ;scale:XYZ;interpolation:'smooth'|'hold'}
interface Model {kind:'model';id:string;name:string;position:XYZ;rotation:XYZ;scale:XYZ;parent?:string;keys?:Key[]}
type Node=(Model&{glb:string})|{kind:'group';name:string;id:string;position:XYZ}|{kind:'light';name:string;id:string;position:XYZ;color:string;intensity:number}
import {bakeRooms} from '../shared/bake-rooms.mjs'
import adapter from '../shared/stage-adapter.json' with {type:'json'}
const {source,url,license}=adapter
const zero:XYZ=[0,0,0],unit:XYZ=[1,1,1]
const MiB=1024*1024

export async function assemble<B extends Uint8Array>(plan:Plan,{lite=false,readModel,variant,camera=false}:ProjectOptions<B>,generateAsset:(def:Definition)=>Promise<Generated<B>>,base64:(glb:B)=>string){
  const {recipe,items,duration,sources}=plan
  const name=plan.name+(lite?camera?' · camera':' · study':'')
  const slug=plan.id+(variant?'-'+variant:lite?camera?'-camera':'-lite':'')
  const {assembly}=recipe
  const urban=recipe.setting==='street'
  // Keep the geometry that fills the camera. The camera version still uses material
  // batches and the normal LOD for the rear shell and off-camera rooms.
  const hero=plan.context?.hero
  const objects:Node[]=[],shots:{at:number;from:XYZ;to:XYZ;fov:number;cut?:boolean}[]=[],models=new Map<string,Generated<B>>()
  let cursor=0,bytes=0
  for(const {ms,from,end,to,fov,focus=to} of recipe.shots){
    shots.push({at:cursor,from,to,fov,cut:cursor>0})
    cursor+=ms
    shots.push({at:cursor-1,from:end,to:focus,fov})
  }
  const append=(o:Model,glb:B)=>{
    bytes+=glb.length
    if(glb.length>8*MiB||bytes>32*MiB)throw Error('Stage size limit at '+o.id)
    objects.push({...o,glb:base64(glb)})
  }
  for(const [ref,definition] of sources){
    if(!lite){
      models.set(ref,readModel?await readModel(definition[0]):await generateAsset(definition))
      continue
    }
    const [id,label,category,build,anchor]=definition
    const compact=(root:Group)=>bakeRooms(root,new Map([[ref,build]]),[[ref,0,0,0]],()=>label,!(camera&&hero?.has(ref)))
    models.set(ref,await generateAsset([id,label,category,compact,anchor]))
  }
  const transforms=plan.placements([...models.values()].map(m=>m.entry))
  for(const room of recipe.rooms){
    const parent='room-'+room.id
    objects.push({kind:'group',id:parent,name:room.id.replaceAll('-',' '),position:zero})
    for(const [i,item] of items.entries()){
      if(item.room!==room.id)continue
      const {position,rotation,scale}=transforms[i]
      const o:Model={kind:'model',id:'piece-'+item.id,name:item.id.replaceAll('-',' '),parent,position,rotation,scale}
      const n=assembly.order.indexOf(item.id)
      if(n!==-1){
        const start=assembly.start+n*assembly.step
        const [x,y,z]=position,key=(at:number,height:number,interpolation:Key['interpolation']):Key=>({at,position:[x,height,z],rotation,scale,interpolation})
        o.keys=[key(0,y-500,'hold'),key(start,y+assembly.lift,'smooth'),key(start+assembly.step-1,y,'hold')]
      }
      append(o,must(models.get(item.ref),item.ref).glb)
    }
  }
  for(const {id,definition,position,rotation=zero} of plan.context?.surroundings?.(plan)??[]){
    const {entry,glb}=await generateAsset(definition)
    append({kind:'model',id,name:entry.name,position:position??must(entry.placement,id),rotation,scale:unit},glb)
  }
  for(const [i,{at:position,color,intensity}] of recipe.lights.entries())
    objects.push({id:'light-'+i,name:'Lamp '+(i+1),kind:'light',color,position,intensity})
  const props={actors:[],objects,shots,lighting:{fill:1.14,exposure:1.04},
    atmosphere:{sky:'#8cabbe',horizon:'#ffedd0',fogColor:'#eae1d4',sunColor:'#ffe1b7',
      sunPower:2.38,fogNear:21,fogFar:64,floor:false}}
  if(urban){
    Object.assign(props.lighting,{fill:1.16,exposure:1.025})
    Object.assign(props.atmosphere,{sky:'#7299b6',horizon:'#ffefce',fogColor:'#eee3ce',sunColor:'#ffe3c0',
      sunPower:2.5,fogNear:24,fogFar:75})
  }
  const document={version:1,name,width:1920,height:1080,background:'#faeddc',
    components:{Characters:{source}},credits:{characters:{url,license}},
    scenes:[{id:'main',duration,start:'load',loop:true,layers:[
      {id:'characters',name,component:'Characters',props}]}]}
  return {document,slug}
}
