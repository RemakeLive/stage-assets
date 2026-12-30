import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
globalThis.FileReader??=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}}
const root=new URL('../public/assets/',import.meta.url)
const catalog=JSON.parse(await readFile(new URL('catalog.json',root),'utf8'))
const original=catalog.assets.filter(x=>!x.prefab),byId=new Map(original.map(x=>[x.id,x]))
const node=(asset,x,y,z,rotation=0,scale=1)=>({asset:'voxel-'+asset,position:[x,y,z],rotation:[0,rotation,0],scale:[scale,scale,scale]})
const defs=[
 ['cottage-yard','Cottage homestead',[node('cottage',0,0,-1),node('fence',-2.4,0,1.5,90),node('fence',2.4,0,1.5,90),node('fence',-1.2,0,3),node('fence',1.2,0,3),node('flowers',-1.7,0,1.3),node('flowers',1.5,0,1.1),node('lamp',2.1,0,2.3),node('path',0,0,1.8),node('oak',-3,0,-1.8)]],
 ['market-square','Market square',[node('well',0,0,0),node('market',-3,0,-2,45),node('market',3,0,-2,-45),node('market',0,0,3,180),node('lamp',-2,0,1.5),node('lamp',2,0,1.5),node('crate',-2,0,-.5),node('chest',2,0,-.5)]],
 ['watchtower-gate','Watchtower gate',[node('tower',-2.6,0,-.5),node('tower',2.6,0,-.5),node('fence',-4.4,0,-.5),node('fence',4.4,0,-.5),node('lamp',-1.5,0,1.3),node('lamp',1.5,0,1.3),node('path',0,0,1),node('path',0,0,3)]],
 ['garden-farm','Farm garden',[node('cottage',-3,0,-3),...Array.from({length:4},(_,i)=>node('dirt',-.5+i,0,-.5)),...Array.from({length:4},(_,i)=>node('dirt',-.5+i,0,.5)),...Array.from({length:4},(_,i)=>node('flowers',-.5+i,1,-.5)),...Array.from({length:4},(_,i)=>node('flowers',-.5+i,1,.5)),node('fence',-1.4,0,0,90),node('fence',3.2,0,0,90),node('crate',3,0,1.8),node('oak',-3,0,1)]],
 ['river-crossing','River crossing',[...Array.from({length:12},(_,i)=>node('water',(i%4-1.5),0,Math.floor(i/4)-1)),...Array.from({length:4},(_,i)=>node('planks',0,.1,i-1.5)),node('fence',-.7,1.1,0,90,1.4),node('fence',.7,1.1,0,90,1.4),node('lamp',-1.1,0,2.5),node('lamp',1.1,0,-2.5),node('bush',-2.3,0,1.6),node('oak',2.8,0,-2)]],
 ['village-street','Village street',[node('cottage',-4,0,3,90),node('lodge',4,0,2,-90),node('cottage',-4,0,-3,90),node('lodge',4,0,-4,-90),...Array.from({length:5},(_,i)=>node('path',0,0,i*2-4)),node('well',0,0,-7),node('lamp',-2,0,2),node('lamp',2,0,-2),node('oak',-6,0,-6),node('pine',6,0,6)]],
 ['forest-camp','Forest camp',[node('cottage',0,0,-1.8),node('pine',-3,0,-2.5),node('pine',3,0,-2.5),node('oak',-3,0,1.5),node('oak',3,0,1.8),node('bush',-1.7,0,1),node('bush',1.6,0,1),node('crate',-1.2,0,.8),node('chest',1,0,.9),node('lamp',0,0,2)]],
 ['village-center','Village center',[node('tower',0,0,-8),node('well',0,0,0),node('cottage',-5,0,0,90),node('lodge',5,0,0,-90),node('market',-3,0,4,20),node('market',3,0,4,-20),node('pine',-6,0,-4),node('oak',6,0,-4),node('lamp',-2,0,2),node('lamp',2,0,2),node('path',0,0,3),node('path',0,0,5),node('crate',-2,0,4),node('flowers',2,0,4)]]
]
const loader=new GLTFLoader(),exporter=new GLTFExporter(),loaded=new Map(),rows=[]
for(const [slug,name,parts] of defs){
 const id='structure-'+slug,rootGroup=new T.Group(),objects=[],assets={}
 for(let i=0;i<parts.length;i++){
  const part=parts[i],asset=byId.get(part.asset);if(!asset)throw Error(part.asset)
  const bytes=await readFile(new URL(asset.model,root));assets[part.asset]??=bytes.toString('base64')
  if(!loaded.has(part.asset))loaded.set(part.asset,(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene)
  const group=loaded.get(part.asset).clone(true);group.position.set(...part.position);group.rotation.y=part.rotation[1]*Math.PI/180;group.scale.set(...part.scale);rootGroup.add(group);objects.push({id:'part-'+i,asset:part.asset,name:asset.name,position:part.position,rotation:part.rotation,scale:part.scale})
 }
 // Align the structure to the ground and center its footprint, preserving per-part transforms.
 const box=new T.Box3().setFromObject(rootGroup),center=box.getCenter(new T.Vector3()),offset=[-center.x,-box.min.y,-center.z]
 for(let i=0;i<objects.length;i++){for(let axis=0;axis<3;axis++)objects[i].position[axis]+=offset[axis];rootGroup.children[i].position.set(...objects[i].position)}
 const bytes=Buffer.from(await exporter.parseAsync(rootGroup,{binary:true}))
 const prefab={version:1,name,assets,objects}
 await writeFile(new URL(id+'.glb',root),bytes);await writeFile(new URL(id+'.stage-prefab.json',root),JSON.stringify(prefab,null,2)+'\n')
 rows.push({id,name,category:'Structures',style:'Voxel / Block world',license:'CC0-1.0',model:id+'.glb',prefab:id+'.stage-prefab.json',preview:id+'.webp',bytes:bytes.length,triangles:parts.reduce((n,p)=>n+byId.get(p.asset).triangles,0),size:box.getSize(new T.Vector3()).toArray().map(n=>+n.toFixed(3)),sha256:createHash('sha256').update(bytes).digest('hex'),parts:objects.length})
}
await writeFile(new URL('catalog.json',root),JSON.stringify({version:1,assets:[...original,...rows]},null,2)+'\n')
console.log('Generated',rows.length,'editable structures')
