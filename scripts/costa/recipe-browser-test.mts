// Exercise the gallery entry point against a missing recipe and a working retry.
import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:850}})
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(90000)
  await page.goto(process.env.CATALOG_URL??'http://127.0.0.1:4191/')
  await page.getByRole('link',{name:'Costa architecture'}).click()
  const open=page.getByRole('button',{name:'Build in steps',exact:true})
  const dialog=page.getByRole('dialog')
  const recipe='**/recipes/trazo.json'
  await page.route(recipe,route=>route.fulfill({
    status:404,contentType:'text/html',body:'<h1>Missing</h1>'
  }),{times:1})
  await open.click()
  await dialog.waitFor()
  await dialog.getByText('Loading model…').waitFor({state:'hidden'})
  assert.match(await dialog.locator('.viewport p').innerText(),/Senda recipe \(HTTP 404\)/)
  assert.equal(await dialog.locator('#step-progress').count(),0)
  assert.equal(await dialog.locator('a[download]').getAttribute('download'),'costa-trazo.stage-prefab.json')

  await dialog.getByRole('button',{name:'Close preview'}).click()
  await dialog.waitFor({state:'hidden'})
  const response=page.waitForResponse(recipe)
  await open.click()
  assert.equal((await response).status(),200)
  await dialog.getByText('Step 47 / 47',{exact:true}).waitFor()
  assert.equal(await dialog.locator('.viewport p').count(),0)
  assert.ok(await dialog.locator('canvas').evaluate(c=>c instanceof HTMLCanvasElement&&c.width>300&&c.height>150))
  assert.deepEqual(errors,[])
  console.log('Senda recipe HTTP 404 shown, prefab link retained, 47 steps restored on retry')
}finally{await browser.close()}
