// The offline build injects the four data payloads into this compiled module.
import type { Cue } from '../score.mjs'
import type { Project } from '../schema.mjs'
declare const DATA_MODEL: Project
declare const DATA_STEMS: [string, string, string]
declare const DATA_SCORE: {
  events: Cue[]
  fps: number
  sampleRate: number
  totalFrames: number
  csv: string
}
function element<T extends HTMLElement>(id: string, kind: { new (): T }) {
  const node = document.getElementById(id)
  if (!(node instanceof kind)) throw Error('Missing mixer control ' + id)
  return node
}

const model = DATA_MODEL
const recipe = DATA_SCORE
const stems = DATA_STEMS
const engine = 'data:text/javascript;base64,DATA_ENGINE'
window.paperProject = model

try {
  await import(engine)
  initializeDesk()
} catch (error) {
  element('notice', HTMLElement).textContent = 'Could not load the viewer. Check WebGL 2 support.'
  console.error(error)
}

function initializeDesk() {
  const $ = (id: string) => element(id, HTMLElement)
  const slider = element('offset', HTMLInputElement)
  const waveform = element('wave', HTMLCanvasElement)
  const marker = element('event', HTMLSelectElement)
  const clock = element('clock', HTMLOutputElement)
  const delayLabel = element('delay', HTMLOutputElement)
  const { fps, sampleRate, events, totalFrames, csv } = recipe
  const samples = (totalFrames * sampleRate) / fps,
    span = samples / totalFrames
  const names = ['Paper', 'Air', 'Resonance']
  const ids = events.map((event) => event.name)
  const audio = new AudioContext({ sampleRate, latencyHint: 'interactive' })
  const bytes = (s: string) => Uint8Array.from(atob(s), (v) => v.charCodeAt(0))
  const header = bytes(stems[0].slice(0, 60)).slice(0, 44)
  const tracks = stems.map((src, i) => {
    const a = bytes(src),
      pcm = audio.createBuffer(2, samples, sampleRate)
    if (a.length !== 44 + samples * 6) throw Error('Invalid PCM length')
    const left = pcm.getChannelData(0),
      right = pcm.getChannelData(1)
    function sample(j: number) {
      return (((a[j] << 8) | (a[j + 1] << 16) | (a[j + 2] << 24)) >> 8) / 8388608
    }
    for (let s = 0; s < samples; s++) {
      left[s] = sample(44 + s * 6)
      right[s] = sample(47 + s * 6)
    }
    const power = Array.from({ length: totalFrames }, (_, n) => {
      let value = 0
      for (let j = n * span; j < (n + 1) * span; j++) value += left[j] ** 2 + right[j] ** 2
      return value
    })
    const row = document.createElement('div')
    row.className = 'mixer'
    row.innerHTML =
      '<button aria-pressed="false">' +
      names[i] +
      '</button><input type="range" aria-label="Volume of ' +
      names[i] +
      '" min="0" max="100" value="100"><output>100 %</output>'
    $('tracks').append(row)
    const button = row.querySelector('button')
    const input = row.querySelector('input')
    const output = row.querySelector('output')
    if (!button || !input || !output) throw Error('Incomplete mixer row')
    const fader = audio.createGain()
    fader.connect(audio.destination)
    const gain = () => (button.getAttribute('aria-pressed') === 'true' ? 0 : +input.value / 100)
    const update = () => {
      fader.gain.setTargetAtTime(gain(), audio.currentTime, 0.006)
      output.value = Math.round(gain() * 100) + ' %'
      plot()
    }
    button.onclick = () => {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') === 'false'))
      update()
    }
    input.oninput = update
    return {
      fader,
      pcm,
      gain,
      power,
      left,
      right,
      reset() {
        button.setAttribute('aria-pressed', 'false')
        input.value = '100'
        update()
      },
    }
  })

  $('cueCount').textContent = events.length + ' cues'
  events.forEach((event, i) => marker.add(new Option(String(i + 1).padStart(2, '0') + '   ' + ids[i], String(i))))
  const selected = () => events[marker.selectedIndex]
  const looped = () => $('loop').getAttribute('aria-pressed') === 'true'
  const delay = () => Number(slider.value)
  const mod = (v: number, n: number) => ((v % n) + n) % n
  let now = 0,
    voices: { source: AudioBufferSourceNode; gate: GainNode }[] = [],
    launch = 0,
    first = 0,
    raf = 0
  const bounds = () => (looped() ? [selected().start, selected().end] : [0, totalFrames])
  function stop() {
    cancelAnimationFrame(raf)
    for (const { source, gate } of voices) {
      const at = audio.currentTime
      gate.gain.cancelScheduledValues(at)
      gate.gain.setValueAtTime(gate.gain.value, at)
      gate.gain.linearRampToValueAtTime(0, at + 0.007)
      source.stop(at + 0.008)
    }
    voices = []
    $('play').textContent = 'Play'
  }
  function start() {
    stop()
    const [a, b] = bounds()
    if (now < a || now >= b) now = a
    launch = audio.currentTime + 0.028
    first = now
    for (const { pcm, fader } of tracks) {
      const source = audio.createBufferSource()
      // Assemble the exact audition window even when the shifted sound wraps
      // around the end of the master. A 5 ms preview fade protects the join.
      let pos = mod(now - delay(), totalFrames)
      let buffer = pcm
      if (looped()) {
        pos = now - a
        const n = (b - a) * span
        buffer = audio.createBuffer(2, n, sampleRate)
        for (let channel = 0; channel < 2; channel++) {
          const out = buffer.getChannelData(channel),
            input = pcm.getChannelData(channel)
          for (let j = 0; j < n; j++) {
            const u = Math.min(j, n - 1 - j, sampleRate * 0.005) / (sampleRate * 0.005)
            out[j] = input[mod(j + (a - delay()) * span, samples)] * u * u * (3 - 2 * u)
          }
        }
      }
      const gate = audio.createGain()
      gate.gain.setValueAtTime(0, launch)
      gate.gain.linearRampToValueAtTime(1, launch + 0.005)
      source.buffer = buffer
      source.connect(gate)
      gate.connect(fader)
      source.loop = true
      source.onended = () => {
        source.disconnect()
        gate.disconnect()
      }
      source.start(launch, pos / fps)
      voices.push({ source, gate })
    }
    $('play').textContent = 'Pause'
    tick()
  }
  async function toggle() {
    if (voices.length) return stop()
    await audio.resume()
    start()
  }
  function tick() {
    const [a, b] = bounds()
    let t = audio.currentTime
    const ts = audio.getOutputTimestamp?.()
    if (ts?.performanceTime !== undefined && ts.performanceTime > 0 && ts.contextTime !== undefined)
      t = Math.min(t, ts.contextTime + (performance.now() - ts.performanceTime) / 1000)
    const f = a + mod(first - a + Math.floor(Math.max(0, t - launch) * fps), b - a)
    if (f !== now) {
      now = f
      draw()
    }
    raf = requestAnimationFrame(tick)
  }
  function plot() {
    const can = waveform,
      c = can.getContext('2d'),
      w = can.width,
      h = can.height
    if (!c) throw Error('Waveform canvas unavailable')
    const map = (f: number) => (w * f) / totalFrames
    c.fillStyle = '#e3e0d7'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#d2cec1'
    const { start: a, end: b } = selected()
    c.fillRect(map(a), 0, map(b - a), h)
    c.fillStyle = '#373630'
    for (let i = 0; i < totalFrames; i++) {
      const j = mod(i - delay(), totalFrames)
      let strength = 0
      for (const track of tracks) strength += track.power[j] * track.gain() ** 2
      const extent = Math.min(91, 12 * strength ** 0.43)
      c.fillRect(map(i), h / 2 - extent, w / totalFrames + 0.4, extent * 2)
    }
    for (const event of events) {
      const active = selected() === event
      c.fillStyle = active ? '#914226' : '#8d897e'
      c.fillRect(map(event.peak), 0, active ? 4 : 2, active ? 32 : 17)
    }
    c.fillStyle = '#bf4721'
    c.fillRect(map(now), 0, 4, h)
  }
  function draw() {
    window.drawFrame(now / fps)
    clock.value =
      '00:' + String(Math.floor(now / fps)).padStart(2, '0') + ':' + String(now % fps).padStart(2, '0')
    $('frame').textContent = 'F ' + String(now).padStart(4, '0') + '  /  ' + totalFrames
    $('cueInfo').textContent = 'F ' + selected().peak + '  ·  ' + (selected().peak / fps).toFixed(3) + ' s'
    delayLabel.value = (delay() > 0 ? '+' : '') + delay() + ' f'
    plot()
  }
  function seek(f: number) {
    stop()
    const [a, b] = bounds()
    now = Math.max(a, Math.min(b - 1, Math.round(f)))
    draw()
  }
  function restart() {
    const playing = voices.length
    draw()
    if (playing) start()
  }
  $('play').onclick = toggle
  $('prev').onclick = () => seek(now - 1)
  $('next').onclick = () => seek(now + 1)
  marker.onchange = () => seek(selected().peak)
  $('loop').onclick = () => {
    const run = voices.length
    $('loop').setAttribute('aria-pressed', String(!looped()))
    seek(looped() ? selected().start : now)
    if (run) start()
  }
  slider.oninput = restart
  $('reset').onclick = () => {
    for (const track of tracks) track.reset()
    slider.value = '0'
    restart()
  }
  waveform.onpointerdown = (e) => {
    waveform.setPointerCapture(e.pointerId)
    scrub(e)
  }
  waveform.onpointermove = (e) => {
    if (e.buttons) scrub(e)
  }
  function scrub(e: PointerEvent) {
    const rect = waveform.getBoundingClientRect()
    seek((totalFrames * (e.clientX - rect.left)) / rect.width)
  }
  window.addEventListener('keydown', (e) => {
    if (!(e.target instanceof Element) || e.target.matches('select,input') || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'Space') {
      e.preventDefault()
      toggle()
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      seek(now + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  })
  for (let n = 0; n <= totalFrames / fps; n += 2) {
    const label = document.createElement('small')
    label.textContent = n + ' s'
    $('ticks').append(label)
  }
  function mixdown() {
    const result = new Uint8Array(44 + samples * 6)
    result.set(header)
    const levels = tracks.map((x) => x.gain())
    const shift = delay() * span
    for (let f = 0; f < samples; f++) {
      const j = mod(f - shift, samples)
      let l = 0,
        r = 0
      for (let i = 0; i < tracks.length; i++) {
        l += tracks[i].left[j] * levels[i]
        r += tracks[i].right[j] * levels[i]
      }
      for (const [at, value] of [
        [44 + 6 * f, l],
        [47 + 6 * f, r],
      ]) {
        const x = Math.min(8388607, Math.max(-8388608, Math.round(value * 8388608)))
        result[at] = x
        result[at + 1] = x >> 8
        result[at + 2] = x >> 16
      }
    }
    return new Blob([result], { type: 'audio/wav' })
  }
  function save(blob: Blob, file: string) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = file
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    $('notice').textContent = 'Saved · ' + file
  }
  $('cueList').onclick = () => save(new Blob([csv], { type: 'text/csv' }), 'Paper-Flight.csv')
  $('saveWave').onclick = () => save(mixdown(), 'Paper-Flight-Mix.wav')
  $('saveDoc').onclick = () => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') throw Error('Expected a WAV data URL')
      const scene = { ...model.scenes[0], audio: [{ id: 'mix', src: reader.result, volume: 1, loop: true }] }
      save(
        new Blob([JSON.stringify({ ...model, scenes: [scene] })], { type: 'application/json' }),
        'Paper-Flight-Mix.stage.json',
      )
    }
    reader.readAsDataURL(mixdown())
  }
  draw()
  $('notice').textContent = 'Exports keep all 22 seconds with your current mix.'
  document.body.dataset.ready = 'true'
}
