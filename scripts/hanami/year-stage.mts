import {must} from '../../sdk/shared/types.mjs'
import type {ObjectRow,Recipe,Key,Catalog} from './types.mjs'
import type {Plan,TreeControls} from './year-life.mjs'
// Four seasons · editable Stage fallback. All source geometry and maps are
// CC0 Hanami assets. Stage keys transforms but not individual GLB materials.
import {gardenPalette} from './pond-light.mjs'
import {bed} from './pond.mjs'
import {addSchool} from './pond-keys.mjs'
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {deflateSync,inflateSync} from 'node:zlib'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {chunk} from '../pixel-glb.mjs'
import {ornament} from './ornaments.mjs'
import {accessor} from '../accessor.mjs'
import {generateAsset,sha256} from '../costa/export.mjs'
import {inventory} from '../costa/alameda-metrics.mjs'
import {attach,trees} from './tree-core.mjs'
import {tiles,stream} from './natural-tiles.mjs'
import {landscape} from './park-land.mjs'
import {parkLayout} from './park.mjs'
import {phenology} from './phenology.mjs'
import {settings,readPlan,wrap} from './year-life.mjs'
import {cameraDocument} from './walks.mjs'
import {buildYear} from './year-data.mjs'
import {shots} from './year-camera.mjs'

const duration=30000,zero=[0,0,0],tau=2*Math.PI
const round=(n:number)=>+n.toFixed(6)
const uniform=(k:number)=>[k,k,k]
const dayAt=(at:number)=>at*365/duration
const vec=()=>new T.Vector3()
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
// Atlas cells are independently painted sprays. Reuse one full-resolution
// quadrant per distant region to avoid embedding four sprites in each GLB.
// The source is always our own unfiltered, single-IDAT RGBA botanical atlas.
type TreeMesh=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
type Spray={start:T.Vector3;indices:T.TypedArray}
type SeasonRecipe=Recipe & Pick<Plan,'climate'|'wind'>&{controls:TreeControls}
type Site={point:T.Vector3;recipe:SeasonRecipe}
type Accessors=Parameters<typeof accessor>[0]
interface Specimen extends Accessors {
  accessors:(Accessors['accessors'][number]&{normalized?:boolean})[]
  nodes:{matrix:number[]}[]
  meshes:{primitives:{material:number;attributes:Record<string,number>;indices:number}[]}[]
  materials:{name:string;pbrMetallicRoughness:{roughnessFactor:number};alphaCutoff?:number;doubleSided?:boolean;emissiveFactor?:number[];extras?:Record<string,unknown>}[]
}
const maps:Record<string,Buffer>={...tiles}
function singleSpray(mesh:TreeMesh,q:number){
  const image:unknown=mesh.material.userData.tile
  if(typeof image!=='string')throw Error('Expected botanical atlas')
  const key=image+'-'+q
  if(!maps[key]){
    const atlas=maps[image]
    if(atlas.readUInt32BE(16)!==512||atlas[25]!==6)throw Error('Unexpected Hanami atlas')
    const src=inflateSync(atlas.subarray(41,41+atlas.readUInt32BE(33)))
    const header=Buffer.from(atlas.subarray(16,29)),raw=Buffer.alloc(1025*256)
    header.writeUInt32BE(256,0);header.writeUInt32BE(256,4)
    for(let y=0;y<256;y++){
      const row=(y+256*(q>>1))*2049
      if(src[row]!==0)throw Error('Expected an unfiltered Hanami atlas row')
      const offset=row+1+1024*(q%2)
      src.copy(raw,1025*y+1,offset,offset+1024)
    }
    maps[key]=Buffer.concat([atlas.subarray(0,8),chunk('IHDR',header),
      chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
  }
  mesh.material.userData.tile=key
  const uv=mesh.geometry.attributes.uv
  for(let i=0;i<uv.array.length;i++)uv.array[i]=uv.array[i]*2%1
  return mesh
}

async function encode(...meshes:T.Mesh[]){
  const group=new T.Group()
  group.add(...meshes)
  const raw=await new GLTFExporter().parseAsync(group,{binary:true})
  if(!(raw instanceof ArrayBuffer))throw Error('Expected binary glTF')
  return Buffer.from(attach(raw,maps,false)).toString('base64')
}

// Read the original local attributes and indexed faces directly. Every bark
// seam, pruned branch and root stays identical to its source placement.
function specimen(encoded:string){
  const b=Buffer.from(encoded,'base64'),n=b.readUInt32LE(12)
  const j:Specimen=JSON.parse(b.subarray(20,n+20).toString()),bin=b.subarray(n+28)
  const origin=j.nodes[0].matrix.slice(12,15)
  const meshes=j.meshes.map(({primitives:[p]})=>{
    const m=j.materials[p.material]
    const mat=new T.MeshStandardMaterial({name:m.name,vertexColors:true,
      roughness:m.pbrMetallicRoughness.roughnessFactor,alphaTest:m.alphaCutoff??0,
      side:m.doubleSided?T.DoubleSide:T.FrontSide})
    if(m.emissiveFactor)mat.emissive.fromArray(m.emissiveFactor)
    if(m.extras)mat.userData=m.extras
    const geo=new T.BufferGeometry()
    for(const [source,name,size] of [['POSITION','position',3],['NORMAL','normal',3],
      ['TEXCOORD_0','uv',2],['COLOR_0','color',3]] as const){
      const i=p.attributes[source]
      geo.setAttribute(name,new T.BufferAttribute(accessor(j,bin,i),size,!!j.accessors[i].normalized))
    }
    geo.setIndex(new T.BufferAttribute(accessor(j,bin,p.indices),1))
    return new T.Mesh(geo,mat)
  })
  return {origin,meshes}
}

// Split at spray boundaries, never across a flower. Hanami's light sprays
// have one quad, detailed sprays have four, and a rosette has 20 triangles.
function sprays(mesh:TreeMesh,stride:number){
  const {index,attributes:{position}}=mesh.geometry
  const parts=[]
  if(!index||index.count%stride)throw Error('Unexpected Hanami spray topology')
  for(let i=0;i<index.count;i+=stride){
    const start=vec().fromBufferAttribute(position,index.getX(i))
    if(stride!==60)start.lerp(vec().fromBufferAttribute(position,index.getX(i+(stride===6?1:13))),.5)
    parts.push({start,indices:index.array.subarray(i,i+stride)})
  }
  return parts
}
function regions(sprays:Spray[],count:number){
  // Lloyd iterations with medoids: pin each pivot to a real twig base.
  const centers=[sprays[0].start]
  const nearest=(p:T.Vector3)=>centers.reduce((a,b)=>a.distanceToSquared(p)<b.distanceToSquared(p)?a:b)
  while(centers.length<count){
    let d=-1,point
    for(const {start} of sprays){
      const gap=nearest(start).distanceToSquared(start)
      if(gap>d){d=gap;point=start}
    }
    centers.push(must(point,'spray center'))
  }
  for(let pass=0;pass<6;pass++){
    const bins:T.Vector3[][]=centers.map(()=>[])
    for(const {start} of sprays)bins[centers.indexOf(nearest(start))].push(start)
    for(const [i,bin] of bins.entries()){
      const mid=bin.reduce((s,p)=>s.add(p),vec()).divideScalar(bin.length)
      centers[i]=bin.reduce((a,b)=>mid.distanceToSquared(a)<mid.distanceToSquared(b)?a:b)
    }
  }
  return centers.map(pivot=>({pivot,belongs:(part:Spray)=>nearest(part.start)===pivot}))
}
function partition(mesh:TreeMesh,parts:Spray[],pivot:T.Vector3){
  const src=mesh.geometry,g=new T.BufferGeometry()
  const table=new Map<number,number>(),indices=[]
  for(const {indices:piece} of parts)for(const id of piece){
    if(!table.has(id))table.set(id,table.size)
    indices.push(must(table.get(id),'spray index'))
  }
  for(const [name,{array,itemSize:n,normalized}] of Object.entries(src.attributes)){
    const data=array.slice(0,n*table.size)
    for(const [from,to] of table)data.set(array.subarray(from*n,from*n+n),to*n)
    g.setAttribute(name,new T.BufferAttribute(data,n,normalized))
  }
  g.setIndex(indices)
  g.translate(-pivot.x,-pivot.y,-pivot.z)
  return new T.Mesh(g,mesh.material.clone())
}

function seasonalLeaf(mesh:TreeMesh,oak:boolean,autumn:boolean,seed:number){
  const geo=mesh.geometry.clone()
  const {position:p,color:c,uv}=geo.attributes
  const mat=new T.MeshStandardMaterial({name:autumn?'Turning leaves':'Summer green',
    vertexColors:true,alphaTest:.38,side:T.DoubleSide,roughness:.77})
  mat.userData.tile=oak?'hanamiOak':'hanamiLeaf'
  const a=new T.Color(autumn?(oak?0xf2a328:0xff882e):0x91ba4c)
  const b=new T.Color(autumn?(oak?0xdd521c:0xd62a19):0x408348)
  for(let i=0;i<p.count;i++){
    const phase=.5+.48*Math.sin(p.getX(i)*1.18+p.getY(i)*.75+p.getZ(i)*1.65+seed)
    const tint=a.clone().lerp(b,phase).multiplyScalar(.65+.45*c.getX(i)+.19*(1-uv.getY(i)))
    c.setXYZ(i,clamp(tint.r),clamp(tint.g),clamp(tint.b))
  }
  return new T.Mesh(geo,mat)
}

function seasonKeys(position:number[],recipe:SeasonRecipe,layer:string,phase:number){
  const keys:Key[]=[]
  const {species,seed}=recipe
  const delay=1.57*Math.sin(phase)-(recipe.controls.offset??0)
  const minSize=.0001 // The Stage schema requires positive scale on every axis.
  for(let at=0;at<=duration;at+=100){
    const t=at/duration*tau
    const s=phenology(species,wrap(dayAt(at)+delay),recipe.climate,seed)
    const w=Math.sin(7*t+phase)+.41*Math.sin(19*t+phase*.68)
    const u=Math.cos(4*t-phase)+.54*Math.sin(11*t+phase*2)
    const coverage=layer==='pine'?1:layer==='bloom'?s.flowers:
      layer==='green'?s.leaves*(1-s.autumn):s.leaves*s.autumn
    const size=Math.max(minSize,round(clamp(coverage)**.42))
    const rotation=size===minSize||!recipe.wind?zero:[round(.34*w),round(.23*u+(layer==='amber'?1.3:0)),round(.51*u)]
    const key={at,position,scale:uniform(size),rotation}
    // A constant dormant span needs endpoints only.
    if(keys.length>1&&size===minSize&&keys[keys.length-1].scale[0]===minSize&&keys[keys.length-2].scale[0]===minSize)keys.pop()
    keys.push(key)
  }
  return keys
}
async function plant(rows:ObjectRow[],model:ObjectRow,sites:Site[],plan:Plan){
  const i=+model.id.slice('planting-'.length)
  const [id,x,y,z,yaw,k]=parkLayout[i]
  const source=must(trees.find(t=>t.id===id),id).recipe
  const recipe={...source,seed:source.seed+131*i,controls:plan.trees['tree-'+i]??{},climate:plan.climate,wind:plan.wind}
  const {species}=recipe
  const {origin,meshes:[wood,spraysMesh,flowerMesh]}=specimen(must(model.glb,model.id))
  const parent=model.id
  rows.push({id:parent,name:model.name,kind:'group',parent:model.parent,
    position:model.position,rotation:model.rotation,scale:model.scale})
  rows.push({id:parent+'-wood',name:'Permanent wood',parent,kind:'model',
    position:origin,glb:await encode(wood)})
  const pine=species==='pine',oak=species==='oak'
  const spraysAll=sprays(spraysMesh,flowerMesh?24:6)
  const rosettes=flowerMesh?sprays(flowerMesh,60):[]
  const count=pine?1:flowerMesh?6:3
  const clusters=regions(spraysAll,count)
  for(const [region,{pivot,belongs}] of clusters.entries()){
    const pieces=spraysAll.filter(belongs),blooms=rosettes.filter(belongs)
    const crown=partition(spraysMesh,pieces,pivot)
    const position=pivot.toArray().map((n,j)=>round(n+origin[j]))
    const phase=i*2.19+region*1.67
    async function place(layer:string,name:string,...meshes:TreeMesh[]){
      if(recipe.controls[layer==='bloom'?'flowers':'leaves']===false)return
      if(!flowerMesh&&!pine&&i!==18)singleSpray(meshes[0],(i+region)%4)
      const keys=seasonKeys(position,recipe,layer,phase)
      rows.push({id:parent+'-'+layer+'-'+region,name:name+' '+(region+1),parent,kind:'model',
        position,scale:keys[0].scale,rotation:keys[0].rotation,keys,glb:await encode(...meshes)})
    }
    if(pine){await place('pine','Evergreen needles',crown);continue}
    if(!oak){
      const flowers=blooms.length?[partition(flowerMesh,blooms,pivot)]:[]
      await place('bloom','Spring bloom',crown,...flowers)
    }
    await place('green','Summer',seasonalLeaf(crown,oak,false,phase))
    await place('amber','Autumn',seasonalLeaf(crown,oak,true,phase))
    const site=pivot.clone().multiplyScalar(k).applyAxisAngle(new T.Vector3(0,1,0),yaw*Math.PI/180)
    sites.push({point:site.add(new T.Vector3(x,y,z)),recipe})
  }
}

// Each piece starts at a crown attachment, follows its own tumbling arc,
// then disappears below grade. Shifted flights may span New Year.
function folded(species:string,kind:string){
  const model=ornament(species,kind,true)
  model.material.map=null // Native GLBs use the folded mesh vertex tint.
  const tint=model.geometry.attributes.color
  for(let j=0;j<tint.array.length;j++)tint.array[j]=clamp(tint.array[j])
  return model
}

async function airborne(rows:ObjectRow[],sites:Site[]){
  const peaks=new Map<string,number>()
  const rng=stream(81742)
  const models=new Map<string,string>()
  for(const [i,{point,recipe}] of sites.entries()){
    for(const petal of recipe.species==='oak'?[false]:[true,false]){
      const kind=petal?'petal':'leaf',name=recipe.species+'-'+kind
      if(!models.has(name)){
        const model=folded(recipe.species,kind)
        if(!petal)model.material.color.set(recipe.species==='oak'?0xffa33a:0xff5b32)
        models.set(name,await encode(model))
      }
      const {species,seed}=recipe
      const channel=petal?'petals':'fall',key=seed+'-'+channel
      if(!peaks.has(key)){
        let peak=0,max=-1
        for(let d=0;d<365;d++){
          const w=phenology(species,d,recipe.climate,seed)[channel]
          if(w>max){peak=d;max=w}
        }
        peaks.set(key,peak)
      }
      const day=must(peaks.get(key),key)+(rng()-.5)*(petal?8:21)
      const amount=phenology(species,day,recipe.climate,seed)[channel]
      const size=(petal?2.12:1)*(.82+.37*rng())*Math.sqrt(amount)
      const span=petal?749:1281
      const start=(duration+Math.round(duration*wrap(day+(recipe.controls.offset??0))/365-span*.15))%duration
      const angle=tau*rng(),keys:Key[]=[]
      if(recipe.controls.falling===false)continue
      function flight(t:number,at:number){
        const drift=recipe.wind?1:.17
        const position=[point.x+drift*(1.28*t+.36*Math.sin(t*8)*Math.cos(angle)),
          point.y*(1-t)-.06*t+.12*Math.sin(t*tau),point.z+drift*.62*t*Math.sin(angle+11*t)].map(round)
        const rotation=[720*t+33*Math.sin(t*11),angle*57+286*t,210*t].map(round)
        const scale=uniform(Math.max(.0001,round(size*Math.min(1,t*9,(1-t)*9))))
        return {at,position,rotation,scale}
      }
      for(let j=0;j<=20;j++){
        const at=(start+Math.round(span*j/20))%duration
        if(at!==0)keys.push(flight(j/20,at))
      }
      const first=flight(start===0?0:clamp((duration-start)/span),0)
      keys.push(first,{...first,at:duration})
      if(start>0)keys.push({...flight(0,start-1),interpolation:'hold'})
      keys.sort((a,b)=>a.at-b.at)
      for(let j=keys.length-1;j>0;j--)if(keys[j].at===keys[j-1].at)keys.splice(j,1)
      rows.push({id:name+'-'+i,name:petal?'Drifting blossom':'Falling leaf',
        kind:'model',parent:'petals',position:keys[0].position,scale:keys[0].scale,
        rotation:keys[0].rotation,keys,glb:models.get(name)})
    }
  }
}

// Dry leaves and spent blossoms collect on the flagstones. They remain
// anchored in X/Z. A shallow vertical key reveals or buries them in place.
async function carpet(rows:ObjectRow[],garden:T.Group,plan:Plan){
  const flags:T.Vector3[][]=[]
  garden.updateMatrixWorld()
  garden.traverse(o=>{
    if(!(o instanceof T.Mesh)||o.geometry?.type!=='BoxGeometry')return
    const pos=o.geometry.attributes.position
    const top=[]
    for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)top.push(vec().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld))
    flags.push(top)
  })
  for(const kind of ['leaf','petal']){
    const petal=kind==='petal',rng=stream(petal?3197:5016)
    const {geometry,material}=folded('sakura',kind),parts=[]
    for(const top of flags){
      const center=top.reduce((s,q)=>s.add(q),vec()).divideScalar(top.length)
      if(center.z>15.8||rng()<.43)continue
      for(let i=0;i<(petal?8:4);i++){
        const corner=()=>top[Math.floor(rng()*top.length)]
        const p=center.clone().lerp(corner().clone().lerp(corner(),rng()),.8*rng())
        const g=geometry.clone().rotateY(rng()*tau)
        const scale=petal?1.52+.64*rng():.75+.39*rng()
        g.scale(scale,scale,scale)
        g.computeBoundingBox()
        g.translate(p.x,p.y-must(g.boundingBox,'bounds').min.y+.0008+.001*rng(),p.z)
        const tint=new T.Color(petal?0xffbfdc:0xca5123).lerp(new T.Color(petal?0xffffff:0xeeb746),rng())
        const c=g.attributes.color
        for(let j=0;j<c.count;j++)c.setXYZ(j,c.getX(j)*tint.r,c.getY(j)*tint.g,c.getZ(j)*tint.b)
        parts.push(g)
      }
    }
    const keys=[]
    for(let at=0;at<=duration;at+=200){
      const sample=(d:number)=>phenology('sakura',dayAt(at)-d,plan.climate)
      const amount=petal?clamp([0,3,7,10].reduce((s,d)=>s+sample(d).petals,0)*.43):sample(0).litter
      keys.push({at,position:[0,round((amount-1)*(petal?.012:.024)),0],rotation:zero,scale:uniform(1)})
    }
    const glb=await encode(new T.Mesh(mergeGeometries(parts),material))
    rows.push({id:'carpet-'+kind,name:petal?'Spent blossoms':'Leaf litter',parent:'land',kind:'model',
      position:keys[0].position,keys,glb})
  }
}

export async function yearStage(plan=settings(),camera?:URL,{palette=false}={}){
  const doc=await cameraDocument(camera)
  const scene=doc.scenes[0],layer=scene.layers[0],props=layer.props
  const rows:ObjectRow[]=[],sites:Site[]=[]
  let ground:T.Group|undefined
  const garden=await generateAsset(['hanami-garden','Hanami · water garden','Landscape',
    (g:T.Group)=>{landscape(g,false);bed(g);ground=g},{height:0}])
  for(const o of props.objects){
    if(o.parent==='petals')continue
    if(o.parent==='grove'){await plant(rows,o,sites,plan);continue}
    if(o.id==='planting-0'){
      o.glb=Buffer.from(garden.glb).toString('base64')
      o.position=must(garden.entry.placement,'garden placement')
    }
    if(o.id==='petals')o.name='Seasonal drift'
    rows.push(o)
  }
  if(parkLayout.slice(14).some((_,i)=>plan.trees['tree-'+(i+14)]?.litter!==false))await carpet(rows,must(ground,'garden'),plan)
  await airborne(rows,sites)
  await addSchool(rows,duration)
  doc.name=layer.name='Hanami · A year in the park'
  scene.duration=duration
  if(palette){
    const {atmosphere,lighting}=gardenPalette(plan,props.atmosphere)
    props.atmosphere=atmosphere
    Object.assign(props.lighting,lighting)
  }
  props.objects=rows
  props.shots=shots
  const {glb:placementBytes,triangles,primitives:draws}=inventory(props)
  const bytes=Buffer.from(JSON.stringify(doc)+'\n')
  if(bytes.length>=64*1024*1024||rows.length>512)throw Error('Seasonal Stage budget exceeded')
  const entry={id:'hanami-year-tour',name:doc.name,file:'hanami-year.stage.json',
    bytes:bytes.length,duration,triangles,draws,placementBytes,shots:shots.length/2,sha256:sha256(bytes)}
  return {entry,bytes}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const index=process.argv.indexOf('--plan'),publish=process.argv.includes('--catalog')
  if(index>=0&&publish)throw Error('Custom plans must stay outside the release catalog')
  let plan=settings(),palette=false
  if(index>=0){
    const input=JSON.parse(await readFile(process.argv[index+1],'utf8'))
    plan=readPlan(input,await buildYear())
    palette=Object.hasOwn(input,'sky')
    if(palette)console.log('Stage uses the selected date for one sky palette. Animated clouds, moving light and pond optics stay in the WebGL editor.')
    console.log('Stage applies climate, tree offsets, wind, flowers, leaves and drifts. The litter carpet is shared.')
    console.log('Uses botanical crowns and a January start. Single sockets, fruit, buds, frost and style are editor-only.')
  }
  const {entry,bytes}=await yearStage(plan,undefined,{palette})
  if(index>=0)entry.file='custom.stage.json'
  const dir=publish?'dist/assets/':'test-results/year/'
  await mkdir(dir,{recursive:true})
  await writeFile(dir+entry.file,bytes)
  if(publish){
    const catalog:Catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
    catalog.projects=[...catalog.projects.filter(p=>p.id!==entry.id),entry]
    await writeFile('public/assets/catalog.json',JSON.stringify(catalog,null,2)+'\n')
  }
  console.log(entry)
}
