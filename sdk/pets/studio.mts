// SPDX-License-Identifier: MIT
import type { Recipe, RecipeInput, Profile, Geometry, Variant } from '../fauna/types.mjs'
import { createVariant, normalize, profiles, presets, getProfile } from '../fauna/index.mjs'
import { viewer } from './viewer.mjs'

function element<T extends HTMLElement>(id: string, ctor: { new (): T }) {
  const node = document.getElementById(id)
  if (!(node instanceof ctor)) throw Error('Missing control ' + id)
  return node
}
const el = (id: string) => element(id, HTMLElement)
const input = (id: string) => element(id, HTMLInputElement)
const selectBox = (id: string) => element(id, HTMLSelectElement)
const button = (id: string) => element(id, HTMLButtonElement)
const message = (error: unknown) => (error instanceof Error ? error.message : String(error))
const canvas = document.querySelector('canvas')
if (!canvas) throw Error('Missing model canvas')
const view = viewer(canvas)
const resize = () => view.resize(canvas.clientWidth, canvas.clientHeight, Math.min(2, devicePixelRatio))
new ResizeObserver(resize).observe(canvas)
resize()
const title = (s: string) =>
  s
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_]/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())
const status = el('status')
const downloads = ['save', 'json', 'png', 'mask'].map(button)
const query = new URLSearchParams(location.search)
const first = (species: string | null) => presets.find((p) => p.species === species)
const initial = first(query.get('species')) ?? presets[0]
const columns = 7,
  rows = Math.ceil((presets.length * 2) / columns)
el('tiles').style.setProperty('--sprite-size', columns * 100 + '% ' + rows * 100 + '%')
let current: Recipe,
  profile: Readonly<Profile>,
  output: Variant,
  geometry: Geometry,
  key: string,
  timer: ReturnType<typeof setTimeout>,
  busy = false,
  revision = 0

function requestRender() {
  revision++
  downloads.forEach((b) => (b.disabled = true))
  status.className = ''
  status.textContent = 'Preparing model…'
  clearTimeout(timer)
  timer = setTimeout(render, 55)
}
async function render() {
  if (busy) return
  busy = true
  const ticket = revision
  try {
    const { pattern, seed, palette, ...body } = current
    const next = JSON.stringify(body)
    if (key !== next) {
      geometry = createVariant(current)
      key = next
    }
    const data = geometry.render({ pattern, seed, palette })
    await view.show(data.glb)
    if (ticket !== revision) return
    output = data
    el('info').textContent =
      data.entry.triangles.toLocaleString() +
      ' triangles · ' +
      data.entry.size.map((n) => +n.toFixed(3)).join(' × ') +
      ' m'
    status.textContent =
      (data.glb.length / 1024).toFixed(1) + ' KiB GLB · Embedded PNG · ' + data.entry.draws + ' parts'
    downloads.forEach((b) => (b.disabled = false))
  } catch (e) {
    status.className = 'error'
    status.textContent = message(e)
  } finally {
    busy = false
    if (ticket !== revision) {
      clearTimeout(timer)
      timer = setTimeout(render, 10)
    }
  }
}

const fill = (select: HTMLSelectElement, choices: string[], label = title) =>
  select.replaceChildren(...choices.map((v) => new Option(label(v), v)))
const patternLabel = (id: string) => profile.patternLabels?.[id] ?? title(id)
const shapeFields = new Map<string, HTMLSelectElement>()
function controlsFor(next: Readonly<Profile>) {
  profile = next
  fill(selectBox('pattern'), Object.keys(profile.patterns), patternLabel)
  el('surface').textContent = title(profile.surface)
  el('group').textContent = profile.category
  el('morph').replaceChildren()
  shapeFields.clear()
  const choices = Object.entries(profile.options)
  const shapes = Object.keys(profile.shapes)
  if (shapes.length > 1) choices.unshift(['shape', shapes])
  for (const [name, values] of choices) {
    const field = document.createElement('label'),
      select = document.createElement('select')
    select.id = name
    field.append(title(name), select)
    el('morph').append(field)
    shapeFields.set(name, select)
    fill(select, values)
    select.onchange = () => {
      const recipe = { ...current, [name]: select.value }
      if (name === 'shape') for (const k of Object.keys(profile.options)) delete recipe[k]
      update(recipe)
    }
  }
  el('colors').replaceChildren()
  for (const [i, name] of profile.channels.entries()) {
    const field = document.createElement('label'),
      input = document.createElement('input')
    input.type = 'color'
    field.append(name, input)
    el('colors').append(field)
    input.oninput = () => {
      current.palette[i] = input.value
      requestRender()
    }
  }
}

function drawPresets() {
  const { species, style, pattern } = current
  const tiles = el('tiles')
  tiles.replaceChildren()
  for (const [i, p] of presets.entries())
    if (p.species === species) {
      const button = document.createElement('button')
      const img = document.createElement('span')
      img.className = 'mini'
      const index = i + (style === 'voxel' ? presets.length : 0)
      img.style.backgroundPosition =
        ((index % columns) * 100) / (columns - 1) +
        '% ' +
        (Math.floor(index / columns) * 100) / Math.max(rows - 1, 1) +
        '%'
      const swatches = document.createElement('span')
      swatches.className = 'swatches'
      for (const color of profile.patterns[p.pattern]) {
        const chip = document.createElement('span')
        chip.style.backgroundColor = color
        swatches.append(chip)
      }
      button.append(img, patternLabel(p.pattern), swatches)
      button.setAttribute('aria-pressed', String(pattern === p.pattern))
      button.onclick = () => update({ ...p, style, resolution: current.resolution })
      tiles.append(button)
    }
  tiles.classList.toggle('compact', tiles.childElementCount <= 3)
}
function update(recipe: RecipeInput) {
  const previous = current
  current = normalize(recipe)
  const { species, style, pattern } = current
  if (profile?.species !== species) controlsFor(getProfile(species))
  for (const [name, select] of shapeFields) select.value = String(current[name])
  for (const id of ['species', 'pattern', 'resolution']) selectBox(id).value = String(current[id])
  for (const id of ['seed', 'size']) input(id).value = String(current[id])
  el('scale').textContent = String(current.size) + '×'
  for (const b of el('style').querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.dataset.value === style))
  input('seed').disabled = button('shuffle').disabled = profile.fixedSeed.includes(pattern)
  el('colors')
    .querySelectorAll('input')
    .forEach((input, i) => {
      input.value = current.palette[i]
      input.disabled = profile.inactive[pattern]?.includes(i) ?? false
    })
  el('name').textContent = patternLabel(pattern) + ' · ' + title(species)
  if (previous?.species !== species || previous.style !== style || previous.pattern !== pattern) drawPresets()
  requestRender()
}
fill(
  selectBox('species'),
  profiles.map((p) => p.species),
)
selectBox('species').onchange = () =>
  update({ ...first(selectBox('species').value), style: current.style, resolution: current.resolution })
for (const b of el('style').querySelectorAll('button'))
  b.onclick = () => {
    const style = b.dataset.value
    if (style === 'lowpoly' || style === 'voxel') update({ ...current, style })
  }
input('size').oninput = () => {
  current.size = Number(Number(input('size').value).toFixed(3))
  input('size').value = String(current.size)
  el('scale').textContent = String(current.size) + '×'
  requestRender()
}
selectBox('pattern').onchange = () =>
  update({ ...current, pattern: selectBox('pattern').value, palette: undefined })
selectBox('resolution').onchange = () => {
  const resolution = Number(selectBox('resolution').value)
  if (resolution === 256 || resolution === 512 || resolution === 1024) update({ ...current, resolution })
}
input('seed').onchange = () => {
  const seed = input('seed')
  update({ ...current, seed: seed.value && seed.validity.valid ? +seed.value : current.seed })
}
el('shuffle').onclick = () => update({ ...current, seed: crypto.getRandomValues(new Uint32Array(1))[0] })
el('defaults').onclick = () => update({ ...current, palette: undefined })
el('reset').onclick = () => {
  view.reset()
  update({ ...first(current.species), style: current.style })
}
el('viewReset').onclick = view.reset
function save(data: BlobPart, suffix: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = output.entry.id + '.' + suffix
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
el('save').onclick = () => save(output.glb, 'glb', 'model/gltf-binary')
el('png').onclick = () => save(output.texture, 'png', 'image/png')
el('mask').onclick = () => save(geometry.regionMap(), 'mask.png', 'image/png')
el('json').onclick = () => save(JSON.stringify(output.recipe, null, 2) + '\n', 'json', 'application/json')
el('open').onclick = () => el('file').click()
input('file').onchange = async () => {
  const file = input('file').files?.[0]
  if (!file) return
  try {
    if (file.size > 16384) throw Error('Recipe is too large')
    const r: RecipeInput = JSON.parse(await file.text())
    if (!r?.species || !r?.pattern) throw Error('A recipe needs a species and pattern')
    update(r)
  } catch (e) {
    status.className = 'error'
    status.textContent = 'Unable to open recipe. ' + message(e)
  } finally {
    input('file').value = ''
  }
}
update({ ...initial, style: query.get('style') === 'voxel' ? 'voxel' : 'lowpoly' })
