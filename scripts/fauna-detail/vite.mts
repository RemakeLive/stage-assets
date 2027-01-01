import type { Row } from './types.mjs'
// Leave the source catalog and its historical collection snapshots intact.
// Development serves the same joined index, compiling a GLB on its first GET.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFile } from 'node:fs/promises'

import { canonicalNode } from '../encoder.mjs'
const generate = (...args: string[]) =>
  promisify(execFile)(canonicalNode(), ['scripts/fauna-detail/generate.mjs', ...args])
export const detailAssets: import('vite').Plugin = {
  name: 'fauna-detail',
  async writeBundle() {
    await generate()
  },
  async configureServer(server) {
    const rows: Row[] = JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8'))
    const files = new Set(rows.flatMap((row) => [row.model, row.compact.model]))
    const cache = new Map()
    server.middlewares.use('/assets/', async (req, res, next) => {
      const name = (req.url ?? '').split('?')[0].slice(1)
      try {
        if (name === 'catalog.json') {
          const catalog = JSON.parse(await readFile('public/assets/catalog.json', 'utf8'))
          catalog.assets.push(...rows)
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(catalog, null, 2) + '\n')
        } else if (files.has(name)) {
          if (!cache.has(name))
            cache.set(
              name,
              generate('--only', name).catch((e) => {
                cache.delete(name)
                throw e
              }),
            )
          await cache.get(name)
          res.setHeader('Content-Type', 'model/gltf-binary')
          res.end(await readFile('dist/assets/' + name))
        } else next()
      } catch (error) {
        next(error)
      }
    })
  },
}
