// SPDX-License-Identifier: MIT
// Review-only. Use identical FOV, pitch, azimuth and time, scaling the camera
// path to the 24 m tile and recentering on its own waterline.
import * as T from 'three'
import { createCoast } from '../../../sdk/coast/index.mjs'
import { location, framing } from '../../../sdk/coast/cinema/location.mjs'
export function baseline(id: string, shot: string) {
  const env = location(id, 'hero')
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(960, 540)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color('#dfebe1')
  const sun = new T.DirectionalLight(0xfff0da, 2.34)
  sun.position.set(-14, 24, 12)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -20, right: 20, bottom: -20, top: 20, far: 65 })
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = 0.033
  sun.shadow.bias = -0.00035
  const coast = createCoast(env.source.recipe, 3.6)
  scene.add(coast.model, sun, new T.HemisphereLight(0xf1ffff, 0xffdbd4, 1.83))
  const [eye, target, fov] = framing(env, shot, 3.6)
  const camera = new T.PerspectiveCamera(fov, 16 / 9, 0.01, 150)
  const scale = shot === 'aerial' ? 3.4 : 2.8
  let center = 0
  if (shot !== 'aerial') {
    const eyeX = eye[0] / scale
    let z = -10
    while (z < 10 && coast.field.bed(eyeX, z) > 0) z += 0.05
    center = z - env.shore(eye[0]) / scale
  }
  const view = (p: number[]) => new T.Vector3(...p).divideScalar(scale).add(new T.Vector3(0, 0, center))
  camera.position.copy(view(eye))
  camera.lookAt(view(target))
  renderer.render(scene, camera)
  const image = renderer.domElement.toDataURL().split(',')[1]
  coast.dispose()
  sun.shadow.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return image
}
