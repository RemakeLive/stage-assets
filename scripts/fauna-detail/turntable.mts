import type { Row } from './types.mjs'
// Five full, constant-speed camera orbits. No per-frame refitting.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { withStudio } from './preview.mjs'
const rows: Row[] = JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8'))
const fps = 20,
  seconds = 5,
  width = 960,
  height = 720
const output = 'test-results/detail/Fauna-Turntables.mp4'
await mkdir('test-results/detail', { recursive: true })
const encoder = spawn(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-framerate',
    String(fps),
    '-vcodec',
    'mjpeg',
    '-i',
    'pipe:0',
    '-an',
    '-c:v',
    'libx264',
    '-threads',
    '2',
    '-crf',
    '16',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    output,
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
const done = once(encoder, 'close')
try {
  await withStudio(async (open, frame) => {
    for (const row of rows) {
      console.log('Orbiting', row.name)
      await open('/dist/assets/' + row.model)
      const pitch = row.species === 'koi' ? 0.48 : 0.15
      for (let i = 0; i < fps * seconds; i++) {
        const angle = Math.PI / 4 + (2 * Math.PI * i) / (fps * seconds)
        const jpeg = await frame({
          width,
          height,
          format: 'jpeg',
          quality: 0.965,
          orbit: true,
          direction: [Math.sin(angle), pitch, Math.cos(angle)],
        })
        if (!encoder.stdin.write(jpeg)) await once(encoder.stdin, 'drain')
      }
    }
  })
} finally {
  encoder.stdin.end()
}
if ((await done)[0] !== 0) throw Error('Video encoding failed')
