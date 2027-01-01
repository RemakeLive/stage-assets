// SPDX-License-Identifier: MIT
import test from 'node:test'
import assert from 'node:assert/strict'
import {inflateSync} from 'node:zlib'
import {Box3,Vector3} from 'three'
import {anatomy,masks} from './anatomy.mjs'
import {makeCoat} from './coat.mjs'
import {unwrap,samplePoint,paint} from '../fauna/atlas.mjs'
import {getProfile} from '../fauna/index.mjs'
import {generatePet,normalize,createPet,coats,presets,shapes,sha256} from './index.mjs'

const styles=['lowpoly','voxel']
const json=glb=>JSON.parse(Buffer.from(glb.subarray(20,20+new DataView(glb.buffer).getUint32(12,true))))
function geometry(glb) {
  const doc=json(glb),view=doc.bufferViews[doc.images[0].bufferView]
  const start=28+new DataView(glb.buffer).getUint32(12,true)
  return glb.slice(start,start+view.byteOffset)
}

test('14 coats × 2 styles reproduce byte for byte with one embedded PNG and no external URI',async()=>{
  assert.equal(presets.length,14)
  const hashes=new Set()
  for(const p of presets) for(const style of styles) {
    const {glb,entry,texture,recipe}=generatePet({...p,style})
    const doc=json(glb)
    assert.deepEqual(generatePet(recipe).glb,glb)
    assert.deepEqual(doc.extras.recipe,recipe)
    assert.equal(entry.bytes,glb.length)
    assert.ok(entry.bytes<200000 && entry.triangles<2200 && entry.draws===9,entry.id)
    assert.equal(entry.license,'CC0-1.0')
    assert.equal(doc.materials.length,1)
    assert.equal(doc.materials[0].name,'Coat')
    assert.equal(doc.images.length,1)
    assert.ok(!doc.images[0].uri && !doc.buffers[0].uri)
    assert.equal(doc.images[0].mimeType,'image/png')
    assert.ok(doc.meshes.every(mesh=>mesh.primitives[0].attributes.TEXCOORD_0!=null))
    assert.equal(doc.samplers[0].minFilter,style==='voxel'?9728:9729)
    const png=Buffer.from(texture)
    assert.equal(png.readUInt32BE(16),512)
    assert.equal(inflateSync(png.subarray(41,41+png.readUInt32BE(33))).length,512*(512*3+1))
    hashes.add(await sha256(texture))
  }
  assert.equal(hashes.size,28)
})

test('geometry, UVs, indices and pivots are coat-independent. Seeds affect patterned pixels',()=>{
  for(const species of ['cat','dog']) for(const style of styles) {
    const pet=createPet({species,style})
    const base=pet.render()
    for(const pattern of Object.keys(coats[species])) {
      const alt=pet.render({pattern,seed:415})
      assert.deepEqual(geometry(alt.glb),geometry(base.glb))
      assert.deepEqual(json(alt.glb).nodes,json(base.glb).nodes)
      if (['calico','tabby','tortoiseshell','merle','spots','saddle','tricolor','bicolor'].includes(pattern))
        assert.notDeepEqual(alt.texture,pet.render({pattern,seed:19}).texture,pattern)
    }
    assert.throws(()=>pet.render({ears:'folded'}))
  }
})

test('all silhouettes are grounded and have named joints. Every shape control changes geometry',()=>{
  const hashes=new Set()
  for(const [species,defs] of Object.entries(shapes)) for(const shape of Object.keys(defs)) for(const style of styles) {
    const r=normalize({species,shape,style,resolution:256})
    const model=anatomy(r)
    const bounds=new Box3().setFromObject(model,true)
    assert.ok(Math.abs(bounds.min.y)<1e-5)
    assert.ok(Math.hypot(bounds.max.x+bounds.min.x,bounds.max.z+bounds.min.z)<1e-5)
    for(const name of ['Head','Body','Tail','EarL','EarR','ForeL','ForeR','HindL','HindR']) {
      const part=model.getObjectByName(name)
      assert.ok(part.isMesh)
      if(name.startsWith('Ear')) assert.equal(part.parent.name,'Head')
      if(/^(Fore|Hind)/.test(name)) assert.ok(Math.abs(new Box3().setFromObject(part,true).min.y)<1e-5)
    }
    hashes.add(JSON.stringify(unwrap(model,r,getProfile(r.species)).dimensions))
    const base=geometry(generatePet(r).glb)
    for(const alt of [{size:.7},{ears:r.ears==='floppy'?'pointed':'floppy'},{muzzle:r.muzzle==='long'?'short':'long'},
      {tail:r.tail==='curl'?'swept':'curl'},{fur:r.fur==='long'?'short':'long'},{build:r.build==='stocky'?'slender':'stocky'}])
      assert.notDeepEqual(geometry(generatePet({...r,...alt}).glb),base)
  }
  assert.ok(hashes.size>=12)
})

test('UV charts are disjoint including gutters, map back to shared spatial points, and preserve voxel edge colors',()=>{
  for (const style of styles) for(const resolution of [256,512,1024]) {
    const r=normalize({species:'dog',pattern:'merle',shape:'shepherd',style,resolution})
    const a=unwrap(anatomy(r),r,getProfile(r.species))
    const occupied=new Uint8Array(resolution**2)
    const pixels=paint(a,makeCoat(r))
    const rgb=(i,j)=>pixels.slice((j*resolution+i)*3,(j*resolution+i)*3+3).join()
    const colors=new Map(),points=new Map()
    let checked=0
    for(const c of a.charts) {
      assert.ok(c.left>=2 && c.top>=2 && c.left+c.w+2<=resolution && c.top+c.h+2<=resolution)
      for(let y=c.top-2;y<c.top+c.h+2;y++) for(let x=c.left-2;x<c.left+c.w+2;x++)
        assert.equal(occupied[y*resolution+x]++,0)
      for(const [i,id] of c.ids.entries()) {
        const x=c.uv[id*2]*resolution-c.left,y=c.uv[id*2+1]*resolution-c.top
        assert.ok(x>=-.0001 && x<=c.w+.0001 && y>=-.0001 && y<=c.h+.0001)
        const p=samplePoint(c,x-.5,y-.5,false)
        assert.ok(new Vector3(...p).distanceTo(new Vector3(...c.points[i]))<.0001)
        const k=c.mask+':'+c.points[i].join()
        if(points.has(k)) {
          checked++
          assert.ok(points.get(k).distanceTo(new Vector3(...p))<.0002)
        }
        points.set(k,new Vector3(...p))
        if(a.voxel) assert.equal(Math.abs(x-Math.round(x))+Math.abs(y-Math.round(y)),0)
      }
      if(a.voxel) for(let j=0;j<c.h;j++) for(let i=0;i<c.w;i++) {
        const k=c.mask+':'+samplePoint(c,i,j,true).join()
        const color=rgb(c.left+i,c.top+j)
        if(colors.has(k)) assert.equal(color,colors.get(k))
        colors.set(k,color)
      }
    }
    assert.ok(checked>300)
  }
})

test('palette edits respect the semantic masks and reject malformed recipes',()=>{
  const r=normalize({pattern:'tuxedo'})
  const atlas=unwrap(anatomy(r),r,getProfile(r.species))
  const used=new Set(atlas.charts.map(c=>c.mask))
  for (const key of Object.keys(masks)) if(key!=='tongue') assert.ok(used.has(key),key)
  const a=makeCoat(r),b=makeCoat({...r,palette:Array(4).fill('#cc1144')})
  for (const id of ['eye','nose','glint','iris','inner','tongue']) assert.equal(a(id,0,0,0),b(id,0,0,0))
  assert.notEqual(a('coat',0,10,0),b('coat',0,10,0))
  assert.notEqual(a('coat',0,10,0),a('foot',0,1,0))
  for(const bad of [{size:0},{size:Infinity},{seed:1.5},{seed:-1},{species:'otter'},{pattern:'merle'},
    {resolution:513},{style:'other'},{palette:['red']},{shape:'toString'},{ears:'anything'}])
    assert.throws(()=>normalize(bad))
})
