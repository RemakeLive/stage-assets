import { canonicalNode } from './encoder.mjs'
import type { Plugin } from 'vite'
import { readCatalog } from './catalog-contract.mjs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFile } from 'node:fs/promises'

// Run Node generators separately from Vite's bundled config. Their module
// URLs and the host package's SDK imports must resolve from the source tree.
async function generate(...args: string[]) {
  const { stdout } = await promisify(execFile)(canonicalNode(), ['scripts/downloads.mjs', ...args])
  console.log(stdout.trim().split('\n').at(-1))
}

export const stageDownloads: Plugin = {
  name: 'stage-downloads',
  async writeBundle() {
    // Vite has already copied the canonical GLBs from public to dist.
    await generate('--copied')
  },
  async configureServer(server) {
    const { scenes, projects } = await readCatalog()
    const paths = new Set(
      [...scenes, ...projects].map((row) => '/assets/' + ('file' in row ? row.file : row.prefab)),
    )
    paths.add('/assets/costa-harbor.stage.json')
    let ready: Promise<void> | null = null
    server.middlewares.use(async (req, res, next) => {
      const path = (req.url ?? '').split('?')[0]
      if (!paths.has(path)) return next()
      try {
        await (ready ??= generate().catch((error) => {
          ready = null
          throw error
        }))
        const data = await readFile('dist' + path)
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Content-Length', data.length)
        res.end(data)
      } catch (error) {
        next(error)
      }
    })
  },
}
