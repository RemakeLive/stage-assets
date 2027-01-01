// Local authoring aid only. The generated HTML does not enter the site build.
import { build } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { events, fps, sampleRate, totalFrames } from '../score.mjs'
import { cueSheet, layerMarkers } from '../cue-sheet.mjs'
import { makeFlight } from '../project.mjs'
import { foley } from '../foley.mjs'
if (!process.env.STAGE) throw Error('Set STAGE to your Stage Engine checkout')
const source = resolve(process.env.STAGE)
const root = resolve(import.meta.dirname, '../../..')
const read = (path) => readFileSync(path, 'utf8')
const json = (value) => JSON.stringify(value).replaceAll('<', '\\u003c')
const [bundle] = await build({
  root,
  configFile: false,
  logLevel: 'warn',
  resolve: {
    dedupe: ['three'],
    alias: { 'rig-runtime': join(source, 'extensions/stage-characters/src/rig/scene.ts') },
  },
  build: {
    write: false,
    target: 'esnext',
    minify: true,
    lib: { entry: join(import.meta.dirname, 'runtime.mjs'), formats: ['es'] },
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const chunks = bundle.output.filter((o) => o.type === 'chunk')
if (chunks.length !== 1) throw Error('Expected a single self-contained runtime')
const project = JSON.parse(makeFlight())
const [layer] = project.scenes[0].layers
layer.props.background = project.background
layer.markers = layerMarkers()
const { paper, wings, resonance } = foley()
const fields = {
  DATA_ENGINE: Buffer.from(chunks[0].code).toString('base64'),
  DATA_MODEL: json(project),
  DATA_STEMS: json([paper, wings, resonance].map((data) => data.toString('base64'))),
  DATA_SCORE: json({ events, fps, sampleRate, totalFrames, csv: cueSheet() }),
  DESK_JS: read(join(import.meta.dirname, 'desk.mjs')),
}
const html = read(join(import.meta.dirname, 'desk.html')).replace(
  /DATA_ENGINE|DATA_MODEL|DATA_SCORE|DATA_STEMS|DESK_JS/g,
  (key) => fields[key],
)
const licenses = [
  join(root, 'LICENSE'),
  join(source, 'LICENSE'),
  join(root, 'node_modules/three/LICENSE'),
  join(import.meta.dirname, '../Vize-LICENSE'),
]
  .map(read)
  .join('\n')
const dir = join(root, 'test-results/paper-flight')
mkdirSync(dir, { recursive: true })
const path = join(dir, 'mix-desk.html')
writeFileSync(path, html + '\n<!--\n' + licenses.replaceAll('--', '—') + '\n-->\n')
console.log('Wrote ' + path)
