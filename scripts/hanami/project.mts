import {must} from '../../sdk/shared/types.mjs'
import type {Plant,GardenModel,ObjectRow,ParkProps} from './types.mjs'
import {Vector3,Euler,MathUtils} from 'three'
import adapter from '../../sdk/shared/stage-adapter.json' with {type:'json'}
import {sha256} from '../costa/export.mjs'
import {duration,flurry,round,trail} from './petals.mjs'
import {grade} from './grade.mjs'
import {grow} from './tree.mjs'
import {parkLayout} from './park.mjs'

export const walk:[number,number[],number[],number[],number[],number][]=[
  // start, eye, end eye, point of interest, end focus, vertical FOV
  [0,[9.27,9.93,4.16],[6.61,6.97,.89],[.41,1.4,-.9],[.33,1.55,-1.22],54],
  [4000,[-.93,1.42,14.92],[1.05,1.58,8.58],[.34,2,6.01],[.03,1.59,-.3],53],
  [8000,[-4.16,1.73,2.23],[-4.86,2.54,3.02],[-6.63,2.03,3.57],[-6.68,2.54,3.86],45],
  [11000,[6.95,.54,2.41],[4.1,.62,1.59],[0,1.21,-.85],[-.48,1.4,-.56],50],
  [14500,[.24,1.72,4.75],[-.28,2.34,-.09],[.44,1.63,-4.5],[2.12,1.51,-7.45],49],
  [18000,[-3.62,2.1,-.38],[-4.9,4.39,1.42],[2.32,1.71,-4.66],[.82,1.92,-1.32],57],
]
const zero=[0,0,0]
function transform([,x,y,z,yaw,k]:Plant,pivot:number[],pitch=0,roll=0){
  const rotation=[pitch,yaw,roll].map(round)
  const offset=new Vector3(...pivot).multiplyScalar(k)
  offset.applyEuler(new Euler(...rotation.map(MathUtils.degToRad)))
  return {position:offset.add(new Vector3(x,y,z)).toArray().map(round),rotation,scale:[k,k,k]}
}

export async function makePark(models:ReadonlyMap<string,GardenModel>,mode:'camera'|'light'|'voxel'='camera'){
  const voxel=mode==='voxel',light=mode==='light'
  const id='hanami-'+mode,name='Hanami · '+({camera:'Morning light',light:'Study',voxel:'Block grove'})[mode]
  const objects:ObjectRow[]=[],cache=new Map<string,GardenModel>()
  let bytes=0,triangles=0,draws=0
  function add(obj:ObjectRow,{glb,entry}:GardenModel){
    bytes+=glb.length
    triangles+=entry.triangles
    draws+=entry.draws
    if(glb.length>8*1024*1024)throw Error(entry.id+' exceeds Stage model limit')
    objects.push({...obj,glb:glb.toString('base64')})
  }
  for(const [id,name] of [['land','Water garden'],['grove','Trees'],['fittings','Joinery'],['petals','Falling petals']])
    objects.push({id,name,kind:'group',position:zero})
  for(const [i,item] of parkLayout.entries()){
    const [asset,x,,z]=item
    const alt=asset.replace('hanami-','hanami-voxel-')
    let model=must(models.get(voxel&&models.has(alt)?alt:asset),asset)
    const {recipe}=model.entry
    const tree=!!recipe
    // Keep the avenue at full detail. The far rows use pruned variants.
    if(tree&&!voxel&&(light||Math.hypot(x,z-6.5)>5.5)){
      if(!cache.has(asset))cache.set(asset,await grow({...recipe,lite:true},{id:asset,name:model.entry.name}))
      model=must(cache.get(asset),asset)
    }
    const {entry}=model,pivot=must(entry.placement,asset+' placement')
    const parent=tree?'grove':/garden|ridges/.test(asset)?'land':'fittings'
    const part:ObjectRow={id:'planting-'+i,kind:'model',name:entry.name,parent,...transform(item,pivot)}
    if(tree){
      const amplitude=(voxel?.19:.51)*(recipe.species==='pine'?.57:1)
      part.keys=[]
      for(let at=0;at<=duration;at+=500){
        const phase=at*.0014-x*.3-z*.23
        const pitch=amplitude*.29*Math.sin(phase*1.5+i)
        const roll=amplitude*(Math.sin(phase)+.3*Math.cos(phase*2.42+i*.5))
        part.keys.push({at,...transform(item,pivot,pitch,roll),interpolation:'linear'})
      }
    }
    if(!tree&&asset==='hanami-ridges'&&light)continue
    add(part,model)
  }
  const drifts=await Promise.all([0,1,2,3].map(i=>trail(voxel,i)))
  for(const [i,group] of flurry(light?19:34).entries())add(group,drifts[i%4])
  const shots=walk.flatMap(([at,from,end,to,focus,fov],i)=>[
    {at,from,to,fov,cut:at>0},{at:(walk[i+1]?.[0]??duration)-1,from:end,to:focus,fov}])
  const props:ParkProps={actors:[],objects,shots,lighting:{exposure:1.04,fill:1.23},
    atmosphere:{sky:'#7db5cd',horizon:'#ffecde',fogColor:'#efdeda',sunColor:'#ffe2c7',
      sunPower:2.27,fogNear:11,fogFar:53,floor:false}}
  if(!light)props.shaderPack=grade(voxel)
  const doc={version:1,name,width:1920,height:1080,background:'#f7e7de',
    components:{Characters:{source:adapter.source}},credits:{characters:{url:adapter.url,license:adapter.license}},
    scenes:[{id:'main',duration,start:'load',loop:true,layers:[{id:'characters',name,component:'Characters',props}]}]}
  const data=Buffer.from(JSON.stringify(doc)+'\n')
  const entry={id:id+'-tour',name,file:id+'.stage.json',bytes:data.length,duration,
    triangles,draws,placementBytes:bytes,shots:walk.length,sha256:sha256(data)}
  console.log(id,bytes,'GLB bytes',data.length,'project bytes',triangles,'tris',draws,'draws')
  if(data.length>=64*1024*1024||bytes>32*1024*1024)throw Error('Park exceeds portable placement limit')
  return {data,entry}
}
