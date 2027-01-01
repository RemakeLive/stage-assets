// SPDX-License-Identifier: MIT
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { beaches, fluids, styles, shapes, catalog, createCoast, recipe } from '../../sdk/coast/index.mjs'

import type { CoastRecipe, Preset } from '../../sdk/coast/index.mjs'
import { control as $, element, input, menu } from './dom.mjs'
const canvas = element('canvas', HTMLCanvasElement)
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false
const scene = new T.Scene()
const camera = new T.OrthographicCamera(-20, 20, 20, -20, 0.1, 150)
const controls = new OrbitControls(camera, canvas)
controls.minZoom = 0.65
controls.maxZoom = 5
controls.maxPolarAngle = 1.49
const sun = new T.DirectionalLight(0xfff0da, 2.34)
sun.position.set(-14, 24, 12)
sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -20, right: 20, bottom: -20, top: 20, far: 65 })
sun.shadow.mapSize.set(1536, 1536)
sun.shadow.normalBias = 0.033
sun.shadow.bias = -0.00035
scene.add(sun, new T.HemisphereLight(0xf1ffff, 0xffdbd4, 1.83))
const floor = new T.Mesh(
  new T.PlaneGeometry(130, 130),
  new T.ShadowMaterial({ opacity: 0.13, color: 0x093833 })
)
floor.rotation.x = -Math.PI / 2
floor.position.y = -2.68
floor.receiveShadow = true
scene.add(floor)
let coast: ReturnType<typeof createCoast>,
  time = 2.5,
  epoch: number,
  playing = false,
  dirty = true
function resize() {
  const { clientWidth: w, clientHeight: h } = canvas
  if (w * h === 0) return
  renderer.setSize(w, h, false)
  const width = Math.max(35, ((coast?.field.recipe.fluid === 'waterfall' ? 35 : 30) * w) / h)
  Object.assign(camera, {
    left: -width / 2,
    right: width / 2,
    top: (width * h) / w / 2,
    bottom: (-width * h) / w / 2,
  })
  camera.updateProjectionMatrix()
  dirty = true
}
new ResizeObserver(resize).observe(canvas)
function home() {
  controls.target.set(0, 1, 0)
  camera.position.set(17, 28, 40)
  camera.zoom = 1
  controls.update()
  resize()
}
home()
controls.addEventListener('change', () => (dirty = true))
$('home').onclick = home

function play(value: boolean) {
  if (value && time >= 60) time = 0
  playing = value
  epoch = performance.now() - time * 1000
  $('play').textContent = value ? 'Pause' : time >= 60 ? 'Replay' : 'Play'
}
input('time').oninput = () => {
  time = Number(input('time').value)
  play(false)
  dirty = true
}
$('play').onclick = () => play(!playing)
function render(now: number) {
  if (playing || dirty) {
    if (playing) {
      time = Math.min(60, Math.max(0, (now - epoch) / 1000))
      if (time === 60) play(false)
    }
    input('time').value = String(time)
    $('clock').textContent = time.toFixed(2) + 's'
    coast.seek(time)
    renderer.render(scene, camera)
    dirty = false
  }
  requestAnimationFrame(render)
}
const picks = { fluid: Object.keys(fluids), beach: Object.keys(beaches), style: styles, shape: shapes }
for (const [key, values] of Object.entries(picks)) {
  for (const name of values) menu(key).add(new Option(name, name))
  menu(key).onchange = () => {
    const r = { ...coast.field.recipe, [key]: menu(key).value }
    if (key === 'fluid') delete r.properties
    if (key === 'shape') {
      delete r.shore
      delete r.outline
    }
    load(r)
  }
}
const sliders = {
  level: ['Sea level', -0.75, 0.75],
  amplitude: ['Wave amplitude', 0, 0.28],
  turbidity: ['Turbidity', 0, 1],
  viscosity: ['Viscosity', 0, 1],
}
for (const [id, [title, min, max]] of Object.entries(sliders)) {
  const label = document.createElement('label')
  label.className = 'slider'
  label.htmlFor = id
  label.innerHTML =
    '<span class="row">' +
    title +
    '<output for="' +
    id +
    '" id="' +
    id +
    'Value"></output></span><input id="' +
    id +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" step=".01">'
  $('sliders').append(label)
  input(id).oninput = () => readout(id)
  input(id).onchange = () => {
    const r = coast.field.recipe,
      value = Number(input(id).value)
    load(id === 'level' ? { ...r, level: value } : { ...r, properties: { ...r.properties, [id]: value } })
  }
}
function readout(id: string) {
  $(id + 'Value').textContent =
    Number(input(id).value).toFixed(2) + (['level', 'amplitude'].includes(id) ? ' m' : '')
}
input('seed').onchange = () => {
  if (!input('seed').checkValidity() || !input('seed').value) {
    input('seed').value = String(coast.field.recipe.seed)
    return
  }
  load({ ...coast.field.recipe, seed: Number(input('seed').value) })
}

let profile: number[], pen: [number, number] | null
const map = element('#profile', SVGSVGElement)
const polygon = element('#profile polygon', SVGPolygonElement)
function drawProfile() {
  const points = profile.map((z, i) => [(240 * i) / (profile.length - 1), 100 + 10 * z].join(','))
  polygon.setAttribute('points', '0,0 ' + points.join(' ') + ' 240,0')
}
function draw(e: PointerEvent) {
  const bounds = map.getBoundingClientRect()
  const x = Math.max(
    0,
    Math.min(profile.length - 1, Math.round(((e.clientX - bounds.left) * (profile.length - 1)) / bounds.width))
  )
  const z = Math.max(-9, Math.min(9, (20 * (e.clientY - bounds.top)) / bounds.height - 10))
  const [a, b] = pen ?? [x, z]
  for (let i = Math.min(a, x); i <= Math.max(a, x); i++)
    profile[i] = +(a === x ? z : b + ((z - b) * (i - a)) / (x - a)).toFixed(2)
  pen = [x, z]
  drawProfile()
}
map.onpointerdown = (e) => {
  map.setPointerCapture(e.pointerId)
  draw(e)
}
map.onpointermove = (e) => {
  if (map.hasPointerCapture(e.pointerId)) draw(e)
}
map.onlostpointercapture = () => {
  pen = null
  const r = { ...coast.field.recipe, shore: profile }
  delete r.outline
  load(r)
}
function load(config: CoastRecipe, row?: Preset) {
  const next = createCoast(config, time)
  coast?.dispose()
  coast = next
  resize()
  scene.add(coast.model)
  renderer.shadowMap.needsUpdate = true
  dirty = true
  const { recipe: r, liquid } = coast.field
  menu('preset').value = row?.id ?? ''
  $('type').textContent = [r.fluid, r.style, r.shore || r.outline ? 'profile' : r.shape].join(' / ')
  element('h2', HTMLHeadingElement).textContent = row?.title ?? 'Custom coast'
  input('seed').value = String(r.seed)
  profile = r.shore?.slice() ?? Array(25).fill(0)
  drawProfile()
  for (const key of ['fluid', 'beach', 'style', 'shape'] as const)
    menu(key).value = (r.shore || r.outline) && key === 'shape' ? '' : r[key]
  for (const id of ['level', 'amplitude', 'turbidity', 'viscosity'] as const) {
    input(id).value = String(id === 'level' ? r.level : liquid[id])
    readout(id)
  }
  $('message').textContent = ''
  const triangles = coast.model.children.reduce(
    (sum, m) => {
      if (!(m instanceof T.Mesh)) return sum
      const g: T.BufferGeometry = m.geometry
      return sum + (g.index ?? g.attributes.position).count / 3
    },
    0
  )
  $('stats').textContent = '24 × 20 m · ' + triangles.toLocaleString('en-US') + ' triangles'
}
for (const [id, title] of [
  ['preset', 'Custom coast'],
  ['shape', 'Profile'],
]) {
  const option = new Option(title, '')
  option.disabled = true
  menu(id).add(option, 0)
}
for (const row of catalog) menu('preset').add(new Option(row.title, row.id))
function select(id: string | null) {
  const row = catalog.find((x) => x.id === id) ?? catalog[0]
  load(row.recipe, row)
}
menu('preset').onchange = () => select(menu('preset').value)
function download(data: BlobPart, ext: string, type: string) {
  const a = document.createElement('a')
  a.download = 'coast-' + (menu('preset').value || 'custom') + '.' + ext
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
$('save').onclick = () => download(JSON.stringify(coast.field.recipe, null, 2), 'json', 'application/json')
$('open').onclick = () => input('file').click()
input('file').onchange = async () => {
  const file = input('file').files?.[0]
  if (!file) return
  try {
    if (file.size > 8192) throw Error('Recipe exceeds 8 KiB')
    load(recipe(JSON.parse(await file.text())))
  } catch {
    $('message').textContent = 'Invalid recipe. Open a Coast Studio JSON file up to 8 KiB.'
  }
  input('file').value = ''
}
element('#export', HTMLButtonElement).onclick = async () => {
  play(false)
  element('#export', HTMLButtonElement).disabled = true
  try {
    coast.seek(time)
    const glb = await new GLTFExporter().parseAsync(coast.model, { binary: true })
    if (!(glb instanceof ArrayBuffer)) throw Error('Expected a binary model')
    download(glb, 'glb', 'model/gltf-binary')
  } catch {
    $('message').textContent = 'Could not export this frame.'
  } finally {
    element('#export', HTMLButtonElement).disabled = false
  }
}
if (location.protocol === 'file:') $('offline').hidden = true
if (location.protocol === 'file:') $('cinema').hidden = true
const query = new URLSearchParams(location.search)
select(query.get('preset'))
play(!query.has('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches)
requestAnimationFrame(render)
