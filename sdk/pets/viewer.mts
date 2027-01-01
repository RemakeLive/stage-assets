// SPDX-License-Identifier: MIT
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

// Render only the GLB returned by the SDK, including its embedded PNG.
export function viewer(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 30)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = 0.55
  controls.maxZoom = 2.4
  controls.maxPolarAngle = Math.PI * 0.495
  controls.minPolarAngle = 0.15
  const key = new T.DirectionalLight(0xfff5e3, 1.96)
  key.position.set(3, 7, 5)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 15 })
  key.shadow.normalBias = 0.006
  const rim = new T.DirectionalLight(0xf8f5ff, 1.44)
  rim.position.set(-2, 4, -5)
  const floor = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShadowMaterial({ opacity: 0.15 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(key, rim, floor, new T.HemisphereLight(0xfffeff, 0xeddbd0, 1.61))
  const loader = new GLTFLoader()
  let current: T.Object3D | undefined
  const redraw = () => renderer.render(scene, camera)
  function resize(w: number, h: number, ratio = 1) {
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    const x = Math.max(1, w / h),
      y = Math.max(1, h / w)
    Object.assign(camera, { left: -x * 1.32, right: x * 1.32, bottom: -y * 1.32, top: y * 1.32 })
    camera.updateProjectionMatrix()
    redraw()
  }
  function reset() {
    camera.zoom = 1
    camera.position.set(5.6, 2.1, 4.8)
    camera.updateProjectionMatrix()
    controls.update()
    redraw()
  }
  reset()
  controls.addEventListener('change', redraw)
  function dispose(model: T.Object3D) {
    const materials = new Set<T.Material>()
    model.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose()
        for (const material of [o.material].flat()) materials.add(material)
      }
    })
    for (const m of materials) {
      if (m instanceof T.MeshStandardMaterial) {
        const image: unknown = m.map?.image
        if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) image.close()
        m.map?.dispose()
      }
      m.dispose()
    }
  }
  async function show(glb: Uint8Array<ArrayBuffer>) {
    const { scene: model } = await loader.parseAsync(
      glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length),
      '',
    )
    const box = new T.Box3().setFromObject(model, true)
    const dims = box.getSize(new T.Vector3())
    const scale = 2 / Math.max(...dims.toArray())
    model.scale.setScalar(scale)
    model.position.y = -dims.y * scale * 0.5
    floor.position.y = model.position.y - 0.001
    model.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true
    })
    if (current) {
      scene.remove(current)
      dispose(current)
    }
    scene.add(model)
    current = model
    redraw()
  }
  return { show, resize, reset }
}
