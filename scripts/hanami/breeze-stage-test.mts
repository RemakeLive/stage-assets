import type {CameraDocument,TestGLB,Validation} from './types.mjs'
import {must} from '../../sdk/shared/types.mjs'
import {ensureDownloads} from '../downloads.mjs'
// Capture the shipped Stage document through the unmodified 3D editor.
import {measure} from './breeze-bench.mjs'
import {chromium} from '@playwright/test'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'

await ensureDownloads()
const dir='test-results/breeze/'
await mkdir(dir,{recursive:true})
const source='dist/assets/hanami-breeze.stage.json'
const doc:CameraDocument=JSON.parse(await readFile(source,'utf8'))
const props=(d:CameraDocument)=>d.scenes[0].layers[0].props
const off=structuredClone(doc)
off.name='Breeze · still air control'
props(off).objects=props(off).objects.filter(o=>o.parent!=='petals')
for(const o of props(off).objects)delete o.keys
await writeFile(dir+'still.stage.json',JSON.stringify(off))
const before:CameraDocument=JSON.parse(await readFile('dist/assets/hanami-camera.stage.json','utf8'))
// Keep the former geometry and animation. Only match its camera path.
props(before).shots=props(doc).shots
await writeFile(dir+'prior.stage.json',JSON.stringify(before))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({locale:'es-ES',viewport:{width:1600,height:960}})
  const errors:string[]=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(process.env.STAGE_URL??'http://127.0.0.1:4187/?view=scene')
  const ready=()=>page.locator('main[aria-busy="false"]').waitFor()
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const canvas=page.locator('main canvas')
  const slider=page.getByLabel('Buscar en la escena')
  await ready()
  await page.addStyleTag({content:'.scene-stage .viewport{width:640px!important;height:360px!important}'})
  await page.context().setOffline(true)
  async function open(path:string){
    const old=await canvas.elementHandle()
    await page.getByLabel('Abrir documento').setInputFiles(path)
    await old.waitForElementState('hidden')
    await old.dispose()
    await page.waitForFunction(()=>document.querySelector<HTMLInputElement>('input[aria-label="Buscar en la escena"]')?.max==='22000')
    await ready()
    assert.deepEqual(await canvas.evaluate(c=>c instanceof HTMLCanvasElement&&[c.width,c.height]),[640,360])
  }
  async function snap(t:number,name:string){
    await slider.fill(String(t))
    await page.evaluate(()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    const bounds=must(await canvas.boundingBox(),'canvas bounds')
    const data=await page.screenshot({path:dir+name+'.png',clip:{x:Math.round(bounds.x),y:Math.round(bounds.y),width:640,height:360}})
    assert.ok(data.length>30000)
    return sha256(data)
  }
  if(process.argv.includes('--measure')){
    for(const [label,path] of [['old',dir+'prior.stage.json'],['new',source]]){
      await open(path)
      await measure(page,label,false)
    }
  }else if(process.argv.includes('--shadows')){
    // Look down at the static path from BELOW the crown. Animate only tree
    // 14, excluding petals and every other tree, to isolate its cast shadow.
    const path=structuredClone(off)
    for(const o of props(path).objects)if(o.id.startsWith('tree-14-joint-')){
      const src=props(doc).objects.find(p=>p.id===o.id)
      if(src?.keys)o.keys=src.keys
    }
    const angle={from:[.59,1.18,4.74],to:[.59,0,4.54],fov:47}
    props(path).shots=[{at:0,...angle},{at:21999,...angle}]
    await writeFile(dir+'shadow.stage.json',JSON.stringify(path))
    await open(dir+'shadow.stage.json')
    const a=await snap(4500,'shadow-a')
    const b=await snap(6500,'shadow-b')
    assert.notEqual(a,b)
    assert.equal(await snap(4500,'shadow-repeat'),a)
    const sheet=await page.evaluate(async images=>{
      const c=document.createElement('canvas')
      c.width=1280;c.height=360
      for(const [i,data] of images.entries()){
        const img=new Image()
        img.src='data:image/png;base64,'+data
        await img.decode()
        const context=c.getContext('2d')
        if(!context)throw Error('Missing frame context')
        context.drawImage(img,i*640,0)
      }
      return c.toDataURL('image/webp',.95).split(',')[1]
    },await Promise.all(['a','b'].map(k=>readFile(dir+'shadow-'+k+'.png','base64'))))
    await writeFile('docs/hanami/breeze-shadows.webp',Buffer.from(sheet,'base64'))
    console.log('Only the entrance tree moves above the camera. Path shadow hashes',a,b)
    assert.deepEqual(errors,[])
  }else if(process.argv.includes('--contacts')){
    const proof=structuredClone(doc)
    proof.name='Breeze · surface contacts'
    const angles=[
      {from:[3.73,.14,-.99],to:[3.61,-.08,-1.52],fov:34},
      {from:[.69,.4,7.07],to:[.68,.13,6.59],fov:38}
    ]
    props(proof).shots=[{at:0,...angles[0]},{at:14999,...angles[0]},
      {at:15000,cut:true,...angles[1]},{at:21999,...angles[1]}]
    await writeFile(dir+'contacts.stage.json',JSON.stringify(proof))
    await open(dir+'contacts.stage.json')
    for(const t of [11500,11600,11900,18600,18900,19200])await snap(t,'contact-'+t)
    assert.deepEqual(errors,[])
    console.log('6 native contact frames')
    process.exitCode=0
  }else{
    const times=Array.from({length:24},(_,i)=>8400+Math.round(i*1000/12))
    await open(source)
    await button('Reproducir').click()
    await page.waitForFunction(()=>Number(document.querySelector<HTMLInputElement>('input[aria-label="Buscar en la escena"]')?.value)>400)
    await button('Pausar').click()
    await ready()
    const a=await snap(9650,'seek')
    await snap(17600,'late')
    assert.equal(await snap(9650,'reverse'),a)
    await snap(6000,'after-path')
    assert.equal(await snap(9650,'forward'),a)
    const download=page.waitForEvent('download')
    await button('Exportar Stage').click()
    const raw=await readFile(await (await download).path())
    const saved:CameraDocument=JSON.parse(raw.toString())
    assert.ok(raw.length<64*1024*1024)
    for(const k of ['objects','shots','lighting','atmosphere','shaderPack'] as const)
      assert.equal(sha256(Buffer.from(JSON.stringify(props(saved)[k]))),sha256(Buffer.from(JSON.stringify(props(doc)[k]))),k)
    await writeFile(dir+'resaved.stage.json',raw)
    await open(dir+'resaved.stage.json')
    assert.equal(await snap(9650,'reopen'),a)
    console.log('Offline play, forward, reverse, export and reopen',raw.length,a)
    await open(dir+'still.stage.json')
    const b=await snap(8400,'off')
    assert.notEqual(b,a)
    assert.equal(await snap(10400,'still-end'),b)
    console.log('Wind off matches at 8.4 and 10.4 s',b)
    for(const [label,path] of [['prior',dir+'prior.stage.json'],['stage',source]]){
      await open(path)
      await snap(6000,label+'-path')
      const images=new Set()
      for(const [i,t] of times.entries())images.add(await snap(t,label+i))
      assert.equal(images.size,24)
      console.log(label,images.size,'unique locked-camera Stage frames')
    }
    assert.deepEqual(errors,[])
  }
}finally{await browser.close()}
