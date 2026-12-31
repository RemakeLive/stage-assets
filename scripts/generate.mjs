import {architecturePack} from './voxel-architecture.mjs'
import {embedPixelTextures} from './pixel-glb.mjs'
import {voxelPack} from './voxel.mjs'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
  async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onloadend?.()}
}
const root=new URL('../public/assets/',import.meta.url)
await mkdir(root,{recursive:true})
const palette={wood:'#896045',dark:'#503a30',plank:'#ba9166',stone:'#a1a8a2',leaf:'#58795c',leaf2:'#829765',roof:'#a75d49',cream:'#e3cfaa',metal:'#56696b',water:'#70a3ae',gold:'#e6ba65',earth:'#98856b'}
const cache=new Map()
function mat(c){if(!cache.has(c))cache.set(c,new T.MeshStandardMaterial({color:palette[c]??c,roughness:.88,flatShading:true}));return cache.get(c)}
function mesh(g,geo,color,x,y,z,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,mat(color));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);g.add(m);return m}
const box=(g,c,x,y,z,w,h,d,rz=0)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,0,0,rz)
const cyl=(g,c,x,y,z,rt,rb,h,n=8)=>mesh(g,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z)
const rock=(g,c,x,y,z,sx,sy,sz)=>{const m=mesh(g,new T.IcosahedronGeometry(1,0),c,x,y,z,.2,.4,0);m.scale.set(sx,sy,sz);return m}
const tree=(g,pine=false)=>{cyl(g,'wood',0,.8,0,.13,.21,1.6,6);if(pine){for(let i=0;i<3;i++)cyl(g,i===1?'leaf2':'leaf',0,1.25+i*.58,0,0,.85-i*.16,1.15,7)}else{rock(g,'leaf',0,2,0,.83,1,.8);rock(g,'leaf2',-.48,1.8,.1,.48,.55,.45);rock(g,'leaf',.45,1.85,.13,.55,.7,.52)}}
const house=(g,color='roof',tall=false)=>{const h=tall?2.4:1.7;box(g,'stone',0,.15,0,2.4,.3,1.9);box(g,'cream',0,h/2+.3,0,2.15,h,1.65);for(const x of [-1.02,1.02])for(const z of [-.83,.83])box(g,'wood',x,h/2+.3,z,.15,h,.15);box(g,'dark',0,.7,.84,.46,.91,.08);for(const x of [-.65,.65]){box(g,'wood',x,1.33,.85,.43,.45,.07);box(g,'water',x,1.33,.895,.32,.34,.03)}const shape=new T.Shape();shape.moveTo(-1.36,0);shape.lineTo(1.36,0);shape.lineTo(0,1);shape.closePath();const roofGeo=new T.ExtrudeGeometry(shape,{depth:1.95,bevelEnabled:false});roofGeo.translate(0,0,-.975);mesh(g,roofGeo,color,0,h+.3,0);box(g,'stone',.65,h+.8,-.3,.32,.8,.32)}
const barrel=g=>{cyl(g,'wood',0,.5,0,.35,.31,1,10);for(const y of [.17,.83])cyl(g,'metal',0,y,0,.36,.36,.09,10);cyl(g,'plank',0,1.01,0,.31,.31,.04,10)}
const crate=g=>{box(g,'wood',0,.45,0,.9,.9,.9);for(const x of [-.4,.4])for(const z of [-.45,.45])box(g,'plank',x,.45,z,.1,.9,.05);box(g,'plank',0,.45,.47,1.12,.1,.04,.7)}
const fence=g=>{for(const x of [-.9,.9])box(g,'wood',x,.55,0,.16,1.1,.16);for(const y of [.35,.75])box(g,'plank',0,y,0,1.8,.13,.1)}
const lamp=g=>{cyl(g,'stone',0,.11,0,.24,.28,.22,8);cyl(g,'metal',0,1.1,0,.055,.09,2.1,8);box(g,'gold',0,2.2,0,.32,.4,.32);box(g,'metal',0,2.46,0,.42,.11,.42);box(g,'metal',0,1.95,0,.42,.11,.42);for(const x of [-.18,.18])for(const z of [-.18,.18])box(g,'metal',x,2.2,z,.04,.46,.04)}
const definitions=[
 ['oak','Oak tree','Nature',g=>tree(g)],['pine','Pine tree','Nature',g=>tree(g,true)],
 ['birch','Birch tree','Nature',g=>{tree(g);g.children[0].material=mat('cream');for(const y of [.35,.7,1.15])cyl(g,'dark',0,y,0,.16,.18,.08,6)}],
 ['boulder','Field boulder','Nature',g=>rock(g,'stone',0,.35,0,.8,.65,.68)],
 ['stones','Stone cluster','Nature',g=>{for(const [x,z,s] of [[-.45,-.25,.35],[.2,.1,.5],[.65,-.3,.22]])rock(g,'stone',x,s*.4,z,s,s*.7,s)}],
 ['bush','Shrub','Nature',g=>{rock(g,'leaf',0,.43,0,.65,.5,.55);rock(g,'leaf2',-.4,.27,.05,.37,.34,.32)}],
 ['flowers','Wildflowers','Nature',g=>{for(let i=0;i<7;i++){const x=Math.sin(i*2.4)*.38,z=Math.cos(i*2.4)*.38,h=.28+(i%3)*.07;cyl(g,'leaf',x,h/2,z,.015,.015,h,5);rock(g,i%2?'gold':'cream',x,h,z,.07,.06,.07)}}],
 ['mushroom','Mushroom cluster','Nature',g=>{for(const [x,z,h] of [[-.3,0,.42],[.2,.12,.56],[.4,-.2,.28]]){cyl(g,'cream',x,h/2,z,.045,.065,h,6);cyl(g,'roof',x,h,z,.05,h*.4,h*.26,8)}}],
 ['cottage','Village cottage','Buildings',g=>house(g)],['townhouse','Tall townhouse','Buildings',g=>house(g,'metal',true)],['workshop','Workshop','Buildings',g=>{house(g,'wood');box(g,'plank',0,.34,1.45,1.7,.1,.75);for(const x of [-.65,.65])box(g,'wood',x,.95,1.61,.12,1.8,.12);box(g,'roof',0,1.85,1.25,1.8,.13,.8)}],
 ['well','Stone well','Village',g=>{for(let i=0;i<10;i++){const a=i*Math.PI/5;box(g,'stone',Math.cos(a)*.53,.32,Math.sin(a)*.53,.31,.64,.31)}for(const x of [-.57,.57])box(g,'wood',x,.95,0,.13,1.9,.13);box(g,'roof',0,1.9,0,1.55,.18,.65);cyl(g,'water',0,.08,0,.38,.38,.08)}],
 ['fence','Fence section','Village',fence],['gate','Garden gate','Village',g=>{fence(g);box(g,'wood',0,.53,0,.13,1.04,.14);box(g,'gold',.17,.58,.08,.1,.06,.06)}],
 ['bench','Wooden bench','Village',g=>{for(const x of [-.65,.65]){box(g,'dark',x,.23,0,.12,.46,.5);box(g,'dark',x,.65,-.22,.1,.75,.1)}for(const z of [-.17,.04,.23])box(g,'plank',0,.5,z,1.6,.1,.16);box(g,'plank',0,.83,-.27,1.6,.2,.1)}],
 ['lantern','Street lantern','Village',lamp],
 ['signpost','Trail signpost','Village',g=>{box(g,'dark',0,.9,0,.12,1.8,.12);box(g,'plank',.2,1.45,0,.95,.2,.08);box(g,'plank',-.2,1.1,0,.95,.2,.08);box(g,'gold',.2,1.45,.05,.5,.025,.01)}],
 ['barrel','Storage barrel','Props',barrel],['crate','Shipping crate','Props',crate],
 ['stacked-crates','Stacked crates','Props',g=>{const a=new T.Group(),b=new T.Group();crate(a);crate(b);b.position.set(.08,.93,-.05);b.rotation.y=.18;g.add(a,b)}],
 ['cart','Hand cart','Props',g=>{box(g,'wood',0,.55,0,1.3,.5,1.65);box(g,'plank',0,.83,0,1.4,.12,1.7);for(const x of [-.8,.8]){const w=cyl(g,'dark',x,.36,0,.36,.36,.14,12);w.rotation.z=Math.PI/2;const hub=cyl(g,'gold',x,.36,0,.09,.09,.17,8);hub.rotation.z=Math.PI/2}box(g,'wood',0,.57,1.2,.13,.12,1.1)}],
 ['hay-bale','Hay bale','Props',g=>{box(g,'gold',0,.45,0,1.15,.9,.78);for(const x of [-.36,.36]){box(g,'wood',x,.91,0,.07,.025,.8);for(const z of [-.4,.4])box(g,'wood',x,.45,z,.07,.9,.025)}}],
 ['bridge','Timber footbridge','Terrain',g=>{for(let i=0;i<9;i++)box(g,'plank',0,.28+Math.sin(i*Math.PI/8)*.25,(i-4)*.28,1.4,.12,.26);for(const x of [-.65,.65]){for(const z of [-1.1,1.1])box(g,'wood',x,.48,z,.12,.96,.12);box(g,'wood',x,.9,0,.09,.09,2.3)}}],
 ['path-tile','Cobblestone path','Terrain',g=>{box(g,'earth',0,.06,0,2,.12,2);for(let i=0;i<4;i++)for(let j=0;j<4;j++)box(g,(i+j)%2?'stone':'#bcc0b5',(i-1.5)*.49,.135,(j-1.5)*.49,.45,.05,.45)}],
 ['grass-tile','Grass tile','Terrain',g=>{box(g,'earth',0,.12,0,2,.24,2);box(g,'leaf2',0,.245,0,2,.06,2)}],
 ['water-tile','Water tile','Terrain',g=>{box(g,'water',0,.06,0,2,.12,2);for(let i=0;i<3;i++)box(g,'#acd2ce',-.4+i*.35,.13,-.35+i*.35,.55,.015,.025)}],
]
const exporter=new GLTFExporter(), rows=[]
const compositions=new Map(),architecture=architecturePack(c=>compositions.set(c.id,c)),replaced=new Set(architecture.map(a=>a[0]))
for(const [id,name,category,build,style='Village / Low poly'] of [...definitions,...voxelPack().filter(a=>!replaced.has(a[0])),...architecture]){
  const g=new T.Group();g.name=name;build(g)
  const bounds=new T.Box3().setFromObject(g), size=bounds.getSize(new T.Vector3()), center=bounds.getCenter(new T.Vector3())
  g.position.set(-center.x,-bounds.min.y,-center.z);g.updateMatrixWorld(true)
  let triangles=0;g.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3})
  let buffer=Buffer.from(await exporter.parseAsync(g,{binary:true,onlyVisible:true}));if(replaced.has(id))buffer=embedPixelTextures(buffer)
  await writeFile(new URL(id+'.glb',root),buffer)
  const composition=compositions.get(id);let voxelFields={}
  if(composition){const file=id+'.stage-voxels.json';const data=JSON.stringify({...composition,glb:buffer.toString('base64')})+'\n';await writeFile(new URL(file,root),data);voxelFields={composition:file,blocks:composition.pieces.length,compositionSha256:createHash('sha256').update(data).digest('hex')}}
  rows.push({id,name,category,style,...voxelFields,...(style==='Voxel / Block world'?{unit:'block',metersPerUnit:1}:{}),license:'CC0-1.0',model:id+'.glb',preview:id+'.webp',bytes:buffer.length,triangles,size:size.toArray().map(n=>+n.toFixed(3)),sha256:createHash('sha256').update(buffer).digest('hex')})
}
await writeFile(new URL('catalog.json',root),JSON.stringify({version:1,assets:rows},null,2)+'\n')
console.log('Generated',rows.length,'assets;',rows.reduce((n,r)=>n+r.bytes,0),'bytes')
