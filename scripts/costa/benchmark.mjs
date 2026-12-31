import {chromium} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage()
  await page.goto('http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(()=>typeof window.measureOrbit==='function')
  const ids=process.argv.slice(2),results=[]
  await mkdir('test-results',{recursive:true})
  for(const id of ids.length?ids:['costa-nacar','costa-villa','costa-ola','costa-paseo']) {
    const record=await page.evaluate(id=>window.measureOrbit(id,['costa-paseo','costa-mirador'].includes(id)),id)
    console.log(record)
    results.push(record)
    await writeFile('test-results/benchmark.json',JSON.stringify({browser:browser.version(),results},null,2)+'\n')
  }
}finally{await browser.close()}
