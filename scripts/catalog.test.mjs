import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
test('unique, bounded and genuinely portable GLB assets with original previews',async()=>{
 assert.equal(catalog.version,1);assert.equal(new Set(catalog.assets.map(a=>a.id)).size,catalog.assets.length);assert.equal(catalog.assets.length,66);assert.equal(new Set(catalog.assets.map(a=>a.style)).size,2)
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

import {validateComposition,groupByMaterial,visiblePieces,visibleInGroup} from '../sdk/voxel-composition.mjs'
test('original pre-merge construction plans are deterministic, centered and complete',async()=>{
 const rows=catalog.assets.filter(a=>a.composition);assert.equal(rows.length,15)
 for(const row of rows){const b=await readFile('public/assets/'+row.composition);assert.equal(createHash('sha256').update(b).digest('hex'),row.compositionSha256);const doc=validateComposition(JSON.parse(b));assert.equal(doc.pieces.length,row.blocks);assert.equal(doc.id,row.id);assert.equal(createHash('sha256').update(Buffer.from(doc.glb,'base64')).digest('hex'),row.sha256)
 const lower=[0,1,2].map(i=>Math.min(...doc.pieces.map(p=>p.position[i]-p.size[i]/2)));const upper=[0,1,2].map(i=>Math.max(...doc.pieces.map(p=>p.position[i]+p.size[i]/2)));assert.ok(Math.abs(lower[1])<1e-5);assert.ok(Math.abs(lower[0]+upper[0])<1e-5);assert.ok(Math.abs(lower[2]+upper[2])<1e-5);assert.deepEqual(upper.map((v,i)=>+(v-lower[i]).toFixed(3)),row.size)
 const groups=groupByMaterial(doc);for(const t of [-1,0,1600,4000,2000,1600,8000]){const n=visiblePieces(doc,t,0,4000);assert.equal([...groups.values()].reduce((sum,g)=>sum+visibleInGroup(g,n),0),n)}
 assert.equal(visiblePieces(doc,-1,0,4000),0);assert.equal(visiblePieces(doc,4000,0,4000),row.blocks)
 }
})
test('invalid composition and timeline inputs fail closed',async()=>{
 const p=JSON.parse(await readFile('public/assets/voxel-cottage.stage-voxels.json','utf8'));const copy=()=>structuredClone(p)
 for(const mutate of [p=>p.pieces[0].size[1]=0,p=>p.pieces[0].material='missing',p=>p.pieces[1].id=p.pieces[0].id,p=>p.pieces.reverse(),p=>p.version=999,p=>p.palette.stone.texture='https://example.com/texture']){const q=copy();mutate(q);assert.throws(()=>validateComposition(q))}
 assert.throws(()=>visiblePieces(p,0,0,0));assert.throws(()=>visiblePieces(p,NaN,0,1))
})
