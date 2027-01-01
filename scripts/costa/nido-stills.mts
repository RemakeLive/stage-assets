import type {CameraView} from "../../src/catalog.js"
// 16:9 photographs for detail review. Use the same editable prefab as the
// gallery, with contact occlusion and a low sun from the terrace.
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from '@playwright/test'
const photos:CameraView[]=[
  ['sofa',[-1.54,1.179,3.358],[-4.89,1.074,1.637],54],
  ['joinery',[-4.439,1.55,-2.338],[-2.061,1.288,-3.621],57],
  ['shower',[2.478,1.648,-1.279],[4.49,1.192,-3.693],56],
  ['textiles',[2.342,1.191,3.302],[4.718,1.092,1.495],59],
  ['vanity',[2.671,1.375,-2.943],[2.021,1.04,-3.812],53],
  ['loggia',[-1.662,1.519,5.483],[-5.586,1.269,5.203],54],
]
const options=process.argv.slice(2)
const proof=options.includes('--proof')
const dir=proof?'test-results':'docs/nido'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.goto(process.env.PREVIEW_URL??'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(()=>typeof window.capture==='function')
  for(const [id,eye,target,fov] of photos){
    if(options.some(x=>!x.startsWith('--'))&&!options.includes(id))continue
    const opts:Parameters<Window["capture"]>[1]={width:proof?480:1920,height:proof?270:1080,prefab:true,sky:true,
      photo:!proof,format:proof?'png':'webp',interior:true,sunDirection:[-2,3,6],eye,target,fov}
    const raw=await page.evaluate(o=>window.capture('costa-nido',o),opts)
    const file=dir+'/room-'+id+'.'+opts.format
    await writeFile(file,Buffer.from(raw,'base64'))
    console.log(file)
  }
}finally{await browser.close()}
