import {must} from '../../sdk/shared/types.mjs'
import type {CameraDocument,TestGLB} from './types.mjs'
import type {Catalog,Recipe} from './types.mjs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {accessor} from '../accessor.mjs'
import {sha256} from '../costa/export.mjs'
import {survey} from '../costa/lumbre-check.mjs'
import {inventory} from '../costa/alameda-metrics.mjs'
import {grow,trees} from './tree.mjs'
import {collection} from './kit.mjs'
import {makePark} from './project.mjs'

const read=(file:string)=>readFile('public/assets/'+file)
const catalog:Catalog=JSON.parse((await read('catalog.json')).toString())
// Compare the original snapshot independently of the separately tested Fauna collection.
catalog.assets=catalog.assets.filter(a=>!a.id.startsWith('animal-'))
const previous={...catalog,assets:catalog.assets.slice(0,241),projects:catalog.projects.slice(0,12)}
const models=await collection()

test('Alameda catalog is intact and the 23 new models reproduce exactly',async()=>{
  assert.equal(sha256(Buffer.from(JSON.stringify(previous))),'7d23f8416ba45e03f05d201fc831afcd246b1e76d4a9f635302231679466ce6c')
  assert.equal(models.size,23)
  assert.deepEqual(catalog.assets.slice(241),[...models.values()].map(m=>m.entry))
  for(const {entry,glb} of models.values()){
    assert.equal(sha256(await read(entry.model)),entry.sha256)
    assert.ok(entry.size.every(v=>v>0&&Number.isFinite(v)))
    assert.equal(entry.metersPerUnit,1)
    assert.ok(glb.length<3*1024*1024)
    const len=glb.readUInt32LE(12),doc:TestGLB=JSON.parse(glb.subarray(20,20+len).toString()),bin=Buffer.from(glb.subarray(28+len))
    let draws=0,triangles=0
    for(const mesh of doc.meshes)for(const p of mesh.primitives){
      const a=(k:string)=>accessor(doc,bin,p.attributes[k])
      const v=a('POSITION'),uv=a('TEXCOORD_0'),normal=a('NORMAL')
      assert.equal(v.length,normal.length)
      assert.equal(uv.length/2,v.length/3)
      for(let i=0;i<v.length;i+=3)assert.ok(Math.abs(Math.hypot(normal[i],normal[i+1],normal[i+2])-1)<.001,entry.id)
      const ix=accessor(doc,bin,p.indices)
      assert.ok(ix.every(i=>i<v.length/3))
      triangles+=ix.length/3
      draws++
      const mat=doc.materials[p.material],pbr=mat.pbrMetallicRoughness
      for(const n of [pbr.roughnessFactor??1,pbr.metallicFactor??1])assert.ok(n>=0&&n<=1)
      if(mat.extras?.tile){
        const t=doc.textures[pbr.baseColorTexture.index],img=doc.images[t.source]
        assert.equal(img.mimeType,'image/png')
        assert.ok(img.bufferView>=0)
        assert.equal(doc.samplers[t.sampler].magFilter,entry.id.startsWith('hanami-voxel-')?9728:9729)
      }
    }
    assert.equal(triangles,entry.triangles)
    assert.equal(draws,entry.draws)
    if(!entry.recipe)continue
    assert.equal(entry.size[1],entry.recipe.height)
    assert.ok(draws<=3&&doc.images.length>=2)
    if(!entry.recipe.voxel)assert.ok(doc.materials.some(m=>m.alphaMode==='MASK'))
  }
})

test('both styles accept original recipes and reject bad ranges',async()=>{
  for(const {id,recipe} of trees){
    const {entry}=await grow({...recipe,lite:true})
    assert.equal(entry.size[1],recipe.height)
    assert.ok(entry.bytes<must(models.get(id),id).entry.bytes,id)
  }
  for(const voxel of [true,false]){
    const r={voxel,species:'oak',height:4.7,season:'summer',branching:.82,fullness:1.2,color:'#81a365'}
    const digest=async (r:Partial<Recipe>)=>(await grow(r)).entry.sha256
    const base=await digest(r)
    assert.equal(base,await digest(r))
    for(const change of [{seed:34},{season:'winter'},{fullness:.65},{branching:1.27},{color:'#bad123'}])
      assert.notEqual(base,await digest({...r,...change}))
  }
  for(const bad of [{species:'elm'},{height:NaN},{fullness:0},{season:'fall'},{seed:-1},{color:'#f'}])
    await assert.rejects(grow(bad),/Invalid tree recipe/)
})

test('native park timelines and embedded GLB budgets match the three exported projects',async()=>{
  assert.equal(catalog.projects.length,17)
  let camera:import('./types.mjs').Shot[]=[]
  for(const [i,mode] of (['camera','light','voxel'] as const).entries()){
    const {entry,data}=await makePark(models,mode)
    assert.deepEqual(entry,catalog.projects[12+i])
    assert.equal(sha256(await readFile('dist/assets/'+entry.file)),entry.sha256)
    const parsed:CameraDocument=JSON.parse(data.toString())
    const props=parsed.scenes[0].layers[0].props
    const {glb,triangles,primitives}=inventory(props)
    assert.deepEqual([glb,triangles,primitives],[entry.placementBytes,entry.triangles,entry.draws])
    assert.ok(entry.bytes<25e6&&entry.triangles<330000&&entry.draws<=170)
    assert.equal(!!props.shaderPack,mode!=='light')
    if(!camera.length)camera=props.shots
    assert.deepEqual(props.shots,camera)
    assert.equal(props.objects.filter(o=>o.parent==='petals').length,i===1?19:34)
    assert.equal(props.objects.filter(o=>o.parent==='grove').length,15)
    for(const obj of props.objects.filter(o=>['petals','grove'].includes(o.parent??''))){
      assert.ok(obj.keys?.length)
      assert.equal(obj.keys[0].at,0)
      assert.equal(obj.keys[obj.keys.length-1].at,entry.duration)
      assert.notDeepEqual(obj.keys[0].rotation,obj.keys[obj.keys.length-1].rotation)
      for(let i=1;i<obj.keys.length;i++)assert.ok(obj.keys[i].at>obj.keys[i-1].at)
    }
    // Exclude falling particles. Check the static planting, including alpha cards.
    const {clear}=survey(props.objects.filter(o=>o.parent!=='petals'),accessor)
    for(let k=0;k<camera.length;k+=2)for(let n=0;n<=24;n++){
      const eye=camera[k].from.map((v,i)=>v+(camera[k+1].from[i]-v)*n/24)
      clear(mode+' shot '+k/2+' sample '+n,eye.map(x=>x-.11),eye.map(x=>x+.11))
    }
  }
})

test('portable final passes reproduce the embedded Stage shaders',async()=>{
  const {shaders}=await import('./shaders.mjs')
  const {unzipSync}=await import('three/addons/libs/fflate.module.js')
  for(const [i,{name,bytes}] of shaders().entries()){
    const pack=await read(name)
    assert.equal(sha256(pack),sha256(bytes))
    const fragment=new TextDecoder().decode(unzipSync(pack)['shaders/final.fsh'])
    const doc:CameraDocument=JSON.parse(await readFile('dist/assets/'+catalog.projects[i?14:12].file,'utf8'))
    assert.equal(doc.scenes[0].layers[0].props.shaderPack?.fragment,fragment)
  }
})
