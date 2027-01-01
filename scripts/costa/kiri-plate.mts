// A 1.5 m section through the same prefab used by the gallery. In the
// architectural view each metre covers 90 image pixels. South is down.
import {chromium} from '@playwright/test'
import {mkdir} from 'node:fs/promises'
import {kiriPlan} from './kiri-plan.mjs'
const key:[number,number,string,string,string][]=[
  [0,5.78,'Umbral','Dos hojas móviles de 1 m dejan','un paso central de 1,91 m.'],
  [-1.32,2.17,'Ventana circular','El aro de cedro enmarca el arce','y la pila de piedra.'],
  [1.41,1.23,'Patio','Jardín de 4 × 4 m abierto al cielo,','con grava, musgo y agua.'],
  [-5.94,3.78,'Sala','Sofá bajo y mesas Nido frente','a una hornacina iluminada.'],
  [-5.92,-3.88,'Cocina y comedor','Frente de 4,65 m y mesa circular','bajo una lámpara de papel.'],
  [2.54,-.48,'Galería','El paso entre el vidrio y los','tiradores supera los 90 cm.'],
  [6.64,1.53,'Dormitorio','Cabecero de listones y tríptico','con montañas de tinta.'],
  [5.56,-2.348,'Baño','Tina de madera, ducha y banco','bajo la celosía exterior.'],
]
const labels=key.map(([x,z],i)=>`<g transform="translate(${900+90*x} ${720+90*z})">
  <circle r="24" fill="#9c3921" stroke="#fff7e5" stroke-width="4"/>
  <text y="8" text-anchor="middle" fill="white" font-size="23">${i+1}</text></g>`)
const notes=key.map(([,,name,first,last],i)=>`<section><b>0${i+1}</b><div>
  <h2>${name}</h2><p>${first}<br>${last}</p></div></section>`)
await mkdir('docs/kiri',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.goto(process.env.PREVIEW_URL??'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(()=>typeof window.capture==='function')
  const drawing=await page.evaluate(()=>window.capture('costa-kiri',{
    prefab:true,width:1800,height:1440,eye:[0,35,.0001],target:[0,0,0],
    drawing:{height:16,caps:true,near:33.5,background:'#f7f4eb'},interior:true,sunDirection:[-1,8,2]}))
  const sheet=await browser.newPage({viewport:{width:2560,height:1900}})
  await sheet.setContent(`<!doctype html><html lang="es"><meta charset="utf-8">
  <style>
    *{margin:0;box-sizing:border-box}
    body{background:#f7f4eb;color:#302821;font:26px "DejaVu Sans";padding:54px 68px}
    header,main,footer,section,aside{display:flex;align-items:center;justify-content:space-between}
    header{padding:0 0 30px;border-bottom:3px solid}
    h1{font:96px/1 "DejaVu Serif";letter-spacing:-4px}
    h1 small{margin-left:41px;font:38px "DejaVu Sans";letter-spacing:-.6px}
    address,footer,b,svg,aside{font:25px/1.55 "DejaVu Sans Mono"}
    address{text-align:right}figure{position:relative;width:1800px;height:1440px}
    svg{position:absolute;inset:0}article{width:577px}
    section{gap:30px;justify-content:start;height:171px}
    section+section{border-top:2px solid #d5cabc}
    h2{font-weight:500;font-size:35px;letter-spacing:-.9px;margin-bottom:10px}
    b{font-size:30px;color:#963f26}
    p{font-size:24px;line-height:1.43;color:#574b41}
    aside{margin:23px 0;width:1800px}aside i{width:450px;height:19px;border:2px solid;display:inline-block;margin-right:20px;background:repeating-linear-gradient(90deg,#302821 0 90px,transparent 90px 180px)}
    footer{border-top:3px solid;padding-top:27px}
  </style><header><h1>Kiri<small>Una casa en torno al arce</small></h1>
  <address>COSTA &nbsp; / &nbsp; PLANTA CONCEPTUAL<br>15 × 11 m &nbsp; · &nbsp; ${kiriPlan.length} PIEZAS &nbsp; · &nbsp; CC0</address></header>
  <main><figure><img alt="Planta de conjunto" src="data:image/png;base64,${drawing}">
  <svg viewBox="0 0 1800 1440">
    <path id="route" d="M900 1440V1035H1127V475H1314 M1127 910H1305 M900 1035H651V355H474" stroke="#fff4da" stroke-width="12" fill="none"/>
    <path d="M900 1440V1035H1127V475H1314 M1127 910H1305 M900 1035H651V355H474" stroke="#993a26" stroke-width="6" stroke-dasharray="16 8" fill="none"/>
    ${labels.join('')}
  </svg></figure><article>${notes.join('')}</article></main>
  <aside><span><i></i>5 m</span><span>↑ −Z &nbsp; / &nbsp; +X →</span><span>– – – Recorrido interior</span></aside>
  <footer><span>STAGE 3D &nbsp; / &nbsp; CORTE A 1,50 m</span><span>Estudio de distribución · Sin especificaciones de obra</span></footer></html>`)
  await sheet.locator('img').evaluate(el=>{if(!(el instanceof HTMLImageElement))throw Error("Expected image");return el.decode()})
  await sheet.screenshot({path:'docs/kiri/plan.png',fullPage:true})
}finally{await browser.close()}
