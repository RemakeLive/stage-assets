import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
test('unique, bounded and genuinely portable GLB assets with original previews',async()=>{
 assert.equal(catalog.version,1);assert.equal(new Set(catalog.assets.map(a=>a.id)).size,catalog.assets.length);assert.equal(catalog.assets.length,58);assert.equal(new Set(catalog.assets.map(a=>a.style)).size,2)
 for(const a of catalog.assets){assert.equal(a.license,'CC0-1.0');assert.ok(a.triangles>0&&a.triangles<20000);const b=await readFile('public/assets/'+a.model);assert.equal(b.length,a.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());assert.ok(json.meshes.length);assert.ok((json.buffers??[]).every(x=>!x.uri));assert.ok((json.images??[]).every(x=>!x.uri));const preview=await readFile('public/assets/'+a.preview);assert.equal(preview.subarray(0,4).toString(),'RIFF');assert.equal(preview.subarray(8,12).toString(),'WEBP')}
})

test('all prefab parts use local verified GLBs and preserve transforms',async()=>{
 const rows=catalog.assets.filter(x=>x.prefab);assert.equal(rows.length,8)
 for(const row of rows){const p=JSON.parse(await readFile('public/assets/'+row.prefab,'utf8'));assert.equal(p.version,1);assert.equal(p.objects.length,row.parts);for(const o of p.objects){const asset=catalog.assets.find(x=>x.id===o.asset);assert.ok(asset);const b=Buffer.from(p.assets[o.asset],'base64');assert.equal(createHash('sha256').update(b).digest('hex'),asset.sha256);assert.ok(o.position.length===3&&o.rotation.length===3&&o.scale.every(n=>n>0))}}
})
