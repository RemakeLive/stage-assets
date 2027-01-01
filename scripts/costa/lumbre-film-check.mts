import type { IntroSlide } from './lumbre-film.mjs'
import type { SceneDocument } from '../catalog-contract.mjs'
import { ensureDownloads } from '../downloads.mjs'
import { chromium } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
await ensureDownloads()
const sol = process.argv.includes('--sol')
const flat = process.argv.includes('--nido')
const alto = process.argv.includes('--alto')
const patio = process.argv.includes('--patio')
const kiri = process.argv.includes('--kiri')
const trazo = process.argv.includes('--trazo')
const alameda = process.argv.includes('--alameda')
const intro: IntroSlide[] = alameda
  ? JSON.parse(await readFile('test-results/alameda/intro.json', 'utf8'))
  : []
const offset = intro.reduce((sum, shot) => sum + shot.frames, 0)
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
// The local WebCodecs muxer writes a single, unfragmented AVC track.
// Check its actual sample timing as well as the browser's decoded duration.
function oneBox(parent: Buffer, type: string) {
  let found
  for (let at = 0; at < parent.length; ) {
    const size = parent.readUInt32BE(at)
    assert.ok(size >= 8 && at + size <= parent.length)
    if (parent.toString('ascii', at + 4, at + 8) === type) {
      assert.ok(!found, 'Duplicate ' + type)
      found = parent.subarray(at + 8, at + size)
    }
    at += size
  }
  assert.ok(found, 'Missing ' + type)
  return found
}
function checkTrack(bytes: Buffer, ms: number) {
  const media = oneBox(oneBox(oneBox(bytes, 'moov'), 'trak'), 'mdia')
  const table = oneBox(oneBox(media, 'minf'), 'stbl')
  const scale = oneBox(media, 'mdhd').readUInt32BE(12)
  const timing = oneBox(table, 'stts')
  const count = oneBox(table, 'stsz').readUInt32BE(8)
  assert.equal(oneBox(media, 'hdlr').toString('ascii', 8, 12), 'vide')
  assert.equal(oneBox(table, 'stsd').toString('ascii', 12, 16), 'avc1')
  assert.equal(count, (ms * 24) / 1000)
  let samples = 0,
    ticks = 0
  for (let i = 0; i < timing.readUInt32BE(4); i++) {
    const runs = timing.readUInt32BE(8 + i * 8)
    const delta = timing.readUInt32BE(12 + i * 8)
    assert.ok(Math.abs(delta - scale / 24) <= 1)
    samples += runs
    ticks += runs * delta
  }
  assert.equal(samples, count)
  assert.ok(Math.abs((ticks * 1000) / scale - ms) < 2)
  console.log(count, 'AVC frames', bytes.length, 'bytes', createHash('sha256').update(bytes).digest('hex'))
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] })
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
  await page.setContent('<body style="margin:0"><video style="width:640px;height:360px" muted></video>')
  const data = async (p: string) => (await readFile(p)).toString('base64')
  const {
    scenes: [
      {
        duration,
        layers: [
          {
            props: { shots },
          },
        ],
      },
    ],
  }: SceneDocument = JSON.parse(
    await readFile(
      garden
        ? 'dist/assets/hanami-breeze.stage.json'
        : hanami
          ? 'dist/assets/hanami-camera.stage.json'
          : alameda
            ? 'test-results/alameda/alameda-camera.stage.json'
            : 'dist/assets/costa-' + slug + '.stage.json',
      'utf8',
    ),
  )
  const bytes = await readFile(output)
  checkTrack(bytes, duration + (offset * 1000) / 24)
  const meta = await page.evaluate(async (b) => {
    const v = document.querySelector('video')
    if (!v) throw Error('Missing video element')
    v.src = URL.createObjectURL(
      new Blob([Uint8Array.from(atob(b), (x) => x.charCodeAt(0))], { type: 'video/mp4' }),
    )
    await new Promise((ok, fail) => {
      v.onloadeddata = ok
      v.onerror = () => fail(v.error?.message)
    })
    return [v.videoWidth, v.videoHeight, v.duration]
  }, bytes.toString('base64'))
  assert.deepEqual(meta.slice(0, 2), [1280, 720])
  assert.ok(Math.abs(meta[2] - duration / 1000 - offset / 24) < 0.02)
  const refs = []
  let frame = 0
  for (const shot of intro) {
    refs.push({ at: Math.ceil((frame * 1000) / 24), path: 'test-results/alameda/' + shot.id + '.png' })
    frame += shot.frames
  }
  for (const { at: t } of shots) {
    const stamp =
      hanami || alameda || trazo || kiri || patio
        ? 'frame-' + Math.round((Math.floor((t * 24) / 1000) * 1000) / 24)
        : t
    refs.push({ at: t + (offset * 1000) / 24, path: 'test-results/' + slug + '-' + stamp + '.png' })
  }
  for (const [i, { at: t, path }] of refs.entries()) {
    const error = await page.evaluate(
      async ({ t, img, i }) => {
        const v = document.querySelector('video')
        if (!v) throw Error('Missing video element')
        const c = document.createElement('canvas')
        c.width = 320
        c.height = 180
        const ctx = c.getContext('2d', { willReadFrequently: true })
        if (!ctx) throw Error('2D context unavailable')
        const sample = (source: CanvasImageSource) => {
          ctx.drawImage(source, 0, 0, 320, 180)
          return ctx.getImageData(0, 0, 320, 180).data
        }
        const ref = new Image()
        ref.src = 'data:image/png;base64,' + img
        await ref.decode()
        // A seeked event can precede presentation of the decoded frame.
        // Confirm the actual sample time before comparing pixels at a cut.
        const expected = Math.floor((t * 24) / 1000) / 24
        if (i !== 0) {
          const presented = new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(Error('No decoded sample at ' + expected)), 15000)
            const check: VideoFrameRequestCallback = (_, meta) => {
              if (Math.abs(meta.mediaTime - expected) < 0.002) {
                clearTimeout(timer)
                resolve()
              } else v.requestVideoFrameCallback(check)
            }
            v.requestVideoFrameCallback(check)
          })
          const seeked = new Promise((ok) => (v.onseeked = ok))
          v.currentTime = expected + 0.004
          await Promise.all([seeked, presented])
        }
        const a = sample(v),
          b = sample(ref)
        let s = 0
        for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i])
        return +(s / (320 * 180 * 3)).toFixed(3)
      },
      { t, img: await data(path), i },
    )
    console.log(t, error)
    assert.ok(error < 12)
  }
} finally {
  await browser.close()
}
