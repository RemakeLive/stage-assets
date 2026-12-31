// SPDX-License-Identifier: MIT
import {validateBytes,version} from 'gltf-validator'
import assert from 'node:assert/strict'
import {generatePet,presets,sha256} from './index.mjs'

let count=0,maxBytes=0,maxTriangles=0
console.log('Khronos glTF Validator',version())
for(const p of presets) for(const style of ['lowpoly','voxel']) for(const resolution of [256,512,1024]) {
  const {glb,entry}=generatePet({...p,style,resolution})
  const {issues}=await validateBytes(glb,{uri:entry.model})
  assert.deepEqual(issues.messages,[],JSON.stringify({entry,issues}))
  assert.ok(glb.length<240000)
  count++
  maxBytes=Math.max(maxBytes,glb.length)
  maxTriangles=Math.max(maxTriangles,entry.triangles)
  console.log(entry.id,resolution,glb.length,entry.triangles,await sha256(glb))
}
console.log({count,maxBytes,maxTriangles,messages:0})
