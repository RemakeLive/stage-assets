import type {CameraDocument,TestGLB} from './types.mjs'
import {ensureDownloads} from '../downloads.mjs'
import {chromium} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'
import {shaders} from './shaders.mjs'

await ensureDownloads()
const url=process.env.STAGE_URL??'http://127.0.0.1:4187/?view=scene'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({locale:'es-ES',viewport:{width:1440,height:940}})
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const ready=()=>page.locator('main[aria-busy="false"]').waitFor({timeout:60000})
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await page.goto(url)
  await ready()
  await page.context().setOffline(true)
  await page.getByLabel('Abrir documento').setInputFiles('dist/assets/hanami-light.stage.json')
  await page.locator('input[type=range][max="22000"]').first().waitFor()
  await ready()
  await button('Mundo').click()
  const seek=page.getByLabel('Buscar en la escena')
  async function sample(label:string){
    await ready()
    await seek.fill('6000')
    await page.evaluate(()=>new Promise<void>(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
    const image=await page.locator('main canvas').screenshot({path:'test-results/hanami-effects-'+label+'.png'})
    assert.ok(image.length>50000)
    console.log(label,sha256(image))
    return sha256(image)
  }
  const plain=await sample('plain')
  for(const {name,fragment} of shaders()){
    await page.getByLabel('Importar shader ZIP').setInputFiles('public/assets/'+name)
    await page.getByText(name,{exact:true}).waitFor()
    assert.notEqual(await sample(name.slice(7,-4)),plain)
    const download=page.waitForEvent('download',{timeout:60000})
    await button('Exportar Stage').click()
    const file:CameraDocument=JSON.parse(await readFile(await (await download).path(),'utf8'))
    const pack=file.scenes[0].layers[0].props.shaderPack
    assert.ok(pack)
    assert.equal(pack.fragment,fragment)
    assert.equal(pack.name,name)
    await button('Quitar shader').click()
    await page.getByText(name,{exact:true}).waitFor({state:'hidden'})
    assert.equal(await sample('restored'),plain)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
