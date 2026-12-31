import {readFile,writeFile} from 'node:fs/promises'
import {sha256,generateAsset} from '../../scripts/costa/export.mjs'
import {bakeRooms} from '../../scripts/costa/bake-rooms.mjs'
import {hills} from '../../scripts/costa/kiri-hills.mjs'
const {source,url,license}=JSON.parse(await readFile(new URL('../../scripts/costa/stage-adapter.json',import.meta.url)))
const zero=[0,0,0],unit=[1,1,1]
const MiB=1024*1024

export async function project(plan,{lite=false,readModel,variant}={}){
  const {recipe,items,duration,sources}=plan
  const name=plan.name+(lite?' · study':'')
  const slug=plan.id+(variant?'-'+variant:lite?'-lite':'')
  const {assembly}=recipe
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
    objects.push({...o,glb:glb.toString('base64')})
  }
  for(const [ref,definition] of sources){
    if(!lite){
      models.set(ref,readModel?await readModel(definition[0]):await generateAsset(definition))
      continue
    }
    const [id,label,category,build,anchor]=definition
    const compact=root=>bakeRooms(root,new Map([[ref,build]]),[[ref,0,0,0]],()=>label)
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
  if(items.some(i=>i.ref==='costa-kiri-site'&&i.at.every(v=>v===0)&&!i.yaw)){
    const context=await generateAsset(['trazo-context','Colinas','Landscape',hills,{height:0}])
    append({kind:'model',id:'hills',name:'Colinas',position:context.entry.placement,rotation:zero,scale:unit},context.glb)
  }
  for(const [i,{at:position,color,intensity}] of recipe.lights.entries())
    objects.push({id:'light-'+i,name:'Lamp '+(i+1),kind:'light',color,position,intensity})
  const props={actors:[],objects,shots,lighting:{fill:1.14,exposure:1.04},
    atmosphere:{sky:'#8cabbe',horizon:'#ffedd0',fogColor:'#eae1d4',sunColor:'#ffe1b7',
      sunPower:2.38,fogNear:21,fogFar:64,floor:false}}
  const document={version:1,name,width:1920,height:1080,background:'#faeddc',
    components:{Characters:{source}},credits:{characters:{url,license}},
    scenes:[{id:'main',duration,start:'load',loop:true,layers:[
      {id:'characters',name,component:'Characters',props}]}]}
  const data=Buffer.from(JSON.stringify(document,null,2)+'\n')
  if(data.length>=64*MiB)throw Error('Stage project size exceeded')
  return {entry:{id:slug+'-tour',name,file:slug+'.stage.json',
    duration,shots:recipe.shots.length,bytes:data.length,sha256:sha256(data)},data}
}

export async function saveProject(dir,plan,rows,options={}){
  const {entry,data}=await project(plan,{...options,readModel:async id=>{
    const entry=rows.find(r=>r.id===id)
    return {entry,glb:await readFile(new URL(entry.model,dir))}
  }})
  await writeFile(new URL(entry.file,dir),data)
  console.log(entry.name,entry.duration,'ms',entry.bytes,'B')
  return entry
}
