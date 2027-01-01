// Full-size pixel comparisons of *actual offline Stage playback*. The
// gallery benchmark measures a different scene and is reported separately.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { zipSync, unzipSync } from 'three/addons/libs/fflate.module.js'
import { sha256 } from './export.mjs'
const trazo = process.argv.includes('--trazo')
const title = trazo ? 'Casa Senda' : 'Kiri',
  slug = trazo ? 'trazo' : 'kiri'
const stamps = trazo
  ? [4417, 7917, 14250, 17500, 19875, 22750, 24750, 27250, 29750, 31917, 34000, 36000, 39000, 40458]
  : [0, 2042, 4292, 5375, 6708, 7875, 9250, 11125, 13167, 15333, 17708, 20208, 22542, 25417]
const names = trazo
  ? [
      'Planta baja',
      'Escalera',
      'Habitaciones',
      'Cubierta',
      'Umbral',
      'Comedor',
      'Sala',
      'Chimenea',
      'Peldaños',
      'Ascenso',
      'Dormitorio',
      'Baño',
      'Fachada',
      'Jardín',
    ]
  : [
      'Despiece',
      'Montaje',
      'Fachada',
      'Celosías',
      'Entrada',
      'Ventana circular',
      'Patio',
      'Sala',
      'Comedor',
      'Dormitorio',
      'Baño',
      'Madera y agua',
      'Cadenas de lluvia',
      'Cubierta',
    ]
const levels = ['Completo', 'Ligero']
export interface FramePair {
  name: string
  time: number
  files: string[]
  mae: number
  sha256: string[]
}
const entries: Record<string, Buffer> = {},
  pairs: FramePair[] = [],
  root = 'docs/' + slug
const ms = (t: number) => (t / 1000).toFixed(3).replace('.', ',') + ' s'
await mkdir(root + '/stills', { recursive: true })
await mkdir('dist-pack', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] })
try {
  const page = await browser.newPage()
  for (const [i, t] of stamps.entries()) {
    const files = [],
      png = []
    for (const [j, level] of levels.entries()) {
      const name = level + '/' + String(i + 1).padStart(2, '0') + '-' + t + '.png'
      const raw = await readFile('test-results/' + slug + (j ? '-lite' : '') + '-1080-' + t + '.png')
      assert.deepEqual([raw.readUInt32BE(16), raw.readUInt32BE(20)], [1920, 1080])
      entries[name] = raw
      files.push(name)
      png.push('data:image/png;base64,' + raw.toString('base64'))
    }
    const { mae, thumbs } = await page.evaluate(async (src) => {
      const canvas = document.createElement('canvas'),
        ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw Error('2D context unavailable')
      const thumbs = [],
        data = []
      for (const url of src) {
        const img = new Image()
        img.src = url
        await img.decode()
        canvas.width = 1920
        canvas.height = 1080
        ctx.drawImage(img, 0, 0)
        data.push(ctx.getImageData(0, 0, 1920, 1080).data)
        canvas.width = 960
        canvas.height = 540
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, 960, 540)
        thumbs.push(canvas.toDataURL('image/webp', 0.931).split(',')[1])
      }
      let sum = 0
      for (let k = 0; k < data[0].length; k++) if (k % 4 !== 3) sum += Math.abs(data[0][k] - data[1][k])
      return { mae: +(sum / (1920 * 1080 * 3)).toFixed(3), thumbs }
    }, png)
    for (const [j, thumb] of thumbs.entries())
      await writeFile(root + '/stills/' + t + (j ? '-lite' : '') + '.webp', Buffer.from(thumb, 'base64'))
    pairs.push({ name: names[i], time: t, files, mae, sha256: files.map((name) => sha256(entries[name])) })
  }
  const evidence = Buffer.from(JSON.stringify(pairs, null, 2) + '\n')
  await writeFile(root + '/stills/matches.json', evidence)
  entries['matches.json'] = evidence
  const thumb = async (i: number, j = 0) =>
    'data:image/webp;base64,' +
    (await readFile(root + '/stills/' + stamps[i] + (j ? '-lite' : '') + '.webp')).toString('base64')
  const card = async (i: number, j: number) =>
    `<figure><img src="${await thumb(i, j)}"><figcaption>${names[i]}<time>${ms(stamps[i])}</time></figcaption></figure>`
  const sheet = async (file: string, content: string, css: string, width: number, height: number) => {
    await page.setViewportSize({ width, height })
    await page.setContent(`<!doctype html><html lang="es"><meta charset="utf-8"><style>
    *{box-sizing:border-box;margin:0}body{background:#f6f2e9;color:#2f2822;padding:48px;font:26px/1.3 "DejaVu Sans"}
    h1{font:76px/1 "DejaVu Serif";letter-spacing:-3px}header,footer,figcaption{display:flex;align-items:baseline;justify-content:space-between}
    header{padding-bottom:32px}footer{margin-top:16px;border-top:2px solid;padding-top:22px}
    footer,time,small{font:20px/1.4 "DejaVu Sans Mono";color:#7d3b26}
    main{display:grid;grid-template-columns:1fr 1fr;gap:22px 24px}img{display:block;width:100%}figcaption{padding:14px 0}
    ${css}</style>${content}</html>`)
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    await page.screenshot({ path: root + '/' + file + '.png', fullPage: true })
  }
  const cards = await Promise.all(
    (trazo ? [0, 2, 3, 5, 6, 7, 8, 10, 11, 12] : [0, 4, 6, 7, 8, 9, 10, 11, 12, 13]).map((i) => card(i, 0)),
  )
  await sheet(
    'contact',
    `<header><h1>${title}</h1><small>STAGE 3D &nbsp; / &nbsp; 10 PLANOS &nbsp; / &nbsp; ${trazo ? '40,5 S' : '26 S'}</small></header>
    <main>${cards.join('')}</main><footer><span>${trazo ? 'TRAZO' : 'CASA PATIO'} &nbsp; / &nbsp; COSTA</span><span>REMAKELIVE &nbsp; / &nbsp; CC0</span></footer>`,
    '',
    1640,
    850,
  )
  const images = await Promise.all(
    [0, 1].map(
      async (j) => `<section>
    <header><b>${levels[j]}</b><small>${trazo ? (j ? '9,22 MB · 81.835' : '23,64 MB · 333.711') : j ? '6,03 MB · 68.196' : '20,87 MB · 297.885'} TRIÁNGULOS</small></header>
    <img src="${await thumb(trazo ? 12 : 5, j)}"><div><img src="${await thumb(10, j)}"><img src="${await thumb(trazo ? 5 : 7, j)}"></div></section>`,
    ),
  )
  await sheet(
    'comparison',
    `<header><h1>${title}</h1><small>STAGE 3D &nbsp; / &nbsp; MISMA CÁMARA · MISMA LUZ &nbsp; / &nbsp; 1920 × 1080</small></header>
    <main>${images.join('')}</main>
    <footer>${trazo ? '<span>FACHADA &nbsp; 39,000 s</span><span>DORMITORIO &nbsp; 34,000 s &nbsp;&nbsp; / &nbsp;&nbsp; COMEDOR &nbsp; 22,750 s</span>' : '<span>VENTANA &nbsp; 7,875 s</span><span>BAÑO &nbsp; 17,708 s &nbsp;&nbsp; / &nbsp;&nbsp; SALA &nbsp; 11,125 s</span>'}</footer>`,
    'body{padding:36px 52px}header{padding-bottom:22px}section header{border-top:2px solid;padding:14px 0}section div{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}footer{padding-top:15px}',
    1920,
    1080,
  )
  const plate = await readFile(root + '/comparison.png')
  assert.deepEqual([plate.readUInt32BE(16), plate.readUInt32BE(20)], [1920, 1080])
  entries['Comparacion.png'] = plate
  entries['Comparar.html'] = Buffer.from(viewer(pairs))
  if (trazo) {
    const { alternatives } = await import('./trazo-comparison.mjs')
    await alternatives(page, entries)
  }
  const zip = zipSync(entries, { level: 0, mtime: new Date(2026, 0, 1) })
  await writeFile('dist-pack/' + (trazo ? 'Trazo' : 'Kiri') + '-1080p.zip', zip)
  const copy = unzipSync(zip)
  for (const [name, raw] of Object.entries(entries)) assert.equal(sha256(copy[name]), sha256(raw))
  console.log(
    'Full HD pairs',
    pairs.length,
    'mean RGB error',
    pairs.reduce((s, p) => s + p.mae, 0) / pairs.length,
    'ZIP bytes',
    zip.length,
  )
} finally {
  await browser.close()
}

function viewer(pairs: FramePair[]) {
  return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Comparar cámaras</title><style>
*{box-sizing:border-box}body{max-width:1600px;margin:auto;padding:2vw 4vw;background:#f6f2e9;color:#302620;font:17px/1.45 system-ui}
header,nav,footer{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
h1{font:48px Georgia;margin:0}select,a{font:inherit;padding:9px;background:#fffaf0;border:1px solid #b99379;color:#6c331d}
figure{position:relative;aspect-ratio:16/9;margin:16px 0;background:#312922}img{position:absolute;width:100%;height:100%;inset:0}
#full{clip-path:inset(0 calc(100% - var(--x)) 0 0)}i{position:absolute;left:var(--x);width:2px;top:0;bottom:0;background:white}
label{display:flex;gap:18px}input{flex:1;min-width:90px;accent-color:#86321a}footer{margin:18px 0;font-size:15px}
</style><header><h1>${title}</h1><select aria-label="Cámara">${pairs.map(({ name, time }, i) => '<option value="' + i + '">' + name + ' · ' + ms(time) + '</option>').join('')}</select></header>
<figure style="--x:50%"><img id="lite" alt="Ligero"><img id="full" alt="Completo"><i></i></figure>
<label>Completo<input aria-label="División de la imagen" type="range" value="50">Ligero</label>
<footer><span>STAGE 3D &nbsp; / &nbsp; 1920 × 1080 &nbsp; / &nbsp; CC0</span><nav><a download>PNG completo</a><a download>PNG ligero</a></nav></footer>
<script>
const frames=${JSON.stringify(pairs.map((p) => p.files))},select=document.querySelector('select')
const links=document.querySelectorAll('a')
function load(){frames[select.value].forEach((url,i)=>{
  document.querySelector(i?'#lite':'#full').src=url
  links[i].href=url
})}
select.onchange=load
document.querySelector('input').oninput=e=>document.querySelector('figure').style.setProperty('--x',e.target.value+'%')
load()
</script></html>`
}
