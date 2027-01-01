import './costa/harbor/harbor.test.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {encodeProject} from './project-api.mjs'

const dir = new URL('../dist/api/v1/',import.meta.url)
const digest = b => createHash('sha256').update(b).digest('hex')
test('v1 index resolves to bounded, data-only scene payloads',async () => {
  const index = await readFile(new URL('projects.json',dir))
  assert(index.length <= 65536)
  const {version,projects} = JSON.parse(index)
  assert.equal(version,1)
  for(const id of ['costa','hanami','hanami-pond']) assert(projects.some(row=>row.id===id))
  for(const row of projects) {
    assert.equal(row.editor,'stage-3d')
    assert.equal(row.file,row.id+'-'+row.sha256+'.bin')
    assert.equal(row.encoding,'gzip')
    assert.equal(row.thumbnail,row.id+'.webp')
    assert((await readFile(new URL(row.thumbnail,dir))).length > 0)
    const bytes=await readFile(new URL(row.file,dir))
    assert.equal(bytes.length,row.bytes)
    assert.equal(digest(bytes),row.sha256)
    const raw=gunzipSync(bytes,{maxOutputLength:32*1024**2})
    assert.equal(raw.length,row.jsonBytes)
    const data=JSON.parse(raw)
    assert.deepEqual(Object.keys(data).sort(),['background','duration','height','name','props','version','width'])
    assert.equal(data.duration,row.duration)
    assert(!data.props.shaderPack && !data.props.actors.length)
    assert(data.props.shots.length && data.props.objects.length)
  }
})
test('an additional ID requires no reader update, rejects bad paths, changed source or shaders',()=>{
  const sample = (shaderPack, duration=1000, patch={})=>Buffer.from(JSON.stringify({name:"Demo",width:800,height:600,background:"#222222",scenes:[{start:"load",loop:true,duration,layers:[{component:'Characters',props:{
    actors:[],shots:[{at:0,from:[0,0,4],to:[0,0,0]}],
    objects:[{id:'cube',kind:'box',position:[0,0,0]}],shaderPack,...patch,
  }}]}]}))
  const data=sample()
  const title={en:'Demo',es:'Demo'}
  const row={id:'demo-3',data,title,description:title,expected:digest(data)}
  assert.equal(encodeProject(row).entry.id,row.id)
  const encode=data=>encodeProject({...row,data,expected:digest(data)})
  const minimum=encode(sample(undefined,16))
  assert.equal(minimum.entry.duration,16)
  const {props}=JSON.parse(gunzipSync(minimum.body))
  assert.deepEqual(props.shots,[{at:0,from:[0,0,4],to:[0,0,0]}])
  assert.deepEqual(props.objects,[{id:'cube',kind:'box',position:[0,0,0]}])
  for(const invalid of [1,15,16.5,3600001])assert.throws(()=>encode(sample(undefined,invalid)))
  assert.equal(encode(sample(undefined,3600000)).entry.duration,3600000)
  for(const patch of [{shots:[{}]},{objects:[{}]}])assert.throws(()=>encode(sample(undefined,16,patch)))
  assert.throws(()=>encodeProject({...row,id:'../demo'}))
  assert.throws(()=>encodeProject({...row,expected:'mismatch'}))
  const bad=sample({source:'unsupported'})
  assert.throws(()=>encodeProject({...row,data:bad,expected:digest(bad)}))
})
