// Run after stage-test.mjs. Render one actual offline Stage frame per take.
import {readFile,mkdir} from 'node:fs/promises'
import {chromium} from '@playwright/test'
const {scenes:[{duration,layers:[{props:{shots}}]}]}=JSON.parse(await readFile('public/assets/costa-lumbre.stage.json'))
const names=['Fachada','Umbral','Sala de música','Tocadiscos','Cocina','Comedor','Escalera','Dormitorio','Baño','Jardín de agua']
if(names.length*2!==shots.length)throw Error('Check shot list')
const frames=await Promise.all(names.map(async (name,i)=>{
  const start=shots[i*2].at
  const time=shots[i*2+Number([0,7].includes(i))].at
  const png=await readFile('test-results/lumbre-'+time+'.png')
  return `<figure><img src="data:image/png;base64,${png.toString('base64')}">
    <figcaption><span>${String(i+1).padStart(2,'0')}</span>${name}
    <time>${(start/1000).toFixed(1).replace('.',',')} s</time></figcaption></figure>`
}))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
try{
  const page=await browser.newPage({viewport:{width:1560,height:920}})
  await page.setContent(`<!doctype html><html lang="es"><meta charset="utf-8">
    <style>
      * {margin:0;box-sizing:border-box}
      body {padding:54px 48px 42px;background:#1e2523;color:#f5ebd9;font:26px "DejaVu Sans",sans-serif}
      header,footer,figcaption {display:flex;align-items:baseline}
      header,footer {justify-content:space-between}
      header {padding-bottom:36px}
      h1 {font:normal 76px/1 "DejaVu Serif",serif;letter-spacing:-3px}
      aside,footer,span,time {font:20px "DejaVu Sans Mono",monospace;letter-spacing:1px}
      aside,span {color:#f0b37d}
      main {display:grid;grid-template-columns:1fr 1fr;gap:18px 24px}
      img {display:block;width:720px;height:405px}
      figcaption {padding:14px 0 22px;gap:18px}
      time {margin-left:auto}
      time,footer {color:#bdc9be}
      footer {padding-top:30px;border-top:1px solid #63736b}
    </style>
    <header><h1>Casa Lumbre</h1><aside>COSTA &nbsp; / &nbsp; ARQUITECTURA &nbsp; / &nbsp; ${duration/1000} S</aside></header>
    <main>${frames.join('')}</main>
    <footer><div>STAGE 3D &nbsp; / &nbsp; 10 PLANOS</div><div>REMAKELIVE &nbsp; / &nbsp; CC0</div></footer></html>`)
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  await mkdir('docs/lumbre',{recursive:true})
  await page.screenshot({path:'docs/lumbre/contact.png',fullPage:true})
}finally{await browser.close()}
