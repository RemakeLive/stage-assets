// Check a single silent H.264 stream, exact sample timing and a dozen
// decoder outputs against the corresponding uncompressed canvas frames.
import {chromium} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'

function box(parent:Buffer,type:string){
  let match
  for(let at=0;at<parent.length;){
    const n=parent.readUInt32BE(at)
    assert.ok(n>=8&&at+n<=parent.length)
    if(parent.toString('ascii',at+4,at+8)===type){
      assert.ok(!match,'Unexpected second '+type)
      match=parent.subarray(at+8,at+n)
    }
    at+=n
  }
  assert.ok(match,'Missing '+type)
  return match
}
const raw=await readFile('dist-pack/Hanami-Year.mp4')
const mdia=box(box(box(raw,'moov'),'trak'),'mdia')
const track=box(box(mdia,'minf'),'stbl')
assert.equal(box(mdia,'hdlr').toString('ascii',8,12),'vide')
assert.equal(box(track,'stsd').toString('ascii',12,16),'avc1')
assert.equal(box(track,'stsz').readUInt32BE(8),540)
const scale=box(mdia,'mdhd').readUInt32BE(12),table=box(track,'stts')
let samples=0,ticks=0
for(let i=0;i<table.readUInt32BE(4);i++){
  const n=table.readUInt32BE(8+i*8),delta=table.readUInt32BE(12+i*8)
  assert.ok(Math.abs(delta-scale/18)<=1)
  ticks+=n*delta;samples+=n
}
assert.equal(samples,540)
assert.ok(Math.abs(ticks/scale-30)<.005)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  await page.setContent('<body style="margin:0"><video muted></video>')
  const references:[number,string][]=JSON.parse(await readFile('test-results/year/refs.json','utf8'))
  const proof=await page.evaluate(async({b,refs})=>{
    const video=document.querySelector('video')
    if(!video)throw Error('Missing video')
    const v=video
    v.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:'video/mp4'}))
    await new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=()=>fail(v.error?.message)})
    const c=document.createElement('canvas')
    c.width=240;c.height=135
    const context=c.getContext('2d',{willReadFrequently:true})
    if(!context)throw Error('Missing canvas context')
    const ctx=context
    function pixels(img:CanvasImageSource){
      ctx.drawImage(img,0,0,240,135)
      return ctx.getImageData(0,0,240,135).data
    }
    const errors=[]
    for(const [frame,url] of refs){
      const img=new Image()
      img.src=url;await img.decode()
      if(frame){
        const t=frame/18
        await new Promise<void>((ok,fail)=>{
          const timer=setTimeout(()=>fail(Error('Frame timeout '+frame)),15000)
          function check(_:number,meta:VideoFrameCallbackMetadata){
            if(Math.abs(meta.mediaTime-t)<.002){clearTimeout(timer);ok()}
            else v.requestVideoFrameCallback(check)
          }
          v.requestVideoFrameCallback(check)
          v.currentTime=t+.004
        })
      }
      const a=pixels(img),b=pixels(v)
      let sum=0
      for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i])
      errors.push(+(sum/(240*135*3)).toFixed(3))
    }
    return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,errors}
  },{b:raw.toString('base64'),refs:references})
  console.log(samples,'frames',raw.length,'bytes',sha256(raw),proof)
  assert.deepEqual([proof.width,proof.height],[960,540])
  assert.ok(Math.abs(proof.duration-30)<.02)
  assert.equal(proof.errors.length,12)
  assert.ok(proof.errors.every(v=>v<12))
}finally{await browser.close()}
