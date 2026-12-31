import {bakeRooms} from '../../scripts/costa/bake-rooms.mjs'
import {solCars} from '../../scripts/costa/sol-cars.mjs'
import {street,vehicle} from '../../scripts/costa/trazo-street.mjs'
import {hills} from '../../scripts/costa/kiri-hills.mjs'
import adapter from '../../scripts/costa/stage-adapter.json' with {type:'json'}
const {source,url,license}=adapter
const zero=[0,0,0],unit=[1,1,1]
const MiB=1024*1024

export async function assemble(plan,{lite=false,readModel,variant,camera=false},generateAsset,base64){
  const {recipe,items,duration,sources}=plan
  const name=plan.name+(lite?camera?' · camera':' · study':'')
  const slug=plan.id+(variant?'-'+variant:lite?camera?'-camera':'-lite':'')
  const {assembly}=recipe
  const urban=recipe.setting==='street'
  // Keep the geometry that fills the camera. The camera version still uses material
  // batches and the normal LOD for the rear shell and off-camera rooms.
  const hero=new Set(['entrance','loggia','flight','canopy','costa-kiri-acer','costa-kiri-cocoon',
    'costa-nido-bed','costa-nido-sofa','costa-nido-sink','costa-nido-range','costa-kiri-tokonoma'])
  const objects=[],shots=[],models=new Map()
  let cursor=0,bytes=0
  for(const {ms,from,end,to,fov,focus=to} of recipe.shots){
    shots.push({at:cursor,from,to,fov,cut:cursor>0})
    cursor+=ms
    shots.push({at:cursor-1,from:end,to:focus,fov})
  }
  const append=(o,glb)=>{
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
    const compact=root=>bakeRooms(root,new Map([[ref,build]]),[[ref,0,0,0]],()=>label,!(camera&&hero.has(ref)))
    models.set(ref,await generateAsset([id,label,category,compact,anchor]))
  }
  const transforms=plan.placements([...models.values()].map(m=>m.entry))
  for(const room of recipe.rooms){
    const parent='room-'+room.id
    objects.push({kind:'group',id:parent,name:room.id.replaceAll('-',' '),position:zero})
    for(const [i,item] of items.entries()){
      if(item.room!==room.id)continue
      const {position,rotation,scale}=transforms[i]
      const o={kind:'model',id:'piece-'+item.id,name:item.id.replaceAll('-',' '),parent,position,rotation,scale}
      const n=assembly.order.indexOf(item.id)
      if(n!==-1){
        const start=assembly.start+n*assembly.step
        const [x,y,z]=position,key=(at,height,interpolation)=>({at,position:[x,height,z],rotation,scale,interpolation})
        o.keys=[key(0,y-500,'hold'),key(start,y+assembly.lift,'smooth'),key(start+assembly.step-1,y,'hold')]
      }
      append(o,models.get(item.ref).glb)
    }
  }
  if(urban){
    const setting=await generateAsset(['alameda-street','Alameda','Landscape',street,{height:0}])
    const car=await generateAsset(solCars.find(d=>d[0]===vehicle.id))
    append({kind:'model',id:'street',name:'Alameda',position:setting.entry.placement,
      rotation:zero,scale:unit},setting.glb)
    append({kind:'model',id:'savia',name:car.entry.name,position:vehicle.position,
      rotation:vehicle.rotation,scale:unit},car.glb)
  }else if(items.some(i=>i.ref==='costa-kiri-site'&&i.at.every(v=>v===0)&&!i.yaw)){
    const context=await generateAsset(['trazo-context','Colinas','Landscape',hills,{height:0}])
    append({kind:'model',id:'hills',name:'Colinas',position:context.entry.placement,rotation:zero,scale:unit},context.glb)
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
