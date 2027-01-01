// SPDX-License-Identifier: MIT
import type { Asset, Catalog } from './generate.mjs'
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(process.argv[2] ?? 'test-results/night')
const lib = fileURLToPath(new URL('../', import.meta.resolve('three')))
const manifest: Catalog = JSON.parse(readFileSync(join(root, 'catalog.json'), 'utf8'))
const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage()
  await p.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== 'https://studio.invalid') return route.abort()
    if (url.pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/build/three.module.js","three/addons/":"/examples/jsm/"}}</script>',
      })
    if (/^\/(build|examples\/jsm)\/[\w/.-]+\.js$/.test(url.pathname))
      return route.fulfill({ contentType: 'text/javascript', path: join(lib, url.pathname) })
    if (/^\/nocturne-[a-z]+\.glb$/.test(url.pathname))
      return route.fulfill({ contentType: 'model/gltf-binary', path: join(root, url.pathname) })
    return route.abort()
  })
  await p.goto('https://studio.invalid/')
  const results = await p.evaluate(async (manifest) => {
    const T = await import('three'),
      { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    const ren = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    ren.setSize(720, 580)
    ren.outputColorSpace = T.SRGBColorSpace
    const out: Record<string, string> = {}
    const sheets: Record<string, { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D; rows: Asset[] }> = {}
    for (const type of ['pilot', 'aircraft', 'parachute']) {
      const rows = manifest.assets.filter((a) => a.type === type),
        c = document.createElement('canvas')
      c.width = 2160
      c.height = 228 + rows.length * 520
      const ctx = c.getContext('2d')
      if (!ctx) throw Error('2D canvas unavailable')
      ctx.fillStyle = '#0c182c'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.fillStyle = '#ffc98d'
      ctx.font = 'bold 30px sans-serif'
      ctx.fillText('N O C T U R N E     /     ' + type.toUpperCase(), 52, 59)
      ctx.fillStyle = '#8faecf'
      ctx.font = '26px sans-serif'
      ctx.fillText('CC0     •     +Y UP     /     +Z FORWARD', 1572, 59)
      ctx.fillStyle = '#eaf6ff'
      ctx.font = 'bold 24px sans-serif'
      ;['FRONT', 'PROFILE', 'THREE-QUARTER', 'MOTION'].forEach((n, i) => ctx.fillText(n, 58 + 520 * i, 140))
      sheets[type] = { c, ctx, rows }
    }
    for (const asset of manifest.assets) {
      const { scene: g, animations } = await new GLTFLoader().loadAsync('/' + asset.file)
      const scene = new T.Scene()
      scene.add(g)
      scene.background = new T.Color(0x142239)
      const light = (x: number, y: number, z: number, c: number, i: number) => {
        let l = new T.DirectionalLight(c, i)
        l.position.set(x, y, z)
        scene.add(l)
      }
      light(-2, 4, 3, 0xffebcd, 2.32)
      light(3, 2, -3, 0x78caff, 3.35)
      light(4, 0, 3, 0xff9972, 0.46)
      scene.add(new T.HemisphereLight(0xd3e5ff, 0x6c6598, 1.6))
      const mixer = new T.AnimationMixer(g)
      const views = [
        [0, 0.035, 1],
        [1, 0.035, 0],
        [0.77, 0.44, 1],
        [-0.6, 0.29, 1],
      ]
      for (const [i, v] of views.entries()) {
        if (i === 3) {
          const motion = animations.at(-1)
          if (!motion) throw Error('Missing motion for ' + asset.id)
          mixer.clipAction(motion).play()
          mixer.setTime(0.8)
        }
        g.updateMatrixWorld(true)
        const box = new T.Box3().setFromObject(g, true),
          c = box.getCenter(new T.Vector3())
        const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 200)
        cam.position.copy(c).addScaledVector(new T.Vector3(...v).normalize(), 30)
        cam.lookAt(c)
        cam.updateMatrixWorld()
        const bounds = new T.Box3()
        g.traverse((o) => {
          if (o instanceof T.Mesh) {
            const m = cam.matrixWorldInverse.clone().multiply(o.matrixWorld)
            for (let j = 0; j < o.geometry.attributes.position.count; j++)
              bounds.expandByPoint(o.getVertexPosition(j, new T.Vector3()).applyMatrix4(m))
          }
        })
        const dims = bounds.getSize(new T.Vector3()),
          center = bounds.getCenter(new T.Vector3()),
          a = 720 / 580
        const h = Math.max(dims.x / a, dims.y) * 0.556
        Object.assign(cam, {
          left: center.x - h * a,
          right: center.x + h * a,
          top: center.y + h,
          bottom: center.y - h,
        })
        cam.updateProjectionMatrix()
        ren.render(scene, cam)
        const { ctx, rows } = sheets[asset.type]
        const y = 174 + rows.indexOf(asset) * 520
        ctx.drawImage(ren.domElement, 48 + i * 520, y, 504, 406)
        if (!i) {
          ctx.fillStyle = '#f4f5ff'
          ctx.font = 'bold 29px sans-serif'
          ctx.fillText(asset.id, 57, y + 457)
          ctx.font = '27px sans-serif'
          ctx.fillStyle = '#94d7d0'
          ctx.fillText(asset.triangles + ' triangles', 578, y + 457)
          ctx.fillText(asset.clips.join('    /    '), 1096, y + 457)
        }
      }
    }
    for (const [type, { c }] of Object.entries(sheets))
      out[type] = c.toDataURL('image/jpeg', 0.94).split(',')[1]
    return out
  }, manifest)
  for (const [type, data] of Object.entries(results))
    writeFileSync(join(root, 'Nocturne-' + type + '.jpg'), Buffer.from(data, 'base64'))
} finally {
  await b.close()
}
