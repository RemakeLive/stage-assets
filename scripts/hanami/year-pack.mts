import type {CameraDocument,Package,Validation} from './types.mjs'
import {ensureDownloads} from '../downloads.mjs'
import {zipSync,unzipSync} from 'three/addons/libs/fflate.module.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {deflateSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {posix} from 'node:path'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'
import {chunk} from '../pixel-glb.mjs'
import {attach} from './tree-core.mjs'
import {ornament} from './ornaments.mjs'
import {walkModels} from './walks.mjs'
import {buildYear} from './year-data.mjs'
import {settings} from './year-life.mjs'
import {gardenPalette} from './pond-light.mjs'

await ensureDownloads()
const dir='dist/assets/',files=new Map<string,Buffer>()
const add=(path:string,data:string|Uint8Array)=>files.set(path,typeof data==='string'?Buffer.from(data):Buffer.from(data))
const verify=process.argv.includes('--verify')
const validator:Validation|null=verify?createRequire(new URL('../../test-results/validation/package.json',import.meta.url))('gltf-validator'):null
let count=0
async function include(path:string):Promise<void>{
  if(files.has('source/'+path))return
  if(!/^(?:scripts|sdk)\/[a-z0-9./-]+\.(mjs|json|html)$/.test(path)||path.includes('..'))throw Error('Unexpected import '+path)
  const code=await readFile(path,'utf8')
  add('source/'+path,code)
  for(const [,spec] of code.matchAll(/\bfrom\s*['"](\.[^'"]+)['"]/g))
    await include(posix.join(posix.dirname(path),spec))
}
function texture({width,height,data}:{width:number;height:number;data:Uint8Array}){
  const row=width*4,raw=Buffer.alloc((row+1)*height)
  for(let y=0;y<height;y++)raw.set(data.subarray(y*row,(y+1)*row),y*(row+1)+1)
  const header=Buffer.alloc(13)
  header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=6
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
async function saveGLB(path:string,b:Buffer){
  if(validator){
    const {issues}=await validator.validateBytes(b)
    assert.equal(issues.numErrors+issues.numWarnings,0,path+JSON.stringify(issues.messages.slice(0,3)))
  }
  assert.ok(b.length<8*1024**2)
  add(path,b)
  count++
}
const {stock,trees}=await buildYear()
for(const [name,{wood,...info}] of Object.entries<{wood:string;sha256:string}>(stock)){
  const b=Buffer.from(wood,'base64')
  assert.equal(sha256(b),info.sha256)
  await saveGLB('wood/'+name+'.glb',b)
  add('anchors/'+name+'.json',JSON.stringify(info))
}
for(const species of ['sakura','pine','oak']){
  const kinds=['leaves','buds','flowers','fruit','leaf']
  if(species==='sakura')kinds.push('petal')
  for(const kind of kinds)for(const lite of [false,true]){
    const m=ornament(species,kind,lite)
    const image=m.material.map?.image
    if(image){m.material.map=null;m.material.userData.tile='organ'}
    const color=m.geometry.attributes.color
    for(let j=0;j<color.array.length;j++)color.array[j]=Math.min(1,color.array[j])
    const b=await new GLTFExporter().parseAsync(m,{binary:true})
    assert(b instanceof ArrayBuffer)
    const label=species==='pine'&&kind==='fruit'?'cone':species==='pine'&&kind==='flowers'?'pollen':kind
    const binary=image?attach(b,{organ:texture(rawPixels(image))},false):new Uint8Array(b)
    await saveGLB('organs/'+species+'-'+label+(lite?'-light':'')+'.glb',
      Buffer.from(binary))
  }
}
add('placements.json',JSON.stringify({trees,columns:['joint','x','y','z','azimuth','radius','lift']},null,2))
add('example-plan.json',JSON.stringify({...settings(),sky:'sunset',day:316,climate:{latitude:38,warmth:-1,shift:12},
  trees:{'tree-14':{offset:6,flowers:false,removed:['natural/leaves/37']}}},null,2))
for(const file of ['pond-stage.mjs','year-data.mjs','year-page.mjs','year-view.mjs','year-stage.mjs','year.html','phenology.test.mjs','year.test.mjs'])
  await include('scripts/hanami/'+file)
const {dependencies:{three},devDependencies:{vite}}:Package=JSON.parse(await readFile('package.json','utf8'))
add('source/package.json',JSON.stringify({private:true,type:'module',
  scripts:{build:'node scripts/hanami/year-stage.mjs --catalog && node scripts/hanami/year-page.mjs',
    'pond:light':'node scripts/hanami/pond-stage.mjs',
    test:'node --test scripts/hanami/phenology.test.mjs scripts/hanami/year.test.mjs sdk/atmosphere/sky.test.mjs sdk/atmosphere/stage.test.mjs'},dependencies:{three,vite}},null,2)+'\n')
add('source/public/assets/catalog.json',await readFile('public/assets/catalog.json'))
for(const {entry,glb} of (await walkModels({onlyCamera:true})).values())
  add('source/public/assets/'+entry.model,glb)
for(const file of ['LICENSE','ASSET-LICENSE.md'])add(file,await readFile(file))
for(const image of ['pond.webp','pond-voxel.webp','pond-optics.webp'])add(image,await readFile('docs/hanami/'+image))
add('README.md',(await readFile('docs/hanami/year.md','utf8')).replaceAll('](../../','](source/'))
add('source/sdk/shared/water.md',(await readFile('sdk/shared/water.md','utf8'))
  .replace('../../docs/hanami/year.md','../../../README.md')
  .replace('../coast/cinema/README.md','https://github.com/RemakeLive/stage-assets/tree/main/sdk/coast/cinema'))
add('source/sdk/atmosphere/README.md',await readFile('sdk/atmosphere/README.md'))
for(const test of ['sky','stage'])await include('sdk/atmosphere/'+test+'.test.mjs')
add('source/docs/hanami/phenology.md',await readFile('docs/hanami/phenology.md'))
add('SHA256SUMS',[...files].map(([path,b])=>sha256(b)+'  '+path+'\n').join(''))
const packed=zipSync(Object.fromEntries(files),{level:6,mtime:new Date(2020,0,1)})
const unpacked=unzipSync(packed)
const root='test-results/year-kit/'
for(const [path,data] of files){
  assert.equal(sha256(unpacked[path]),sha256(data))
  if(!path.startsWith('source/')&&path!=='example-plan.json')continue
  await mkdir(root+posix.dirname(path),{recursive:true})
  await writeFile(root+path,unpacked[path])
}
if(validator){
  const cwd=root+'source'
  for(const args of [['scripts/hanami/pond-stage.mjs'],['scripts/hanami/year-stage.mjs','--catalog'],['scripts/hanami/year-page.mjs'],
    ['scripts/hanami/year-stage.mjs','--plan','../example-plan.json'],
    ['--test','scripts/hanami/phenology.test.mjs','scripts/hanami/year.test.mjs','sdk/atmosphere/sky.test.mjs','sdk/atmosphere/stage.test.mjs']])
    execFileSync(process.execPath,args,{cwd,stdio:'inherit'})
  const props=(b:Buffer)=>{const doc:CameraDocument=JSON.parse(b.toString());return doc.scenes[0].layers[0].props}
  const prior=props(await readFile(dir+'hanami-year.stage.json'))
  const expected=gardenPalette(JSON.parse(files.get('example-plan.json')?.toString()??''),prior.atmosphere)
  const custom=props(await readFile(cwd+'/test-results/year/custom.stage.json'))
  assert.deepEqual(custom.atmosphere,expected.atmosphere)
  assert.deepEqual(custom.lighting,{...prior.lighting,...expected.lighting})
  for(const file of [dir+'hanami-year.stage.json','dist/recipes/year.html'])
    assert.equal(sha256(await readFile(cwd+'/'+file)),sha256(await readFile(file)),file)
}
await mkdir('dist-pack',{recursive:true})
await writeFile('dist-pack/Hanami-Year-Kit.zip',packed)
console.log(files.size,'files',count,'GLBs',packed.length,'bytes',sha256(packed))

function rawPixels(image:unknown){
  assert(image&&typeof image==='object'&&'width' in image&&'height' in image&&'data' in image)
  const {width,height,data}=image
  assert(typeof width==='number'&&typeof height==='number'&&data instanceof Uint8Array)
  return {width,height,data}
}
