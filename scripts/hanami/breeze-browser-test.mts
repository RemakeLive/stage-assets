declare const window:Window & {park:import('./breeze-view.mjs').ParkAPI}
import type {CameraDocument,TestGLB} from './types.mjs'
import {measure} from './breeze-bench.mjs'
import {chromium} from '@playwright/test'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'

const dir='test-results/breeze/'
const filename='dist/recipes/breeze.html'
const base=process.env.CATALOG_URL??'http://127.0.0.1:4191/'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1360,height:940}})
  page.setDefaultTimeout(90000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const ready=()=>page.waitForFunction(()=>!!window.park)
  const snap=async(t:number,name:string)=>{
    const data=await page.evaluate(t=>{
      window.park.draw(t/1000)
      const canvas=document.querySelector<HTMLCanvasElement>('#screen')
      if(!canvas)throw Error('Missing canvas')
      return canvas.toDataURL().split(',')[1]
    },t)
    const png=Buffer.from(data,'base64')
    assert.ok(png.length>30000)
    await writeFile(dir+name+'.png',png)
    return sha256(png)
  }
  if(process.argv.includes('--measure')){
    await page.goto(new URL('recipes/breeze.html',base).href)
    await ready()
    await page.context().setOffline(true)
    for(const mode of ['fine','light']){
      await page.selectOption('#quality',mode)
      await page.evaluate(()=>window.park.resolution(640,360))
      await measure(page,mode,true)
    }
  }else if(process.argv.includes('--references')){
    await page.goto(new URL('recipes/breeze.html',base).href)
    await page.context().setOffline(true)
    await ready()
    const doc:CameraDocument=JSON.parse(await readFile('dist/assets/hanami-breeze.stage.json','utf8'))
    for(const {at} of doc.scenes[0].layers[0].props.shots){
      const ms=Math.round(Math.floor(at*24/1000)*1000/24)
      await snap(ms,'../breeze-frame-'+ms)
    }
    for(const [name,ms] of Object.entries({path:6000,pond:12100,late:16400,on:9650}))await snap(ms,'live-'+name)
    console.log('Film references and high stills')
    await page.evaluate(()=>window.park.resolution(640,360))
    const seen=new Set()
    for(let i=0;i<24;i++)seen.add(await snap(8400+Math.round(i*1000/12),'live'+i))
    assert.equal(seen.size,24)
    console.log('24 unique live frames')
  }else{
    await page.goto(base)
    await page.getByRole('link',{name:'Hanami garden'}).click()
    const download=async (selector:string)=>{
      const [item]=await Promise.all([page.waitForEvent('download'),page.click(selector)])
      return readFile(await item.path())
    }
    const html=await download('[download="Breeze.html"]')
    assert.equal(sha256(html),sha256(await readFile(filename)))
    await page.getByLabel('Open animated park').click()
    await ready()
    await page.context().setOffline(true)
    const layout=async (name:string)=>{
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:dir+name+'.png',fullPage:true})
    }
    await layout('desktop')
    await page.click('#play')
    await page.waitForFunction(()=>Number(document.querySelector<HTMLInputElement>('#scrub')?.value)>6100)
    await page.click('#play')
    const scrub=(t:number)=>page.fill('#scrub',String(t))
    const pixels=()=>page.evaluate(()=>{const c=document.querySelector<HTMLCanvasElement>('#screen');if(!c)throw Error('Missing screen');return c.toDataURL()}).then(data=>sha256(Buffer.from(data)))
    await scrub(9650)
    const reference=await pixels()
    await scrub(17500)
    await scrub(9650)
    assert.equal(await pixels(),reference)
    await scrub(1200)
    await scrub(9650)
    assert.equal(await pixels(),reference)
    await page.selectOption('#mode','off')
    await snap(9650,'live-off')
    const still=await pixels()
    assert.notEqual(still,reference)
    console.log('Wind off and paused')
    await page.selectOption('#mode','steady')
    assert.notEqual(await pixels(),still)
    await page.selectOption('#mode','gust')
    assert.equal(await pixels(),reference)
    const shot=await download('#still')
    assert.equal(shot.readUInt32BE(16),1280)
    await page.selectOption('#quality','light')
    assert.equal(await page.locator('#screen').evaluate(c=>c instanceof HTMLCanvasElement&&c.width),832)
    await page.click('#view')
    const start=await pixels()
    await page.mouse.move(360,320)
    await page.mouse.down()
    await page.mouse.move(560,340)
    await page.mouse.up()
    assert.notEqual(await pixels(),start)
    await page.click('#view')
    await page.selectOption('#quality','fine')
    assert.equal(await pixels(),reference)
    await page.setViewportSize({width:390,height:844})
    await page.goto('about:blank')
    await page.setContent(html.toString('utf8'))
    await ready()
    assert.equal(await page.inputValue('#quality'),'light')
    await layout('mobile')
    await scrub(9650)
    assert.equal((await download('#still')).readUInt32BE(16),832)
    console.log('Catalog, download, offline mobile, controls, orbit and deterministic replay',reference)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
