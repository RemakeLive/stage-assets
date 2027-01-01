// SPDX-License-Identifier: MIT
import {actions} from './quadrupeds/index.mjs'
import {mammals,rigidSolver,mammalClips} from './quadrupeds.mjs'
import {nodeTRS} from './glb.mjs'
import {birdClips} from './birds.mjs'
import {fishClips} from './fish.mjs'
import {pondClips} from './pond.mjs'
import {retarget} from './retarget.mjs'
import {motionVersion} from './pose.mjs'

// Dimensions in metres from the original modeling recipes. The owl uses
// standing height, insects use wingspan and other wetland profiles use length.
const profiles = new Map()
function register(build,dimensions) {
  for (const [species,length] of Object.entries(dimensions)) {
    if (profiles.has(species)) throw Error('Duplicate motion profile ' + species)
    profiles.set(species,{species,length,build})
  }
}
register(birdClips,{duck:.58,goose:.96,swan:1.3,seagull:.52,pigeon:.33,sparrow:.15,crow:.47,owl:.43,chicken:.51})
register(fishClips,{koi:.59,carp:.52,goldfish:.295})
register(pondClips,{frog:.095,turtle:.31,dragonfly:.094,butterfly:.1})

export function listMotions() {
  const bySize = mammals.map(species=>({species,clips:actions.map(id=>({id,loop:true}))}))
  return bySize.concat([...profiles.values()].map(({species,length,build})=>{
    const clips = build({species,length,body:[0,0,0]}).map(({name,duration,loop})=>({id:name,duration,loop}))
    return {species,clips}
  }))
}

// Convert trusted authoring functions to portable named tracks. Neither
// callbacks nor source code appear in the player document or the GLB.
function sampleClip({name,duration,loop,sample,events=[],distance,angle}) {
  const count = Math.max(24,Math.ceil(60*duration))
  const regular = Array.from({length:count+1},(_,i)=>i*duration/count)
  const times = [...new Set([...regular,...events].map(Math.fround))].sort((a,b)=>a-b)
  times[times.length-1] = duration
  const first = sample(0), tracks = []
  for (const [pivot,channels] of Object.entries(first)) {
    for (const path of Object.keys(channels)) {
      tracks.push({pivot,path,times,values:[],...(path==='rotation'?{format:'xyzw'}:{})})
    }
  }
  for (let i=0; i<times.length; ++i) {
    const pose = i===0 || (loop && i===times.length-1) ? first : sample(times[i]/duration)
    for (const {pivot,path,values} of tracks) values.push(...pose[pivot][path])
  }
  // Drop bind-only channels without changing the pose for any player.
  const active = tracks.filter(({path,values})=>values.some((v,i)=>
    v !== (path==='rotation' && i%4===3 || path==='scale' ? 1 : 0)))
  return {id:name,duration,loop,tracks:active,...(distance != null ? {distance,angle} : {})}
}

export function profileFor(species,doc,names,bytes,prepared) {
  const profile = profiles.get(species)
  const recipe = doc.extras?.recipe
  const root = doc.nodes[names.get('$root')].name
  const id = recipe?.species ?? root?.toLowerCase().replace(/^(voxel-)?animal-(voxel-)?/,'')
  if (id && id !== species) return
  if (mammals.includes(species)) {
    const solver = prepared ?? rigidSolver(bytes,doc,names,species)
    if (solver.missing) return {missing:solver.missing}
    return {version:motionVersion,species,clips:mammalClips(solver).map(sampleClip)}
  }
  if (!profile) return
  const length = profile.length * (recipe?.size ?? 1)
  const body = names.get('Body') != null ? nodeTRS(doc.nodes[names.get('Body')]).translation : [0,length*.28,0]
  const painted = recipe?.species === species && !recipe.lod
  const clips = profile.build({species,length,body,painted}).map(sampleClip)
  return retarget({version:motionVersion,species,clips},doc,names)
}
