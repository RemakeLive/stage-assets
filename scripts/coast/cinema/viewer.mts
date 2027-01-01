// SPDX-License-Identifier: MIT
import { WebGLRenderer } from 'three'
import { locations, shots, createBeach } from '../../../sdk/coast/cinema/index.mjs'

import { control as $, element, input, menu } from '../dom.mjs'

declare global {
  interface Window {
    shorelines: {
      frame(id: string, shot: string, t: number): ReturnType<typeof createBeach>['stats']
    }
  }
}
const query = new URLSearchParams(location.search)
const canvas = element('canvas', HTMLCanvasElement)
const descriptions = ['Tropical granite', 'Volcanic black sand', 'Sandstone headland']
for (const row of locations) menu('location').add(new Option(row.title, row.id))
const beachId = query.get('beach')
if (beachId && locations.some((l) => l.id === beachId)) menu('location').value = beachId
const shotId = query.get('shot')
if (shotId && shots.includes(shotId)) menu('shot').value = shotId
menu('quality').value =
  query.get('quality') === 'hero'
    ? 'hero'
    : query.get('quality') === 'light' || innerWidth <= 760
      ? 'light'
      : 'hero'
if (location.protocol === 'file:') $('editor').hidden = true
const clean = (on: boolean) => document.body.classList.toggle('clean', on)
clean(query.has('clean'))
$('hide').onclick = () => clean(true)
$('restore').onclick = canvas.onclick = () => clean(false)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') clean(false)
})
function failure() {
  $('status').hidden = false
  $('status').textContent = 'This coast requires a WebGL 2 browser. Try the Light quality setting or reload.'
}
let renderer: WebGLRenderer,
  beach: ReturnType<typeof createBeach>,
  time = 3.6,
  epoch = 0,
  playing = false,
  dirty = true
function resize() {
  const light = menu('quality').value === 'light'
  const ratio = Math.min(
    devicePixelRatio,
    Math.sqrt((light ? 740000 : 3840000) / (innerWidth * innerHeight)),
    light ? 1 : 2
  )
  renderer.setSize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio), false)
  dirty = true
}
function load() {
  const id = menu('location').value
  const index = locations.findIndex((row) => row.id === id)
  const row = locations[index]
  beach?.dispose()
  resize()
  beach = createBeach(renderer, id, menu('quality').value)
  $('caption').textContent = '0' + (index + 1) + ' / 03   ·   ' + descriptions[index]
  element('#editor', HTMLAnchorElement).href = './coast.html?preset=' + row.parent
  element('h1', HTMLHeadingElement).textContent = row.title
  $('stats').textContent = beach.stats.triangles.toLocaleString('en-US') + ' triangles'
}
function draw(t: number) {
  time = t
  beach.draw(menu('shot').value, t)
  input('scrub').value = String(t)
  $('clock').textContent = t.toFixed(2) + 's'
  dirty = false
}
function play(on: boolean) {
  if (on && time === 60) time = 0
  playing = on
  epoch = performance.now() - time * 1000
  $('play').textContent = on ? 'Pause' : time === 60 ? 'Replay' : 'Play'
}
function tick(now: number) {
  if (playing) {
    draw(Math.min(60, Math.max(0, (now - epoch) / 1000)))
    if (time === 60) play(false)
  } else if (dirty) draw(time)
  requestAnimationFrame(tick)
}
menu('location').onchange = menu('quality').onchange = load
menu('shot').onchange = () => {
  dirty = true
}
$('play').onclick = () => play(!playing)
input('scrub').oninput = () => {
  time = Number(input('scrub').value)
  play(false)
  dirty = true
}
$('save').onclick = () => {
  play(false)
  draw(time)
  const name = [menu('location').value, menu('shot').value, time.toFixed(2)].join('-') + '.png'
  canvas.toBlob((blob) => {
    if (!blob) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  })
}
try {
  renderer = new WebGLRenderer({ canvas, antialias: true })
  canvas.addEventListener('webglcontextlost', failure)
  load()
  draw(time)
  $('status').hidden = true
  play(!query.has('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  addEventListener('resize', resize)
  // Frame-accurate capture from the same page as the interactive preview.
  window.shorelines = {
    frame(id, shot, t) {
      if (
        !locations.some((row) => row.id === id) ||
        !shots.includes(shot) ||
        !Number.isFinite(t) ||
        t < 0 ||
        t > 60
      )
        throw RangeError('Invalid frame')
      if (menu('location').value !== id) {
        menu('location').value = id
        load()
      }
      menu('shot').value = shot
      draw(t)
      play(false)
      return beach.stats
    },
  }
  requestAnimationFrame(tick)
} catch (error) {
  failure()
  throw error
}
