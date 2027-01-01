import type {MP4Writer,EncodedSample} from './film-types.mjs'
declare const window:Window & {shot:(index:number)=>Promise<string[]>;send:(sample:EncodedSample)=>Promise<void>}
// Contact sheets and motion proof. Read captures from the two browser tests.
// Each quadrant runs at its original speed for the first two seconds.
import {chromium} from '@playwright/test'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {Muxer,ArrayBufferTarget}:MP4Writer=await import(pathToFileURL('test-results/mux/node_modules/mp4-muxer/build/mp4-muxer.mjs').href)
const dir='test-results/breeze/'
const img=async (id:string)=>(await readFile(dir+id+'.png')).toString('base64')
await mkdir('dist-pack',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
try{
  const page=await browser.newPage()
  await page.route('http://127.0.0.1:4191/**',r=>r.fulfill({contentType:'text/html',body:'<canvas></canvas>'}))
  await page.goto('http://127.0.0.1:4191/')
  await page.context().setOffline(true)
  async function sheet(name:string,heading:string,subtitle:string,labels:string[],files:string[]){
    const data=await page.evaluate(async({heading,subtitle,labels,images})=>{
      const canvas=document.querySelector('canvas')
      if(!canvas)throw Error('Missing canvas')
      canvas.width=2024;canvas.height=984
      const ctx=canvas.getContext('2d')
      if(!ctx)throw Error('Missing canvas context')
      ctx.fillStyle='#102522';ctx.fillRect(0,0,2024,984)
      ctx.fillStyle='#f8d2d4';ctx.font='54px Georgia, serif'
      ctx.fillText(heading,36,73)
      ctx.font='22px system-ui';ctx.fillStyle='#eee9de'
      ctx.fillText(subtitle,38,117)
      ctx.textAlign='right';ctx.font='bold 21px system-ui';ctx.fillStyle='#ddb9ad'
      ctx.fillText('HANAMI    /    SPRING BREEZE',1986,65)
      ctx.textAlign='left'
      for(const [i,src] of images.entries()){
        const x=36+656*(i%3),y=194+399*Math.floor(i/3)
        const im=new Image()
        im.src='data:image/png;base64,'+src
        await im.decode()
        ctx.fillStyle='#f8f0df';ctx.font='bold 19px system-ui'
        ctx.fillText(labels[i],x,y-12)
        ctx.drawImage(im,x,y,640,360)
      }
      return ['png','webp'].map(type=>canvas.toDataURL('image/'+type,.94).split(',')[1])
    },{heading,subtitle,labels,images:await Promise.all(files.map(img))})
    await writeFile('dist-pack/Breeze-'+name+'.png',Buffer.from(data[0],'base64'))
    await writeFile('docs/hanami/breeze-'+name.toLowerCase()+'.webp',Buffer.from(data[1],'base64'))
  }
  await sheet('Comparison','The approach and the gust',
    'Same camera and time across each row. Stage captured at 640 × 360. WebGL High reduced from 1280 × 720.',
    ['06.00 s    /    Original Stage','06.00 s    /    Spring breeze in Stage','06.00 s    /    WebGL High',
      '09.65 s    /    Original Stage','09.65 s    /    Spring breeze in Stage','09.65 s    /    WebGL High'],
    ['prior-path','stage-path','live-path','prior15','stage15','live-on'])
  await sheet('Contacts','Two surface contacts',
    'Close-up cameras in Stage. The pond carries petal 1 to the right. Petal 22 comes to rest on the path.',
    ['11.50 s    /    Above water','11.60 s    /    Floating','11.90 s    /    Drifting',
      '18.60 s    /    Above the path','18.90 s    /    On the stone','19.20 s    /    At rest'],
    [11500,11600,11900,18600,18900,19200].map(t=>'contact-'+t))
  const width=1280,height=720,frameRate=12
  const target=new ArrayBufferTarget()
  const mux=new Muxer({target,video:{codec:'avc',width,height,frameRate},fastStart:'in-memory'})
  let samples=0
  await page.exposeFunction('shot',async (i:number)=>Promise.all(['prior'+i,'off','stage'+i,'live'+i].map(img)))
  await page.exposeFunction('send',({data,type,time,duration,description}:EncodedSample)=>{
    const meta=description?{decoderConfig:{codec:'avc1.42001F',codedWidth:width,codedHeight:height,description:Buffer.from(description,'base64')}}:undefined
    mux.addVideoChunkRaw(Buffer.from(data,'base64'),type,time,duration,meta)
    samples++
  })
  await page.evaluate(async({width,height,frameRate})=>{
    const canvas=document.querySelector('canvas')
      if(!canvas)throw Error('Missing canvas')
    canvas.width=width;canvas.height=height
    const ctx=canvas.getContext('2d')
      if(!ctx)throw Error('Missing canvas context')
    const writes:Promise<void>[]=[]
    function encode(bytes:Uint8Array){
      let s=''
      for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
      return btoa(s)
    }
    const codec=new VideoEncoder({error:e=>{throw e},output:(chunk,meta)=>{
      const bytes=new Uint8Array(chunk.byteLength)
      chunk.copyTo(bytes)
      const desc=meta?.decoderConfig?.description
      if(chunk.duration==null)throw Error('Missing video duration')
      writes.push(window.send({data:encode(bytes),type:chunk.type,time:chunk.timestamp,duration:chunk.duration,
        description:desc?encode(ArrayBuffer.isView(desc)?new Uint8Array(desc.buffer,desc.byteOffset,desc.byteLength):new Uint8Array(desc)):null}))
    }})
    codec.configure({codec:'avc1.42001F',width,height,framerate:frameRate,bitrate:5500000,latencyMode:'realtime',avc:{format:'avc'}})
    const stamp=(i:number)=>Math.round(i*1e6/frameRate)
    const labels=['Stage   /   original','Stage   /   wind off','Stage   /   gust','WebGL High   /   gust']
    let frame=0
    for(const repeat of [1,2])for(let i=0;i<24;i++){
      const images=await window.shot(i)
      for(const [j,b64] of images.entries()){
        const im=new Image()
        im.src='data:image/png;base64,'+b64
        await im.decode()
        const x=j%2*640,y=j>1?360:0
        ctx.drawImage(im,x,y)
        ctx.fillStyle='rgba(10,27,23,.87)';ctx.fillRect(x,y,640,33)
        ctx.font='bold 16px system-ui';ctx.fillStyle='#fde0e2'
        ctx.fillText(labels[j],x+15,y+22)
        ctx.fillStyle='#fff5eb';ctx.font='15px system-ui'
        ctx.fillText((repeat===1?'1×':'½×')+'    '+(8.4+i/12).toFixed(2)+' s',x+520,y+22)
      }
      for(let j=0;j<repeat;j++){
        const f=new VideoFrame(canvas,{timestamp:stamp(frame),duration:stamp(frame+1)-stamp(frame)})
        codec.encode(f,{keyFrame:frame===0||frame===24})
        f.close()
        if(++frame%6===0)await codec.flush()
      }
    }
    await codec.flush();codec.close()
    await Promise.all(writes)
  },{width,height,frameRate})
  assert.equal(samples,72)
  mux.finalize()
  const movie=Buffer.from(target.buffer)
  await writeFile('dist-pack/Breeze-Motion.mp4',movie)
  const metadata=await page.evaluate(async b=>{
    const v=document.createElement('video')
    v.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:'video/mp4'}))
    await new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=()=>fail(v.error?.message)})
    for(const t of [1.3,4.8,5.95]){
      const p=new Promise(ok=>v.onseeked=ok)
      v.currentTime=t
      await p
    }
    return [v.videoWidth,v.videoHeight,v.duration]
  },movie.toString('base64'))
  assert.deepEqual(metadata.slice(0,2),[1280,720])
  assert.ok(Math.abs(metadata[2]-6)<.02)
  console.log('Gust proof',samples,movie.length,metadata)
}finally{await browser.close()}
