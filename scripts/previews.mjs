import { chromium } from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
const catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{const page=await browser.newPage({viewport:{width:640,height:480}});await page.goto('http://127.0.0.1:4190/preview.html');await page.waitForFunction(()=>typeof window.capture==='function');for(const a of catalog.assets){const data=await page.evaluate(id=>window.capture(id),a.id);await writeFile('public/assets/'+a.preview,Buffer.from(data,'base64'))};console.log('Rendered',catalog.assets.length,'WebP previews')}finally{await browser.close()}
