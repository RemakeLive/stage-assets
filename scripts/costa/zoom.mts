// Infinite zoom: the same modular building nested inside itself.
//
// The composition is instanced once, then cloned at scales r, r^2, ... about
// the composition origin (footprint centre on the floor). The camera dollies
// toward that origin by exactly one factor of r per cycle, so the end of a
// cycle is the same frame as its start, one level deeper: the loop is
// seamless. Only levels near the current apparent size are drawn.
import { WebGLRenderer, PerspectiveCamera, Scene, Color, Fog, HemisphereLight, DirectionalLight, Mesh, CircleGeometry, MeshStandardMaterial, MathUtils, Vector3, ACESFilmicToneMapping, PCFSoftShadowMap } from 'three'
import { loadCompositionInstanced } from '../../src/modular.js'

declare global {
  interface Window {
    __zoom?: { seek: (phase: number) => void; ready: boolean }
  }
}

const get = <T extends HTMLElement = HTMLElement>(id: string) => {
  const el = document.getElementById(id)
  if (!el) throw Error('Missing ' + id)
  return el as T
}
const canvas = document.querySelector('canvas')!
const status = get('status')
const play = get<HTMLButtonElement>('play')
const time = get<HTMLInputElement>('time')
const clock = get('clock')
const select = get<HTMLSelectElement>('building')
const query = new URLSearchParams(location.search)
const assetsBase = new URL('../assets/', document.baseURI)

const PERIOD = 7000 // ms per zoom cycle (one nesting factor)
const LEVELS = 10
const ratio = MathUtils.clamp(Number(query.get('r')) || 0.34, 0.12, 0.7)
const clean = (on: boolean) => document.body.classList.toggle('clean', on)
clean(query.has('clean'))
get('hide').onclick = () => clean(true)
canvas.onclick = () => { if (document.body.classList.contains('clean')) clean(false) }
addEventListener('keydown', e => { if (e.key === 'Escape') clean(false) })

const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.06

const scene = new Scene()
const background = new Color(0xe9e6de)
scene.background = background
scene.fog = new Fog(0xe9e6de, 42, 150)
const camera = new PerspectiveCamera(36, 1, 0.05, 400)

const hemi = new HemisphereLight(0xfff6e8, 0x8a7f6a, 0.95)
scene.add(hemi)
const sun = new DirectionalLight(0xfff1dd, 2.4)
sun.position.set(14, 20, 9)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.left = -10; sun.shadow.camera.right = 10
sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -10
sun.shadow.camera.near = 2; sun.shadow.camera.far = 60
sun.shadow.bias = -0.0004
scene.add(sun)
const ground = new Mesh(
  new CircleGeometry(90, 48),
  new MeshStandardMaterial({ color: 0xe2ddd0, roughness: 1 }),
)
ground.rotation.x = -Math.PI / 2
ground.position.y = -0.012
ground.receiveShadow = true
scene.add(ground)

let levels: import('three').Group[] = []
let fit = 24
// Per-building nest pivot (freest floor point) and starting camera.
// ?pivot=x,y,z and ?az=/?el= override both.
const PIVOTS: Record<string, [number, number, number]> = {
  'costa-nido-shell': [-2.25, 0, -0.5],
}
const VIEWS: Record<string, { az: number; el: number }> = {
  'costa-nido-shell': { az: 138, el: 42 },
}
let azBase = -38
let elBase = 31
let pivot = new Vector3()
let azOff = 0, elOff = 0
let phase = MathUtils.clamp(Number(query.get('p')) || 0, 0, 0.999)
let playing = !query.has('p')
let built = false

function fitDistance(size: [number, number, number]): number {
  // Farthest bbox corner from the nest pivot, fitted for both axes.
  let radius = 0
  for (const cx of [-size[0] / 2, size[0] / 2]) for (const cy of [0, size[1]]) for (const cz of [-size[2] / 2, size[2] / 2])
    radius = Math.max(radius, Math.hypot(cx - pivot.x, cy - pivot.y, cz - pivot.z))
  const v = MathUtils.degToRad(camera.fov / 2)
  const h = Math.atan(Math.tan(v) * camera.aspect)
  return radius / Math.sin(Math.min(v, h)) * 0.94
}

async function build(id: string) {
  status.textContent = 'Assembling ' + id + '…'
  for (const level of levels) scene.remove(level)
  levels = []
  const catalog = await (await fetch(new URL('catalog.json', assetsBase))).json()
  const entry = catalog.assets.find((a: { id: string }) => a.id === id)
  if (!entry?.modular) throw Error('No modular composition for ' + id)
  const parsed = query.get('pivot')?.split(',').map(Number)
  pivot.set(...(parsed?.length === 3 && parsed.every(Number.isFinite) ? parsed as [number, number, number] : PIVOTS[id] ?? [0, 0, 0]))
  const view = VIEWS[id]
  azBase = Number(query.get('az')) || view?.az || -38
  elBase = MathUtils.clamp(Number(query.get('el')) || view?.el || 31, 4, 80)
  azOff = 0; elOff = 0
  fit = fitDistance(entry.size)
  // Hide roof assemblies by default (dollhouse cutaway) so the nested copy
  // stays visible from above; ?roof=show keeps the full building.
  const hideRoof = query.get('roof') !== 'show'
  const probe = await (await fetch(new URL(entry.modular, assetsBase))).json()
  const hideAssemblies = hideRoof && Array.isArray(probe.assemblies)
    ? probe.assemblies.filter((name: string) => /roof|cubierta/i.test(name))
    : []
  const base = await loadCompositionInstanced(new URL(entry.modular, assetsBase).href, undefined, { hideAssemblies })
  for (let i = 0; i < LEVELS; i++) {
    const level = i === 0 ? base : base.clone()
    const scale = ratio ** i
    level.scale.setScalar(scale)
    level.position.copy(pivot).multiplyScalar(1 - scale)
    level.name = `${id} · level ${i} (×${scale.toFixed(4)})`
    levels.push(level)
    scene.add(level)
  }
  sun.target.position.copy(pivot)
  sun.target.updateMatrixWorld()
  built = true
  status.textContent = ''
  document.querySelector('h1')!.textContent = entry.name + ' inside itself'
  window.__zoom = {
    seek: p => { phase = ((p % 1) + 1) % 1; playing = false; syncPlay(); frame(0) },
    ready: true,
  }
  frame(0)
}

function frame(now: number) {
  if (!built) return
  const p = phase
  const az = MathUtils.degToRad(azBase + azOff + 3.5 * Math.sin(2 * Math.PI * p))
  const el = MathUtils.degToRad(elBase + elOff + 1.2 * Math.sin(2 * Math.PI * p + 0.9))
  const distance = fit * ratio ** p
  camera.position.set(
    pivot.x + distance * Math.cos(el) * Math.sin(az),
    pivot.y + distance * Math.sin(el),
    pivot.z + distance * Math.cos(el) * Math.cos(az),
  )
  camera.lookAt(pivot)
  const lo = Math.floor(p) - 2, hi = Math.ceil(p) + 5
  levels.forEach((level, i) => { level.visible = i >= lo && i <= hi })
  time.value = String(Math.round(p * PERIOD))
  clock.textContent = `${(p * 100).toFixed(0)}% · ×${ratio}^${Math.floor(p + 1)}`
  renderer.render(scene, camera)
  void now
}

let last = performance.now()
function loop(now: number) {
  const dt = Math.min(100, now - last); last = now
  if (playing) phase = (phase + dt / PERIOD) % 1
  frame(now)
  requestAnimationFrame(loop)
}

function syncPlay() { play.textContent = playing ? 'Pause' : 'Play' }
play.onclick = () => { playing = !playing; syncPlay() }
time.oninput = () => { phase = Number(time.value) / PERIOD; playing = false; syncPlay(); frame(0) }
select.value = query.get('building') || 'costa-nido-shell'
select.onchange = () => { built = false; void build(select.value).catch(error => { status.textContent = String(error) }) }
get('save').onclick = () => {
  renderer.render(scene, camera)
  canvas.toBlob(blob => {
    if (!blob) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'infinite-zoom.png'
    link.click()
    URL.revokeObjectURL(link.href)
  })
}

let dragging = false, px = 0, py = 0
canvas.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId) })
canvas.addEventListener('pointermove', e => {
  if (!dragging) return
  azOff += (e.clientX - px) * 0.12
  elOff = MathUtils.clamp(elOff - (e.clientY - py) * 0.08, -elBase + 4, 85 - elBase)
  px = e.clientX; py = e.clientY
})
canvas.addEventListener('pointerup', () => { dragging = false })

function resize() {
  const width = canvas.clientWidth || innerWidth
  const height = canvas.clientHeight || innerHeight
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()
syncPlay()
requestAnimationFrame(loop)
build(select.value).catch(error => { status.textContent = 'Could not load the building: ' + String(error) })
