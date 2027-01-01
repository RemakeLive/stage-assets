import {chromium} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
try{
  const page=await browser.newPage()
  const breeze=process.argv.includes('--breeze')
  const shot=await readFile(breeze?'test-results/breeze/live-path.png':'test-results/hanami-camera-1080-6000.png')
  const cover=await page.evaluate(async bytes=>{
    const img=new Image()
    img.src='data:image/png;base64,'+bytes
    await img.decode()
    const c=document.createElement('canvas')
    c.width=1280;c.height=720
    const ctx=c.getContext('2d')
    if(!ctx)throw Error('Missing canvas context')
    ctx.drawImage(img,0,0,c.width,c.height)
    return c.toDataURL('image/webp',.91).split(',')[1]
  },shot.toString('base64'))
  await writeFile(breeze?'public/assets/hanami-breeze.webp':'public/assets/hanami-park.webp',Buffer.from(cover,'base64'))
}finally{await browser.close()}
