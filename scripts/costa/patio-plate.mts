// Survey plate using a cut through the actual Stage GLBs at 1.50 m.
// Plane coordinates are identical to the master schedule, at 30 px/m.
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { patioPlan } from './patio-plan.mjs'
const key: [number, number, string, string, string][] = [
  [6.1, 18, 'Avenida', 'Calzada de 8 m y paso de 5 m.', 'Dos rampas de 2,10 m al 6,67 %.'],
  [9.5, 11.25, 'Movilidad', 'Marquesina solar y estación de', 'bicicletas con triciclo de carga.'],
  [21.6, 1.2, 'Estudio Forma', 'Recepción, biblioteca de materiales,', 'maqueta y mesas de dibujo.'],
  [-5.66, 6.24, 'Patio', 'Fuente escalonada, bancos,', 'jacarandás y senderos de piedra.'],
  [-19.5, 1.7, 'Galería oeste', 'Cuatro escaparates y ocho paneles', 'de fachada en las plantas altas.'],
  [-9.66, -5.62, 'Sala de lectura', 'Librerías, mesa de novedades', 'y tres rincones de lectura.'],
  [-2.18, -4.14, 'Vestíbulo', 'Buzones y escalera de dos tramos', 'hasta la galería de la planta 1.'],
  [8.05, -5.17, 'Vivienda', 'Sala, comedor, cocina, baño', 'y dormitorio en planta baja.'],
]
const labels = key.map(
  ([x, z], i) => `<g transform="translate(${900 + 30 * x} ${720 + 30 * (z - 3.5)})">
  <circle r="26" fill="#943f26" stroke="#fff7e5" stroke-width="4"/>
  <text y="9" text-anchor="middle" fill="white" font-size="25">${i + 1}</text></g>`,
)
const notes = key.map(
  ([, , name, first, last], i) => `<section><b>0${i + 1}</b><div>
  <h2>${name}</h2><p>${first}<br>${last}</p></div></section>`,
)
await mkdir('docs/patio', { recursive: true })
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
  const page = await browser.newPage()
  await page.goto(process.env.PREVIEW_URL ?? 'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(() => typeof window.capture === 'function')
  const drawing = await page.evaluate(() =>
    window.capture('costa-patio', {
      prefab: true,
      width: 1800,
      height: 1440,
      eye: [0, 35, 3.5001],
      target: [0, 0, 3.5],
      drawing: { height: 48, caps: true, near: 33.5, background: '#f7f4eb' },
      interior: true,
      sunDirection: [-1, 8, 2],
    }),
  )
  const sheet = await browser.newPage({ viewport: { width: 2560, height: 1780 } })
  await sheet.setContent(`<!doctype html><html lang="es"><meta charset="utf-8">
  <style>
    *{margin:0;box-sizing:border-box}
    body{background:#f7f4eb;color:#1b403e;font:26px "DejaVu Sans";padding:54px 68px}
    header,main,footer,section{display:flex;align-items:center;justify-content:space-between}
    header{padding:0 0 30px;border-bottom:3px solid}
    h1{font:96px/1 "DejaVu Serif";letter-spacing:-4px}
    h1 small{margin-left:41px;font:38px "DejaVu Sans";letter-spacing:-.6px}
    address,footer,b,svg{font:25px/1.55 "DejaVu Sans Mono"}
    address{text-align:right}figure{position:relative;width:1800px;height:1440px}
    svg{position:absolute;inset:0}article{width:577px}
    section{gap:30px;justify-content:start;height:171px}
    section+section{border-top:2px solid #bdcabc}
    h2{font-weight:500;font-size:35px;letter-spacing:-.9px;margin-bottom:10px}
    b{font-size:30px;color:#963f26}
    p{font-size:24px;line-height:1.43;color:#405751}
    footer{border-top:3px solid;padding-top:27px}
  </style><header><h1>Patio Sur<small>Recorrido por la planta baja</small></h1>
  <address>COSTA &nbsp; / &nbsp; BARRIO DE USO MIXTO<br>56 × 43 m &nbsp; · &nbsp; ${patioPlan.length} PIEZAS &nbsp; · &nbsp; CC0</address></header>
  <main><figure><img alt="Planta de conjunto" src="data:image/png;base64,${drawing}">
  <svg viewBox="0 0 1800 1440">
    <path d="M900 1325 V 405 H 1203 V 314 M900 675 H 1401 M900 615 H660 V503" fill="none" stroke="#fcf4d7" stroke-width="12"/>
    <path d="M900 1325 V 405 H 1203 V 314 M900 675 H 1401 M900 615 H660 V503" fill="none" stroke="#993a26" stroke-width="6" stroke-dasharray="16 8"/>
    ${labels.join('')}
    <g fill="#1b403e"><text x="61" y="51">−X</text><text x="879" y="51">−Z</text><text x="1698" y="51">+X</text>
    <path d="M60 1396h150v11H60zM210 1396h150v11H210z" fill="none" stroke="#1b403e" stroke-width="3"/>
    <path d="M60 1396h150v11H60z"/><text x="382" y="1411">10 m</text>
    <text x="879" y="1411">+Z</text><text x="1278" y="1411">– – – Itinerario peatonal</text></g>
  </svg></figure><article>${notes.join('')}</article></main>
  <footer><span>STAGE 3D &nbsp; / &nbsp; CORTE A 1,50 m</span><span>Guía de colocación · Sin especificaciones de obra</span></footer></html>`)
  await sheet.locator('img').evaluate((el) => {
    if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
    return el.decode()
  })
  const png = await sheet.screenshot({ path: 'docs/patio/plan.png', fullPage: true })
  console.log('Patio Sur plan', png.length)
} finally {
  await browser.close()
}
