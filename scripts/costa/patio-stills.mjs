// Desktop close-ups and approach shots rendered from the editable prefab.
// The context outside the 56 m frontage is the trajectory's separate surround.
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from '@playwright/test'
const photos=[
  ['district',[-7.49,10.24,30.01],[0,7,-2],49,.6],
  ['balcony',[-4.54,6.375,5.396],[.509,8.07,-2],51,.358],
  ['cycle',[15.13,1.082,12.436],[12.676,.629,11.742],47,.139],
  ['studio',[15.9,1.51,1.86],[20.419,1.339,2.315],64,.158],
  ['model',[17.135,1.848,4.041],[18.47,1.147,5.313],48,.122],
  ['court',[.621,1.532,8.781],[-6.27,1.667,5.2],54,.26],
  ['books',[-6.51,1.613,-5.952],[-9.824,1.304,-9.926],57,.148],
  ['lobby',[-.382,1.512,-.332],[.381,1.661,-6.921],64,.166],
  ['kitchen',[6.743,1.517,-7.37],[11.18,1.202,-5.535],63,.176],
  ['salon',[9.178,1.446,-6.112],[5.127,1.143,-4.184],54,.153],
  ['bed',[10.116,1.42,-9.632],[10.031,1.036,-13.593],62,.093],
  ['spa',[5.97,1.494,-10.167],[6.119,1.159,-13.351],63,.104],
]
const options=process.argv.slice(2)
const proof=options.includes('--proof')
const dir=proof?'test-results':'docs/patio'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.goto(process.env.PREVIEW_URL??'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(()=>typeof window.capture==='function')
  for(const [id,eye,target,fov,near] of photos){
    if(options.some(x=>!x.startsWith('--'))&&!options.includes(id))continue
    const opts={width:proof?480:1920,height:proof?270:1080,near,city:true,prefab:true,sky:true,
      photo:!proof,format:proof?'png':'webp',interior:true,sunDirection:[-3,4,6],eye,target,fov}
    const raw=await page.evaluate(o=>window.capture('costa-patio',o),opts)
    const file=dir+'/view-'+id+'.'+opts.format
    await writeFile(file,Buffer.from(raw,'base64'))
    console.log(file)
  }
}finally{await browser.close()}
