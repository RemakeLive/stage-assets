import { createMotion, listMotions, motionVersion, type Motion } from 'stage-assets-motion'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const source = readFileSync('fox.glb')
const fox: Motion = createMotion(source, 'fox')
assert.equal(motionVersion, 1)
assert(listMotions().some((item) => item.species === 'fox'))
assert(fox.clips.some((clip) => clip.id === 'walk'))
assert.equal(Buffer.from(fox.exportGLB()).readUInt32LE(0), 0x46546c67)
console.log('Clean ESM consumer baked', fox.clips.length, 'clips')
