import type {Page} from '@playwright/test'
import type {SceneProps} from '../catalog-contract.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Count real indexed triangles per placement, including repeated GLBs. The
// render pass below measures separate WebGL submissions, including shadows.
interface MeshData {
  extensionsRequired?:string[]
  images?:{uri?:string}[]
  buffers:{uri?:string}[]
  nodes:{mesh?:number}[]
  meshes:{primitives:{indices:number}[]}[]
  accessors:{count:number}[]
}
type Objects=Pick<SceneProps,'objects'>
export function inventory(props:Objects){
  const total={glb:0,triangles:0,primitives:0,models:0,groups:0,lights:0}
  for(const o of props.objects){
    if(!o.glb){
      assert.ok(o.kind==='group'||o.kind==='light')
      total[o.kind==='group'?'groups':'lights']++
      continue
    }
    const b=Buffer.from(o.glb,'base64')
    const j:MeshData=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
    total.models++
    total.glb+=b.length
    assert.ok(b.length<=8*1024*1024)
    assert.ok(!j.extensionsRequired?.length)
    assert.ok(!(j.images??[]).some(i=>i.uri)&&!j.buffers.some(b=>b.uri))
    for(const node of j.nodes)if(node.mesh!==undefined)for(const p of j.meshes[node.mesh]?.primitives??[]){
      total.triangles+=j.accessors[p.indices].count/3
      total.primitives++
    }
  }
  assert.ok(total.glb<=32*1024*1024)
  return total
}

// Paused Stage inspector. Time the complete seek -> render -> GPU barrier,
// not a theoretical FPS or a playback estimate. Warm the shaders first.
export async function measure(page:Page,project:{id:string},props:Objects){
  const park=project.id.startsWith('hanami-')
  const results=await page.evaluate(async park=>{
    const canvas=document.querySelector('main canvas')
    const bar=document.querySelector('input[aria-label="Buscar en la escena"]')
    if(!(canvas instanceof HTMLCanvasElement)||!(bar instanceof HTMLInputElement))throw Error('Missing preview or seek bar')
    const gl=canvas.getContext('webgl2')
    if(!gl)throw Error('Missing WebGL2 context')
    const dbg=gl.getExtension('WEBGL_debug_renderer_info')
    const renderer=gl.getParameter(dbg?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
    const wait=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    const methods=['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced'] as const
    const restore:(()=>void)[]=[]
    let calls=0
    const read=new Uint8Array(4)
    const seek=async (time:number)=>{
      await wait()
      calls=0
      const start=performance.now()
      bar.value=String(time)
      bar.dispatchEvent(new Event('input',{bubbles:true}))
      await wait()
      await wait()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,read)
      if(!calls||gl.isContextLost())throw Error('No WebGL submissions at '+time)
      return {time,calls,ms:+(performance.now()-start).toFixed(2)}
    }
    try{
      for(const k of methods){
        const original=gl[k]
        const proxy=new Proxy(original,{
          apply(target,receiver,args){calls++;return Reflect.apply(target,receiver,args)},
        })
        Object.assign(gl,{[k]:proxy})
        restore.push(()=>Object.assign(gl,{[k]:original}))
      }
      const frames=[]
      for(const t of [9550,12100,15900,21300])await seek(t)
      for(let i=0;i<60;i++)frames.push(await seek(park?250+355*i:9100+285*i))
      return {width:canvas.width,height:canvas.height,renderer,frames}
    }finally{
      for(const reset of restore)reset()
    }
  },park)
  const {frames,...device}=results
  const sorted=frames.map(f=>f.ms).sort((a,b)=>a-b)
  const calls=frames.map(f=>f.calls)
  const browser=page.context().browser()
  assert.ok(browser)
  const info={browser:browser.version(),...device,...project,...inventory(props),
    medianMs:+((sorted[29]+sorted[30])/2).toFixed(2),p95Ms:sorted[56],calls:[Math.min(...calls),Math.max(...calls)]}
  await writeFile((park?'test-results/':'test-results/alameda/')+project.id+'.json',JSON.stringify({...info,frames},null,2)+'\n')
  console.log(info)
}
