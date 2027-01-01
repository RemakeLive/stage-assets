// SPDX-License-Identifier: MIT
import { WebGLRenderer } from 'three'
import { createHarbor } from './render.mjs'
import { duration, views } from './camera.mjs'

declare global {
  interface Window {
    costa: { frame: typeof frame }
  }
}
const get = <T extends HTMLElement = HTMLElement>(id: string) => {
  const el = document.getElementById(id)
  if (!el) throw Error('Missing ' + id)
  return el as T
}
const canvas = document.querySelector('canvas')!
const query = new URLSearchParams(location.search)
const status = get('status'),
  view = get<HTMLSelectElement>('view'),
  quality = get<HTMLSelectElement>('quality')
const time = get<HTMLInputElement>('time'),
  play = get('play')
quality.value =
  query.get('quality') === 'hero'
    ? 'hero'
    : query.get('quality') === 'light' || innerWidth <= 760 || matchMedia('(pointer:coarse)').matches
      ? 'light'
      : 'hero'
const initial = query.get('view')
if (initial && views.includes(initial)) view.value = initial
const clean = (on: boolean) => document.body.classList.toggle('clean', on)
clean(query.has('clean'))
get('hide').onclick = () => clean(true)
canvas.onclick = () => clean(false)
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') clean(false)
})

let renderer: WebGLRenderer,
  harbor: Awaited<ReturnType<typeof createHarbor>>,
  ms = 0,
  playing = false,
  epoch: number,
  pending = false
function draw(at: number) {
  harbor.draw(view.value, at)
  ms = at
  time.value = String(ms / 1000)
  get('clock').textContent = (ms / 1000).toFixed(2) + ' s'
}
function playback(on: boolean) {
  if (ms === duration && on) draw(0)
  playing = on
  epoch = performance.now() - ms
  play.textContent = on ? 'Pause' : ms === duration ? 'Replay' : 'Play'
}
function tick(now: number) {
  if (playing && !document.hidden) {
    draw(Math.min(duration, Math.max(0, now - epoch)))
    if (ms === duration) playback(false)
  }
  requestAnimationFrame(tick)
}
function resize() {
  const light = quality.value === 'light'
  const ratio = Math.min(
    devicePixelRatio,
    light ? 1 : 2,
    Math.sqrt((light ? 700000 : 2100000) / (innerWidth * innerHeight)),
  )
  renderer.setSize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio), false)
}
function fail(error: unknown) {
  playing = false
  status.hidden = false
  status.textContent = 'Could not load Costa. Check WebGL 2 and the connection, then reload.'
  console.error(error)
}
async function load() {
  pending = true
  const resume = playing
  playback(false)
  status.hidden = false
  document
    .querySelectorAll<HTMLInputElement | HTMLButtonElement | HTMLSelectElement>('button,select,input')
    .forEach((el) => {
      el.disabled = true
    })
  harbor?.dispose()
  resize()
  harbor = await createHarbor(renderer, quality.value)
  resize()
  draw(ms)
  pending = false
  status.hidden = true
  document
    .querySelectorAll<HTMLInputElement | HTMLButtonElement | HTMLSelectElement>('button,select,input')
    .forEach((el) => {
      el.disabled = false
    })
  playback(resume)
}
function frame(id: string, seconds: number) {
  if (
    pending ||
    !views.includes(id) ||
    !Number.isFinite(seconds) ||
    seconds < 0 ||
    seconds > duration / 1000
  )
    throw new RangeError('Invalid Costa frame')
  view.value = id
  draw(seconds * 1000)
  playback(false)
}

async function start() {
  renderer = new WebGLRenderer({ canvas })
  canvas.addEventListener('webglcontextlost', fail)
  await load()
  time.oninput = () => frame(view.value, Number(time.value))
  quality.onchange = () => load().catch(fail)
  view.onchange = () => draw(ms)
  play.onclick = () => playback(!playing)
  get('save').onclick = () => {
    playback(false)
    draw(ms)
    const name = 'costa-' + view.value + '-' + (ms / 1000).toFixed(2) + '.png'
    canvas.toBlob((blob) => {
      if (!blob) return
      const a = document.createElement('a')
      a.download = name
      a.href = URL.createObjectURL(blob)
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 15000)
    })
  }
  addEventListener('resize', () => {
    if (!pending) {
      resize()
      draw(ms)
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) playback(false)
  })
  playback(!query.has('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  window.costa = { frame }
  requestAnimationFrame(tick)
}
start().catch(fail)
