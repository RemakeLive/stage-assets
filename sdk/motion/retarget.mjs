// SPDX-License-Identifier: MIT
import {Quaternion,Vector3} from 'three'

const drake = {Body:'$root',Neck:null,Head:null,Wing_R:'Wing right',Wing_L:'Wing left',
  Leg_R:'Leg right',Leg_L:'Leg left',Foot_R:'Foot right',Foot_L:'Foot left'}
const feathered = {Body:'$root',Neck:null,Wing_R:'WingR',Wing_L:'WingL',
  Leg_R:'LegR',Leg_L:'LegL',Foot_R:null,Foot_L:null}
const pond = {Body:'$root',Leg_Front_R:'ForeR',Leg_Front_L:'ForeL',Leg_Hind_R:'HindR',Leg_Hind_L:'HindL',
  Foot_Front_R:null,Foot_Front_L:null,Foot_Hind_R:null,Foot_Hind_L:null}

function remap(values, width, project) {
  const result = []
  for (let i=0; i<values.length; i+=width) result.push(...project(...values.slice(i,i+width)))
  return result
}

// In a rigid fish, translate the two orthogonal swim phases to the fin bases.
// The trunk is continuous, so the caudal joint supplies the strongest beat.
function fins(track, detail) {
  const rotation = (pivot,project) => ({pivot,path:'rotation',times:track.times,values:remap(track.values,2,project)})
  return [
    rotation(detail?'Caudal':'Tail', (a,b)=>[0,.36*a+.08*b,0]),
    rotation(detail?'Pectoral.L':'FinL', (a,b)=>[.075*b,0,.16*a]),
    rotation(detail?'Pectoral.R':'FinR', (a,b)=>[.075*b,0,-.16*a])
  ]
}

// The drake's webbed feet are siblings of their shins, unlike the wetland
// duck. Reproduce inherited translation without changing the node graph.
function followLeg(doc,names,leg,lift) {
  const foot = leg.pivot.replace('Leg ','Foot ')
  const position = name=>new Vector3().fromArray(doc.nodes[names.get(name)].translation)
  const offset = position(foot).sub(position(leg.pivot))
  const values = remap(leg.values,4,(...q)=>offset.clone().applyQuaternion(new Quaternion(...q)).sub(offset).toArray())
  if (lift) for (let i=0; i<values.length; ++i) values[i] += lift.values[i]
  return {pivot:foot,path:'translation',times:leg.times,values}
}

export function retarget(profile, doc, names) {
  const recipe = doc.extras?.recipe
  if (profile.species !== 'chicken' && recipe?.species !== profile.species) return profile
  const detail = ['hero','compact'].includes(recipe?.lod)
  const alias = detail
    ? {duck:drake}[profile.species]
    : {chicken:feathered,duck:feathered,pigeon:feathered,frog:pond,turtle:pond}[profile.species]
  const rigidFish = !names.has('Swimmer') && (names.has('Caudal') || names.has('FinR'))
  if (!alias && !rigidFish) return profile
  function adapt(clip) {
    const tracks = []
    for (const track of clip.tracks) {
      const {pivot,path} = track
      if (rigidFish && path === 'weights') {
        tracks.push(...fins(track,detail))
        continue
      }
      const target = rigidFish && pivot === 'Swimmer' ? '$root' : alias && Object.hasOwn(alias,pivot) ? alias[pivot] : pivot
      if (target === null) continue
      if (target === '$root' && pivot !== '$root' && clip.tracks.some(t=>t.pivot==='$root' && t.path===path)) continue
      const next = {...track,pivot:target}
      if (alias === drake && path === 'rotation' && target.startsWith('Foot ')) {
        const leg = clip.tracks.find(t=>t.pivot===pivot.replace('Foot','Leg') && t.path==='rotation')
        if (leg) {
          const q = new Quaternion(), delta = new Quaternion()
          next.values = []
          for (let i=0; i<track.values.length; i+=4)
            q.fromArray(leg.values,i).multiply(delta.fromArray(track.values,i)).toArray(next.values,i)
        }
      }
      if (alias === drake && path === 'rotation' && target.startsWith('Leg ') &&
          names.has(target) && names.has(target.replace('Leg ','Foot '))) {
        const lift = clip.tracks.find(t=>t.pivot===pivot && t.path==='translation')
        tracks.push(followLeg(doc,names,next,lift))
      }
      tracks.push(next)
    }
    return {...clip,tracks}
  }
  return {...profile,clips:profile.clips.map(adapt)}
}
