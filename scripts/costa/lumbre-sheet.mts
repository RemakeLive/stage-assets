import type {SceneDocument} from "../catalog-contract.mjs"
import {ensureDownloads} from '../downloads.mjs'
// Run after stage-test.mjs. Only use actual offline Stage captures.
import {readFile,mkdir} from 'node:fs/promises'
import {chromium} from '@playwright/test'
await ensureDownloads()
const sol=process.argv.includes('--sol')
const flat=process.argv.includes('--nido')
const alto=process.argv.includes('--alto')
const patio=process.argv.includes('--patio')
const slug=patio?'patio':alto?'alto':flat?'nido':sol?'sol':'lumbre'
const {name:title,scenes:[{duration,layers:[{props:{shots}}]}]}:SceneDocument=JSON.parse(await readFile('dist/assets/costa-'+slug+'.stage.json',"utf8"))
const names=patio?['Barrio','Avenida','Movilidad','Estudio','Maqueta','Balcones','Lectura','Patio','Vestíbulo','Cocina','Sala','Dormitorio']:alto?['Despiece','Cimientos y losa','Pórticos','Cerramientos','Cubierta','Piscina','Canalón y bajante','Cocina','Hogar','Dormitorio','Terraza','Ladera']:flat?['Sala','Cocina','Grifería','Dormitorio','Vestidor','Baño','Lavabo','Terraza']:sol?['Cruce','Marea','Savia','Parada 07','Entrada','Café MIGA','Panadería','Arcada']:
  ['Fachada','Umbral','Sala de música','Tocadiscos','Cocina','Comedor','Escalera','Dormitorio','Baño','Jardín de agua']
const indexes=patio?[0,3,5,7,8,10,12,14,17,19,20,23]:alto?[0,1,2,4,5,6,8,10,13,14,16,17]:flat?[0,3,4,7,8,10,12,15]:sol?[0,2,4,6,8,9,11,13]:names.map((_,i)=>i*2+Number([0,7].includes(i)))
if((patio?24:alto?18:flat?16:sol?14:20)!==shots.length)throw Error('Check shot list')
const frames=await Promise.all(names.map(async (name,i)=>{
  const time=shots[indexes[i]].at
  const png=await readFile('test-results/'+slug+'-'+time+'.png')
  const label=patio||alto||sol||flat?(time/1000).toFixed(3):(shots[i*2].at/1000).toFixed(1)
  return `<figure><img src="data:image/png;base64,${png.toString('base64')}">
    <figcaption><span>${String(i+1).padStart(2,'0')}</span>${name}
    <time>${label.replace('.',',')} s</time></figcaption></figure>`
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
    <header><h1>${title}</h1><aside>COSTA &nbsp; / &nbsp; ARQUITECTURA &nbsp; / &nbsp; ${duration/1000} S</aside></header>
    <main>${frames.join('')}</main>
    <footer><div>STAGE 3D &nbsp; / &nbsp; ${shots.length/2} PLANOS</div><div>REMAKELIVE &nbsp; / &nbsp; CC0</div></footer></html>`)
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  await mkdir('docs/'+slug,{recursive:true})
  await page.screenshot({path:'docs/'+slug+'/contact.png',fullPage:true})
}finally{await browser.close()}
