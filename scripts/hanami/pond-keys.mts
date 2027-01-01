import {must} from '../../sdk/shared/types.mjs'
import type {ObjectRow,Key} from './types.mjs'
import type {FishId} from './school.mjs'
import '../../sdk/shared/export.mjs'
// Stage currently samples object transforms. Give each fish a hinged tail
// and use the same path as the continuous WebGL wave.
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {animals} from '../animals/fish.mjs'
import {school,swim} from './school.mjs'
const round=(n:number)=>+n.toFixed(5)||0
const zero=[0,0,0],unit=[1,1,1]

async function parts(id:FishId){
  const node=must(animals.find(a=>a.id===id),id).build(false).children[0]
  if(!(node instanceof T.Mesh))throw Error('Missing fish mesh')
  const m=node
  const a=m.geometry.attributes.position
  const pivot=(id==='goldfish'?-.19:-.31)*({goldfish:.295,carp:.52,koi:.59}[id])
  const groups:number[][]=[[],[]]
  for(let i=0;i<a.count;i+=3){
    // Tail panels share a short socket inside the posterior body.
    const tail=Math.min(a.getZ(i),a.getZ(i+1),a.getZ(i+2))<pivot-1e-5
    groups[Number(tail)].push(i,i+1,i+2)
  }
  async function encode(ids:number[],z:number){
    const g=m.geometry.clone().setIndex(ids).toNonIndexed()
    g.translate(0,0,-z)
    const mesh=new T.Mesh(mergeVertices(g,1e-6),m.material)
    const bytes=await new GLTFExporter().parseAsync(mesh,{binary:true})
    if(!(bytes instanceof ArrayBuffer))throw Error('Expected a binary glTF')
    return Buffer.from(bytes).toString('base64')
  }
  return {pivot,body:await encode(groups[0],0),tail:await encode(groups[1],pivot)}
}
export async function addSchool(rows:ObjectRow[],duration:number){
  const cache:Partial<Record<FishId,Awaited<ReturnType<typeof parts>>>>={}
  rows.push({kind:'group',name:'Pond fish',id:'shoal',position:zero})
  for(const [i,[id,k]] of school.entries()){
    const {pivot,body,tail}=cache[id]??=await parts(id)
    const keys:Key[]=[],beats:Key[]=[],socket=[0,0,round(pivot)]
    const scale=[k,k,k]
    let last=0
    // Keep Euler angles continuous through +/-180. Hold only the final
    // millisecond so Stage does not interpolate an entire revolution.
    for(let t=0;t<=duration;t+=100){
      const at=Math.min(t,duration-1)
      const {position,yaw,phase}=swim(i,at/duration)
      let angle=T.MathUtils.radToDeg(yaw)
      angle+=360*Math.round((last-angle)/360)
      last=angle
      keys.push({at,position:position.map(round),rotation:[0,round(angle),0],scale})
      beats.push({at,position:socket,rotation:[0,round(19*Math.sin(phase-.68)),0],scale:unit})
    }
    for(const list of [keys,beats]){
      list[list.length-1].interpolation='hold'
      list.push({...list[0],at:duration})
    }
    const name='swimmer-'+i
    rows.push({kind:'group',name:id+' '+(i+1),id:name,parent:'shoal',
      position:keys[0].position,rotation:keys[0].rotation,scale,keys})
    rows.push({kind:'model',name:'Body '+(i+1),id:name+'-body',parent:name,glb:body,position:zero})
    rows.push({kind:'model',name:'Tail '+(i+1),id:name+'-fin',parent:name,glb:tail,
      position:socket,rotation:beats[0].rotation,scale:unit,keys:beats})
  }
}
