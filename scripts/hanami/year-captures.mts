declare const year:import('./year-view.mjs').YearAPI
import {chromium} from '@playwright/test'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {sha256} from '../costa/export.mjs'
import assert from 'node:assert/strict'

const dir='test-results/year/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
await mkdir('dist-pack',{recursive:true})
try{
  const p=await browser.newPage({viewport:{width:1500,height:965}})
  p.setDefaultTimeout(120000)
  const errors:string[]=[]
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(new URL('recipes/year.html',process.env.CATALOG_URL??'http://127.0.0.1:4191/').href)
  await p.context().setOffline(true)
  await p.waitForFunction(()=>window.year)
  await p.screenshot({path:dir+'editor.png',fullPage:true})
  const times=[21,89,177,316]
  for(const style of ['natural','voxel']){
    await p.selectOption('#style',style)
    await p.evaluate(b=>year.resize(b?960:1440,b?540:810),style==='voxel')
    const files=[]
    for(const day of times){
      const data=await p.evaluate(d=>{
        year.draw(d)
        const screen=document.querySelector('canvas')
        if(!screen)throw Error('Missing screen')
        return screen.toDataURL().split(',')[1]
      },day)
      files.push(data)
      const raw=Buffer.from(data,'base64')
      assert.ok(raw.length>80000)
      console.log(style,day,sha256(raw))
      await writeFile(dir+style+'-'+day+'.png',raw)
    }
    const [sheet,webp,feature]=await p.evaluate(async({files,style})=>{
      const images=await Promise.all(files.map(async data=>{
        const img=new Image()
        img.src='data:image/png;base64,'+data;await img.decode()
        return img
      }))
      const c=document.createElement('canvas'),ctx=c.getContext('2d')
      if(!ctx)throw Error('Missing canvas context')
      c.width=2016;c.height=1360
      ctx.fillStyle='#10201e';ctx.fillRect(0,0,c.width,c.height)
      ctx.fillStyle='#ffced3';ctx.font='54px Georgia,serif'
      ctx.fillText('A year in the park',38,80)
      ctx.fillStyle='#c1ccc0';ctx.font='bold 18px system-ui';ctx.textAlign='right'
      ctx.fillText('HANAMI    /    '+(style==='voxel'?'VOXEL':'BOTANICAL')+'    /    FIXED CAMERA',1974,73)
      ctx.textAlign='left'
      for(const [i,img] of images.entries()){
        const x=36+984*(i%2),y=150+612*Math.floor(i/2)
        ctx.drawImage(img,x,y,960,540)
        ctx.fillStyle='#f8ecdb';ctx.font='24px system-ui'
        ctx.fillText(['22 January     /     Winter rest','31 March     /     Full bloom','27 June     /     Summer canopy','13 November     /     Autumn color'][i],x,y-15)
      }
      const sheet=c.toDataURL(),webp=c.toDataURL('image/webp',.95)
      c.width=1440;c.height=810
      for(let i=0;i<3;i++){
        const x=i*480
        ctx.save();ctx.beginPath()
        ctx.moveTo(i?x+78:0,0);ctx.lineTo(x+558,0)
        ctx.lineTo(i===2?1440:x+402,810);ctx.lineTo(x-78,810)
        ctx.closePath();ctx.clip();ctx.drawImage(images[1+i],0,0,1440,810);ctx.restore()
        if(i){ctx.strokeStyle='#fffdec';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x+78,0);ctx.lineTo(x-78,810);ctx.stroke()}
      }
      return [sheet,webp,c.toDataURL('image/webp',.94)].map(x=>x.split(',')[1])
    },{files,style})
    await writeFile('dist-pack/Hanami-'+(style==='natural'?'Seasons':'Voxel')+'.png',Buffer.from(sheet,'base64'))
    await writeFile('docs/hanami/year-'+style+'.webp',Buffer.from(webp,'base64'))
    if(style==='natural')await writeFile('public/assets/hanami-year.webp',Buffer.from(feature,'base64'))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
