import {chromium} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

// A paired render changes fish visibility only. Freeze shadows so a silhouette
// on the bed cannot pass the test when the actual fish is hidden by water.
// In the quick pass, disjoint windows around projected fish share one readback.
// POND_ISOLATE=1 removes each fish on its own for an independent measurement.
function visibility({expected,isolate}:{expected:number;isolate:boolean}){
  const {draw,renderFrame,renderer,scene,camera}=window.year
  draw(88)
  const fish=scene.children.filter(m=>m.visible&&m.name.startsWith('School-'))
  if(fish.length!==10)throw Error('Expected ten swimmers')
  const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  const read=(data:Uint8Array)=>gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
  const a=new Uint8Array(w*h*4),b=new Uint8Array(a.length)
  read(a)
  const centers=fish.map(m=>{
    const v=m.position.clone().project(camera)
    return [(v.x+1)*w/2,(v.y+1)*h/2]
  })
  const visible=fish.slice(0,expected)
  const previous=renderer.shadowMap.autoUpdate
  renderer.shadowMap.autoUpdate=false
  try{
    if(!isolate){
      for(const m of visible)m.visible=false
      renderFrame()
      read(b)
      for(const m of visible)m.visible=true
    }
    const counts=visible.map((m,i)=>{
      const [cx,cy]=centers[i]
      if(cx<=0||cx>=w||cy<=0||cy>=h)throw Error(m.name+' outside the camera')
      if(isolate){
        m.visible=false
        renderFrame()
        read(b)
        m.visible=true
      }
      // Inscribed squares use the maximum coordinate distance to the
      // nearest swimmer. The extra cap excludes distant scene differences.
      const gap=Math.min(...centers.map(([x,y],j)=>i===j?Infinity:Math.max(Math.abs(cx-x),Math.abs(cy-y))))
      const r=Math.min(gap*.45,w*(expected===10 ? .023 : .06))
      let pixels=0
      for(let y=Math.max(0,Math.ceil(cy-r));y<Math.min(h,cy+r);y++){
        for(let x=Math.max(0,Math.ceil(cx-r));x<Math.min(w,cx+r);x++){
          const j=(y*w+x)*4
          const difference=Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])
          if(difference>30)pixels++
        }
      }
      return pixels
    })
    renderFrame()
    read(b)
    if(!a.every((v,i)=>v===b[i]))throw Error('Restoring fish changed the frame')
    return counts
  }finally{
    for(const m of fish)m.visible=true
    renderer.shadowMap.autoUpdate=previous
  }
}

// Hold geometry, lighting, shadows and wakes at day 88. Only advance the
// absolute ripple/caustic phase. Then replace the sky during the mirror
// pass alone to prove the pond actually receives that reflected image.
function opticalChanges(){
  const {camera,renderer,scene,renderFrame,plan}=window.year
  const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  function pixels(){
    const bytes=new Uint8Array(w*h*4)
    renderFrame()
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
    return bytes
  }
  const initial=pixels(),day=plan().day,render=renderer.render
  function changed(){
    let n=0
    const current=pixels()
    for(let i=0;i<current.length;i+=4){
      const diff=[0,1,2].reduce((sum,c)=>sum+Math.abs(current[i+c]-initial[i+c]),0)
      if(diff>12)n++
    }
    return n
  }
  try{
    plan().day=day+4.5
    const ripple=changed()
    plan().day=day
    renderer.render=function(s,c){
      if(s!==scene||c===camera)return render.call(this,s,c)
      const bg=scene.background
      if(!bg||!('isColor' in bg))throw Error('Missing sky')
      const background=bg.clone(),children=s.children.filter(o=>o.visible&&!('isLight' in o))
      try{
        bg.set(0xff00ff)
        for(const child of children)child.visible=false
        return render.call(this,s,c)
      }finally{
        for(const child of children)child.visible=true
        bg.copy(background)
      }
    }
    const mirror=changed()
    return {ripple,mirror,total:w*h}
  }finally{
    plan().day=day
    renderer.render=render
    renderFrame()
  }
}

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1380,height:940}})
  p.setDefaultTimeout(120000)
  const errors:string[]=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(process.env.CATALOG_URL??'http://127.0.0.1:4191/')
  await p.getByRole('link',{name:'Hanami garden'}).click()
  await p.locator('a[href$="year.html#pond"]').click()
  await p.waitForFunction(()=>window.year!==undefined)
  assert.equal(await p.inputValue('#view'),'pond')
  await p.context().setOffline(true)
  const out='test-results/pond/'
  await mkdir(out,{recursive:true})
  async function seek(d:number,name?:string){
    if(d===365)await p.evaluate(()=>window.year.draw(365))
    else await p.fill('#scrub',String(d))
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
  const isolate=process.env.POND_ISOLATE==='1'
  for(const style of ['natural','voxel'])for(const tier of ['fine','light']){
    if(await p.inputValue('#style')!==style)await p.selectOption('#style',style)
    if(await p.inputValue('#quality')!==tier)await p.selectOption('#quality',tier)
    // The close-up frames the east basin. The school camera includes both.
    for(const [view,expected] of [['pond',7],['school',10]] as const){
      if(await p.inputValue('#view')!==view)await p.selectOption('#view',view)
      const pixels=await p.evaluate(visibility,{expected,isolate})
      console.log(style,tier,view,isolate?'isolated':'paired',pixels.join(','),'visible pixels per fish')
      if(style==='natural'&&view==='pond'){
        const {ripple,mirror,total}=await p.evaluate(opticalChanges)
        console.log(tier,'changed pixels', {ripple,mirror,total})
        assert.ok(ripple>total*.01&&mirror>total*.1)
      }
      assert.equal(pixels.length,expected)
      const minimum=view==='school'?(tier==='fine'?35:12):(tier==='fine'?120:40)
      assert.ok(pixels.every(n=>n>=minimum),'A swimmer disappeared behind the water')
    }
    const start=await seek(0)
    const late=await seek(305)
    assert.notEqual(start,late)
    assert.equal(start,await seek(365),'The year must wrap exactly')
    assert.equal(late,await seek(305),'Reverse seek changed the frame')
  }
  await p.setViewportSize({width:390,height:840})
  await p.selectOption('#view','pond')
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
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return [ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL',(performance.now()-start)/12]
  }))
  // Exercise the controls in the offline page and save/load through the UI.
  await p.selectOption('#view','bank')
  const checks=new Set<string>()
  for(const sky of ['day','sunset','overcast','night']){
    await p.selectOption('#sky',sky)
    const first=await seek(88)
    checks.add(first)
    assert.equal(await seek(0),await seek(365))
    assert.equal(await seek(88),first)
  }
  assert.equal(checks.size,4)
  await p.selectOption('#view','pond')
  await p.selectOption('#sky','day')
  const clear=await seek(88)
  await p.fill('#clarity','25')
  const stained=await seek(88)
  assert.notEqual(stained,clear)
  await p.selectOption('#sky','sunset')
  const saved=await seek(88)
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#save')])
  await p.click('#reset')
  await p.locator('#file').setInputFiles(await file.path())
  await p.waitForFunction(()=>document.querySelector('#hint')?.textContent==='Garden plan loaded.')
  assert.equal(await p.inputValue('#sky'),'sunset')
  assert.equal(await p.inputValue('#clarity'),'25')
  await p.selectOption('#view','pond')
  assert.equal(await seek(88),saved)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
