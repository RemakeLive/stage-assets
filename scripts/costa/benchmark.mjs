import {chromium} from '@playwright/test'
import {mkdir,writeFile,readFile} from 'node:fs/promises'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage()
  await page.goto(process.env.PREVIEW_URL??'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(()=>typeof window.measureOrbit==='function')
  const ids=process.argv.slice(2),results=[]
  await mkdir('test-results',{recursive:true})
  const compare=ids[0]==='--compare'
  const catalog=JSON.parse(await readFile('public/assets/catalog.json'))
  const levels=catalog.assets.filter(a=>a.lod?.source==='costa-paseo')
  const track={eye:[-10,4.6,12],end:[-6,2.8,10],target:[0,1.95,-10],fov:37,sky:true,sunDirection:[-4,5,3]}
  for(const id of compare?['costa-paseo',...levels.map(a=>a.id)]:ids.length?ids:['costa-nacar','costa-villa','costa-ola','costa-paseo']) {
    const position=levels.find(a=>a.id===id)?.lod.position
    const record=await page.evaluate(([id,path])=>window.measureOrbit(id,
      ['costa-paseo','costa-mirador'].includes(id),path),[id,compare?{...track,position}:null])
    for(const sample of record.samples){
      await writeFile('test-results/'+id+'-'+sample.frame+'.png',Buffer.from(sample.png,'base64'))
      delete sample.png
    }
    console.log(record)
    results.push(record)
    await writeFile(compare?'test-results/compare.json':'test-results/benchmark.json',JSON.stringify({browser:browser.version(),track:compare?track:undefined,results},null,2)+'\n')
  }
}finally{await browser.close()}
