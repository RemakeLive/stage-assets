// SPDX-License-Identifier: MIT
import {Matrix4,Quaternion,Vector3} from 'three'
import {actions,createSolver} from './quadrupeds/index.mjs'
import {readRows} from './quadrupeds/glb.mjs'
import {nodeTRS} from './glb.mjs'

export const mammals = [
  'cat','dog','rabbit','pig','cow','sheep','goat','horse','donkey',
  'deer','fox','wolf','bear','squirrel','raccoon','hedgehog','elephant','giraffe','zebra','lion'
]
const limbNames = {
  ForeL:['ForeL','ForelegLeft','Fore left carpus'], ForeR:['ForeR','ForelegRight','Fore right carpus'],
  HindL:['HindL','HindlegLeft','Hind left hock'], HindR:['HindR','HindlegRight','Hind right hock']
}
const downward = new Vector3(0,-1,0)

// With one pivot per leg the foot cannot rotate independently. Aim the leg
// at the phase target, then solve its axial scale against the lowest vertex.
// This leaves the original UVs, mesh topology and node hierarchy intact.
function singleSegment(data, hip, height) {
  const points = []
  function gather(i, parent) {
    const node = data.json.nodes[i]
    const matrix = parent.clone()
    if (i !== hip) {
      const {translation,rotation,scale} = nodeTRS(node)
      matrix.multiply(new Matrix4().compose(new Vector3(...translation),new Quaternion(...rotation),new Vector3(...scale)))
    }
    if (node.mesh != null) {
      for (const part of data.json.meshes[node.mesh].primitives) {
        for (const row of readRows(data,part.attributes.POSITION)) {
          const v = new Vector3(...row).applyMatrix4(matrix)
          if (v.y < -.25*height) points.push(v)
        }
      }
    }
    for (const child of node.children ?? []) gather(child,matrix)
  }
  gather(hip,new Matrix4())
  if (!points.length) throw Error('Motion: leg has no lower vertices')
  // A seated squirrel carries its forepaws above the ground.
  const raised = points.every(v=>v.y > -.65*height)
  return (origin,target,place)=>{
    const axis = target.clone().sub(origin).normalize()
    const q = new Quaternion().setFromUnitVectors(downward,axis)
    if (raised) return place(hip,origin,q)
    const up = new Vector3(0,1,0).applyQuaternion(q.clone().invert())
    let sy = Infinity
    for (const v of points)
      sy = Math.min(sy,(origin.y-target.y+v.x*up.x+v.z*up.z)/(-v.y*up.y))
    if (!(sy > 0 && sy < 3)) throw Error('Motion: invalid limb reach')
    place(hip,origin,q,[1,sy,1])
  }
}

export function rigidSolver(bytes,doc,names,species) {
  const find = (...labels)=>labels.map(name=>names.get(name)).find(i=>i!=null) ?? -1
  const nodes = doc.nodes.map(node=>({name:node.name,...nodeTRS(node)}))
  const root = new Vector3(...nodes[names.get('$root')].translation)
  const world = i=>new Vector3(...nodes[i].translation).add(root)
  const body = find('Body','Thorax, ruff and lumbar arch','Withers · chest · barrel · croup')
  const head = find('Head','Poll'), tail = find('Tail','Tail dock'), neck = find('Neck')
  const legs = Object.entries(limbNames).map(([name,aliases])=>({name,hip:find(...aliases)}))
  const missing = legs.filter(l=>l.hip<0).map(l=>l.name)
  if (body<0) missing.push('Body')
  if (head<0) missing.push('Head')
  if (missing.length) return {missing}
  const offset = 28 + new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(12,true)
  const data = {json:doc,binary:bytes.subarray(offset)}
  for (const leg of legs) {
    leg.origin = world(leg.hip)
    leg.height = leg.origin.y
    leg.single = singleSegment(data,leg.hip,leg.height)
  }
  const followHead = ['EarLeft','EarRight','Trunk'].map(n=>find(n)).filter(i=>i>=0)
  const followBody = [find('Crest')].filter(i=>i>=0)
  const joints = [body,head,tail,neck,...followBody,...followHead,...legs.map(l=>l.hip)].filter(i=>i>=0)
  const base = world(body)
  if (base.y<.001) base.y = legs[0].height
  return createSolver({json:{nodes},root,base,body,head,tail,neck,legs,joints,followBody,followHead},{species})
}

export function mammalClips(solver) {
  return actions.map(name=>{
    const {duration,distance,angle} = solver.clip(name)
    return {name,duration,distance,angle,loop:true,events:solver.events(name),sample(u) {
      const {nodes} = solver.sample(name,u*duration)
      const pose = {}
      for (const i of solver.joints) {
        const rest = solver.json.nodes[i], {translation,rotation,scale} = nodes[i]
        const change = translation.map((v,j)=>v-rest.translation[j])
        pose[rest.name] = {translation:change,rotation,scale}
      }
      return pose
    }}
  })
}
