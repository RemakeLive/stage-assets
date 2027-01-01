// SPDX-License-Identifier: MIT
import {chromium} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'
import {bundle} from './portable.mjs'
import {presets,profiles,generateVariant,sha256} from '../fauna/index.mjs'

const dir='test-results/pets'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage()
  await page.setContent('<canvas id="preview"></canvas>')
  await page.addScriptTag({content:await bundle('viewer.mjs')})
  await page.evaluate(({total,species})=>{
    window.view=PetStudio.viewer(document.getElementById('preview'))
    view.resize(640,600)
    function surface(width,height) {
      const canvas=document.createElement('canvas')
      canvas.width=width;canvas.height=height
      return canvas.getContext('2d')
    }
    window.sheet=surface(2120,210+Math.ceil(total/4)*310)
    window.sprite=surface(7*160,Math.ceil(total*2/7)*160)
    sheet.fillStyle='#f7f4eb'
    sheet.fillRect(0,0,2120,sheet.canvas.height)
    window.label=(str,x,y,font,color='#1e413c')=>{
      sheet.fillStyle=color;sheet.font=font;sheet.fillText(str,x,y)
    }
    label('Pet Studio',52,88,'bold 74px Georgia,serif')
    label('STAGE    /    '+species+' SPECIES     •     '+total+' PATTERNS     •     CC0',1350,75,'bold 24px sans-serif')
    label('Low poly on the left, voxel on the right. Each pair uses the same palette and seed.',54,140,'24px sans-serif')
  },{total:presets.length,species:profiles.length})
  const rows=[]
  for(const [i,preset] of presets.entries()) for(const style of ['lowpoly','voxel']) {
    const {glb,entry,recipe}=generateVariant({...preset,style})
    rows.push({...entry,recipe,sha256:await sha256(glb)})
    const url=await page.evaluate(async ({data,i,style,recipe:r,count,title})=>{
      const canvas=document.getElementById('preview')
      await view.show(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))
      const voxel=style==='voxel'
      const k=voxel?count+i:i
      sprite.drawImage(canvas,160*(k%7),160*Math.floor(k/7)+5,160,150)
      const x=42+i%4*510
      const y=214+Math.floor(i/4)*310
      if(!voxel) label(r.species[0].toUpperCase()+r.species.slice(1)+'   /   '+title,x+4,y-16,'bold 25px sans-serif')
      const cellX=x+(voxel?249:0)
      sheet.save()
      sheet.beginPath()
      sheet.roundRect(cellX,y,244,242,20)
      sheet.fillStyle=voxel?'#ede1ca':'#dbeae1'
      sheet.fill()
      sheet.clip()
      sheet.drawImage(canvas,cellX,y+7,244,229)
      sheet.restore()
      return canvas.toDataURL('image/webp',.93).split(',')[1]
    },{data:Buffer.from(glb).toString('base64'),style,i,recipe,count:presets.length,
      title:profiles.find(p=>p.species===recipe.species).patternLabels[recipe.pattern]??recipe.pattern})
    await writeFile(dir+'/'+entry.id+'.webp',Buffer.from(url,'base64'))
  }
  const [sheet,sprite]=await page.evaluate(()=>{
    label('Rendered from exported GLBs   /   Scaled individually',1190,sheet.canvas.height-45,'bold 23px sans-serif')
    return [sheet.canvas.toDataURL(),sprite.canvas.toDataURL('image/webp',.93)].map(v=>v.split(',')[1])
  })
  await writeFile(dir+'/coats.png',Buffer.from(sheet,'base64'))
  await writeFile(new URL('presets.webp',import.meta.url),Buffer.from(sprite,'base64'))
  await writeFile(dir+'/manifest.json',JSON.stringify(rows,null,2)+'\n')
} finally {await browser.close()}
