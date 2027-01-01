// Exercise the real standalone editor, and keep exactly what the two export
// buttons return. The optional short introduction uses only captured UI.
import {chromium} from '@playwright/test'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {sha256} from './export.mjs'
import {compareProjects} from './alameda-check.mjs'
import {compile} from '../../sdk/architecture/index.mjs'
import {project} from '../../sdk/architecture/project.mjs'
const root='test-results/alameda/'
const record=process.argv.includes('--record')
await mkdir(root,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({locale:'es-ES',viewport:{width:1280,height:720}})
  type Capture={frames:number;id:string;crop?:{x:number;y:number;width:number;height:number}|null}
  const errors:string[]=[],prefix:Capture[]=[],projects:Awaited<ReturnType<typeof project>>['entry'][]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(60000)
  const capture=async(frames:number,id='ui-'+prefix.length)=>{
    if(!record)return
    await page.screenshot({path:root+id+'.png'})
    prefix.push({frames,id})
  }
  await page.context().setOffline(true)
  await page.setContent(await readFile('dist/recipes/trazo-editor.html','utf8'))
  const el=(id:string)=>page.locator('#'+id)
  const download=async(id:string,file:string)=>{
    const pending=page.waitForEvent('download')
    await el(id).click()
    if(id==='build'&&file.includes('camera')&&!prefix.some(p=>p.id==='build'))await capture(12,'build')
    const handle=await Promise.race([pending,page.locator('#feedback.bad').waitFor().then(async()=>{
      throw Error(await el('feedback').textContent()??'Export failed')
    })])
    assert.equal(handle.suggestedFilename(),file)
    await handle.saveAs(root+file)
    return await readFile(root+file)
  }
  const panel=(id:string)=>page.locator('[data-panel="'+id+'"]').click()
  await capture(18,'senda')
  await el('example').selectOption({label:'Alameda'})
  await capture(18,'ground')
  await el('upper').click()
  await capture(18,'upper')
  const slider=el('terrace')
  const bounds=await slider.boundingBox()
  assert.ok(bounds)
  const point=(v:number)=>bounds.x+8+(bounds.width-16)*(v-1.25)/1.15
  await page.mouse.move(point(2),bounds.y+bounds.height/2)
  await page.mouse.down()
  for(let i=1;i<=11;i++){
    await page.mouse.move(point(2-i*.05),bounds.y+bounds.height/2)
    await capture(i===11?18:3)
  }
  await page.mouse.up()
  assert.equal(await slider.inputValue(),'1.45')
  assert.match(await el('state').textContent()??'',/checks passed/)
  await panel('colors')
  await capture(18,'palette')
  await el('ground').click()
  await page.locator('g[data-id="sofa"]').click()
  await capture(24,'sofa')
  const design=JSON.parse((await download('save','design.json')).toString())
  const plan=compile(design)
  for(const quality of ['camera','study']){
    await el('mode').selectOption(quality)
    const file='alameda-'+quality+'.stage.json'
    const data=await download('build',file)
    if(quality==='camera')await capture(24,'download')
    const expected=await project(plan,{lite:true,camera:quality==='camera'})
    const stats=compareProjects(data,expected.data)
    if(process.argv.includes('--repeat')){
      const second=await download('build',file)
      assert.ok(second.equals(data),'Repeated browser export changed')
    }
    projects.push({...expected.entry,file,sha256:sha256(data)})
    console.log(file,data.length,sha256(data),stats)
  }
  await writeFile(root+'manifest.json',JSON.stringify({projects},null,2))
  assert.deepEqual(errors,[])
  if(record){
    await page.context().setOffline(false)
    await page.goto(process.env.STAGE_URL??'http://127.0.0.1:4187/?view=scene')
    const ready=()=>page.locator('main[aria-busy="false"]').waitFor({timeout:60000})
    await ready()
    const before=await page.locator('main canvas').elementHandle()
    await page.context().setOffline(true)
    await page.getByLabel('Abrir documento').setInputFiles(root+projects[0].file)
    await before.waitForElementState('hidden',{timeout:60000})
    await before.dispose()
    await page.locator('input[type=range][max="'+plan.duration+'"]').first().waitFor()
    await ready()
    await page.mouse.move(4,4)
    await capture(36,'stage')
    const last=prefix.at(-1)
    assert.ok(last)
    last.crop=await page.locator('main canvas').boundingBox()
    assert.deepEqual(errors,[])
    console.log('Intro',prefix.reduce((a,b)=>a+b.frames,0),'frames')
    await writeFile(root+'intro.json',JSON.stringify(prefix,null,2))
  }
}finally{
  await browser.close()
}
