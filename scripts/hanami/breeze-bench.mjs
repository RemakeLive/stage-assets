// Fixed camera, complete frames. Includes presentation wait and GPU readback.
// Render each mode in isolation on the same machine.
import {writeFile} from 'node:fs/promises'
export async function measure(page,label,live){
  const report=await page.evaluate(async live=>{
    const c=document.querySelector('main canvas')
    const gl=c.getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    const renderer=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
    const bar=document.querySelector('input[aria-label="Buscar en la escena"]')
    const wait=()=>new Promise(ok=>requestAnimationFrame(ok))
    const rgba=new Uint8Array(4),orig={}
    let calls=0,triangles=0
    async function seek(ms){
      await wait()
      calls=0;triangles=0
      const start=performance.now()
      if(live)window.park.draw(ms/1000)
      else{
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
      for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
        orig[method]=gl[method]
        gl[method]=function(...args){
          calls++
          if(args[0]===gl.TRIANGLES)
            triangles+=args[method.startsWith('drawArrays')?2:1]/3*(method.endsWith('Instanced')?args.at(-1):1)
          return orig[method].apply(this,args)
        }
      }
      await seek(8350)
      await seek(10400)
      for(let i=0;i<12;i++)frames.push(await seek(8400+Math.round(i*1000/6)))
      return {width:c.width,height:c.height,renderer,frames,stats:live?window.park.stats():undefined}
    }finally{
      for(const key in orig)gl[key]=orig[key]
    }
  },live)
  const {frames,...rest}=report
  const sorted=frames.map(f=>f.ms).sort((a,b)=>a-b)
  const range=k=>[Math.min(...frames.map(f=>f[k])),Math.max(...frames.map(f=>f[k]))]
  const summary={label,browser:page.context().browser().version(),...rest,
    calls:range('calls'),triangles:range('triangles'),medianMs:+((sorted[5]+sorted[6])/2).toFixed(2),maxMs:sorted[11]}
  console.log(summary)
  await writeFile('test-results/breeze/'+label+'.json',JSON.stringify({...summary,frames},null,2)+'\n')
}
