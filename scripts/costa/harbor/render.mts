// SPDX-License-Identifier: MIT
import * as T from 'three'
import { createSky, applyLighting, createProbe } from '../../../sdk/atmosphere/index.mjs'
import { sunrise } from './sunrise.mjs'
import { patterns } from '../../../sdk/shared/water-patterns.mjs'
import { ocean, sand, background } from '../../../sdk/coast/cinema/surface.mjs'
import { release } from '../../../src/studio.js'
import { framing, offsetZ } from './camera.mjs'
import { morning } from './setting.mjs'
import { city } from './city.mjs'

export async function createHarbor(renderer: T.WebGLRenderer, quality: string) {
  const env = morning(quality === 'light')
  const town = await city(env)
  town.show()
  const land = new T.Scene(),
    sea = new T.Scene()
  const grain = patterns(env.light)
  const sky = createSky(quality)
  const frame = sky.seek(sunrise)
  const sun = new T.DirectionalLight(),
    fill = new T.HemisphereLight()
  sun.target.position.set(0, 4, offsetZ)
  sun.castShadow = true
  const size = env.light ? 1024 : 2048
  sun.shadow.mapSize.set(size, size)
  Object.assign(sun.shadow.camera, { left: -40, right: 40, bottom: -25, top: 25, far: 155 })
  sun.shadow.camera.updateProjectionMatrix()
  Object.assign(sun.shadow, { radius: 2, normalBias: 0.014, bias: -0.00008 })
  Object.assign(renderer.shadowMap, {
    enabled: true,
    type: T.PCFShadowMap,
    autoUpdate: false,
    needsUpdate: true,
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  land.fog = new T.FogExp2(0xffffff, env.fog)
  applyLighting(frame, { key: sun, fill, fog: land.fog, renderer, distance: 80 })
  land.add(town.root, sky.mesh, sand(env, grain), sun, sun.target, fill)

  // Use the same sky for the car paint and glazing. The sea gets a separate
  // camera-relative mirror that also includes the city and surrounding hills.
  const probe = createProbe(renderer, sky, env.light ? 64 : 128)
  land.environment = probe.update()
  land.environmentIntensity = 0.72

  // Match the depth convention in sdk/coast/cinema/surface.mjs.
  const camera = new T.PerspectiveCamera(49, 1, 0.12, 1800)
  const mirror = camera.clone()
  const type = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
  const color = new T.WebGLRenderTarget(1, 1, {
    type,
    depthTexture: new T.DepthTexture(1, 1),
    samples: env.light ? 0 : 4,
  })
  const reflection = new T.WebGLRenderTarget(1, 1, { type })
  const clip = new T.Plane(new T.Vector3(0, 1, 0))
  const dimensions = new T.Vector2(),
    unproject = new T.Matrix4()
  const parameters = {
    baseMap: color.texture,
    depths: color.depthTexture,
    reflectionMap: reflection.texture,
    pattern: grain,
    dimensions,
    unproject,
    seconds: 0,
    energy: env.swell,
    sun: new T.Vector3(...frame.sun),
    sunlight: sun.color,
    skyline: land.fog.color,
    fogPower: env.fog,
    deepColour: new T.Color(env.deep),
    lagoon: new T.Color(env.shallow),
    extinction: new T.Vector3(...env.absorption),
  }
  const uniforms = Object.fromEntries(
    Object.entries(parameters).map(([name, value]) => [name, { value }]),
  )
  sea.add(background(uniforms, env.light), ocean(env, uniforms))
  let lastFrame: string | undefined, active: string | undefined
  function draw(view: string, ms: number) {
    const { from, to, fov, id = 'costa-paseo-medium' } = framing(view, ms)
    const { x: w, y: h } = renderer.getDrawingBufferSize(dimensions)
    const key = [id, ...from, ...to, fov, w, h].join('/')
    if (key !== lastFrame) {
      if (active !== id) {
        town.show(id)
        renderer.shadowMap.needsUpdate = true
        active = id
      }
      color.setSize(w, h)
      const ratio = env.light ? 4 : 2
      reflection.setSize(Math.max(1, Math.round(w / ratio)), Math.max(1, Math.round(h / ratio)))
      camera.aspect = w / h
      camera.fov = fov
      camera.position.fromArray(from)
      camera.lookAt(...to)
      camera.updateProjectionMatrix()
      const target = renderer.getRenderTarget(),
        planes = renderer.clippingPlanes
      try {
        renderer.setRenderTarget(color)
        renderer.render(land, camera)
        unproject.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
        mirror.copy(camera)
        mirror.position.y = -from[1]
        mirror.lookAt(to[0], -to[1], to[2])
        renderer.setRenderTarget(reflection)
        renderer.clippingPlanes = [clip]
        renderer.render(land, mirror)
      } finally {
        renderer.clippingPlanes = planes
        renderer.setRenderTarget(target)
      }
      lastFrame = key
    }
    uniforms.seconds.value = ms / 1000
    renderer.render(sea, camera)
  }
  function dispose() {
    town.dispose()
    sky.dispose()
    release(land)
    release(sea)
    for (const object of [probe, grain, color, reflection, sun.shadow]) object.dispose()
  }
  return { draw, dispose }
}
