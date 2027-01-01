import type { Project } from './schema.mjs'
// Stage's v1 index carries only visual data. This local export also supports
// the optional Foley mix without changing the discovery protocol.
import { mkdirSync, writeFileSync } from 'node:fs'
import { cueSheet, layerMarkers } from './cue-sheet.mjs'
import { makeFlight } from './project.mjs'
const dir = new URL('../../test-results/paper-flight/', import.meta.url)
mkdirSync(dir, { recursive: true })
const save = (file: string, data: string | Buffer) => writeFileSync(new URL(file, dir), data)
const doc: Project = JSON.parse(makeFlight().toString())
doc.scenes[0].layers[0].props.background = doc.background
doc.scenes[0].layers[0].markers = layerMarkers()
save('cues.csv', cueSheet())
if (process.argv.includes('--foley')) {
  const { foley } = await import('./foley.mjs')
  const buses = foley()
  for (const [name, bytes] of Object.entries(buses)) save(name + '.wav', bytes)
  doc.scenes[0].audio = [
    { id: 'foley', src: 'data:audio/wav;base64,' + buses.mix.toString('base64'), volume: 1, loop: true },
  ]
}
save('paper-flight.stage.json', JSON.stringify(doc) + '\n')
console.log('Wrote ' + new URL('paper-flight.stage.json', dir).pathname)
