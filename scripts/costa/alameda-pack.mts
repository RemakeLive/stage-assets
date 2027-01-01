// Final contact sheet and offline maker kit. Every rendered view comes
// from a lossless capture of the imported project in the Stage inspector.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {zipSync,unzipSync} from 'three/addons/libs/fflate.module.js'
import {index} from './alameda-index.mjs'
import {kiriSource} from './kiri-source.mjs'
import {sha256} from './export.mjs'
const files=new Map<string,Buffer>()
function requiredFile(name:string){
  const file=files.get(name)
  assert.ok(file,name)
  return file
}
const folder='test-results/alameda/'
const shots:[string,number][]=[
  ['Assembly',3220],['Landing',6150],['Front',9292],['Savia',11125],
  ['Entry',14666],['Kitchen',17250],['Lounge',19250],['Suite',21750],['Street',25875],
]
for(const [title,time] of shots){
  const bytes=await readFile('test-results/alameda-camera-1080-'+time+'.png')
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1920,1080])
  files.set('1080p/'+title+'.png',bytes)
  const light=await readFile('test-results/alameda-lite-1080-'+time+'.png')
  assert.deepEqual([light.readUInt32BE(16),light.readUInt32BE(20)],[1920,1080])
  files.set('Light/'+title+'.png',light)
}
files.set('Index.html',index(shots))
await mkdir('dist-pack',{recursive:true})
for(const [key,name] of [['ui-13','Balcony'],['download','Sofa'],['stage','Import']])
  files.set('Workflow/'+name+'.png',await readFile(folder+key+'.png'))
type Tile=[string,string,string]
const tiles:Tile[]=[
  ['Street','09','Alameda'],['Savia','04','Savia'],['Kitchen','06','Kitchen'],
  ['Balcony','01','Plan'],['Assembly','02','Assembly'],['Landing','03','Deck'],
  ['Entry','05','Entry'],['Lounge','07','Living'],['Suite','08','Suite'],
]
const photo=([key,n,name]:Tile)=>{
  const data=requiredFile((key==='Balcony'?'Workflow/':'1080p/')+key+'.png')
  const time=shots.find(([id])=>id===key)?.[1]
  return '<figure><img alt="'+name+'" src="data:image/png;base64,'+data.toString('base64')+'">'+
    '<figcaption><span>'+n+' &nbsp; / &nbsp; '+name+'</span><b>'+(time?(time/1000).toFixed(3)+' s':'1.45 m')+'</b></figcaption></figure>'
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1100}})
  await page.context().setOffline(true)
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8">
<style>
*{box-sizing:border-box;margin:0}
body{background:#f3f0e6;color:#183a34;font:22px "DejaVu Sans";padding:48px 60px 40px}
header,footer,figcaption{display:flex;align-items:baseline;justify-content:space-between}
header{border-top:3px solid;padding:26px 0 34px}
h1{font:78px/1 "DejaVu Serif";letter-spacing:-2.5px}
small,b,footer{font:21px "DejaVu Sans Mono";color:#934120}
main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}
figure:first-child{grid-column:span 2;grid-row:span 2}
img{width:100%;display:block;aspect-ratio:16/9;object-fit:cover}
figure:nth-child(2) img,figure:nth-child(3) img{aspect-ratio:584/303.25}
figcaption{height:40px;padding:12px 0 0;font-weight:500}
footer{margin-top:28px;border-top:2px solid #173e35;padding-top:18px}
</style><header><h1>Senda · Alameda</h1><small>TRAZO &nbsp; / &nbsp; FROM PLAN TO STAGE 3D</small></header>
<main>${tiles.map(photo).join('')}</main>
<footer><span>15 × 11 m &nbsp; / &nbsp; 47 STEPS</span><span>CAMERA &nbsp; / &nbsp; 26 s</span></footer></html>`)
  await page.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
  const sheet=await page.screenshot({path:'dist-pack/Alameda-Contact.png',fullPage:true})
  files.set('Alameda-Contact.png',sheet)
  // Test only the files in the ZIP, blocking all requests to the network.
  await page.route('http://127.0.0.1/**',route=>{
    const key=new URL(route.request().url()).pathname.slice(1)
    const body=files.get(key)
    return body?route.fulfill({body,contentType:key.endsWith('.png')?'image/png':'text/html'}):route.abort()
  })
  await page.goto('http://127.0.0.1/Index.html')
  for(const [i,[name]] of shots.entries()){
    if(i===4)await page.setViewportSize({width:390,height:844})
    await page.locator('select').selectOption(name)
    await page.locator('input').fill(String(i*10))
    const [widths,split,fits]=await page.evaluate(async()=>{
      const images=Array.from(document.images)
      await Promise.all(images.map(i=>i.decode()))
      return [images.map(i=>i.naturalWidth),document.querySelector('figure')?.style.getPropertyValue('--split'),
        document.documentElement.scrollWidth<=innerWidth]
    })
    assert.deepEqual(widths,[1920,1920])
    assert.equal(split,i*10+'%')
    assert.ok(fits)
    if(i===0||i===5)await page.screenshot({path:folder+'compare-'+i+'.png',fullPage:true})
  }
}finally{await browser.close()}

const manifest:{projects:{id:string;file:string;sha256:string}[]}=JSON.parse(await readFile(folder+'manifest.json','utf8'))
for(const p of manifest.projects){
  const data=await readFile(folder+p.file)
  assert.equal(sha256(data),p.sha256)
  files.set('Alameda-'+(p.id.includes('camera')?'Camera':'Light')+'.stage.json',data)
}
files.set('Alameda-Guide.md',await readFile('scripts/costa/alameda-guide.md'))
files.set('Alameda-design.json',await readFile(folder+'design.json'))
files.set('Alameda-Editor.html',await readFile('dist/recipes/trazo-editor.html'))
files.set('LICENSE',await readFile('LICENSE'))
await kiriSource(files,true)
files.set('source/Alameda-design.json',requiredFile('Alameda-design.json'))
// The compiled entry lives at the root of source/ in the standalone ZIP.
const rebuild=await readFile(new URL('./alameda-rebuild.mjs',import.meta.url),'utf8')
files.set('source/rebuild.mjs',Buffer.from(rebuild.replaceAll('../../sdk/architecture/','./sdk/architecture/')))
for(const [,path] of requiredFile('Index.html').toString().matchAll(/href="([^"]+)"/g))assert.ok(files.has(path),path)
const items=Object.fromEntries([...files].map(([key,b])=>['Alameda/'+key,b]))
const packed=zipSync(items,{level:6,mtime:new Date(2026,0,1)})
const dest='dist-pack/Alameda.zip'
await writeFile(dest,packed)
const contents=unzipSync(await readFile(dest))
assert.equal(files.size,Object.keys(contents).length)
for(const [key,b] of Object.entries(items))assert.equal(sha256(contents[key]),sha256(b),key)
console.log(dest,files.size,packed.length,sha256(packed))
