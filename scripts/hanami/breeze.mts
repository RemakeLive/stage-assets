import type {Breeze,CameraDocument,Catalog,Garden,Limb,ObjectRow,ParkExport} from './types.mjs'
import {must} from '../../sdk/shared/types.mjs'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {attach} from './tree-core.mjs'
import {generateAsset,sha256} from '../costa/export.mjs'
import {woodland,tiles} from './woodland.mjs'
import {meadow} from './meadow.mjs'
import {parkLayout} from './park.mjs'
import {drift} from './drift.mjs'
import {breeze,springs,duration,emitter} from './wind.mjs'
import {inventory} from '../costa/alameda-metrics.mjs'

import {cameraDocument} from './walks.mjs'

const dir='dist/assets/'
const catalogFile='public/assets/catalog.json'
const zero=[0,0,0],unit=[1,1,1],round=(n:number)=>+n.toFixed(5)
const deg=(r:number)=>+(r*180/Math.PI).toFixed(3)
async function encode(root:T.Object3D){
  const raw=await new GLTFExporter().parseAsync(root,{binary:true})
  if(!(raw instanceof ArrayBuffer))throw Error('Expected a binary glTF')
  return Buffer.from(attach(raw,tiles,false)).toString('base64')
}
function layer(id:string,name:string,parent:string,position=zero,rotation=zero,scale=unit):ObjectRow{
  return {id,name,parent,kind:'group',position,rotation,scale}
}
function petal(){
  const g=new T.BufferGeometry(),p=[0,0,0],ix=[]
  const shape=[[0,-.52],[-.28,-.15],[-.36,.18],[-.25,.44],[-.12,.48],[0,.34],
    [.12,.48],[.25,.44],[.36,.18],[.28,-.15]]
  for(const [x,z] of shape)p.push(x,Math.abs(x)*.32+z*z*.16,z)
  for(let i=1;i<=shape.length;i++)ix.push(0,i,i%shape.length+1)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(ix);g.computeVertexNormals()
  return new T.Mesh(g,new T.MeshStandardMaterial({color:0xffbdd4,side:T.DoubleSide,roughness:.82,
    emissive:0x41161d,emissiveIntensity:.5}))
}

interface BuildOptions {stage?:boolean;output?:string;camera?:URL;catalog?:Garden}
export function buildBreeze(options?:BuildOptions & {stage?:true}):Promise<ParkExport>
export function buildBreeze(options:BuildOptions & {stage:false}):Promise<Breeze>
export function buildBreeze(options:BuildOptions):Promise<Breeze|ParkExport>
export async function buildBreeze({stage=true,output='test-results/breeze',camera,catalog}:BuildOptions={}):Promise<Breeze|ParkExport>{
  const source:Garden=catalog??JSON.parse(await readFile(catalogFile,'utf8'))
  const doc=await cameraDocument(camera)
  const live:Breeze={models:{},rigs:[],sources:[],tips:[],static:[],shots:[]}
  const mobile=new Map<number[],(time:number)=>number[]>()
  const props=doc.scenes[0].layers[0].props,objects=props.objects
  const models=objects.filter(o=>o.id.startsWith('planting-'))
  props.objects=objects.filter(o=>o.kind==='group')
  const rows=props.objects
  for(const model of models){
    const i=+model.id.slice(9),plant=parkLayout[i]
    const [id,x,y,z,yaw,k]=plant
    if(!id.includes('sakura')){
      delete model.keys
      const {glb,...meta}=model
      live.static.push({...meta,file:id})
      live.models[id]=must(glb,id)
      rows.push(model)
      continue
    }
    const {recipe,name}=must(source.assets.find(a=>a.id===id),id)
    const hero=[14,15,18].includes(i),split=[14,18].includes(i)
    const animated=hero||[16,17,19].includes(i)
    const {parts}:{parts:Limb[]}=woodland({...recipe,lite:!hero})
    const file=id+(hero?'':'-far')
    const solver=springs(parts,plant),origin=emitter(plant,solver)
    const tree=live.rigs.length
    const meta=parts.map(({parent,anchor,radius,length})=>({parent,anchor,radius,length}))
    live.rigs.push({plant,parts:meta,file})
    const mat=new T.Matrix4().makeRotationY(yaw*Math.PI/180).scale(new T.Vector3(k,k,k)).setPosition(x,y,z)
    // Sample actual spray centres. Bias release towards branches over paths.
    for(const [joint,{tips,parent}] of parts.entries())for(const tip of tips.filter((_,j)=>j%(hero?9:5)===0)){
      const world=new T.Vector3(...tip).applyMatrix4(mat).toArray().map(round)
      const moving=!animated?-1:!split&&parent>0?parent:joint
      for(let j=0;j<(world[0]<1&&world[0]>-6?3:1);j++){
        const p=world.slice()
        live.sources.push(p)
        live.tips.push([tree,joint,tip])
        mobile.set(p,t=>origin(tip,moving,t))
      }
    }
    if(!live.models[file]){
      const combined=new T.Group()
      parts.forEach(({root},j)=>{root.name='Joint'+j;combined.add(root.clone())})
      live.models[file]=await encode(combined)
    }
    if(!stage)continue
    const prefix='tree-'+i
    rows.push(layer(prefix,name,'grove',[x,y,z],[0,yaw,0],[k,k,k]))
    // A self-contained GLB repeats textures per pivot. Use the full hierarchy
    // at eye level, then combine laterals on the remaining avenue trees.
    const rig=parts
    for(const [index,part] of rig.entries()){
      const {parent,anchor}=part
      if(!animated&&index>0||!split&&parent>0)continue
      const group=layer(prefix+'-joint-'+index,index?'Branch '+index:'Root',
        parent<0?prefix:prefix+'-joint-'+parent,
        anchor.map((v,j)=>round(v-(rig[parent]?.anchor[j]??0))))
      if(parent>=0){
        group.keys=[]
        const a:number[]=[]
        for(let at=0;at<=duration*1000;at+=100){
          solver.sample(at/1000,a)
          group.keys.push({at,position:group.position,scale:unit,rotation:[deg(a[index*2]),0,deg(a[index*2+1])]})
        }
      }
      rows.push(group)
      const root=new T.Group()
      root.add(part.root.clone())
      if(!animated)for(const p of rig.slice(1))root.add(p.root.clone())
      else if(!split&&index>0)for(const p of rig.filter(p=>p.parent===index))root.add(p.root.clone())
      const byMaterial=new Map<T.Material,T.BufferGeometry[]>(),merged=new T.Group()
      root.traverse(m=>{
        if(!(m instanceof T.Mesh))return
        if(Array.isArray(m.material))throw Error('Expected a single material')
        if(!byMaterial.has(m.material))byMaterial.set(m.material,[])
        must(byMaterial.get(m.material),'material').push(m.geometry)
      })
      for(const [material,list] of byMaterial)merged.add(new T.Mesh(mergeGeometries(list),material))
      rows.push({id:prefix+'-piece-'+index,name:index?'Flowering wood':'Root flare',parent:group.id,
        position:anchor.map(v=>-round(v)),rotation:zero,scale:unit,kind:'model',glb:await encode(merged)})
    }
  }
  const low=await generateAsset(['hanami-meadow','Understory','Landscape',(g:T.Group)=>g.add(meadow()),{height:0}])
  const soil={id:'understory',name:'Meadow and moss',parent:'land',kind:'model',position:must(low.entry.placement,'meadow placement'),rotation:zero,scale:unit}
  const glb=Buffer.from(low.glb).toString('base64')
  rows.push({...soil,glb})
  live.static.push({...soil,file:soil.id})
  live.models[soil.id]=glb
  live.models.petal=await encode(petal())
  if(stage){
    const air=drift({sources:live.sources,wind:breeze(),release:(p:number[],t:number)=>must(mobile.get(p),'mobile anchor')(t),count:108,duration})
    for(let i=0;i<air.count;i++){
      const reset=new Set<number>(),times=new Set<number>()
      for(let at=0;at<=duration*1000;at+=100)times.add(at)
      for(const t of air.breaks(i)){
        const at=Math.max(0,Math.floor(t*1000)-1)
        times.add(at);reset.add(at);times.add(Math.min(duration*1000,Math.ceil(t*1000)+1))
      }
      const keys=[...times].sort((a,b)=>a-b).map(at=>{
        const [x,y,z,a,b,c,size]=air.sample(i,at/1000)
        const s=round(size)
        return {at,position:[x,y,z].map(round),rotation:[a,b,c].map(deg),scale:[s,s,s],
          ...(reset.has(at)?{interpolation:'hold'}:{})}
      })
      rows.push({id:'petal-'+i,name:'Petal '+(i+1),parent:'petals',position:keys[0].position,keys,
        kind:'model',glb:live.models.petal})
    }
  }
  // A locked camera lets the viewer distinguish gust response from parallax.
  for(const shot of props.shots.slice(4,6)){
    shot.from=[-9.7,1.64,2.66]
    shot.to=[-6.65,1.53,3.59]
    shot.fov=62
  }
  live.shots=props.shots
  await mkdir(output,{recursive:true})
  await writeFile(output+'/scene.json',JSON.stringify(live))
  if(!stage)return live
  doc.name=doc.scenes[0].layers[0].name='Hanami · Spring breeze'
  props.atmosphere.sunPower=2.69
  props.atmosphere.fogNear=13
  props.atmosphere.fogFar=45
  props.lighting.fill=1.04
  must(props.shaderPack,'shader pack').name='Hanami · dawn'
  const bytes=Buffer.from(JSON.stringify(doc)+'\n')
  console.log('raw bytes',rows.reduce((n,o)=>n+Buffer.byteLength(o.glb??'','base64'),0))
  const {glb:placementBytes,triangles,primitives:draws}=inventory(props)
  const entry={id:'hanami-breeze-tour',name:doc.name,file:'hanami-breeze.stage.json',
    bytes:bytes.length,duration:duration*1000,triangles,draws,placementBytes,shots:props.shots.length/2,sha256:sha256(bytes)}
  console.log(entry,rows.length,'rows',live.sources.length,'petal anchors')
  if(bytes.length>=64*1024*1024||rows.length>=512)throw Error('Breeze budget exceeded')
  return {entry,bytes}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const stage=!process.argv.includes('--live')
  const result=await buildBreeze({stage})
  if('entry' in result){
    const catalog:Catalog=JSON.parse(await readFile(catalogFile,'utf8'))
    const index=catalog.projects.findIndex(p=>p.id===result.entry.id)
    if(index===-1)catalog.projects.push(result.entry)
    else catalog.projects[index]=result.entry
    await mkdir(dir,{recursive:true})
    await writeFile(dir+result.entry.file,result.bytes)
    if(process.argv.includes('--controls')){
      const still:CameraDocument=JSON.parse(result.bytes.toString())
      still.name='Breeze · still air control'
      const props=still.scenes[0].layers[0].props
      props.objects=props.objects.filter(o=>o.parent!=='petals')
      for(const o of props.objects)delete o.keys
      await writeFile(dir+'still.stage.json',JSON.stringify(still))
    }
    await writeFile(catalogFile,JSON.stringify(catalog,null,2)+'\n')
  }
}
