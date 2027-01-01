import { readFileSync } from 'node:fs'
import { wing } from './sheet.mjs'
import { wake } from './traces.mjs'
import { cyclorama, shade, title, reverse } from './studio.mjs'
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
  add('proof', '04 · Reverse and construction', reverse(notice))
  add('wordmark', '05 · Vize', title(file('art/title.png')))
  add('shade', '06 · Soft shadow', shade(file('art/penumbra.png')))
  add('table', '07 · Light table', cyclorama(file('art/ivory.png')), false)
  const shots = [
    [0, 0, 0, 23.5],
    [1300, 0, 0, 23.5],
    [2350, 1.32, 0.47, 23.3],
    [3900, 0, 0, 23.5],
    [5180, -0.95, 0.75, 23.7],
    [6200, 0, 0, 23.5],
    [10950, 0, 0, 23.5],
    [13200, 0, 0, 23.5],
    [15460, 1.9, -1, 23.4],
    [16660, -1.8, 1.1, 23.65],
    [17920, 0, 0, 23.5],
    [19250, 0, 0, 23.5],
    [20280, -1.33, -0.27, 23.9],
    [21100, 0, 0, 23.5],
    [22000, 0, 0, 23.5],
  ].map(([at, x, y, z]) => ({
    at,
    from: [x, y, z],
    to: [0, 0, 0],
    fov: (2 * Math.atan(5.4 / 23.5) * 180) / Math.PI,
  }))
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
        duration: 22000,
        start: 'load',
        loop: true,
        layers: [{ id: 'characters', name: 'Paper Flight', component: 'Characters', props }],
      },
    ],
  }
  return Buffer.from(JSON.stringify(doc) + '\n')
}
