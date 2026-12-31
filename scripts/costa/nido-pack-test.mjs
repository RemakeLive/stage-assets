// Use the archive alone, with a loopback origin for Chromium downloads.
import {unzipSync} from 'three/addons/libs/fflate.module.js'
import {createServer} from 'node:http'
import {readFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {sha256} from './export.mjs'

await mkdir('test-results',{recursive:true})
const alto=process.argv.includes('--alto')
const patio=process.argv.includes('--patio')
const folder=patio?'Patio-Sur':alto?'Alto':'Nido'
const files=unzipSync(await readFile('dist-pack/'+folder+'.zip'))
for(const name of Object.keys(files))assert.ok(/^(Patio-Sur|Alto|Nido)\/(assets\/)?[\w.-]+$/.test(name))
const catalog=JSON.parse(Buffer.from(files[folder+'/assets/catalog.json']))
assert.equal(catalog.assets.length,patio?47:alto?38:25)
assert.equal(catalog.scenes.length,patio?1:alto?2:3)
assert.equal(catalog.projects.length,patio?2:1)
const hashes=new Set()
for(const row of catalog.assets){
  assert.equal(sha256(files[folder+'/assets/'+row.model]),row.sha256)
  hashes.add(row.sha256)
}
const glb=b=>assert.ok(hashes.has(sha256(Buffer.from(b,'base64'))))
for(const row of catalog.scenes){
  const bytes=files[folder+'/assets/'+row.prefab]
  assert.equal(sha256(bytes),row.sha256)
  Object.values(JSON.parse(Buffer.from(bytes)).assets).forEach(glb)
}
if(patio){
  for(const label of ['loggias','terracotta']){
    const name='costa-patio-'+label+'.stage-prefab.json'
    const variant=files[folder+'/assets/'+name]
    assert.equal(sha256(variant),sha256(await readFile('test-results/'+name)))
  }
  // The six animated components are shared with the Marea street project.
  const street=JSON.parse(await readFile('public/assets/costa-sol.stage.json'))
  const models=street.scenes[0].layers[0].props.objects.filter(o=>o.parent==='marea')
  assert.equal(models.length,6)
  for(const o of models)hashes.add(sha256(Buffer.from(o.glb,'base64')))
}
if(patio){
  const second=catalog.projects[1],bytes=files[folder+'/'+second.file]
  assert.equal(sha256(bytes),second.sha256)
  const objects=JSON.parse(Buffer.from(bytes)).scenes[0].layers[0].props.objects
  assert.equal(objects.filter(o=>o.glb).length,8)
  for(const o of objects)if(o.glb&&o.id!=='district')glb(o.glb)
}
const project=catalog.projects[0]
const document=files[folder+'/'+project.file]
assert.equal(sha256(document),project.sha256)
for(const row of JSON.parse(Buffer.from(document)).scenes[0].layers[0].props.objects)if(row.glb)glb(row.glb)

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
const types={html:'text/html',webp:'image/webp',png:'image/png',md:'text/plain',
  glb:'model/gltf-binary',json:'application/json'}
const server=createServer((request,response)=>{
  const name=request.url.slice(1)
  if(!Object.hasOwn(files,name))return response.writeHead(404).end()
  response.writeHead(200,{'content-type':types[name.split('.').pop()],
    'content-security-policy':"default-src 'self'; style-src 'unsafe-inline'"}).end(files[name])
})
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port+'/'
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith(base))errors.push(r.url())})
  await page.goto(base+folder+'/Indice.html')
  await page.context().setOffline(true)
  assert.equal(await page.locator('article').count(),patio?47:alto?38:25)
  await page.evaluate(()=>Promise.all([...document.images].map(el=>el.decode())))
  for(const href of await page.locator('a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href'))))
    assert.ok(files[folder+'/'+href]?.length>0,href)
  for(const width of [1366,390]){
    await page.setViewportSize({width,height:850})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.screenshot({path:'test-results/'+folder.toLowerCase()+'-index-'+width+'.png'})
  }
  // Chromium's download manager runs outside the cached document.
  await page.context().setOffline(false)
  for(const [selector,sha] of [['nav a',project.sha256],['main a',catalog.assets[0].sha256]]){
    const download=page.waitForEvent('download')
    await page.locator(selector).first().click()
    assert.equal(sha256(await readFile(await (await download).path())),sha)
  }
  assert.deepEqual(errors,[])
  console.log('Offline '+folder+' kit verified',Object.keys(files).length,'files')
}finally{server.close();await browser.close()}
