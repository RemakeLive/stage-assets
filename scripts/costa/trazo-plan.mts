// Orthographic cuts through the actual assembled prefab. 70 px per metre.
import {chromium} from '@playwright/test'
import {mkdir} from 'node:fs/promises'
import {senda} from './trazo.mjs'

const levels:[string,string,string,[number,number,string,string][]][]=[
  ['01','Garden floor','±0.00',[
    [-4.7,-2.17,'Kitchen','4.65 m equipment run'],
    [-4.44,2.48,'Living room','Maple view and art niche'],
    [4.93,.17,'Hearth','Alto stone surround'],
    [1.34,1.1,'Stair','18 rises at 178 mm'],
  ]],
  ['02','Upper floor','+3.20',[
    [-4.73,.52,'Bedroom','Timber headwall'],
    [5.4,-2.51,'Bath','Hinoki tub and shower'],
    [5.47,1.94,'Reading room','South-facing glazing'],
    [.73,4.47,'Balcony','1.89 m clear to rail'],
  ]],
]
const paper='#f4f3ec'
function plate(index:number,png:string){
  const [number,title,datum,labels]=levels[index]
  const markers=labels.map(([x,z],i)=>`<g transform="translate(${630+70*x} ${455+70*z})">
    <circle r="21" fill="#13554e" stroke="${paper}" stroke-width="3"/>
    <text text-anchor="middle" y="8" fill="white">${i+1+4*index}</text></g>`).join('')
  const notes=labels.map(([,,room,detail],i)=>`<div><b>0${i+1+4*index}</b><strong>${room}</strong><p>${detail}</p></div>`).join('')
  return `<section>
    <h2><span>${number} &nbsp;</span>${title}<small>FFL &nbsp;${datum} m</small></h2>
    <figure><img src="data:image/png;base64,${png}" width="1260" height="910">
    <svg width="1260" height="910" viewBox="0 0 1260 910">
    <g transform="translate(724.5,404.6) scale(1,${index?-1:1})" fill="none" stroke="#13554e" stroke-width="4">
      <path d="M0 65V-149 M-14 -130L0 -149L14 -130"/>
    </g><text x="724.5" y="${index?321:499}" fill="#13554e" text-anchor="middle">${index?'DN':'UP'}</text>${markers}</svg></figure>
    <aside>${notes}</aside></section>`
}
await mkdir('docs/trazo',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.goto(process.env.PREVIEW_URL??'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(()=>typeof window.capture==='function')
  const images=[]
  for(const [i,y] of [1.5,4.74].entries()){
    const png=await page.evaluate(({id,y,paper})=>window.capture(id,{
      prefab:true,width:1260,height:910,eye:[0,35,.0001],target:[0,0,0],
      drawing:{height:13,caps:true,cut:y-.0027,near:35-y,background:paper},
      interior:true,sunDirection:[-1,8,2]}),{id:senda.id,y,paper})
    images.push(plate(i,png))
  }
  const sheet=await browser.newPage({viewport:{width:2720,height:1550}})
  await sheet.setContent(`<!doctype html><html lang="en"><meta charset="utf-8">
  <style>
   *{margin:0;box-sizing:border-box}
   body{padding:54px 70px;background:${paper};color:#183833;font:26px "DejaVu Sans"}
   header,main,footer,h2{display:flex;align-items:center;justify-content:space-between}
   header{padding-bottom:36px;border-bottom:3px solid}
   h1{font:88px/1 "DejaVu Serif";letter-spacing:-3px}
   h1 small{margin-left:48px;letter-spacing:0}
   address,b,small,footer,svg{font:23px/1.46 "DejaVu Sans Mono";color:#13554e}
   address{text-align:right}
   h2{margin:26px 0 22px;font-weight:400;font-size:40px}
   h2 span,b{color:#a94429}h2 small{margin-left:auto}
   figure{position:relative;width:1260px;height:910px}
   svg{position:absolute;inset:0}
   aside{margin-top:26px;display:grid;grid-template-columns:repeat(4,1fr)}
   aside div{padding-left:20px;border-left:2px solid #c4c5bb}
   aside strong{display:block;font-weight:500;font-size:28px}
   p{font-size:19px;color:#37534f;margin-top:7px}
   footer{margin-top:36px;border-top:2px solid;padding-top:24px}
   i{display:inline-block;width:350px;height:18px;border:2px solid;margin-right:16px;background:repeating-linear-gradient(90deg,#183833 0 70px,transparent 70px 140px)}
  </style>
  <header><h1>Casa Senda<small>TRAZO &nbsp; / &nbsp; HOUSE KIT &nbsp; 01</small></h1>
    <address>15.00 × 11.00 m &nbsp; / &nbsp; ${senda.items.length} MODULES<br>REMAKELIVE &nbsp; + &nbsp; COSTA &nbsp; / &nbsp; CC0</address></header>
  <main>${images.join('')}</main>
  <footer><span>↑ N &nbsp;&nbsp;&nbsp; <i></i> 5 m</span><span>HORIZONTAL SECTIONS &nbsp; +1.50 m &nbsp; / &nbsp; +4.74 m</span>
    <span>CONCEPT STUDY ONLY &nbsp; / &nbsp; NO CONSTRUCTION USE</span></footer></html>`)
  await sheet.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  await sheet.screenshot({path:'docs/trazo/plan.png',fullPage:true})
}finally{await browser.close()}
