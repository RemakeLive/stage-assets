import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { studio, fit, release } from '../../src/studio.js'
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(25, 1, 0.001, 100)
const rig = studio(r, scene, 2048)
let model: T.Group, center: T.Vector3, span: number, backlit: boolean, orbitRadius: number
import type {} from './types.mjs'
window.openAnimal = async (path) => {
  if (model) {
    scene.remove(model)
    release(model)
  }
  orbitRadius = 0
  backlit = false
  model = (await new GLTFLoader().loadAsync(path)).scene
  scene.add(model)
  ;({ center, span } = rig.light(model, { sunDirection: [3, 5, 4] }))
  scene.background = new T.Color('#c6d8d2')
}
window.frameAnimal = ({
  width = 800,
  height = 600,
  direction = [1, 0.23, 0.75],
  target,
  zoom = 1,
  distance,
  format = 'png',
  quality = 0.94,
  rim = false,
  orbit = false,
}) => {
  if (rim !== backlit) {
    rig.light(model, { sunDirection: rim ? [-2, 3, -4] : [3, 5, 4] })
    scene.background = new T.Color(rim ? '#405457' : '#c6d8d2')
    backlit = rim
  }
  if (r.domElement.width !== width || r.domElement.height !== height) r.setSize(width, height)
  camera.aspect = width / height
  if (orbit) {
    if (!orbitRadius)
      for (let i = 0; i < 48; i++) {
        const phi = (Math.PI * i) / 24
        fit(camera, model, center, span, [Math.sin(phi), direction[1], Math.cos(phi)], 1.11)
        orbitRadius = Math.max(orbitRadius, camera.position.distanceTo(center))
      }
    distance = orbitRadius
  } else fit(camera, model, center, span, direction, 1.13)
  const eye = target ? new T.Vector3(...target) : center
  const d = distance ?? camera.position.distanceTo(center) / zoom
  camera.position.copy(eye).addScaledVector(new T.Vector3(...direction).normalize(), d)
  camera.lookAt(eye)
  r.render(scene, camera)
  return r.domElement.toDataURL('image/' + format, quality).split(',')[1]
}
