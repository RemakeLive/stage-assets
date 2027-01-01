// SPDX-License-Identifier: MIT
import { readFile } from 'node:fs/promises'
import { build } from 'vite'

const pages = [
  ['recipes/coast.html', 'scripts/coast', 'studio'],
  ['recipes/beaches.html', 'scripts/coast/cinema', 'viewer'],
]

async function portable(dir, entry) {
  const [page, license, three, result] = await Promise.all([
    readFile(dir + '/index.html', 'utf8'),
    readFile('LICENSE', 'utf8'),
    readFile('node_modules/three/LICENSE', 'utf8'),
    build({
      configFile: false,
      publicDir: false,
      logLevel: 'error',
      build: {
        write: false,
        target: 'es2022',
        lib: { entry: dir + '/' + entry + '.mjs', formats: ['iife'], name: 'CoastStudio' },
      },
    }),
  ])
  const chunks = [result].flat().flatMap((r) => r.output)
  if (chunks.length !== 1 || chunks[0].imports.length) throw Error('Expected one offline studio script')
  return page.replace(
    '<!-- studio -->',
    () =>
      '<textarea hidden id="licenses">' +
      license +
      '\n' +
      three +
      '</textarea>\n<script>' +
      chunks[0].code.replace(/<\/script/gi, '<\\/script') +
      '</script>'
  )
}

export const coast = {
  name: 'coast-studio',
  configureServer(server) {
    for (const [path, dir, entry] of pages)
      server.middlewares.use('/' + path, async (req, res, next) => {
        try {
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(await portable(dir, entry))
        } catch (e) {
          next(e)
        }
      })
  },
  async generateBundle() {
    for (const [path, dir, entry] of pages)
      this.emitFile({ type: 'asset', fileName: path, source: await portable(dir, entry) })
  },
}
