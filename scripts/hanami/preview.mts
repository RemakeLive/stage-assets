import type {} from '../../src/capture.js'
import type {XYZ} from '../../sdk/shared/types.mjs'
import type {Catalog,BotanicalEntry} from './types.mjs'
type Capture=NonNullable<Parameters<Window['capture']>[1]>
import {chromium} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
import {trees} from './tree.mjs'
const {assets}:Catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
const rows:Pick<BotanicalEntry,'id'|'recipe'|'placement'>[]=process.argv.includes('--trees')?trees:assets.filter(a=>a.id.startsWith('hanami-'))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
 '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e.message))
  await page.route('**/assets/hanami-*.glb',route=>route.fulfill({
    path:'public'+new URL(route.request().url()).pathname,contentType:'model/gltf-binary'
  }))
  await page.goto('http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(()=>typeof window.capture==='function')
  for(const {id,recipe,placement} of rows){
    const opts:Capture=recipe?{direction:[.25,.15,1],padding:1.04,sunDirection:[-3,5,6]}:{}
    const run=async (params:Capture)=>Buffer.from(await page.evaluate(([id,opts])=>window.capture(id,opts),[id,params] as [string,Capture]),'base64')
    if(process.argv.includes('--details')){
      if(!recipe||!['sakura','pine','oak'].includes(id.split('-').at(-1)??''))continue
      const h=recipe.height,view:Capture={...opts,position:placement,width:900,height:900,format:'png'}
      const views:[string,XYZ,XYZ,number][]=[
        ['study',[.55*h,.69*h,2.25*h],[0,.5*h,0],33],
        ['detail',[.29*h,.43*h,.86*h],[0,.54*h,0],23]
      ]
      for(const [key,eye,target,fov] of views){
        await writeFile('test-results/'+id+'-'+key+'.png',await run({...view,eye,target,fov}))
      }
      continue
    }
    await writeFile('public/assets/'+id+'.webp',await run(opts))
    if(!recipe)continue
    const frame=await run({...opts,width:900,height:900,format:'png'})
    await writeFile('test-results/'+id+'.png',frame)
    console.log(id)
  }
}finally{await browser.close()}
