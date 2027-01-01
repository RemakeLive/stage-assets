import type { Part } from '../schema.mjs'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
function $<T extends HTMLElement>(selector: string, kind: {new (): T}) {
  const node = document.querySelector(selector)
  if (!(node instanceof kind)) throw Error('Missing ' + selector)
  return node
}
const data: Record<string, Part[]> = JSON.parse($('#data', HTMLScriptElement).textContent ?? '')
const canvas = $('canvas', HTMLCanvasElement),
  label = $('#count', HTMLSpanElement),
  list = $('#parts', HTMLSelectElement),
  link = $('#download', HTMLAnchorElement)
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(2, devicePixelRatio))
const world = new T.Scene()
world.background = new T.Color(0xe7e1d5)
const camera = new T.PerspectiveCamera(34, 1, 0.001, 300)
const orbit = new OrbitControls(camera, canvas)
const key = new T.DirectionalLight(0xffefcd, 2.12)
key.position.set(-3, 8, 5)
world.add(key, new T.HemisphereLight(0xfffaff, 0xe6e2dc, 1.48))
const draw = () => renderer.render(world, camera)
orbit.addEventListener('change', draw)
const loader = new GLTFLoader()
let mesh: T.Group | undefined,
  file: string | undefined,
  token = 0
function fit() {
  if (!mesh) return
  const box = new T.Box3().setFromObject(mesh, true),
    ctr = box.getCenter(new T.Vector3())
  const radius = box.getSize(new T.Vector3()).length() * 0.5
  const distance =
    (1.07 * radius) / Math.sin(Math.atan(Math.tan((17 * Math.PI) / 180) * Math.min(camera.aspect, 1)))
  camera.position.copy(ctr).addScaledVector(new T.Vector3(0.6, 0.48, 1).normalize(), distance)
  camera.far = distance * 18
  camera.near = distance * 0.0005
  camera.updateProjectionMatrix()
  orbit.target.copy(ctr)
  orbit.minDistance = radius * 0.08
  orbit.maxDistance = distance * 9
  orbit.update()
  draw()
}
function dispose(root: T.Group) {
  root.traverse((n) => {
    if (n instanceof T.Mesh) {
      n.geometry.dispose()
      const material: T.Material = n.material
      if ('map' in material && material.map instanceof T.Texture) material.map.dispose()
      material.dispose()
    }
  })
}
async function pick() {
  const group = list.dataset.scene
  if (!group) throw Error('No set selected')
  const ref = ++token,
    part = data[group][list.selectedIndex]
  label.textContent = 'Cargando…'
  const bytes = Uint8Array.from(atob(part.glb), (c) => c.charCodeAt(0))
  const gltf = await loader.parseAsync(bytes.buffer, '')
  if (ref !== token) {
    dispose(gltf.scene)
    return
  }
  if (file) URL.revokeObjectURL(file)
  if (mesh) {
    world.remove(mesh)
    dispose(mesh)
  }
  file = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }))
  link.download = part.id + '.glb'
  link.href = file
  mesh = gltf.scene
  world.add(mesh)
  fit()
  label.textContent =
    list.selectedIndex +
    1 +
    ' / ' +
    list.options.length +
    '   ·   ' +
    Math.ceil(bytes.length / 1024) +
    ' KB'
}
const defaults: Record<string, string> = { windows: 'red', folio: 'ring', court: 'loggia' }
function select(group: string) {
  for (const b of document.querySelectorAll<HTMLButtonElement>('nav button')) {
    b.classList.toggle('active', b.dataset.id === group)
    b.setAttribute('aria-pressed', String(b.classList.contains('active')))
  }
  list.dataset.scene = group
  list.replaceChildren(
    ...data[group].map(
      (o, i) => new Option(String(i + 1).padStart(2, '0') + '   ' + o.name + '  /  ' + o.id, o.id),
    ),
  )
  list.value = defaults[group]
  return pick()
}
new ResizeObserver(() => {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  fit()
}).observe(canvas)
for (const b of document.querySelectorAll<HTMLButtonElement>('nav button')) {
  const group = b.dataset.id
  if (!group) throw Error('Set button needs a key')
  b.onclick = () => select(group)
}
$('#reset', HTMLButtonElement).onclick = fit
list.onchange = pick
select('windows')
