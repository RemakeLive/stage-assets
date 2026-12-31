// SPDX-License-Identifier: MIT
import {chromium} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'
import {bundle} from './portable.mjs'
import {presets,generatePet,sha256} from './index.mjs'

const dir='test-results/pets'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage()
  await page.setContent('<canvas id="preview"></canvas>')
  await page.addScriptTag({content:await bundle('viewer.mjs')})
  await page.evaluate(()=>{
    window.view=PetStudio.viewer(document.getElementById('preview'))
    view.resize(640,600)
    function surface(width,height) {
      const canvas=document.createElement('canvas')
      canvas.width=width;canvas.height=height
      return canvas.getContext('2d')
    }
    window.sheet=surface(2120,2340)
    window.sprite=surface(7*160,4*160)
    sheet.fillStyle='#f7f4eb'
    sheet.fillRect(0,0,2120,2340)
    window.label=(str,x,y,font,color='#1e413c')=>{
      sheet.fillStyle=color;sheet.font=font;sheet.fillText(str,x,y)
    }
    label('Pet Studio',52,88,'bold 74px Georgia,serif')
    label('STAGE    /    14 COATS     •     LOW POLY + VOXEL     •     CC0',1300,75,'bold 24px sans-serif')
  })
  const rows=[]
  for(const [i,preset] of presets.entries()) for(const style of ['lowpoly','voxel']) {
    const {glb,entry,recipe}=generatePet({...preset,style})
    rows.push({...entry,recipe,sha256:await sha256(glb)})
    const url=await page.evaluate(async ({data,i,style,recipe:r})=>{
      const canvas=document.getElementById('preview')
      await view.show(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))
      const voxel=style==='voxel'
      const k=voxel?14+i:i
      sprite.drawImage(canvas,160*(k%7),160*Math.floor(k/7)+5,160,150)
      const cellX=42+i%4*510
      const dog=r.species==='dog'
      const y=180+Math.floor(i/4)*530+(dog?45:0)
      const text=r.pattern==='spots'?'Dalmatian':r.pattern[0].toUpperCase()+r.pattern.slice(1)
      if(!voxel) label(text+'   /   '+r.shape,cellX+6,y-15,'bold 27px sans-serif')
      const width=288
      const cellY=y+(voxel?232:0)
      // Each preset uses the full column, with the voxel model underneath.
      sheet.beginPath()
      sheet.roundRect(cellX,cellY,496,222,18)
      sheet.fillStyle=voxel?'#ede1ca':'#dbeae1'
      sheet.fill()
      sheet.drawImage(canvas,cellX+104,cellY-24,width,270)
      label(voxel?'VOXEL':'LOW POLY',cellX+14,cellY+204,'bold 15px sans-serif')
      return canvas.toDataURL('image/webp',.93).split(',')[1]
    },{data:Buffer.from(glb).toString('base64'),style,i,recipe})
    await writeFile(dir+'/'+entry.id+'.webp',Buffer.from(url,'base64'))
  }
  const [sheet,sprite]=await page.evaluate(()=>{
    label('Original recipes',1105,1980,'bold 48px Georgia,serif')
    label('8 cat coats and 6 dog coats',1105,2041,'29px sans-serif')
    label('Each pair shares a seed and a body shape.',1105,2094,'26px sans-serif')
    label('Models scaled individually for comparison.',1105,2140,'26px sans-serif')
    return [sheet.canvas.toDataURL(),sprite.canvas.toDataURL('image/webp',.93)].map(v=>v.split(',')[1])
  })
  await writeFile(dir+'/coats.png',Buffer.from(sheet,'base64'))
  await writeFile(new URL('presets.webp',import.meta.url),Buffer.from(sprite,'base64'))
  await writeFile(dir+'/manifest.json',JSON.stringify(rows,null,2)+'\n')
} finally {await browser.close()}
