// SPDX-License-Identifier: MIT
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

export async function bundle(file: string) {
  const entry = fileURLToPath(new URL(file, import.meta.url))
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    build: {
      write: false,
      target: 'es2022',
      lib: { entry, formats: ['iife'], name: 'PetStudio' },
    },
  })
  const chunks = [result]
    .flat()
    .flatMap((r) => ('output' in r ? r.output : []))
    .filter((o) => o.type === 'chunk')
  if (chunks.length !== 1 || chunks[0].imports.length) throw Error('Expected a single offline bundle')
  return chunks[0].code
}
export async function portablePets() {
  const local = (name: string, encoding: BufferEncoding = 'utf8') =>
    readFile(new URL(name, import.meta.url), encoding)
  const [template, sprite, license, code] = await Promise.all([
    local('studio.html'),
    local('presets.webp', 'base64'),
    local('../../node_modules/three/LICENSE'),
    bundle('studio.mjs'),
  ])
  return (
    template
      .replace('SPRITE', sprite)
      .replace('/*BUNDLE*/', () => code.replace(/<\/script/gi, '<\\/script')) +
    '\n<!-- Three.js\n' +
    license +
    '\nfflate (MIT)\n' +
    (await local('FFLATE-LICENSE.txt')) +
    '-->\n'
  )
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const html = await portablePets()
  await mkdir('dist/recipes', { recursive: true })
  await writeFile('dist/recipes/pet-studio.html', html)
  console.log('Pet Studio', Buffer.byteLength(html), 'bytes')
}
