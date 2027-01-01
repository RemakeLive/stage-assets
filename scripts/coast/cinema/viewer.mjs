// SPDX-License-Identifier: MIT
import { WebGLRenderer } from 'three'
import { locations, shots, createBeach } from '../../../sdk/coast/cinema/index.mjs'

const $ = (id) => document.getElementById(id)
const query = new URLSearchParams(location.search)
const canvas = document.querySelector('canvas')
const descriptions = ['Tropical granite', 'Volcanic black sand', 'Sandstone headland']
for (const row of locations) $('location').add(new Option(row.title, row.id))
if (locations.some((l) => l.id === query.get('beach'))) $('location').value = query.get('beach')
if (shots.includes(query.get('shot'))) $('shot').value = query.get('shot')
$('quality').value =
  query.get('quality') === 'hero'
    ? 'hero'
    : query.get('quality') === 'light' || innerWidth <= 760
      ? 'light'
      : 'hero'
if (location.protocol === 'file:') $('editor').hidden = true
const clean = (on) => document.body.classList.toggle('clean', on)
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
let renderer,
  beach,
  time = 3.6,
  epoch = 0,
  playing = false,
  dirty = true
function resize() {
  const light = $('quality').value === 'light'
  const ratio = Math.min(
    devicePixelRatio,
    Math.sqrt((light ? 740000 : 3840000) / (innerWidth * innerHeight)),
    light ? 1 : 2
  )
  renderer.setSize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio), false)
  dirty = true
}
function load() {
  const id = $('location').value
  const index = locations.findIndex((row) => row.id === id)
  const row = locations[index]
  beach?.dispose()
  resize()
  beach = createBeach(renderer, id, $('quality').value)
  $('caption').textContent = '0' + (index + 1) + ' / 03   ·   ' + descriptions[index]
  $('editor').href = './coast.html?preset=' + row.parent
  document.querySelector('h1').textContent = row.title
  $('stats').textContent = beach.stats.triangles.toLocaleString('en-US') + ' triangles'
}
function draw(t) {
  time = t
  beach.draw($('shot').value, t)
  $('scrub').value = t
  $('clock').textContent = t.toFixed(2) + 's'
  dirty = false
}
function play(on) {
  if (on && time === 60) time = 0
  playing = on
  epoch = performance.now() - time * 1000
  $('play').textContent = on ? 'Pause' : time === 60 ? 'Replay' : 'Play'
}
function tick(now) {
  if (playing) {
    draw(Math.min(60, Math.max(0, (now - epoch) / 1000)))
    if (time === 60) play(false)
  } else if (dirty) draw(time)
  requestAnimationFrame(tick)
}
$('location').onchange = $('quality').onchange = load
$('shot').onchange = () => {
  dirty = true
}
$('play').onclick = () => play(!playing)
$('scrub').oninput = () => {
  time = Number($('scrub').value)
  play(false)
  dirty = true
}
$('save').onclick = () => {
  play(false)
  draw(time)
  const name = [$('location').value, $('shot').value, time.toFixed(2)].join('-') + '.png'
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
      if ($('location').value !== id) {
        $('location').value = id
        load()
      }
      $('shot').value = shot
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
