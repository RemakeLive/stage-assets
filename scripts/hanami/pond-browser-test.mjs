import {chromium} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1380,height:940}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto((process.env.CATALOG_URL??'http://127.0.0.1:4191/')+'recipes/year.html')
  await p.waitForFunction(()=>window.year!==undefined,null,{timeout:60000})
  await p.context().setOffline(true)
  await p.getByLabel('Camera',{exact:true}).selectOption('pond')
  const out='test-results/pond/'
  await mkdir(out,{recursive:true})
  async function seek(d,name){
    await p.fill('#scrub',String(d))
    const {pixels,visible,counts}=await p.evaluate(()=>{
      const {scene,renderer}=window.year
      return {pixels:renderer.domElement.toDataURL().split(',')[1],
        visible:scene.children.filter(m=>m.visible&&m.name.startsWith('School-')).length,
        counts:renderer.info.render}
    })
    assert.equal(visible,10)
    if(name){
      await writeFile(out+name+'.png',Buffer.from(pixels,'base64'))
      console.log(name,counts.calls,counts.triangles)
    }
    return createHash('sha256').update(pixels).digest('hex')
  }
  const image=await seek(88,'kohaku')
  assert.notEqual(image,await seek(93,'drift'))
  assert.equal(image,await seek(88))
  await p.selectOption('#style','voxel')
  await p.selectOption('#quality','light')
  await p.setViewportSize({width:390,height:840})
  const blocks=await seek(88,'blocks')
  assert.notEqual(image,blocks)
  await seek(305)
  assert.equal(blocks,await seek(88))
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.screenshot({path:out+'mobile.png'})
  console.log(await p.evaluate(()=>{
    const {renderer,draw}=window.year,gl=renderer.getContext(),start=performance.now()
    const pixel=new Uint8Array(4)
    for(let j=0;j<12;j++){
      draw(89+j*.25)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    }
    return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),(performance.now()-start)/12]
  }))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
