// SPDX-License-Identifier: MIT
// Bake one equirectangular image of the published Coast sky for the GLB.
// This is an explicit authoring step. CI consumes the checked-in JPEG so
// driver-specific floating point and codec differences cannot change v1.
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'

const server = await createServer({
  configFile: false,
  publicDir: false,
  server: { host: '127.0.0.1', port: 0, hmr: false },
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await page.route('**/sky.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }),
  )
  await page.goto(server.resolvedUrls!.local[0] + 'sky.html')
  const jpeg = await page.evaluate(async () => {
    const path = (s: string) => s
    const { sky }: typeof import('../../../sdk/coast/cinema/sky.mjs') = await import(
      path('/sdk/coast/cinema/sky.mjs')
    )
    const { morning }: typeof import('./setting.mjs') = await import(
      path('/scripts/costa/harbor/setting.mjs')
    )
    const T: typeof import('three') = await import(path('/node_modules/three/build/three.module.js'))
    const canvas = document.querySelector('canvas')!
    const renderer = new T.WebGLRenderer({ canvas })
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.setSize(2048, 1024)
    const env = morning(false)
    env.haze.set('#ffdec3')
    // Match the azimuth of Stage's fixed light.
    env.sun.set(-7, 3.2, 11).normalize()
    const dome: import('three').Mesh<import('three').BufferGeometry, import('three').ShaderMaterial> =
      sky(env)
    dome.geometry.dispose()
    dome.geometry = new T.PlaneGeometry(2, 2, 512, 256)
    dome.material.side = T.DoubleSide
    dome.material.vertexShader = `
      varying vec3 ray;
      void main(){
        vec2 p = position.xy * vec2(3.14159265, 1.57079633);
        ray = vec3(cos(p.x)*cos(p.y), sin(p.y), sin(p.x)*cos(p.y));
        gl_Position = vec4(position.xy, 0., 1.);
      }`
    renderer.render(new T.Scene().add(dome), new T.Camera())
    return canvas.toDataURL('image/jpeg', 0.94).split(',')[1]
  })
  await writeFile(new URL('morning.jpg', import.meta.url), Buffer.from(jpeg, 'base64'))
} finally {
  await browser.close()
  await server.close()
}
