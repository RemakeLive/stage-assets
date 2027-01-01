import type {Page} from '@playwright/test'
declare const year:import('./year-view.mjs').YearAPI
// Pause on the same 12 timestamps. Include presentation and a blocking
// readback. This measures seek latency on the test device, not hardware FPS.
import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

export async function measure(page:Page,mode:string){
  const info=await page.evaluate(async mode=>{
    const native=mode==='stage'
    const c=document.querySelector<HTMLCanvasElement>('main canvas')
    if(!c)throw Error('Missing canvas')
    const slider=document.querySelector<HTMLInputElement>('input[aria-label="Buscar en la escena"]')
    const context=c.getContext('webgl2')
    if(!context)throw Error('Missing WebGL2')
    const gl=context
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    const renderer=gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
    const read=new Uint8Array(4),wait=()=>new Promise<number>(ok=>requestAnimationFrame(ok))
    let calls=0,triangles=0
    const original:(()=>void)[]=[]
    async function seek(ms:number){
      await wait()
      calls=0;triangles=0
      const start=performance.now()
      if(native){
        if(!slider)throw Error('Missing seek slider')
        slider.value=String(ms)
        slider.dispatchEvent(new Event('input',{bubbles:true}))
      }else window.year.draw(ms*365/30000)
      await wait();await wait()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,read)
      if(!calls||gl.isContextLost())throw Error('Missing WebGL submissions at '+ms)
      return {at:ms,calls,triangles,ms:+(performance.now()-start).toFixed(2)}
    }
    const frames=[]
    try{
      for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'] as const){
        const originalMethod=gl[key]
        const remember=<K extends typeof key>(name:K)=>{
          const originalDraw=gl[name]
          original.push(()=>{gl[name]=originalDraw})
        }
        remember(key)
        gl[key]=(...args:number[])=>{
          calls++
          if(args[0]===gl.TRIANGLES)
            triangles+=args[key.startsWith('drawArrays')?2:1]/3*(key.endsWith('Instanced')?args[args.length-1]:1)
          Reflect.apply(originalMethod,gl,args)
        }
      }
      for(const t of [1200,7400,21500,26600])await seek(t)
      for(const t of [1600,4500,6000,7400,7900,10000,13500,16500,20200,23900,26000,27900])
        frames.push(await seek(t))
      const resources=native?{}:{...year.renderer.info.memory,slots:[...year.garden.pools.values()]
        .reduce((n,b)=>n+b.mesh.instanceMatrix.count,0)}
      return {mode,width:c.width,height:c.height,renderer,resources,frames}
    }finally{for(const restore of original)restore()}
  },mode)
  assert.deepEqual([info.width,info.height],[640,360])
  const {frames,...device}=info
  const range=(k:'calls'|'triangles')=>[Math.min(...frames.map(f=>f[k])),Math.max(...frames.map(f=>f[k]))]
  const sorted=frames.map(f=>f.ms).sort((a,b)=>a-b)
  const result={...device,browser:page.context().browser()?.version(),
    calls:range('calls'),triangles:range('triangles'),medianMs:+((sorted[5]+sorted[6])/2).toFixed(2),maxMs:sorted.at(-1)}
  console.log(result)
  await writeFile('test-results/year/bench-'+mode+'.json',JSON.stringify({...result,frames},null,2)+'\n')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
    '--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:1430,height:970}})
    p.setDefaultTimeout(90000)
    await p.goto(new URL('recipes/year.html',process.env.CATALOG_URL??'http://127.0.0.1:4191/').href)
    await p.context().setOffline(true)
    await p.waitForFunction(()=>!!window.year)
    for(const mode of ['fine','light']){
      await p.evaluate(mode=>{
        const view=document.querySelector<HTMLSelectElement>('#view')
        if(!view)throw Error('Missing view selector')
        view.value='tour'
        year.quality(mode)
        year.resize(640,360)
      },mode)
      await measure(p,mode)
    }
  }finally{await browser.close()}
}
