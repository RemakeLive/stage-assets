// SPDX-License-Identifier: MIT
import * as T from 'three'
import { location, framing } from './location.mjs'
import { patterns } from '../../shared/water-patterns.mjs'
import { sky } from './sky.mjs'
import { geology } from './geology.mjs'
import { flora } from './flora.mjs'
import { sand, background, ocean } from './surface.mjs'
export { locations, shots } from './location.mjs'

export type { Environment } from './location.mjs'
type Renderer = Partial<Pick<T.WebGLRenderer,
  'toneMapping' | 'toneMappingExposure' | 'getDrawingBufferSize' | 'setRenderTarget' | 'render' | 'clippingPlanes'
>> & {
  shadowMap: Partial<T.WebGLRenderer['shadowMap']>
  extensions: Pick<T.WebGLRenderer['extensions'], 'has'>
}
export function createBeach(renderer: Renderer, id = 'cove', quality = 'hero') {
  const env = location(id, quality)
  const { light, sun, haze } = env
  const landscape = new T.Scene(),
    composite = new T.Scene()
  landscape.fog = new T.FogExp2(haze, env.fog)
  const daylight = new T.DirectionalLight(env.sunlight, env.power)
  daylight.position.copy(sun).multiplyScalar(104)
  daylight.castShadow = true
  const shadowSize = light ? 1024 : 2048
  daylight.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(daylight.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 205 })
  daylight.shadow.normalBias = 0.018
  daylight.shadow.bias = -0.000091
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = env.exposure
  const grain = patterns(light)
  landscape.add(
    daylight,
    new T.HemisphereLight(env.sky, 0xd6beb2, 1.45),
    sky(env),
    sand(env, grain),
    geology(env),
    flora(env)
  )
  const camera = new T.PerspectiveCamera(60, 1, 0.12, 1800),
    mirror = camera.clone()
  const type = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
  const frame = new T.WebGLRenderTarget(1, 1, { type, depthTexture: new T.DepthTexture(1, 1) })
  const reflection = new T.WebGLRenderTarget(1, 1, { type })
  const values = {
    baseMap: frame.texture,
    depths: frame.depthTexture,
    reflectionMap: reflection.texture,
    pattern: grain,
    sun,
    skyline: haze,
    sunlight: new T.Color(env.sunlight),
    seconds: 0,
    energy: env.swell,
    unproject: new T.Matrix4(),
    dimensions: new T.Vector2(),
    deepColour: new T.Color(env.deep),
    lagoon: new T.Color(env.shallow),
    extinction: new T.Vector3(...env.absorption),
    fogPower: env.fog,
  }
  const uniforms: Record<string, T.IUniform<unknown>> = Object.fromEntries(
    Object.entries(values).map(([k, value]) => [k, { value }] as const)
  )
  composite.add(background(uniforms, light), ocean(env, uniforms))
  const clip = new T.Plane(new T.Vector3(0, 1, 0), 0)
  let cache = ''
  function draw(shot: string, seconds: number) {
    if (!Number.isFinite(seconds) || Math.abs(seconds) > 1e5) throw RangeError('Invalid time')
    if (!renderer.getDrawingBufferSize || !renderer.setRenderTarget || !renderer.render)
      throw TypeError('Drawing requires a renderer')
    uniforms.seconds.value = seconds
    const [pos, aim, fov] = framing(env, shot, seconds)
    const { x: w, y: h } = renderer.getDrawingBufferSize(values.dimensions)
    const key = [shot, w, h, ...pos, ...aim].join()
    if (key !== cache) {
      frame.setSize(w, h)
      const scale = light ? 0.25 : 0.5
      reflection.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)))
      camera.aspect = w / h
      camera.fov = fov
      camera.updateProjectionMatrix()
      camera.position.set(...pos)
      camera.lookAt(...aim)
      camera.updateMatrixWorld()
      values.unproject.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
      mirror.copy(camera)
      mirror.position.y *= -1
      mirror.lookAt(aim[0], -aim[1], aim[2])
      renderer.setRenderTarget(frame)
      renderer.render(landscape, camera)
      renderer.setRenderTarget(reflection)
      renderer.clippingPlanes = [clip]
      renderer.render(landscape, mirror)
      renderer.clippingPlanes = []
      renderer.setRenderTarget(null)
      cache = key
    }
    renderer.render(composite, camera)
  }
  const stats = { triangles: 0, meshes: 0, shadowSize }
  for (const scene of [landscape, composite])
    scene.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      stats.triangles += (m.geometry.index ?? m.geometry.attributes.position).count / 3
      stats.meshes++
    })
  function dispose() {
    for (const scene of [landscape, composite])
      scene.traverse((m) => {
        if (!(m instanceof T.Mesh)) return
        m.geometry.dispose()
        m.material.map?.dispose()
        m.material.dispose()
      })
    daylight.shadow.dispose()
    grain.dispose()
    frame.dispose()
    reflection.dispose()
  }
  return { draw, dispose, stats }
}
