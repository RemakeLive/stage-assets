import { ensureDownloads } from '../downloads.mjs'
import { chromium } from '@playwright/test'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
// Optional, isolated muxer. See docs/lumbre. No server or encoder service.
import { pathToFileURL } from 'node:url'
import type { SceneDocument } from '../catalog-contract.mjs'
export interface IntroSlide {
  id: string
  frames: number
  crop?: { x: number; y: number; width: number; height: number }
}
interface Sample {
  data: string
  type: EncodedVideoChunkType
  time: number
  duration: number
  description: string | null
}
interface BufferTarget {
  buffer: ArrayBuffer
}
// The optional muxer is installed in test-results, outside the gallery dependencies.
interface MP4Writer {
  ArrayBufferTarget: new () => BufferTarget
  Muxer: new (options: {
    target: BufferTarget
    video: { codec: 'avc'; width: number; height: number; frameRate: number }
    fastStart: 'in-memory'
  }) => {
    addVideoChunkRaw(
      data: Uint8Array,
      type: EncodedVideoChunkType,
      timestamp: number,
      duration: number,
      metadata?: EncodedVideoChunkMetadata,
    ): void
    finalize(): void
  }
}
declare global {
  interface Window {
    writeSample: (sample: Sample) => Promise<void>
    park?: { draw: (seconds: number) => void }
  }
}
await ensureDownloads()
const sol = process.argv.includes('--sol')
const flat = process.argv.includes('--nido')
const alto = process.argv.includes('--alto')
const patio = process.argv.includes('--patio')
const kiri = process.argv.includes('--kiri')
const trazo = process.argv.includes('--trazo')
const alameda = process.argv.includes('--alameda')
const slides: IntroSlide[] = alameda
  ? JSON.parse(await readFile('test-results/alameda/intro.json', 'utf8'))
  : []
const offset = slides.reduce((sum, shot) => sum + shot.frames, 0)
const garden = process.argv.includes('--breeze')
const hanami = garden || process.argv.includes('--hanami')
const slug = garden
  ? 'breeze'
  : hanami
    ? 'hanami-camera'
    : alameda
      ? 'alameda-camera'
      : trazo
        ? 'trazo'
        : kiri
          ? 'kiri'
          : patio
            ? 'patio'
            : alto
              ? 'alto'
              : flat
                ? 'nido'
                : sol
                  ? 'sol'
                  : 'lumbre'
const output = garden
  ? 'dist-pack/Breeze.mp4'
  : hanami
    ? 'dist-pack/Hanami.mp4'
    : alameda
      ? 'dist-pack/Alameda.mp4'
      : trazo
        ? 'dist-pack/Trazo.mp4'
        : kiri
          ? 'dist-pack/Kiri.mp4'
          : patio
            ? 'dist-pack/Patio-Sur.mp4'
            : alto
              ? 'dist-pack/Alto.mp4'
              : flat
                ? 'dist-pack/Nido.mp4'
                : sol
                  ? 'dist-pack/Sol.mp4'
                  : 'dist-pack/Lumbre.mp4'
const { Muxer, ArrayBufferTarget }: MP4Writer = await import(
  pathToFileURL('test-results/mux/node_modules/mp4-muxer/build/mp4-muxer.mjs').href
)
const path = garden
  ? 'dist/assets/hanami-breeze.stage.json'
  : hanami
    ? 'dist/assets/hanami-camera.stage.json'
    : alameda
      ? 'test-results/alameda/alameda-camera.stage.json'
      : 'dist/assets/costa-' + slug + '.stage.json'
const project: SceneDocument = JSON.parse(await readFile(path, 'utf8'))
const duration = project.scenes[0].duration
const width = 1280,
  height = 720,
  frameRate = 24,
  count = (duration * frameRate) / 1000 + offset
const out = output
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
await mkdir('dist-pack', { recursive: true })
try {
  const page = await browser.newPage({ locale: 'es-ES', viewport: { width: 1920, height: 1130 } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const target = new ArrayBufferTarget()
  const mux = new Muxer({ target, video: { codec: 'avc', width, height, frameRate }, fastStart: 'in-memory' })
  let sent = 0
  await page.exposeFunction('writeSample', ({ data, type, time, duration, description }: Sample) => {
    const meta = description
      ? {
          decoderConfig: {
            codec: 'avc1.42001F',
            codedWidth: width,
            codedHeight: height,
            description: Buffer.from(description, 'base64'),
          },
        }
      : undefined
    mux.addVideoChunkRaw(Buffer.from(data, 'base64'), type, time, duration, meta)
    if (++sent % 24 === 0) console.log(sent, 'frames', new Date().toISOString())
  })
  if (garden) {
    const url = 'http://127.0.0.1:4191/recipes/breeze.html'
    await page.route(url, (r) => r.fulfill({ path: 'dist/recipes/breeze.html', contentType: 'text/html' }))
    await page.goto(url)
    await page.context().setOffline(true)
    await page.waitForFunction(() => !!window.park, null, { timeout: 60000 })
  } else {
    await page.goto(process.env.STAGE_URL ?? 'http://127.0.0.1:4187/?view=scene')
    const ready = () => page.locator('main[aria-busy="false"]').waitFor({ timeout: 60000 })
    await ready()
    await page.addStyleTag({
      content: '.scene-stage .viewport{width:1280px!important;height:720px!important}',
    })
    await page.context().setOffline(true)
    await page.getByLabel('Abrir documento').setInputFiles(path)
    await page
      .locator('input[type=range][max="' + duration + '"]')
      .first()
      .waitFor()
    await ready()
    await page.waitForFunction(() => document.querySelector<HTMLCanvasElement>('main canvas')?.width === 1280)
  }
  console.log('Rendering', count, new Date().toISOString())
  const intro = []
  for (const shot of slides)
    intro.push({
      ...shot,
      png: (await readFile('test-results/alameda/' + shot.id + '.png')).toString('base64'),
    })
  await page.evaluate(
    async ({ width, height, frameRate, count, offset, intro }) => {
      const canvas = document.querySelector<HTMLCanvasElement>('main canvas')
      if (!canvas || canvas.height !== height) throw Error('Unexpected resolution')
      const bar = document.querySelector<HTMLInputElement>('input[aria-label="Buscar en la escena"]')
      const wait = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      function b64(bytes: Uint8Array) {
        let s = ''
        for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192))
        return btoa(s)
      }
      const writes: Promise<void>[] = []
      let failure: Error | undefined
      const encoder = new VideoEncoder({
        error: (e) => {
          failure = e
        },
        output: (chunk, meta) => {
          const bytes = new Uint8Array(chunk.byteLength)
          chunk.copyTo(bytes)
          if (chunk.duration === null) {
            failure = new Error('Missing encoded frame duration')
            return
          }
          const description = meta?.decoderConfig?.description
          const desc =
            description && ArrayBuffer.isView(description)
              ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
              : description
                ? new Uint8Array(description)
                : null
          writes.push(
            window.writeSample({
              data: b64(bytes),
              type: chunk.type,
              time: chunk.timestamp,
              duration: chunk.duration,
              description: desc ? b64(desc) : null,
            }),
          )
        },
      })
      encoder.configure({
        codec: 'avc1.42001F',
        width,
        height,
        framerate: frameRate,
        bitrate: 4800000,
        latencyMode: 'realtime',
        avc: { format: 'avc' },
      })
      const stamp = (i: number) => Math.round((i * 1e6) / frameRate)
      async function encode(source: HTMLCanvasElement, i: number) {
        if (failure) throw failure
        const f = new VideoFrame(source, { timestamp: stamp(i), duration: stamp(i + 1) - stamp(i) })
        encoder.encode(f, { keyFrame: i % (2 * frameRate) === 0 || i === offset })
        f.close()
        if (encoder.encodeQueueSize > 6) await encoder.flush()
      }
      let index = 0
      for (const { frames, png, crop } of intro) {
        const img = new Image()
        img.src = 'data:image/png;base64,' + png
        await img.decode()
        const surface = document.createElement('canvas')
        surface.width = width
        surface.height = height
        const ctx = surface.getContext('2d')
        if (!ctx) throw Error('2D context unavailable')
        // Ease from the real Stage editor into the canvas, without redrawing UI.
        for (let k = 0; k < frames; k++) {
          const t = crop ? Math.max(0, (k - 13) / (frames - 13)) : 0
          const mix = (a: number, b: number) => a + (b - a) * t * t * (3 - 2 * t)
          if (crop)
            ctx.drawImage(
              img,
              mix(0, crop.x),
              mix(0, crop.y),
              mix(width, crop.width),
              mix(height, crop.height),
              0,
              0,
              width,
              height,
            )
          else if (!k) ctx.drawImage(img, 0, 0)
          await encode(surface, index++)
        }
      }
      for (let i = offset; i < count; i++) {
        if (window.park) {
          window.park.draw(Math.round(stamp(i - offset) / 1000) / 1000)
          await encode(canvas, i)
          continue
        }
        if (!bar) throw Error('Missing Stage timeline')
        bar.value = String(Math.round(stamp(i - offset) / 1000))
        bar.dispatchEvent(new Event('input', { bubbles: true }))
        await wait()
        await wait()
        await encode(canvas, i)
      }
      await encoder.flush()
      encoder.close()
      await Promise.all(writes)
    },
    { width, height, frameRate, count, offset, intro },
  )
  assert.equal(sent, count)
  mux.finalize()
  const bytes = Buffer.from(target.buffer)
  await writeFile(out, bytes)
  const meta = await page.evaluate(async (raw) => {
    const video = document.createElement('video')
    video.src = URL.createObjectURL(
      new Blob([Uint8Array.from(atob(raw), (x) => x.charCodeAt(0))], { type: 'video/mp4' }),
    )
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve
      video.onerror = () => reject(video.error?.message)
    })
    const c = document.createElement('canvas')
    c.width = 160
    c.height = 90
    const ctx = c.getContext('2d')
    if (!ctx) throw Error('2D context unavailable')
    const frame = []
    for (let t = 0.03; t < video.duration; t += 3.4) {
      video.currentTime = t
      await new Promise((r) => (video.onseeked = r))
      ctx.drawImage(video, 0, 0, 160, 90)
      frame.push(ctx.getImageData(0, 0, 160, 90).data.reduce((s, x) => s + x, 0))
    }
    return { width: video.videoWidth, height: video.videoHeight, duration: video.duration, frame }
  }, bytes.toString('base64'))
  assert.equal(meta.width, width)
  assert.equal(meta.height, height)
  assert.ok(Math.abs(meta.duration - count / frameRate) < 0.02)
  assert.equal(new Set(meta.frame).size, meta.frame.length)
  assert.deepEqual(errors, [])
  console.log(out, bytes.length, meta)
} finally {
  await browser.close()
}
