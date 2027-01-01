import type { Part, Project } from '../schema.mjs'
// Build an offline browser of the original GLBs without publishing standalone binaries.
import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = new URL('../../../test-results/sets/', import.meta.url)
const data: Record<string, Part[]> = {}
for (const id of ['windows', 'folio', 'court']) {
  const doc: Project = JSON.parse(readFileSync(new URL(id + '/' + id + '.stage.json', root), 'utf8'))
  data[id] = doc.scenes[0].layers[0].props.objects
    .filter((o) => o.kind === 'model')
    .map(({ id, name, glb }) => ({ id, name, glb }))
}
const result = await build({
  configFile: false,
  build: {
    write: false,
    lib: {
      entry: fileURLToPath(new URL('catalog.mjs', import.meta.url)),
      formats: ['iife'],
      name: 'PaperParts',
    },
    target: 'es2022',
  },
})
if (!Array.isArray(result)) throw Error('Expected bundled output')
const bundle = result[0].output.find((x) => x.type === 'chunk')?.code
if (!bundle) throw Error('Missing gallery code')
const html = readFileSync(new URL('catalog.html', import.meta.url), 'utf8')
  .replace('__DATA__', () => JSON.stringify(data).replaceAll('<', '\\u003c'))
  .replace('__BUNDLE__', () => bundle.replace(/<\/script/gi, '<\\/script'))
const licenses = ['../Vize-LICENSE', '../../../LICENSE', '../../../node_modules/three/LICENSE']
  .map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'))
  .join('\n')
writeFileSync(new URL('Taller.html', root), html + '\n<!--\n' + licenses.replaceAll('--', '—') + '\n-->')
