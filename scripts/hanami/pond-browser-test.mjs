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
  // Compare only the fish contribution, keeping all other uniforms and
  // transforms at the same time. A visible mesh behind opaque water fails.
  for(const style of ['natural','voxel'])for(const tier of ['fine','light']){
    await p.selectOption('#style',style)
    await p.selectOption('#quality',tier)
    const changed=await p.evaluate(()=>{
      const {draw,renderer,scene,camera}=window.year
      draw(88)
      const gl=renderer.getContext()
      const read=()=>{
        const data=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,data)
        return data
      }
      const a=read()
      for(const mesh of scene.children)if(mesh.name.startsWith('School-'))mesh.visible=false
      renderer.render(scene,camera)
      const b=read()
      draw(88)
      const c=read()
      let pixels=0
      for(let i=0;i<a.length;i+=4){
        if(a[i]!==c[i]||a[i+1]!==c[i+1]||a[i+2]!==c[i+2])throw Error('Replay changed')
        if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)pixels++
      }
      return pixels
    })
    console.log(style,tier,changed,'visible fish pixels')
    assert.ok(changed>300)
  }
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
