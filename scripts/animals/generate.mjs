import {Box3,Vector3} from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {sha256} from '../../sdk/shared/export.mjs'
import {animals as fish} from './fish.mjs'

import {domesticPack,generateDomestic} from './domestic/generate.mjs'
import {wildlifePack} from './wildlife/index.mjs'
import {wildlifeAsset} from './wildlife/generate.mjs'
import {species as wetlands,wildlife} from './wetlands/wildlife.mjs'

// The three sculptors retain their own joint conventions. Pair the two
// variants by species and keep the finished GLB bytes intact.
const pets=domesticPack(),wild=wildlifePack()
const directions={owl:[.47,.31,1],frog:[.63,.59,1],turtle:[1,.64,.91],
  butterfly:[.21,1,.53],dragonfly:[.65,1,.37]}
export const species=[...fish,
  ...pets.filter(a=>!a.style.startsWith('Voxel')).map(({species:id,name})=>({
    id,name,group:['dog','cat','rabbit'].includes(id)?'Pets':'Farm',direction:[1.21,.44,1],
    generate:v=>generateDomestic(pets.find(a=>a.species===id&&a.style.startsWith('Voxel')===v))
  })),
  ...wild.filter(([id])=>!id.startsWith('voxel-')).map(([id,name])=>({
    id,name,group:'Wildlife',direction:[-1.25,.38,1],
    generate:v=>wildlifeAsset(wild.find(([key])=>key===(v?'voxel-':'')+id))
  })),
  ...wetlands.map(spec=>{
    const [id,,,axis]=spec
    return {id,name:id[0].toUpperCase()+id.slice(1),
      group:axis==='x'?'Insects':['frog','turtle'].includes(id)?'Pond life':'Birds',
      direction:directions[id]??[1,.28,.57],generate:v=>wildlife(spec,v?'voxel':'lowpoly')}
  })
]
export const assets=new URL('../../public/assets/',import.meta.url)
async function animated(animal,voxel){
  const root=animal.build(voxel)
  const id='animal-'+(voxel?'voxel-':'')+animal.id
  const box=new Box3().setFromObject(root,true)
  const {x,z}=box.getCenter(new Vector3())
  root.position.sub(new Vector3(x,box.min.y,z))
  root.name=id
  const size=box.getSize(new Vector3()).toArray().map(n=>+n.toFixed(3))
  const animations=animal.clip?[animal.clip(root,animal.id,voxel)]:[]
  const glb=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true,animations,
    includeCustomExtensions:false}))
  const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
  let triangles=0,draws=0
  for(const n of doc.nodes)if(n.mesh!=null){
    for(const p of doc.meshes[n.mesh].primitives){
      triangles+=doc.accessors[p.indices??p.attributes.POSITION].count/3
      draws++
    }
  }
  return {glb,entry:{size,triangles,draws,animation:animations[0].name}}
}
export async function encode(animal,voxel){
  const {glb,entry:meta}=await (animal.generate?.(voxel)??animated(animal,voxel))
  const id='animal-'+(voxel?'voxel-':'')+animal.id
  const {size,triangles,draws}=meta
  const style=voxel?'Fauna / Voxel':'Fauna / Low poly'
  const entry={id,name:animal.name+(voxel?' · voxel':''),category:animal.group,style,license:'CC0-1.0',
    model:id+'.glb',preview:id+'.webp',unit:'meter',metersPerUnit:1,size,triangles,draws,bytes:glb.length,
    sha256:sha256(glb),species:animal.id,direction:animal.direction??[1,.47,1.2],
    ...(meta.voxelSize?{voxelSize:meta.voxelSize}:{}),...(meta.animation?{animation:meta.animation}:{})}
  return {entry,glb}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const url=new URL('catalog.json',assets)
  const catalog=JSON.parse(await readFile(url))
  catalog.assets=catalog.assets.filter(row=>!row.id.startsWith('animal-'))
  for(const animal of species)for(const v of [false,true]){
    const {entry,glb}=await encode(animal,v)
    await writeFile(new URL(entry.model,assets),glb)
    catalog.assets.push(entry)
    console.log(entry.id,entry.triangles,entry.draws,glb.length)
  }
  await writeFile(url,JSON.stringify(catalog,null,2)+'\n')
}
