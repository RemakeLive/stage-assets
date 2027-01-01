import { canonicalNode } from './encoder.mjs'
import { execFileSync } from 'node:child_process'
// Portable documents embed large base64 strings. Keep them in dist only.
// Both clean checkouts and Vite builds read the same tracked source catalog.
import { mkdir, copyFile, readFile, readdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { sha256, readCatalog, type CatalogAsset } from './catalog-contract.mjs'

const source = new URL('../public/assets/', import.meta.url)
export const output = new URL('../dist/assets/', import.meta.url)
export const assetURL = (name: string) =>
  new URL(name, /\.stage(?:-prefab)?\.json$/.test(name) ? output : source)

export async function stageModels(rows: Pick<CatalogAsset, 'model'>[]) {
  await mkdir(output, { recursive: true })
  for (const { model } of rows) await copyFile(new URL(model, source), new URL(model, output))
}

export async function downloads({ copied = false } = {}) {
  const node = canonicalNode()
  if (process.versions.bun || process.execPath !== node) {
    execFileSync(node, ['scripts/downloads.mjs', ...(copied ? ['--copied'] : [])], { stdio: 'inherit' })
    return
  }
  const { writeHanami } = await import('./hanami/downloads.mjs')
  const { writeCosta } = await import('./costa/downloads.mjs')
  const catalog = await readCatalog<CatalogAsset & import('../sdk/shared/types.mjs').ModelEntry>()
  const tracked = new Set(await readdir(source))
  for (const row of [...catalog.scenes, ...catalog.projects]) {
    const name = 'prefab' in row ? row.prefab : row.file
    assert.ok(!tracked.has(name), 'Remove derived document from public/assets: ' + name)
  }
  const rows = catalog.assets.filter((row) => row.style === 'Costa / Architecture')
  if (!copied)
    await stageModels([...rows, ...catalog.assets.filter((row) => row.id.startsWith('hanami-'))])
  const { scenes, projects } = await writeCosta(output, rows)
  projects.push(...(await writeHanami(output, catalog)))
  assert.deepEqual(scenes, catalog.scenes, 'Generated layouts diverge from the source catalog')
  assert.deepEqual(projects, catalog.projects, 'Generated tours diverge from the source catalog')
  for (const row of [...scenes, ...projects]) {
    const name = 'prefab' in row ? row.prefab : row.file
    const bytes = await readFile(new URL(name, output))
    assert.equal(bytes.length, row.bytes, name)
    assert.equal(sha256(bytes), row.sha256, name)
  }
  console.log('Verified', scenes.length + projects.length, 'portable Stage downloads in dist/assets')
}

// A direct pack, validation or test command also works in a fresh checkout.
// Explicit builds always regenerate, even when previous outputs exist.
export async function matchesDownload(path: URL, row: { bytes: number; sha256: string }) {
  try {
    const data = await readFile(path)
    return data.length === row.bytes && sha256(data) === row.sha256
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return false
    throw error
  }
}

export async function ensureDownloads() {
  const { scenes, projects } = await readCatalog()
  for (const row of [...scenes, ...projects]) {
    const url = new URL('prefab' in row ? row.prefab : row.file, output)
    if (!(await matchesDownload(url, row))) return downloads()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await downloads({ copied: process.argv.includes('--copied') })
