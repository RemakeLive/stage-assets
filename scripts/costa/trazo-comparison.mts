import type {Page} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Both columns use the editable study detail. Comparing with the full
// project here would confound the material change and the LOD change.
export async function alternatives(page:Page,entries:Record<string,Buffer>){
  const frames:string[][]=[]
  for(const t of [39000,24750,22750,34000,17500]){
    const row=[]
    for(const name of ['lite','clay']){
      const raw=await readFile('test-results/trazo-'+name+'-1080-'+t+'.png')
      assert.deepEqual([raw.readUInt32BE(16),raw.readUInt32BE(20)],[1920,1080])
      row.push('data:image/png;base64,'+raw.toString('base64'))
      if(name==='clay')entries['Clay/'+t+'.png']=raw
    }
    frames.push(row)
  }
  const panels=['Pale stone · butterfly roof','Clay stone · flat roof'].map((name,j)=>
    `<section><h2>${name}</h2><img src="${frames[0][j]}">
    <div>${frames.slice(1).map(row=>'<img src="'+row[j]+'">').join('')}</div></section>`)
  await page.setViewportSize({width:1920,height:1280})
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}body{background:#f4f3ec;color:#163831;padding:40px 54px;font:24px "DejaVu Sans"}
  header,footer{display:flex;justify-content:space-between;align-items:baseline}
  header{border-bottom:2px solid;padding-bottom:24px}
  h1{font:74px/1 "DejaVu Serif";letter-spacing:-2px}
  h2{font-size:28px;font-weight:400;padding:22px 0}
  small,footer{font:21px "DejaVu Sans Mono";color:#91462b}
  main,div{display:grid;grid-template-columns:1fr 1fr;gap:22px}
  section{min-width:0}div{gap:10px;margin-top:10px}
  img{display:block;width:100%}
  footer{padding-top:22px}
  </style><header><h1>Casa Senda</h1><small>TRAZO &nbsp; / &nbsp; STAGE 3D &nbsp; / &nbsp; ONE RECIPE, TWO STUDIES</small></header>
  <main>${panels.join('')}</main>
  <footer><span>FACADE &nbsp; 39.00 s</span><span>LOUNGE &nbsp; 24.75 s &nbsp; / &nbsp; DINING &nbsp; 22.75 s</span>
  <span>SUITE &nbsp; 34.00 s &nbsp; / &nbsp; ROOF &nbsp; 17.50 s</span></footer></html>`)
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  entries['Clay.png']=await page.screenshot({path:'docs/trazo/alternatives.png',fullPage:true})
}
