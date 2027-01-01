import type {CameraDocument,TestGLB} from './types.mjs'
import type {Catalog,Recipe} from './types.mjs'
import type {Locator} from '@playwright/test'
import {chromium} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'
import {shaders} from './shaders.mjs'
import {grow} from './tree.mjs'

const base=process.env.CATALOG_URL??'http://127.0.0.1:4191/'
const {projects,assets}:Catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'
]})
try{
  const page=await browser.newPage({viewport:{width:1360,height:940}})
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.location().url+' '+m.text())})
  const shot=(name:string)=>page.screenshot({path:'test-results/hanami-'+name+'.png'})
  const width=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const download=async (el:Locator)=>{
    const [item]=await Promise.all([page.waitForEvent('download'),el.click()])
    return readFile(await item.path())
  }
  await page.goto(base)
  await page.getByRole('link',{name:'Hanami garden'}).click()
  const parks=page.locator('.hanami')
  await parks.locator('img').evaluate(img=>{if(!(img instanceof HTMLImageElement))throw Error('Missing image');return img.decode()})
  await shot('catalog')
  const choose=page.getByLabel('Art style')
  for(const p of projects.slice(12)){
    const file=await download(parks.locator('[download="'+p.file+'"]'))
    assert.equal(sha256(file),p.sha256)
  }
  for(const {name,bytes} of shaders())
    assert.equal(sha256(await download(parks.locator('[download="'+name+'"]'))),sha256(bytes))
  const html=await download(parks.locator('[download="Hanami.html"]'))
  assert.equal(sha256(html),sha256(await readFile('dist/recipes/hanami.html')))
  for(const key of ['hanami-sakura','hanami-voxel-sakura']){
    const row=assets.find(a=>a.id===key)
    assert.ok(row)
    await choose.selectOption(row.style)
    await page.getByRole('button',{name:'Trees',exact:true}).click()
    assert.equal(await page.locator('article').count(),7)
    await page.getByRole('button',{name:'Preview '+row.name,exact:true}).click()
    await page.getByText('Loading model…').waitFor({state:'hidden'})
    assert.equal(await page.getByText('Interactive preview is unavailable.').count(),0)
    assert.equal(sha256(await download(page.getByRole('link',{name:'Download GLB'}))),row.sha256)
    await shot(key.slice(7)+'-preview')
    await page.keyboard.press('Escape')
    await page.setViewportSize({width:390,height:844})
    await width()
  }
  await choose.selectOption('All')
  await page.evaluate(()=>scrollTo(0,0))
  await width()
  await shot('mobile')
  await parks.getByRole('button').click()
  assert.equal(await page.locator('article').count(),23)
  await page.getByLabel('Search assets').fill('')
  await parks.getByText('Grow a tree').click()
  await page.waitForURL('**/recipes/hanami.html')
  await page.context().setOffline(true)
  const ctrl=(id:string)=>page.locator('#'+id)
  const ready=async()=>page.waitForFunction(()=>document.querySelector('#stats')?.textContent?.includes('tris')&&document.querySelector<HTMLButtonElement>('#save')?.disabled===false)
  await ready()
  await width()
  await shot('nursery-mobile')
  const first=await download(ctrl('save'))
  const second=await download(ctrl('save'))
  assert.equal(sha256(first),sha256(second))
  await ctrl('wind').click()
  await ctrl('style').selectOption('Voxel')
  await ready()
  await ctrl('preset').selectOption('pine-slim')
  await ready()
  await ctrl('season').selectOption('winter')
  await ready()
  await ctrl('lite').check()
  await ready()
  await ctrl('seed').fill('146')
  await ctrl('seed').press('Tab')
  await ready()
  const recipe=await download(ctrl('recipe'))
  const input:Recipe=JSON.parse(recipe.toString())
  assert.deepEqual([input.seed,input.species,input.season,input.lite,input.voxel],[146,'pine','winter',true,true])
  const exported=await download(ctrl('save'))
  const node=await grow(input)
  const stats=(b:Buffer)=>{
    const json:TestGLB=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
    assert.ok(json.images.every(i=>i.bufferView>=0&&!i.uri))
    return [json.accessors.map(a=>a.count),json.images.map(i=>i.name),json.samplers]
  }
  assert.deepEqual(stats(exported),stats(node.glb))
  assert.equal(sha256(exported),node.entry.sha256)
  console.log('Winter pine',exported.length,'GLB bytes, Node identity',sha256(exported)===node.entry.sha256)
  await page.setViewportSize({width:1360,height:940})
  await ctrl('preset').selectOption('oak')
  await ready()
  assert.notEqual(sha256(exported),sha256(await download(ctrl('save'))))
  await ctrl('file').setInputFiles({name:'pine.json',mimeType:'application/json',buffer:recipe})
  await page.waitForFunction(()=>document.querySelector<HTMLSelectElement>('#species')?.value==='pine')
  await ready()
  assert.equal(sha256(await download(ctrl('save'))),sha256(exported))
  await width()
  await shot('nursery-voxel')
  await page.setContent(html.toString())
  await ready()
  await width()
  await shot('nursery')
  assert.deepEqual(errors,[])
  console.log('Five project downloads, both catalogs and offline editor passed desktop and phone layouts')
}finally{await browser.close()}
