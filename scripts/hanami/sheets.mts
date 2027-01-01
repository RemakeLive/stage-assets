import {readFile,mkdir} from 'node:fs/promises'
import {chromium} from '@playwright/test'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
await mkdir('dist-pack',{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1040}})
  const src=async (name:string)=>'data:image/png;base64,'+(await readFile('test-results/hanami-'+name+'.png')).toString('base64')
  async function sheet(file:string,title:string,note:string,grid:string,body:string,footer:string){
    await page.setContent(`<!doctype html><html lang="en"><style>
      *{box-sizing:border-box}body{background:#f8f6ef;color:#243d37;padding:50px 64px 38px;margin:0;font:23px Arial,sans-serif}
      header,footer{display:flex;align-items:center;justify-content:space-between}
      h1{font:67px Georgia,serif;letter-spacing:-3px;margin:0 0 28px}
      b{font-size:18px;letter-spacing:.13em;color:#833750}
      header div{text-align:right;line-height:1.7;padding-bottom:18px}
      main{display:grid;grid-template-columns:${grid};gap:18px}
      img{display:block;width:100%;height:auto;border-radius:8px}
      h2{font:38px Georgia,serif;letter-spacing:-.025em;margin:10px 0 0}
      footer{font-size:20px;margin-top:32px;border-top:1px solid #b3beba;padding-top:22px}
      section{display:grid;gap:12px;align-content:start}section div{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      em{font-style:normal;color:#637a70;font-size:21px}
    </style><header><h1>${title}</h1><div><b>STAGE ASSETS &nbsp; / &nbsp; HANAMI</b><br>${note}</div></header>
    <main>${body}</main><footer><span>${footer}</span><b>ORIGINAL CC0 MODELS</b></footer></html>`)
    await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
    await page.screenshot({path:'dist-pack/Hanami-'+file+'.png',fullPage:true})
  }
  let body=''
  for(const [mode,title,note] of [['camera','Morning light','Full avenue · soft diffusion'],['light','Study','Pruned crowns · native PBR'],['voxel','Block grove','Pixel foliage · lacquer bridge']]){
    body+='<section><h2>'+title+'</h2><em>'+note+'</em>'
    for(const at of [6000,2000,16700,20400])body+='<img src="'+await src(mode+'-1080-'+at)+'">'
    body+='</section>'
  }
  await sheet('Park','A walk under the cherries','Three editable scenes · six shots each','repeat(3,1fr)',body,
    'Stage 3D · 1920 × 1080 source frames · matching cameras at 6.0, 2.0, 16.7 and 20.4 s')
  body=''
  for(const [key,name,seed,h] of [['sakura','Yoshino',8,6.5],['pine','Matsu',27,9],['oak','Nara',95,8]]){
    body+='<section><h2>'+name+' · '+key+'</h2><em>'+h+' m &nbsp; / &nbsp; Seed '+seed+'</em>'
    for(const style of ['', 'voxel-']){
      const base=style+key+'-'
      body+='<img src="'+await src(base+'study')+'"><img style="aspect-ratio:2.2;object-fit:cover" src="'+await src(base+'detail')+'">'
    }
    body+='</section>'
  }
  await sheet('Trees','Two ways to grow','Botanical above · voxel below','repeat(3,1fr)',body,
    'Same species, height, seed and camera per column · Chromium WebGL · original embedded textures')
}finally{await browser.close()}
