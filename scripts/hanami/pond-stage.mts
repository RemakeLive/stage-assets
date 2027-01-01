import {must} from '../../sdk/shared/types.mjs'
import type {CameraDocument} from './types.mjs'
import type {Group} from 'three'
// Small data-only API candidate, generated separately. The existing release
// hashes for the spring walk and the project API remain unchanged.
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {walkModels} from './walks.mjs'
import {makePark} from './project.mjs'
import {landscape} from './park-land.mjs'
import {bed} from './pond.mjs'
import {addSchool} from './pond-keys.mjs'
import {generateAsset,sha256} from '../costa/export.mjs'
import {inventory} from '../costa/alameda-metrics.mjs'

export async function makePond(){
  const {data}=await makePark(await walkModels({onlyCamera:true}),'light')
  const doc:CameraDocument=JSON.parse(data.toString())
  const scene=doc.scenes[0],layer=scene.layers[0],props=layer.props
  doc.name=layer.name='Hanami · Koi pond'
  const garden=await generateAsset(['hanami-garden','Hanami · water garden','Landscape',
    (g:Group)=>{landscape(g);bed(g)},{height:0}])
  const ground=must(props.objects.find(o=>o.id==='planting-0'),'planting-0')
  ground.glb=Buffer.from(garden.glb).toString('base64')
  ground.position=must(garden.entry.placement,'ground placement')
  await addSchool(props.objects,scene.duration)
  const shot=must(props.shots.find(s=>s.at===11000),'pond shot')
  const end=must(props.shots.find(s=>s.at===14499),'pond shot')
  Object.assign(shot,{from:[5.68,2.56,2.57],to:[4.4,-.31,-.03],fov:46})
  Object.assign(end,{from:[4.37,1.96,2.48],to:[3.81,-.31,.1],fov:46})
  const bytes=Buffer.from(JSON.stringify(doc)+'\n')
  const {name,width,height,background}=doc
  const payload=Buffer.from(JSON.stringify({version:1,name,width,height,background,duration:scene.duration,props}))
  const compressed=gzipSync(payload,{level:9})
  if(props.shaderPack||payload.length>32*1024**2||compressed.length>12*1024**2)throw Error('API budget exceeded')
  return {data:bytes,entry:{file:'hanami-pond.stage.json',sha256:sha256(bytes),
    bytes:bytes.length,jsonBytes:payload.length,gzipBytes:compressed.length,...inventory(props)}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {data,entry}=await makePond()
  await mkdir('test-results/pond',{recursive:true})
  await writeFile('test-results/pond/'+entry.file,data)
  console.log(entry)
}
