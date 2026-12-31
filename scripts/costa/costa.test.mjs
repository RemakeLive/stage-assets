import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {generateAsset,sha256,style} from './export.mjs'
import {street} from './street.mjs'
import {villa} from './villa.mjs'
import {urban} from './urban.mjs'
import {cars} from './cars.mjs'
import {modules} from './modules.mjs'
import {transit} from './transit.mjs'
import {apartment} from './apartment.mjs'
import {bay} from './bay.mjs'
import {tourData} from './tour.mjs'
import {lumbre} from './lumbre.mjs'
import {houseData} from './lumbre-project.mjs'
import {checkHouse} from './lumbre-check.mjs'
import {district} from './district.mjs'

const asset=file=>readFile(new URL('../../public/assets/'+file,import.meta.url))
const {assets,scenes,projects}=JSON.parse(await asset('catalog.json'))
const rows=assets.filter(row=>row.style===style)
const definitions=[...villa,...urban,...cars,...street,...district,...modules,...transit,...apartment,...bay,...lumbre]
const close=(a,b,tolerance=.00051)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)
test('the original 66 catalog entries are unchanged and Costa has one entry per recipe',()=>{
  assert.equal(sha256(JSON.stringify(assets.slice(0,66))),'fde6a8f3a995c785c05369c183d3256529462923e89676b5cd7fa93f3be3544f')
  assert.equal(sha256(JSON.stringify([assets.slice(0,90),scenes.slice(0,2)])),
    'c18acde03aaffbda14c8947a68fa9b78d58b2e6134bb9699c9bc1622dee063f8')
  assert.equal(sha256(JSON.stringify([assets.slice(0,106),scenes.slice(0,3),projects.slice(0,1)])),
    '9aa0fad9490336b86e5cef8b8a6910eda2c099da14675333ec13952a9ee8733d')
  assert.deepEqual(rows.map(a=>a.id),definitions.map(([id])=>id))
  assert.equal(assets.length,66+definitions.length)
})
test('regeneration matches the shipped GLB bytes, dimensions and material draws',async()=>{
  for(const [i,def] of definitions.entries()){
    const {entry}=await generateAsset(def)
    assert.deepEqual(entry,rows[i])
  }
})
test('static levels restore the editable street frame and reduce submission cost',()=>{
  const levels=rows.filter(a=>a.lod?.source==='costa-paseo')
  assert.deepEqual(levels.map(a=>a.lod.level),['medium','distant'])
  for(const [i,a] of levels.entries()){
    assert.ok(a.draws<=[16,8][i])
    assert.ok(a.bytes<[7,3][i]*1024*1024)
    assert.ok(Math.abs(a.lod.position[0])<.25)
    assert.deepEqual(a.lod.position.slice(1),[0,-6])
    assert.equal(a.size[2],30)
  }
})
function accessor(json,bin,i) {
  const a=json.accessors[i],v=json.bufferViews[a.bufferView]
  const Ctor={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  const components={SCALAR:1,VEC2:2,VEC3:3}[a.type]
  assert.ok(Ctor&&components)
  const step=v.byteStride?v.byteStride/Ctor.BYTES_PER_ELEMENT:components
  assert.ok(Number.isInteger(step)&&step>=components)
  const count=step*(a.count-1)+components
  assert.ok((a.byteOffset??0)+count*Ctor.BYTES_PER_ELEMENT<=v.byteLength)
  const raw=new Ctor(bin.buffer,bin.byteOffset+(v.byteOffset??0)+(a.byteOffset??0),count)
  const data=step===components?raw:raw.filter((_,i)=>i%step<components)
  assert.ok(data.every(Number.isFinite))
  return data
}
test('indexed mesh counts, PBR, embedded maps, valid UVs, world bounds and wheel contact',async()=>{
  for(const row of rows){
    assert.equal(row.unit,'meter')
    assert.equal(row.metersPerUnit,1)
    assert.ok(row.bytes<8*1024*1024)
    const b=await asset(row.model),len=b.readUInt32LE(12)
    const j=JSON.parse(b.subarray(20,20+len)),bin=b.subarray(28+len)
    assert.ok(!j.extensionsRequired?.length)
    assert.ok(j.images.length>=2)
    for(const image of j.images) {
      const v=j.bufferViews[image.bufferView]
      assert.equal(image.mimeType,'image/png')
      assert.equal(bin.readUInt32BE(v.byteOffset+16),128)
      assert.equal(bin.readUInt32BE(v.byteOffset+20),128)
    }
    for(const mat of j.materials) {
      const p=mat.pbrMetallicRoughness
      for(const n of [p.roughnessFactor??1,p.metallicFactor??1,...(p.baseColorFactor??[])])assert.ok(n>=0&&n<=1)
      if(mat.extras?.surface)for(const tex of [p.baseColorTexture,p.metallicRoughnessTexture]){
        assert.ok(j.images[j.textures[tex.index].source])
      }
    }
    const bounds=new T.Box3(),point=new T.Vector3()
    let wheels=0,draws=0,triangles=0
    function visit(index,parent){
      const n=j.nodes[index],matrix=new T.Matrix4()
      if(n.matrix)matrix.fromArray(n.matrix)
      else matrix.compose(new T.Vector3(...n.translation??[0,0,0]),new T.Quaternion(...n.rotation??[0,0,0,1]),new T.Vector3(...n.scale??[1,1,1]))
      matrix.premultiply(parent)
      const box=new T.Box3()
      for(const child of n.children??[])box.union(visit(child,matrix))
      for(const p of j.meshes[n.mesh]?.primitives??[]) {
        const pos=accessor(j,bin,p.attributes.POSITION)
        const norm=accessor(j,bin,p.attributes.NORMAL)
        const uv=accessor(j,bin,p.attributes.TEXCOORD_0)
        if(row.lod){
          const color=p.attributes.COLOR_0
          assert.equal(j.accessors[color].normalized,true)
          assert.equal(accessor(j,bin,color).length,pos.length)
        }
        const indices=accessor(j,bin,p.indices)
        assert.equal(pos.length,norm.length)
        assert.equal(uv.length*3,pos.length*2)
        assert.ok(indices.every(k=>k*3<pos.length))
        assert.equal(indices.length%3,0)
        const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
        for(let i=0;i<indices.length;i+=3){
          a.fromArray(pos,3*indices[i])
          b.fromArray(pos,3*indices[i+1]).sub(a)
          c.fromArray(pos,3*indices[i+2]).sub(a)
          assert.ok(b.cross(c).lengthSq()>1e-20,row.id)
        }
        for(let i=0;i<pos.length;i+=3) {
          box.expandByPoint(point.fromArray(pos,i).applyMatrix4(matrix))
          close(point.fromArray(norm,i).length(),1,.001)
        }
        draws++
        triangles+=indices.length/3
      }
      if(/^Wheel(F|R)(L|R)$/.test(n.name)){
        wheels++
        close(box.min.y,0,.002)
      }
      return box
    }
    for(const i of j.scenes[j.scene].nodes)bounds.union(visit(i,new T.Matrix4()))
    assert.equal(triangles,row.triangles)
    assert.equal(draws,row.draws)
    assert.ok(draws<200)
    if(row.category==='Vehicles'){
      assert.equal(wheels,4,row.id)
      assert.ok(row.size[2]>3.8&&row.size[2]<6.5)
    }
    close(bounds.min.y,0)
    close(bounds.min.x,-bounds.max.x)
    close(bounds.min.z,-bounds.max.z)
    bounds.getSize(point).toArray().forEach((v,i)=>{assert.ok(v>0);close(v,row.size[i])})
  }
})
test('each structure references exact GLBs and fits the expanded Stage project',async()=>{
  assert.deepEqual(scenes.map(x=>x.id),['costa-mirador','costa-paseo','costa-parada','costa-lumbre','costa-lumbre-lot'])
  for(const scene of scenes) {
    const b=await asset(scene.prefab), p=JSON.parse(b)
    assert.equal(sha256(b),scene.sha256)
    assert.equal(b.length,scene.bytes)
    assert.equal(p.version,1)
    assert.equal(p.objects.length,scene.parts)
    assert.ok(scene.parts<=512)
    assert.equal(new Set(p.objects.map(x=>x.id)).size,p.objects.length)
    let bytes=0,tris=0
    for(const part of p.objects) {
      const row=rows.find(a=>a.id===part.asset)
      assert.equal(sha256(Buffer.from(p.assets[part.asset],'base64')),row.sha256)
      for(const v of [part.position,part.rotation,part.scale]){
        assert.equal(v.length,3)
        assert.ok(v.every(Number.isFinite))
      }
      assert.ok(part.scale.every(x=>x>0))
      bytes+=row.bytes
      tris+=row.triangles
    }
    assert.equal(bytes,scene.placementBytes)
    assert.equal(tris,scene.triangles)
    assert.ok(bytes<32*1024*1024)
    if(scene.id==='costa-mirador')assert.equal(tris,rows.find(a=>a.id==='costa-villa').triangles)
  }
})
test('the 20 s Stage tour regenerates with exact model bytes and timed cuts',async()=>{
  const {data,entry}=await tourData(new URL('../../public/assets/',import.meta.url),rows)
  assert.deepEqual(projects[0],entry)
  assert.equal(sha256(await asset(entry.file)),entry.sha256)
  assert.ok(data.length<64*1024*1024)
  const {scenes:[scene],components}=JSON.parse(data)
  assert.ok(components.Characters.source.includes('createShow'))
  assert.equal(scene.duration,20000)
  const {objects,shots}=scene.layers[0].props
  assert.equal(shots.length,10)
  assert.deepEqual(shots.filter(s=>s.cut).map(s=>s.at),[4000,8000,12000,16000])
  assert.ok(objects.length<=2048)
  let bytes=0
  for(const obj of objects){
    const b=Buffer.from(obj.glb,'base64')
    assert.equal(sha256(b),rows.find(a=>a.id===obj.id).sha256)
    assert.ok(obj.glb.length<=12*1024*1024)
    bytes+=b.length
    assert.ok(obj.keys.every(k=>k.interpolation==='hold'))
  }
  assert.ok(bytes<32*1024*1024)
  for(const [i,s] of shots.entries()){
    assert.ok(s.at>=0&&s.at<scene.duration&&(!i||s.at>shots[i-1].at))
    assert.ok([...s.from,...s.to,s.fov].every(Number.isFinite))
    const active=objects.filter(o=>o.keys.findLast(k=>k.at<=s.at).position[1]===0)
    assert.equal(active.filter(o=>['costa-paseo-medium','costa-villa','costa-ola-residence'].includes(o.id)).length,1)
  }
})
test('assembly hinges and the furnished residence retain their local datums',async()=>{
  async function parts(id){
    const file=await asset('costa-'+id+'.glb')
    const j=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
    const groups=new Map()
    function visit(i,parent){
      const n=j.nodes[i]
      const world=parent.clone()
      if(n.matrix)world.multiply(new T.Matrix4().fromArray(n.matrix))
      let triangles=0
      for(const c of n.children??[])triangles+=visit(c,world)
      for(const p of j.meshes[n.mesh]?.primitives??[])triangles+=j.accessors[p.indices].count/3
      if(n.children)groups.set(n.name,{local:n.matrix?.slice(12,15)??[0,0,0],
        world:new T.Vector3().setFromMatrixPosition(world),triangles})
      return triangles
    }
    for(const i of j.scenes[j.scene].nodes)visit(i,new T.Matrix4())
    return groups
  }
  for(const [id,node,pivot] of [
    ['window','SlidingLight',[.834,0,.042]],['door','PivotLeaf',[-.938,0,0]],
    ['vanity','VanityDrawerL',[-.438,.287,0]],['vanity','VanityDrawerR',[.438,.287,0]],
    ['island','OvenDoor',[-.33,.19,.464]],
  ]){
    const part=(await parts(id)).get(node)
    assert.ok(part?.triangles>0,node)
    assert.deepEqual(part.local,pivot)
  }
  const flat=await parts('ola-residence'),tower=await parts('ola-furnished')
  for(const key of ['Living room','Kitchen and dining','Primary suite','Bath, utility and lift hall']){
    const a=flat.get(key),b=tower.get(key)
    assert.ok(a.triangles>0)
    assert.equal(a.triangles,b.triangles)
    close(b.world.x,a.world.x)
    close(b.world.z,a.world.z)
    close(b.world.y-a.world.y,13.44)
  }
})
test('Casa Lumbre room placements, route clearances and camera sweeps',async()=>{
  const {entry,data}=await houseData(new URL('../../public/assets/',import.meta.url),rows)
  assert.deepEqual(projects[1],entry)
  assert.equal(entry.sha256,sha256(await asset(entry.file)))
  const project=JSON.parse(data),scene=project.scenes[0]
  const {objects,shots}=scene.layers[0].props
  assert.equal(scene.duration,34000)
  assert.equal(shots.length,20)
  assert.ok(data.length<64*1024*1024)
  assert.equal(objects.length,20)
  const lot=JSON.parse(await asset('costa-lumbre-lot.stage-prefab.json'))
  for(const [i,part] of lot.objects.entries()){
    const obj=objects[i]
    for(const key of ['position','rotation','scale'])assert.deepEqual(obj[key],part[key])
    assert.equal(obj.glb,lot.assets[part.asset])
  }
  const compact=rows.find(a=>a.id==='costa-lumbre-home')
  assert.ok(compact.draws<=60&&compact.bytes<5*1024*1024)
  assert.deepEqual(compact.lod.position,[0,-.25,0])
  assert.ok(compact.triangles<scenes.find(s=>s.id==='costa-lumbre').triangles)
  for(const [i,s] of shots.entries()){
    assert.ok(s.at>=0&&s.at<scene.duration&&(!i||s.at>shots[i-1].at))
    assert.equal(!!s.cut,i!==0&&i%2===0)
    assert.ok([...s.from,...s.to,s.fov].every(Number.isFinite))
  }
  checkHouse(project,accessor)
  // The grouped house must retain both clearances and contact surfaces.
  const model={...objects[0],position:compact.lod.position,name:compact.name,
    glb:(await asset(compact.model)).toString('base64')}
  scene.layers[0].props.objects=[model,...objects.slice(6)]
  checkHouse(project,accessor)
})
