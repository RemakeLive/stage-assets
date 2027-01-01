import {chromium} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
try{
  const page=await browser.newPage()
  for(const [name,paths] of [
    ['park',['dist-pack/Hanami-Park.png']],
    ['trees',['dist-pack/Hanami-Trees.png']],
    ['effects',['plain','early-light','cut-paper'].map(s=>'test-results/hanami-effects-'+s+'.png')],
    ['nursery',['test-results/hanami-nursery.png']]
  ] as const){
    const sources=await Promise.all(paths.map(async path=>(await readFile(path)).toString('base64')))
    const encoded=await page.evaluate(async sources=>{
      const images=await Promise.all(sources.map(async src=>{
        const img=new Image()
        img.src='data:image/png;base64,'+src
        await img.decode()
        return img
      }))
      const c=document.createElement('canvas')
      const w=Math.min(images[0].width,images.length===1?1440:600),h=Math.round(w*images[0].height/images[0].width)
      c.width=w*images.length
      c.height=h
      const ctx=c.getContext('2d')
    if(!ctx)throw Error('Missing canvas context')
    for(const [i,img] of images.entries())ctx.drawImage(img,i*w,0,w,h)
      return c.toDataURL('image/webp',.92).split(',')[1]
    },sources)
    await writeFile('docs/hanami/'+name+'.webp',Buffer.from(encoded,'base64'))
  }
}finally{await browser.close()}
