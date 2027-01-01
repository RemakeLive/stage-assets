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
  projectGroups,
  selection,
  studios,
} from '../src/library.js'
import type { Catalog } from '../src/catalog.js'

const read = (name: string) => JSON.parse(readFileSync('dist/' + name + '.json', 'utf8'))
const catalog: Catalog = read('assets/catalog')
const index = projects(read('api/v2/projects'), read('api/v2/tours'))

test('the gallery accounts for every public ID once, including archived examples', () => {
  const ids = [...selection, ...archive.flatMap((section) => section.ids)]
  assert.equal(new Set(ids).size, ids.length)
  for (const id of ids) assert(index.has(id), 'Missing editorial override ' + id)
  const visible = [...projectGroups(index, false), ...projectGroups(index, true)].flatMap((group) =>
    group.rows.map((row) => row.id),
  )
  assert.deepEqual(visible.sort(), [...index.keys()].sort())
  for (const item of index.values()) assert(existsSync('dist/api/' + item.image), item.id)
  for (const card of featured) {
    assert(selection.includes(card.id))
    assert(catalog.projects?.some((p) => p.id === card.id && existsSync('dist/assets/' + p.file)))
    assert(existsSync('dist/assets/' + card.image + '.webp'))
  }
})
test('unknown projects remain searchable, including shared v1/v2 rows and sequences', () => {
  const shared = {
    id: 'new-garden',
    editor: 'stage-3d' as const,
    title: { en: 'New garden' },
    duration: 1000,
    thumbnail: 'garden.webp',
  }
  const fresh = projects(
    { projects: [shared, { ...shared, id: 'new-layout', editor: 'stage-2d' }] },
    {
      projects: [{ ...shared }, { ...shared, id: 'new-tour' }],
      sequences: [{ ...shared, id: 'new-cut', format: 'sequence-v1' }],
    },
  )
  const groups = projectGroups(fresh, false)
  assert.deepEqual(
    groups.map((g) => g.label),
    ['More projects'],
  )
  assert.deepEqual(
    groups[0].rows.map((row) => row.id),
    ['new-garden', 'new-layout', 'new-tour', 'new-cut'],
  )
  assert.deepEqual(
    groups[0].rows.map((row) => row.image),
    ['v1/garden.webp', 'v2/garden.webp', 'v2/garden.webp', 'v2/garden.webp'],
  )
  assert.deepEqual(
    projectGroups(fresh, false, ' NEW-TOUR ')[0].rows.map((row) => row.id),
    ['new-tour'],
  )
  assert.equal(projectGroups(fresh, false, 'Garden')[0].rows.length, 4)
  assert.deepEqual(projectGroups(fresh, true), [])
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
