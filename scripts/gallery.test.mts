import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import {
  archive,
  collections,
  featured,
  picks,
  prioritize,
  projects,
  selection,
  studios,
} from '../src/library.js'
import type { Catalog } from '../src/catalog.js'

const read = (name: string) => JSON.parse(readFileSync('dist/' + name + '.json', 'utf8'))
const catalog: Catalog = read('assets/catalog')
const index = projects(read('api/v2/projects'), read('api/v2/tours'))

test('the gallery accounts for every public ID once, including archived examples', () => {
  const ids = [...selection, ...archive.flatMap((section) => section.ids)]
  assert.deepEqual(ids.sort(), [...index.keys()].sort())
  for (const item of index.values()) assert(existsSync('dist/api/' + item.image), item.id)
  for (const card of featured) {
    assert(selection.includes(card.id))
    assert(catalog.projects?.some((p) => p.id === card.id && existsSync('dist/assets/' + p.file)))
    assert(existsSync('dist/assets/' + card.image + '.webp'))
  }
})
test('all models, collections and studios remain available', () => {
  const sorted = prioritize(catalog.assets)
  assert.deepEqual(
    sorted.slice(0, picks.length).map((p) => p.id),
    picks,
  )
  assert.deepEqual(sorted.map((p) => p.id).sort(), catalog.assets.map((p) => p.id).sort())
  for (const [, path, , image] of studios) {
    assert(existsSync('dist/recipes/' + path + '.html'), path)
    assert(existsSync('dist/' + image), image)
  }
  for (const [, , , image] of collections) assert(existsSync('dist/assets/' + image + '.webp'), image)
})
test('the initial document does not preload a rendering engine', () => {
  const home = readFileSync('dist/index.html', 'utf8')
  assert.doesNotMatch(home, /modulepreload[^>]+(three|GLTFLoader|OrbitControls)/)
})
