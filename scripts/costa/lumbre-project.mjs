import {readFile,writeFile} from 'node:fs/promises'
import {sha256} from './export.mjs'
import {propertyParts} from './scenes.mjs'
import {walkthrough} from '../../src/lumbre-views.js'
const {source,url,license}=JSON.parse(await readFile(new URL('./stage-adapter.json',import.meta.url)))

export async function houseData(dir,rows){
  let duration=0
  const objects=[],shots=[]
  for(const [label,seconds,from,end,to,fov,focus=to] of walkthrough){
    if(seconds<=0)throw Error('Invalid duration for '+label)
    shots.push({at:duration,from,to,fov,cut:duration>0})
    duration+=seconds*1000
    shots.push({at:duration-1,from:end,to:focus,fov})
  }
  // A single physical set throughout. Furniture, stair and landscaping
  // remain independent Stage objects. All cameras share the same frame.
  for(const [i,part] of propertyParts(rows).entries()){
    const {asset,...transform}=part
    const row=rows.find(a=>a.id===asset)
    const glb=(await readFile(new URL(row.model,dir))).toString('base64')
    objects.push({id:'house-'+i,name:row.name,kind:'model',glb,...transform})
  }
  for(const [id,position,intensity] of [
    ['Salon',[-3.57,2.49,.63],3.7],['Kitchen',[3.88,2.43,-2.06],3.7],
    ['Stair',[0,5.61,-1.77],3.4],['Bedroom',[-3.95,5.56,-.67],4.3],
    ['Bath',[3.74,5.73,-2.12],3.3],
  ])objects.push({id:'light-'+id,name:id,kind:'light',color:'#ffdfb6',position,intensity})
  const props={actors:[],objects,shots,lighting:{fill:1.1,exposure:1.06},
    atmosphere:{sky:'#7caed3',horizon:'#ffead4',fogColor:'#d9ddd9',
      sunColor:'#ffe3c0',sunPower:2.6,fogNear:32,fogFar:95,floor:false}}
  const name='Casa Lumbre'
  const document={version:1,name,width:1920,height:1080,background:'#b6d3e5',
    components:{Characters:{source}},credits:{characters:{url,license}},
    scenes:[{id:'main',duration,start:'load',loop:true,layers:[
      {id:'characters',name,component:'Characters',props}]}]}
  const data=Buffer.from(JSON.stringify(document,null,2)+'\n')
  if(data.length>=64*1024*1024)throw Error('Stage project size exceeded')
  return {entry:{id:'costa-lumbre-tour',name,file:'costa-lumbre.stage.json',
    duration,shots:walkthrough.length,bytes:data.length,sha256:sha256(data)},data}
}
export async function writeHouseTour(dir,rows){
  const {entry,data}=await houseData(dir,rows)
  await writeFile(new URL(entry.file,dir),data)
  console.log(entry.name,entry.duration,'ms',entry.bytes,'B')
  return entry
}
