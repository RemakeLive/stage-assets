import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
test('unique, bounded and genuinely portable GLB assets with original previews',async()=>{
 assert.equal(catalog.version,1);assert.equal(new Set(catalog.assets.map(a=>a.id)).size,catalog.assets.length);assert.equal(catalog.assets.length,63);assert.equal(new Set(catalog.assets.map(a=>a.style)).size,2)
 for(const a of catalog.assets){assert.equal(a.license,'CC0-1.0');assert.ok(a.triangles>0&&a.triangles<40000);const b=await readFile('public/assets/'+a.model);assert.equal(b.length,a.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());assert.ok(json.meshes.length);assert.ok((json.buffers??[]).every(x=>!x.uri));assert.ok((json.images??[]).every(x=>!x.uri));const preview=await readFile('public/assets/'+a.preview);assert.equal(preview.subarray(0,4).toString(),'RIFF');assert.equal(preview.subarray(8,12).toString(),'WEBP')}
})

test('all prefab parts use local verified GLBs and preserve transforms',async()=>{
 const rows=catalog.assets.filter(x=>x.prefab);assert.equal(rows.length,8)
 for(const row of rows){const p=JSON.parse(await readFile('public/assets/'+row.prefab,'utf8'));assert.equal(p.version,1);assert.equal(p.objects.length,row.parts);for(const o of p.objects){const asset=catalog.assets.find(x=>x.id===o.asset);assert.ok(asset);const b=Buffer.from(p.assets[o.asset],'base64');assert.equal(createHash('sha256').update(b).digest('hex'),asset.sha256);assert.ok(o.position.length===3&&o.rotation.length===3&&o.scale.every(n=>n>0))}}
})

test('voxel architecture has consistent grid dimensions and embedded original pixel maps',async()=>{
 const sizes={'voxel-cottage':[7,7.5,7],'voxel-lodge':[9,10.5,8],'voxel-library':[9,8.5,9],'voxel-chapel':[7,12,9]}
 for(const [id,size] of Object.entries(sizes)){const a=catalog.assets.find(x=>x.id===id);assert.deepEqual(a.size,size);assert.equal(a.metersPerUnit,1)
 const b=await readFile('public/assets/'+a.model),len=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+len).toString())
 assert.ok(j.images.length>=3);for(const image of j.images){assert.equal(image.mimeType,'image/png');const v=j.bufferViews[image.bufferView],p=b.subarray(28+len+(v.byteOffset??0),28+len+(v.byteOffset??0)+v.byteLength);assert.equal(p.readUInt32BE(16),16);assert.equal(p.readUInt32BE(20),16)}
 assert.ok(j.samplers.every(x=>x.magFilter===9728&&x.minFilter===9728));assert.ok(j.meshes.length<30)
 }
 for(const row of catalog.assets.filter(x=>x.prefab)){const b=await readFile('public/assets/'+row.model),len=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+len).toString());assert.ok(j.images.length);assert.equal(j.scenes[0].nodes.length,row.parts)}
})
