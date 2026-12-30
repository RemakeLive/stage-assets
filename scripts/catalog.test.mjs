import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
test('unique, bounded and genuinely portable GLB assets with original previews',async()=>{
 assert.equal(catalog.version,1);assert.equal(new Set(catalog.assets.map(a=>a.id)).size,catalog.assets.length);assert.equal(catalog.assets.length,50);assert.equal(new Set(catalog.assets.map(a=>a.style)).size,2)
 for(const a of catalog.assets){assert.equal(a.license,'CC0-1.0');assert.ok(a.triangles>0&&a.triangles<10000);const b=await readFile('public/assets/'+a.model);assert.equal(b.length,a.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());assert.ok(json.meshes.length);assert.ok((json.buffers??[]).every(x=>!x.uri));assert.ok((json.images??[]).every(x=>!x.uri));const preview=await readFile('public/assets/'+a.preview);assert.equal(preview.subarray(0,4).toString(),'RIFF');assert.equal(preview.subarray(8,12).toString(),'WEBP')}
})
