import { readFileSync } from 'node:fs'
import { dart } from './dart.mjs'
import { floor } from './light.mjs'
import { shots } from './flight.mjs'
import { durationMs } from './score.mjs'
const file = (name) => readFileSync(new URL(name, import.meta.url))
const notice = file('Vize-LICENSE').toString()
const adapter = JSON.parse(file('../../sdk/shared/stage-adapter.json'))
export function makeFlight(print = file('art/public.png')) {
  const objects = []
  function add(id, name, glb, animated = true) {
    const item = {
      id,
      name,
      kind: 'model',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      glb: glb.toString('base64'),
    }
    if (animated) item.animation = { enabled: true, clip: 0, rate: 1, phaseMs: 0, loop: true }
    objects.push(item)
  }
  add('dart', '01 · Paper airplane', dart(print, file('art/reverse.png'), notice))
  add('studio', '02 · Mirror lake', floor())
  const background = '#d6d0c5'
  const props = {
    actors: [],
    objects,
    shots,
    atmosphereKeys: [
      { at: 6399 },
      { at: 6400, fogNear: 65, fogFar: 157, sunColor: '#fff5e8', sunPower: 1.38 },
      { at: 16632, fogNear: 65, fogFar: 157, sunColor: '#fff5e8', sunPower: 1.38 },
      { at: 16633 },
    ],
    lighting: { exposure: 1, fill: 1.02 },
    atmosphere: {
      floor: false,
      sky: background,
      horizon: background,
      fogColor: background,
      fogNear: 24,
      fogFar: 54,
      sunPower: 1.3,
      sunColor: '#fffbf4',
    },
  }
  const doc = {
    version: 1,
    name: 'Paper Flight · Vize',
    width: 1920,
    height: 1080,
    background,
    components: { Characters: { source: adapter.source } },
    credits: { characters: { url: adapter.url, license: adapter.license } },
    scenes: [
      {
        id: 'main',
        duration: durationMs,
        start: 'load',
        loop: true,
        layers: [{ id: 'characters', name: 'Paper Flight', component: 'Characters', props }],
      },
    ],
  }
  return Buffer.from(JSON.stringify(doc) + '\n')
}
