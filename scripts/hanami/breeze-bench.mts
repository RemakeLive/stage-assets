declare const window:Window & {park:import('./breeze-view.mjs').ParkAPI}
import type {Page} from '@playwright/test'
// Fixed camera, complete frames. Includes presentation wait and GPU readback.
// Render each mode in isolation on the same machine.
import {writeFile} from 'node:fs/promises'
export async function measure(page:Page,label:string,live:boolean){
  const report=await page.evaluate(async live=>{
    const c=document.querySelector<HTMLCanvasElement>('main canvas')
    if(!c)throw Error('Missing canvas')
    const context=c.getContext('webgl2')
    if(!context)throw Error('Missing WebGL2')
    const gl=context
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    const renderer=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
    const bar=document.querySelector<HTMLInputElement>('input[aria-label="Buscar en la escena"]')
    const wait=()=>new Promise<number>(ok=>requestAnimationFrame(ok))
    const rgba=new Uint8Array(4),orig:(()=>void)[]=[]
    let calls=0,triangles=0
    async function seek(ms:number){
      await wait()
      calls=0;triangles=0
      const start=performance.now()
      if(live)window.park.draw(ms/1000)
      else{
        if(!bar)throw Error('Missing seek slider')
        bar.value=String(ms)
        bar.dispatchEvent(new Event('input',{bubbles:true}))
      }
      await wait()
      await wait()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      if(!calls||gl.isContextLost())throw Error('Missing submissions')
      return {at:ms,calls,triangles,ms:+(performance.now()-start).toFixed(2)}
    }
    const frames=[]
    try{
      for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'] as const){
        const originalMethod=gl[method]
        const remember=<K extends typeof method>(name:K)=>{
          const originalDraw=gl[name]
          orig.push(()=>{gl[name]=originalDraw})
        }
        remember(method)
        gl[method]=(...args:number[])=>{
          calls++
          if(args[0]===gl.TRIANGLES)
            triangles+=args[method.startsWith('drawArrays')?2:1]/3*(method.endsWith('Instanced')?args[args.length-1]:1)
          Reflect.apply(originalMethod,gl,args)
        }
      }
      await seek(8350)
      await seek(10400)
      for(let i=0;i<12;i++)frames.push(await seek(8400+Math.round(i*1000/6)))
      return {width:c.width,height:c.height,renderer,frames,stats:live?window.park.stats():undefined}
    }finally{
      for(const restore of orig)restore()
    }
  },live)
  const {frames,...rest}=report
  const sorted=frames.map(f=>f.ms).sort((a,b)=>a-b)
  const range=(k:'calls'|'triangles')=>[Math.min(...frames.map(f=>f[k])),Math.max(...frames.map(f=>f[k]))]
  const summary={label,browser:page.context().browser()?.version(),...rest,
    calls:range('calls'),triangles:range('triangles'),medianMs:+((sorted[5]+sorted[6])/2).toFixed(2),maxMs:sorted[11]}
  console.log(summary)
  await writeFile('test-results/breeze/'+label+'.json',JSON.stringify({...summary,frames},null,2)+'\n')
}
