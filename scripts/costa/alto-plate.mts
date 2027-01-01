// Dimension key and assembly chart rendered from the exploded Stage prefab.
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { phases } from './alto-plan.mjs'
const notes = [
  ['Ladera tropical', 'Corte de terreno de 38 × 34 m', 'Palmeras, helechos y heliconias'],
  ['Cimentación', 'Muros de contención y pilares', 'Apoyos de la piscina a −1,80 m'],
  ['Piso y terraza', 'Losa de 25 cm y piso de fresno', 'Piscina de 7 × 3 m con rebosadero'],
  ['Pórticos de madera', 'Postes de 20 cm y herrajes', 'Vigas perimetrales a 3,00 m'],
  ['Equipamiento', 'Cocina, hogar, baño y dormitorio', 'Parrilla y tumbonas de exterior'],
  ['Cerramientos', 'Gneis, cedro y vidrio bajo cubierta', 'Tres vanos de 3,60 m a la terraza'],
  ['Cubierta y desagües', 'Cara inferior de cumbrera a 5,50 m', 'Canalones con pendiente de 1 a 200'],
]
const rows = phases
  .map(([, lift, , end, parts], i) => {
    const [title, a, b] = notes[i]
    const time = (end / 1000).toFixed(2).replace('.', ',')
    return `<section><aside>0${i + 1}</aside><div><h2>${title}</h2><p>${a}<br>${b}</p>
    <small>${parts.length} ${parts.length === 1 ? 'PIEZA' : 'PIEZAS'} &nbsp; / &nbsp; ${lift ? 'EN POSICIÓN A LOS ' + time + ' s' : 'BASE FIJA'}</small></div></section>`
  })
  .reverse()
await mkdir('docs/alto', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const page = await browser.newPage({ viewport: { width: 2400, height: 1960 } })
  await page.goto(process.env.PREVIEW_URL ?? 'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(() => typeof window.capture === 'function')
  const diagram = await page.evaluate(() =>
    window.capture('costa-alto-stack', {
      prefab: true,
      width: 1570,
      height: 1590,
      eye: [-11, 18.4, 42],
      target: [0, 10.4, 0],
      drawing: { height: 47.6, background: '#f5f3ed' },
      sunDirection: [-3, 6, 4],
    }),
  )
  const sheet = await browser.newPage({ viewport: { width: 2400, height: 1960 } })
  await sheet.setContent(`<!doctype html><html lang="es"><meta charset="utf-8">
  <style>
    *{box-sizing:border-box;margin:0}
    body{color:#203b3a;background:#f5f3ed;font:30px "DejaVu Sans",sans-serif;padding:56px 78px}
    header,footer,main,section{display:flex;align-items:center;justify-content:space-between}
    header{border-bottom:3px solid #203b3a;padding-bottom:31px}
    h1{font:102px/1 "DejaVu Serif",serif;letter-spacing:-4px}
    h1 span{font:41px "DejaVu Sans";letter-spacing:-1px;margin-left:40px}
    address{font:26px/1.6 "DejaVu Sans Mono";text-align:right}
    img{width:1570px;height:1590px}
    main{margin:14px 0}
    article{width:655px}
    aside{align-self:start;font:38px "DejaVu Sans Mono";color:#af5832}
    section{justify-content:start;gap:29px;padding:21px 0;height:221px}
    section+section{border-top:2px solid #c6cec8}
    h2{font-size:35px;font-weight:500;letter-spacing:-1px}
    p{font-size:26px;line-height:1.32;margin:11px 0;color:#445a54}
    small,footer{font:22px "DejaVu Sans Mono";color:#8b4327}
    footer{padding-top:28px;border-top:3px solid #203b3a;color:#203b3a}
  </style>
  <header><h1>Alto<span>Montaje de una villa en ladera</span></h1>
    <address>COSTA &nbsp; / &nbsp; ARQUITECTURA<br>STAGE 3D &nbsp; · &nbsp; 39 PIEZAS &nbsp; · &nbsp; CC0</address></header>
  <main><img src="data:image/png;base64,${diagram}" alt="Despiece ortogonal de la villa">
    <article>${rows.join('')}</article></main>
  <footer><span>VIVIENDA &nbsp; 14 × 8 m &nbsp; / &nbsp; TERRAZA &nbsp; 18 × 6 m</span>
    <span>Esquema visual con separaciones ampliadas · Sin cálculo estructural</span></footer></html>`)
  await sheet.locator('img').evaluate((el) => {
    if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
    return el.decode()
  })
  const png = await sheet.screenshot({ path: 'docs/alto/assembly.png', fullPage: true })
  console.log('Assembly chart', png.length)
} finally {
  await browser.close()
}
