import type {MP4Writer,EncodedSample} from './film-types.mjs'
declare const year:import('./year-view.mjs').YearAPI
declare const window:Window & {writeSample:(sample:EncodedSample)=>Promise<void>}
import {chromium} from '@playwright/test'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {sha256} from '../costa/export.mjs'
import assert from 'node:assert/strict'
const {Muxer,ArrayBufferTarget}:MP4Writer=await import(pathToFileURL('test-results/mux/node_modules/mp4-muxer/build/mp4-muxer.mjs').href)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const width=960,height=540,frameRate=18,count=30*frameRate
const out='dist-pack/Hanami-Year.mp4',source='dist/recipes/year.html'
await mkdir('dist-pack',{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1450,height:940}})
  const errors:string[]=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  const url='http://127.0.0.1:4191/recipes/year.html'
  await page.route(url,r=>r.fulfill({path:source,contentType:'text/html'}))
  await page.goto(url)
  await page.context().setOffline(true)
  await page.waitForFunction(()=>!!window.year,null,{timeout:90000})
  const target=new ArrayBufferTarget()
  const mux=new Muxer({target,video:{codec:'avc',width,height,frameRate},fastStart:'in-memory'})
  let sent=0
  await page.exposeFunction('writeSample',({data,type,time,duration,description}:EncodedSample)=>{
    const meta=description?{decoderConfig:{codec:'avc1.42001F',codedWidth:width,codedHeight:height,description:Buffer.from(description,'base64')}}:undefined
    mux.addVideoChunkRaw(Buffer.from(data,'base64'),type,time,duration,meta)
    if(++sent%18===0)console.log(sent,'frames',new Date().toISOString())
  })
  const refs=await page.evaluate(async({width,height,frameRate,count})=>{
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    const ctx=canvas.getContext('2d')
      if(!ctx)throw Error('Missing canvas context')
    const source=document.getElementById('screen')
    const view=document.querySelector<HTMLSelectElement>('#view')
    if(!view||!(source instanceof HTMLCanvasElement))throw Error('Missing viewer')
    view.value='tour'
    year.resize(width,height)
    function b64(bytes:Uint8Array){
      let s=''
      for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
      return btoa(s)
    }
    const writes:Promise<void>[]=[],refs=[]
    let failure:DOMException|undefined
    const encoder=new VideoEncoder({error:e=>{failure=e},output:(chunk,meta)=>{
      const bytes=new Uint8Array(chunk.byteLength)
      chunk.copyTo(bytes)
      const desc=meta?.decoderConfig?.description
      if(chunk.duration==null)throw Error('Missing video duration')
      writes.push(window.writeSample({data:b64(bytes),type:chunk.type,time:chunk.timestamp,duration:chunk.duration,description:desc?b64(ArrayBuffer.isView(desc)?new Uint8Array(desc.buffer,desc.byteOffset,desc.byteLength):new Uint8Array(desc)):null}))
    }})
    encoder.configure({codec:'avc1.42001F',width,height,framerate:frameRate,bitrate:4350000,latencyMode:'realtime',avc:{format:'avc'}})
    const stamp=(i:number)=>Math.round(i*1e6/frameRate)
    const knots=[[0,0],[4,69],[9.6,107],[16,188],[21,260],[25,305],[30,365]]
    for(let i=0;i<count;i++){
      if(failure)throw failure
      const t=i/frameRate,index=knots.findIndex(k=>k[0]>t)
      const [a,start]=knots[index-1],[b,end]=knots[index]
      const day=start+(end-start)*(t-a)/(b-a)
      year.draw(day)
      ctx.drawImage(source,0,0)
      ctx.fillStyle='rgba(10,27,23,.72)'
      ctx.beginPath();ctx.roundRect(23,height-55,101,34,8);ctx.fill()
      ctx.fillStyle='#fff4e7';ctx.font='bold 15px system-ui';ctx.textAlign='center'
      ctx.fillText((document.getElementById('date')?.textContent??'').toUpperCase(),73,height-33)
      ctx.fillStyle='#ffced4';ctx.fillRect(0,height-3,width*day/365,3)
      if(i%45===0){
        const c=document.createElement('canvas')
        c.width=240;c.height=135
        const ref=c.getContext('2d')
        if(!ref)throw Error('Missing reference context')
        ref.drawImage(canvas,0,0,240,135)
        refs.push([i,c.toDataURL()])
      }
      const frame=new VideoFrame(canvas,{timestamp:stamp(i),duration:stamp(i+1)-stamp(i)})
      encoder.encode(frame,{keyFrame:i%36===0})
      frame.close()
      if(encoder.encodeQueueSize>6)await encoder.flush()
    }
    await encoder.flush()
    encoder.close()
    await Promise.all(writes)
    return refs
  },{width,height,frameRate,count})
  assert.equal(sent,count)
  mux.finalize()
  const video=Buffer.from(target.buffer)
  await writeFile(out,video)
  await writeFile('test-results/year/refs.json',JSON.stringify(refs))
  console.log('Film',video.length,sha256(video))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
