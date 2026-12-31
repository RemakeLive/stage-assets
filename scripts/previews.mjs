import {chromium} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
import {views} from '../src/views.js'
const catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
const rows=catalog.assets.filter(a=>!process.argv[2]||a.id.startsWith(process.argv[2]))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:[
  '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:640,height:480}})
  await page.goto('http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(()=>typeof window.capture==='function')
  for(const a of rows){
    const data=await page.evaluate(([id,direction])=>window.capture(id,{direction}),[a.id,views[a.id]])
    await writeFile('public/assets/'+a.preview,Buffer.from(data,'base64'))
    console.log(a.id)
  }
  const showScene=!process.argv[2]||'costa-paseo'.startsWith(process.argv[2])
  if(showScene){
    const data=await page.evaluate(()=>window.capture('costa-paseo',{prefab:true,sky:true,photo:true,sunDirection:[-4,5,3],width:1440,height:680,eye:[-10,4.6,12],target:[0,1.95,-10],fov:37}))
    await writeFile('public/assets/costa-paseo.webp',Buffer.from(data,'base64'))
  }
  console.log('Rendered',rows.length+Number(showScene),'WebP previews')
}finally{await browser.close()}
