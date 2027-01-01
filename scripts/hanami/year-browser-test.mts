import type {CameraDocument,TestGLB} from './types.mjs'
declare const year:import('./year-view.mjs').YearAPI
import type {Plan} from './year-life.mjs'
import type {Stock} from './year-data.mjs'
import {chromium} from '@playwright/test'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'

const dir='test-results/year/'
await mkdir(dir,{recursive:true})
const validator:import('./types.mjs').Validation=createRequire(new URL('../../test-results/validation/package.json',import.meta.url))('gltf-validator')
const base=process.env.CATALOG_URL??'http://127.0.0.1:4191/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1440,height:980}})
  const errors:string[]=[]
  p.setDefaultTimeout(120000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  async function download(selector:string){
    const [d]=await Promise.all([p.waitForEvent('download'),p.click(selector)])
    return readFile(await d.path())
  }
  const pixels=()=>p.evaluate(()=>{const c=document.querySelector<HTMLCanvasElement>('#screen');if(!c)throw Error('Missing screen');return c.toDataURL()}).then(data=>sha256(Buffer.from(data)))
  const scrub=(d:number)=>p.fill('#scrub',String(d))
  const snap=(name:string)=>p.screenshot({path:dir+name+'.png',fullPage:false})
  const layout=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth).then(ok=>assert.ok(ok))
  const select=(key:string,k:string)=>p.selectOption('#'+key,k)
  const verify=async(b:Buffer,name:string)=>{
    const {issues}=await validator.validateBytes(b)
    assert.ok(b.length<8*1024*1024)
    assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,3)))
    const doc:TestGLB=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
    assert.ok(!doc.extensionsRequired?.length)
    await writeFile(dir+name+'.glb',b)
    console.log('Valid GLB',name,b.length,doc.meshes.length)
    return doc
  }
  await p.goto(base)
  await p.getByRole('link',{name:'Hanami garden'}).click()
  await p.getByLabel('Open annual garden').locator('img').evaluate(i=>{if(!(i instanceof HTMLImageElement))throw Error('Image required');return i.decode()})
  await snap('catalog')
  const html=await download('[download="Hanami-Year.html"]')
  assert.equal(sha256(html),sha256(await readFile('dist/recipes/year.html')))
  const project=await download('[download="hanami-year.stage.json"]')
  assert.equal(sha256(project),sha256(await readFile('dist/assets/hanami-year.stage.json')))
  await p.getByLabel('Open annual garden').click()
  await p.waitForFunction(()=>!!window.year)
  await p.context().setOffline(true)
  await layout()
  await snap('desktop')
  await select('quality','light')
  await p.evaluate(()=>{year.resize(640,360);year.draw()})
  const bare=await download('#wood')
  const anchors:Stock=JSON.parse((await download('#sites')).toString())
  assert.equal(anchors.anchors.length,702)
  assert.equal(sha256(bare),anchors.sha256)
  await verify(bare,'root')
  const original=await pixels()
  await p.click('#flowers')
  assert.equal(await p.textContent('#flowers-count'),'0')
  assert.notEqual(await pixels(),original)
  await p.click('#flowers')
  assert.equal(await pixels(),original)
  const before=await p.evaluate(()=>year.garden.trees.get('tree-15')?.natural.counts?.flowers)
  await p.click('#pick')
  const box=await p.locator('#screen').boundingBox()
  assert.ok(box)
  await p.mouse.click(box.x+.264*box.width,box.y+.118*box.height)
  const plan:Plan=JSON.parse((await download('#save')).toString())
  const [entry]=Object.entries(plan.trees).filter(([,cfg])=>cfg.removed?.length)
  assert.ok(entry,'Must hit a removable cluster')
  const [id,config]=entry
  assert.ok(config.removed)
  assert.match(config.removed[0],/^natural\/flowers\//)
  console.log('Detached',id,config.removed[0])
  if(id==='tree-14')assert.equal(await p.evaluate(()=>year.garden.trees.get('tree-15')?.natural.counts?.flowers),before)
  const n=Number(await p.textContent('#flowers-count'))
  await select('style','voxel')
  assert.match(await p.textContent('#summary')??'',/· 0 removed/)
  await select('style','natural')
  assert.match(await p.textContent('#summary')??'',/· 1 removed/)
  await p.click('#pick')
  await p.click('#restore')
  assert.equal(await p.locator('#pick').evaluate(b=>b.classList.contains('active')),false)
  assert.equal(Number(await p.textContent('#flowers-count')),n+1)
  await p.locator('#file').setInputFiles({name:'Garden.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(plan))})
  await p.waitForFunction(()=>document.getElementById('hint')?.textContent==='Garden plan loaded.')
  assert.equal(Number(await p.textContent('#flowers-count')),n)
  await p.click('#restore')
  await select('tree','tree-14')
  const bloom=await verify(await download('#export'),'spring')
  assert.ok(bloom.nodes.some(n=>n.name==='flowers'))
  const monthHashes=[]
  for(const d of [0,33,70,89,110,138,165,178,200,238,278,312,342,364.99]){
    await scrub(d)
    monthHashes.push(await pixels())
  }
  assert.equal(new Set(monthHashes).size,monthHashes.length)
  await p.evaluate(()=>year.draw(365))
  assert.equal(await pixels(),monthHashes[0])
  for(const [d,i] of [[312,11],[178,7],[89,3],[238,9],[0,0]]){
    await scrub(d)
    assert.equal(await pixels(),monthHashes[i],'Date '+d)
  }
  assert.equal(sha256(await download('#wood')),sha256(bare))
  console.log('Year replay',monthHashes[0],monthHashes[3])
  const litter=await p.evaluate(()=>{
    year.draw(94)
    const test=()=>{
      const present=[]
      for(const {mesh,refs,kind} of year.garden.pools.values())
        if(refs.slice(0,mesh.count).some(r=>r.id==='tree-14'&&r.layer==='litter'&&r.i===4))present.push(kind)
      return present.sort()
    }
    const before=test()
    year.load({...year.plan(),trees:{'tree-14':{removed:['natural/litter/4/petal']}}})
    const after=test()
    year.load({...year.plan(),trees:{}})
    return {before,after}
  })
  assert.deepEqual(litter,{before:['leaf','petal'],after:['leaf']})
  await scrub(0)
  await p.click('#play')
  await p.waitForFunction(()=>year.plan().day>1)
  await p.click('#play')
  await p.fill('#warmth','3')
  await p.click('#bloom')
  assert.ok(await p.evaluate(()=>year.plan().day<84))
  await p.fill('#offset','12')
  await p.click('#bloom')
  assert.ok(await p.evaluate(()=>year.plan().day>88))
  await p.click('#reset')
  await select('tree','tree-23')
  await scrub(287)
  assert.ok(Number(await p.textContent('#fruit-count'))>0)
  await verify(await download('#export'),'oak')
  await select('tree','tree-24')
  await scrub(12)
  assert.ok(Number(await p.textContent('#leaves-count'))>300)
  await select('style','voxel')
  await verify(await download('#export'),'winter-pine')
  async function exposed(day:number,id:string,layer:string){
    await select('tree',id)
    await scrub(day)
    const count=await p.evaluate(({id,layer})=>{
      const tree=year.garden.trees.get(id)
      if(!tree)throw Error('Missing tree '+id)
      const {stock,parent}=tree.voxel
      const inverse=parent.matrix.clone().invert(),local=parent.matrix.clone()
      let n=0
      for(const {mesh,refs} of year.garden.pools.values())for(let j=0;j<mesh.count;j++){
        const ref=refs[j]
        if(ref.id!==id||ref.layer!==layer)continue
        mesh.getMatrixAt(j,local)
        const pos=local.premultiply(inverse).elements.slice(12,15)
        const site=stock.anchors[ref.i],normal=stock.outward?.[ref.i]
        if(!normal||pos.some((x,k)=>Math.abs(x-site[k+1]-.5*site[5]*normal[k])>.00001))
          throw Error('Enclosed organ')
        n++
      }
      return n
    },{id,layer})
    assert.ok(count>10)
    console.log('Exposed voxel organs',id,layer,count)
  }
  await exposed(117,'tree-24','flowers')
  await exposed(287,'tree-24','fruit')
  await exposed(287,'tree-23','fruit')
  await select('view','focus')
  await select('view','tour')
  await scrub(180)
  await select('view','free')
  const start=await pixels()
  await p.mouse.move(box.x+100,box.y+150)
  await p.mouse.down();await p.mouse.move(box.x+240,box.y+185);await p.mouse.up()
  assert.notEqual(start,await pixels())
  console.log('Climate, selection, tour and free orbit')
  await p.setViewportSize({width:390,height:844})
  await p.goto('about:blank')
  await p.setContent(html.toString('utf8'))
  await p.waitForFunction(()=>!!window.year)
  await layout()
  assert.equal(await p.inputValue('#quality'),'light')
  await p.screenshot({path:dir+'mobile.png',fullPage:true})
  await select('style','voxel')
  await p.click('#color')
  await layout()
  const png=await download('#png')
  assert.equal(png.readUInt32BE(16),800)
  await verify(await download('#export'),'mobile-voxel')
  assert.deepEqual(errors,[])
  console.log('Downloaded offline HTML, mobile layout and GLB checks passed')
}finally{await browser.close()}
