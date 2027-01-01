import { readFileSync } from 'node:fs'
import { wing } from './sheet.mjs'
import { wake } from './traces.mjs'
import { atelier } from './atelier.mjs'
import { negative } from './negative.mjs'
import { shots } from './motion.mjs'
import { durationMs } from './score.mjs'
import { shade, title } from './studio.mjs'
const file = (name) => readFileSync(new URL(name, import.meta.url))
const notice = file('Vize-LICENSE').toString()
const adapter = JSON.parse(file('../../sdk/shared/stage-adapter.json'))
export function makeFlight(print = file('art/poster.png')) {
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
  add('fold-left', '01 · Broad wing', wing(-1, print, notice))
  add('fold-right', '02 · Tapered wing', wing(1, print, notice))
  add('flow', '03 · Ink traces', wake(notice))
  add('iris', '04 · Negative and fan', negative(notice))
  add('wordmark', '05 · Vize', title(file('art/glyphs.png')))
  add('shade', '06 · Soft shadow', shade(file('art/soft.png')))
  add('atelier', '07 · Rolled paper backdrop', atelier())
  const background = '#f3f0e8'
  const props = {
    actors: [],
    objects,
    shots,
    lighting: { exposure: 1, fill: 1.12 },
    atmosphere: {
      floor: false,
      sky: background,
      horizon: background,
      fogColor: background,
      fogNear: 90,
      fogFar: 150,
      sunPower: 2.9,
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
