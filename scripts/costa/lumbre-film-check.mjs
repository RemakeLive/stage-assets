import {chromium} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
try {
  const page=await browser.newPage({viewport:{width:640,height:360}})
  await page.setContent('<body style="margin:0"><video style="width:640px;height:360px" muted></video>')
  const data=async p=>(await readFile(p)).toString('base64')
  const {scenes:[{duration,layers:[{props:{shots}}]}]}=JSON.parse(await readFile('public/assets/costa-lumbre.stage.json'))
  const meta=await page.evaluate(async b=>{
    const v=document.querySelector('video')
    v.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(b),x=>x.charCodeAt(0))],{type:'video/mp4'}))
    await new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=()=>fail(v.error.message)})
    return [v.videoWidth,v.videoHeight,v.duration]
  },await data('dist-pack/Lumbre.mp4'))
  assert.deepEqual(meta.slice(0,2),[1280,720])
  assert.ok(Math.abs(meta[2]-duration/1000)<.02)
  for(const [i,{at:t}] of shots.entries()){
    const error=await page.evaluate(async([t,img,i])=>{
      const v=document.querySelector('video')
      const c=document.createElement('canvas')
      c.width=320;c.height=180
      const ctx=c.getContext('2d',{willReadFrequently:true})
      const sample=source=>{ctx.drawImage(source,0,0,320,180);return ctx.getImageData(0,0,320,180).data}
      const ref=new Image()
      ref.src='data:image/png;base64,'+img
      await ref.decode()
      v.currentTime=i%2===0?t/1000+.004:t/1000-.023
      await new Promise(ok=>v.onseeked=ok)
      const a=sample(v),b=sample(ref)
      let s=0
      for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i])
      return +(s/(320*180*3)).toFixed(3)
    },[t,await data('test-results/lumbre-'+t+'.png'),i])
    console.log(t,error)
    assert.ok(error<12)
  }
}finally{await browser.close()}
