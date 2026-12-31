import {ensureDownloads} from '../downloads.mjs'
// Native Stage editor, offline after the shell loads. No GLB or shader fetches.
import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {accessor} from '../accessor.mjs'
import {sha256} from '../costa/export.mjs'
import {yearStage} from './year-stage.mjs'
import {readPlan,settings} from './year-life.mjs'
import {buildYear} from './year-data.mjs'
import {measure} from './year-bench.mjs'
import {shots} from './year-camera.mjs'

await ensureDownloads()
const arg=process.argv.indexOf('--plan')
const dir=arg<0?'test-results/year/':'test-results/year/custom/'
await mkdir(dir,{recursive:true})
const plan=arg<0?settings():readPlan(JSON.parse(await readFile(process.argv[arg+1])),await buildYear())
const {entry,bytes}=await yearStage(plan)
const file=arg<0?'dist/assets/'+entry.file:'test-results/year/custom.stage.json'
assert.equal(sha256(await readFile(file)),sha256(bytes))
const doc=JSON.parse(bytes)
const props=d=>d.scenes[0].layers[0].props
const objects=props(doc).objects
const old=props(JSON.parse(await readFile('dist/assets/hanami-camera.stage.json'))).objects
assert.equal(doc.scenes[0].duration,30000)
assert.deepEqual(props(doc).shots,shots)
assert.equal(objects.filter(o=>o.parent==='grove').length,15)
assert.equal(new Set(objects.map(o=>o.id)).size,objects.length)
assert.ok(entry.bytes<64*1024*1024)
console.log(entry,objects.length,'objects')

function wood(encoded){
  const b=Buffer.from(encoded,'base64'),n=b.readUInt32LE(12)
  const j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n)
  const p=j.meshes[0].primitives[0]
  assert.equal(j.materials[p.material].name,'Sapwood and root flare')
  return [p.indices,...['POSITION','NORMAL','TEXCOORD_0','COLOR_0'].map(k=>p.attributes[k])]
    .map(i=>sha256(accessor(j,bin,i)))
}
for(const tree of old.filter(o=>o.parent==='grove')){
  const parent=objects.find(o=>o.id===tree.id)
  assert.equal(parent.kind,'group')
  const stem=objects.find(o=>o.id===parent.id+'-wood')
  assert.ok(!parent.keys&&!stem.keys)
  for(const key of ['position','rotation','scale'])assert.deepEqual(parent[key],tree[key])
  assert.deepEqual(wood(stem.glb),wood(tree.glb))
}
for(const o of objects.filter(o=>o.keys)){
  assert.ok(o.keys.length<=1024)
  assert.equal(o.keys[0].at,0)
  assert.equal(o.keys.at(-1).at,30000)
  for(const k of ['rotation','position','scale'])assert.deepEqual(o.keys[0][k],o.keys.at(-1)[k])
  for(const [i,key] of o.keys.entries()){
    if(i)assert.ok(key.at>o.keys[i-1].at)
    assert.ok(key.scale.every(n=>n>0&&Number.isFinite(n)))
  }
}
if(!process.argv.includes('--skip-khronos')){
  const validator=createRequire(new URL('../../test-results/validation/package.json',import.meta.url))('gltf-validator')
  const checked=new Set()
  for(const o of objects.filter(o=>o.glb)){
    const data=Buffer.from(o.glb,'base64'),hash=sha256(data)
    if(checked.has(hash))continue
    const {issues}=await validator.validateBytes(data)
    assert.equal(issues.numErrors+issues.numWarnings,0,o.id+' '+JSON.stringify(issues.messages.slice(0,3)))
    checked.add(hash)
  }
  console.log('Khronos',validator.version(),checked.size,'unique GLBs, zero warnings or errors')
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({locale:'es-ES',viewport:{width:1600,height:960}})
  const errors=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(process.env.STAGE_URL??'http://127.0.0.1:4187/?view=scene')
  const ready=()=>page.locator('main[aria-busy="false"]').waitFor()
  const button=name=>page.getByRole('button',{name,exact:true})
  const canvas=page.locator('main canvas')
  const slider=page.getByLabel('Buscar en la escena')
  await ready()
  await page.addStyleTag({content:'.scene-stage .viewport{width:640px!important;height:360px!important}'})
  await page.context().setOffline(true)
  async function open(path){
    const old=await canvas.elementHandle()
    await page.getByLabel('Abrir documento').setInputFiles(path)
    await old.waitForElementState('hidden')
    await old.dispose()
    await page.waitForFunction(()=>document.querySelector('input[aria-label="Buscar en la escena"]')?.max==='30000')
    await ready()
    assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[640,360])
  }
  async function snap(t,name){
    await slider.fill(String(t))
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    const bounds=await canvas.boundingBox()
    const data=await page.screenshot({path:dir+'stage-'+name+'.png',clip:{x:Math.round(bounds.x),y:Math.round(bounds.y),width:640,height:360}})
    assert.ok(data.length>30000)
    return sha256(data)
  }
  await open(file)
  if(process.argv.includes('--measure'))await measure(page,'stage')
  await button('Reproducir').click()
  await page.waitForFunction(()=>+document.querySelector('input[aria-label="Buscar en la escena"]').value>400)
  await button('Pausar').click()
  await ready()
  const winter=await snap(0,'winter')
  const bloom=await snap(7400,'bloom')
  await snap(11400,'summer')
  const fish=await snap(13200,'pond')
  assert.notEqual(fish,await snap(13800,'tail'))
  assert.equal(fish,await snap(13200,'pond-reverse'))
  await snap(26300,'autumn')
  assert.equal(await snap(30000,'loop'),winter)
  assert.equal(await snap(7400,'reverse'),bloom)
  const download=page.waitForEvent('download')
  await button('Exportar Stage').click()
  const raw=await readFile(await (await download).path())
  assert.ok(raw.length<64*1024*1024)
  const saved=JSON.parse(raw)
  for(const key of ['objects','shots','lighting','atmosphere','shaderPack'])
    assert.equal(sha256(JSON.stringify(props(saved)[key])),sha256(JSON.stringify(props(doc)[key])),key)
  await writeFile(dir+'year-resaved.stage.json',raw)
  await open(dir+'year-resaved.stage.json')
  assert.equal(await snap(7400,'reopen'),bloom)
  assert.equal(await snap(13200,'pond-reopen'),fish)
  assert.deepEqual(errors,[])
  console.log('Offline play, seek, loop, export and reopen',raw.length,bloom)
}finally{await browser.close()}
