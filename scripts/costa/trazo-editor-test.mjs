import {chromium} from '@playwright/test'
import {readFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {compile} from '../../sdk/architecture/index.mjs'

await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
try{
  const page=await browser.newPage({viewport:{width:1420,height:950}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.context().setOffline(true)
  await page.setContent(await readFile(process.argv[2]??'public/recipes/trazo-editor.html','utf8'))
  assert.deepEqual(errors,[])
  const save=page.locator('#save'),plan=page.locator('svg')
  const validate=async()=>{
    assert.deepEqual(errors,[])
    assert.ok(await save.isEnabled())
    assert.ok(await page.locator('svg rect').count()>=6)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await validate()
  const ground=await plan.innerHTML()
  await page.locator('#upper').click()
  assert.notEqual(await plan.innerHTML(),ground)
  await page.locator('#variant').selectOption('1')
  await page.locator('#part').selectOption({label:'entrance'})
  await page.locator('#room').selectOption({label:'kitchen'})
  await page.locator('#item').selectOption({label:'table'})
  await page.screenshot({path:'test-results/trazo-editor.png'})
  const width=page.locator('#partFields').getByLabel('width').first()
  await width.fill('5')
  assert.ok(await save.isDisabled())
  assert.match(await page.locator('#state').textContent(),/entrance/)
  await width.fill('15')
  await page.locator('#partFields').getByLabel('width').nth(1).fill('4.4')
  await page.locator('#itemFields').getByLabel('X').fill('0.2')
  await page.locator('#step').selectOption('6')
  await page.locator('#earlier').click()
  await validate()
  const wait=page.waitForEvent('download')
  await save.click()
  const handle=await wait
  assert.equal(handle.suggestedFilename(),'design.json')
  const path='test-results/trazo-design.json'
  await handle.saveAs(path)
  const planOut=compile(JSON.parse(await readFile(path)))
  assert.equal(planOut.recipe.parts.entrance.openings[0].width,4.4)
  assert.equal(planOut.recipe.parts.canopy.style,'flat')
  assert.equal(planOut.items.find(i=>i.id==='table').at[0],-4.7)
  assert.equal(planOut.recipe.assembly.order[5],'range')
  await page.locator('#reset').click()
  await page.locator('#load').setInputFiles(path)
  await page.getByRole('heading',{name:'Casa Senda · Clay'}).waitFor()
  await validate()
  await page.setViewportSize({width:390,height:844})
  await validate()
  await page.locator('#example').selectOption({label:'Reading bay'})
  await validate()
  assert.ok(await page.locator('#upper').isDisabled())
  await page.screenshot({path:'test-results/trazo-editor-mobile.png'})
  console.log('Trazo · offline desktop and mobile recipe controls passed')
}finally{await browser.close()}
