import {must} from '../../sdk/shared/types.mjs'
import type {AnnualTree,AnnualData,Stock} from './year-data.mjs'
import type {Plan,Layer} from './year-life.mjs'
import type {OrnamentRow} from './year-export.mjs'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {springs,duration} from './wind.mjs'
import {surface} from './drift.mjs'
import {ornament} from './ornaments.mjs'
import {random,season,smooth,openFraction} from './year-life.mjs'
import {animate} from './breeze-shading.mjs'
const {sin,cos,PI}=Math,TAU=2*PI
type Variant=ReturnType<typeof variant>&{state?:ReturnType<typeof season>;counts?:Partial<Record<Layer,number>>}
type Style=Plan['style']
type PickRef={id:string;layer:Layer;i:number;part:string|null}
export interface Pool{mesh:T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>;kind:string;refs:PickRef[]}
const bytes=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export async function loadGarden(data:AnnualData){
  const loader=new GLTFLoader(),objects:Record<string,T.Group>={}
  const load=async(key:string,b:string)=>{objects[key]=(await loader.parseAsync(bytes(b).buffer,'')).scene}
  for(const [key,b] of Object.entries(data.models))await load(key,b)
  for(const [key,{wood}] of Object.entries(data.stock))await load(key,wood)
  const pixels:Record<string,T.Texture>={}
  for(const [key,png] of Object.entries(data.pixels)){
    const m=pixels[key]=await new T.TextureLoader().loadAsync('data:image/png;base64,'+png)
    m.colorSpace=T.SRGBColorSpace;m.magFilter=T.NearestFilter
  }
  return {objects,pixels}
}
function variant(tree:AnnualTree,stock:Stock,source:T.Group){
  const wood=source.children[0].clone(),parent=new T.Group()
  parent.matrixAutoUpdate=false
  parent.matrix.makeRotationY(tree.yaw*PI/180).scale(new T.Vector3().setScalar(tree.scale)).setPosition(...tree.position)
  parent.name=tree.id
  parent.add(wood)
  wood.traverse(n=>{if(n instanceof T.Mesh)n.castShadow=n.receiveShadow=true})
  const world=[parent.matrix]
  let solve:ReturnType<typeof springs>|undefined,body:Float32Array|undefined,begin:Float32Array|undefined
  if(stock.joints.length){
    solve=springs(stock.joints,[tree.id,...tree.position,tree.yaw,tree.scale])
    body=new Float32Array(stock.joints.length*16)
    begin=body.slice()
    solve.matrices(0,begin)
    for(const [i,n] of wood.children.entries()){
      if(n.name!=='Limb'+i)throw Error('Invalid branch id '+n.name)
      n.matrixAutoUpdate=false
      world[i]=new T.Matrix4()
    }
  }
  function pose(u:number,wind:boolean){
    if(!solve||!body||!begin)return
    solve.matrices(u*duration,body)
    // Blend to the January pose over the last 4% of the cycle.
    // Both endpoint matrices map each joint's anchor to its parent.
    const f=smooth((u-.96)/.04)
    if(f>0)for(let i=0;i<body.length;i++)body[i]+=f*(begin[i]-body[i])
    for(let i=0;i<world.length;i++){
      const n=wood.children[i]
      if(wind)n.matrix.fromArray(body,i*16)
      else n.matrix.identity()
      n.matrixWorldNeedsUpdate=true
      world[i].multiplyMatrices(parent.matrix,n.matrix)
    }
  }
  return {parent,wood,pose,world,stock}
}
function blockModel(species:string,kind:string,pixels:Record<string,T.Texture>){
  const spray=kind==='leaves'||kind==='flowers'&&species==='sakura'
  const scale=spray?1:kind==='leaf'?.093:kind==='petal'?.052:.11
  const map=spray?pixels[kind==='flowers'?'blossom':species==='pine'?'pine':'leaf']:null
  const geometry=new T.BoxGeometry(scale,kind==='leaf'||kind==='petal'?.009:scale,scale)
  return new T.Mesh(geometry,new T.MeshStandardMaterial({map,roughness:.83}))
}
const green:Record<string,number>={sakura:0x79a558,pine:0x437359,oak:0x639a45}
const newGrowth=new T.Color(0xbad75f),frost=new T.Color(0xe2edf1)
const gold=new T.Color(0xffae2c),red=new T.Color(0xad3818)
const white=new T.Color(),shade=new T.Color()
const temp=new T.Object3D(),point=new T.Vector3(),direction=new T.Vector3()
function tint(tree:AnnualTree,s:ReturnType<typeof season>,kind:string,r:number,h:number,snow:number){
  if(kind==='leaves'){
    const local=openFraction(s.autumn,r,.75)
    shade.setHex(green[tree.species]).lerp(newGrowth,.69*s.fresh)
      .lerp(gold,Math.min(1,local*1.55)).lerp(red,local*local*(tree.species==='oak'?.21+.28*r:.27+.71*r))
      .lerp(frost,snow*.74)
  }else if(kind==='flowers'&&tree.species==='sakura')
    shade.setHex(tree.stock.includes('blush')?0xff92b6:0xffcee0).lerp(white,.38*r)
  else shade.set(0xffffff)
  return shade.multiplyScalar((.7+.57*r)*(.66+.47*h))
}

// A bounded pool for each species / style / quality / organ. An instance
// slot can change between frames. Its stable site identifier never does.
export function grove(scene:T.Scene,data:AnnualData,{objects,pixels}:Awaited<ReturnType<typeof loadGarden>>,time:{value:number},power:{value:number}){
  const pools=new Map<string,Pool>(),textureCache=new Map<string,T.Texture>(),trees=new Map<string,Record<Style,Variant>>()
  for(const tree of data.trees){
    const pair:Partial<Record<Style,Variant>>={}
    for(const style of ['natural','voxel'] as const){
      const key=(style==='voxel'?'block-':'')+tree.stock
      const v=pair[style]=variant(tree,data.stock[key],objects[key])
      scene.add(v.parent)
    }
    trees.set(tree.id,{natural:must(pair.natural,tree.id),voxel:must(pair.voxel,tree.id)})
  }
  // One wood submission per cherry cultivar. CPU joint transforms are
  // retained separately for stable socket IDs and editable GLB snapshots.
  const palettes:((block:boolean)=>void)[]=[]
  for(const key of new Set(data.trees.filter(t=>t.species==='sakura').map(t=>t.stock))){
    const batch=data.trees.filter(t=>t.stock===key).map(t=>must(trees.get(t.id),t.id).natural)
    const limbs=batch[0].wood.children.map(m=>{
      if(!(m instanceof T.Mesh))throw Error('Missing limb mesh')
      return m
    })
    const stride=limbs.length
    const geometry=mergeGeometries(limbs.map((m,i)=>{
      const g=m.geometry.clone()
      g.setAttribute('joint',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i),1))
      return g
    }))
    const mesh=new T.InstancedMesh(geometry,limbs[0].material.clone(),batch.length)
    mesh.castShadow=mesh.receiveShadow=true
    mesh.frustumCulled=false
    const values=new Float32Array(16*batch.length*stride)
    const palette=new T.DataTexture(values,4,stride*batch.length,T.RGBAFormat,T.FloatType)
    animate(mesh,time,power,{palette,stride})
    for(const [i,v] of batch.entries()){
      v.wood.visible=false
      mesh.setMatrixAt(i,v.parent.matrix)
    }
    scene.add(mesh)
    palettes.push(block=>{
      mesh.visible=!block
      if(block)return
      batch.forEach((v,i)=>v.wood.children.forEach((n,j)=>n.matrix.toArray(values,(i*stride+j)*16)))
      palette.needsUpdate=true
    })
  }
  function pool(species:string,kind:string,block:boolean,lite:boolean){
    const id=[species,kind,block,lite].join('/')
    if(pools.has(id))return must(pools.get(id),id)
    const proto=block?blockModel(species,kind,pixels):ornament(species,kind,lite)
    const leafy=kind==='leaves'||kind==='flowers'
    if(!block&&leafy){
      const k=species+kind
      if(textureCache.has(k))proto.material.map=must(textureCache.get(k),k)
      else textureCache.set(k,must(proto.material.map,k))
    }
    const n=data.trees.filter(t=>t.species===species).reduce((s,t)=>
      s+must(trees.get(t.id),t.id)[block?'voxel':'natural'].stock.anchors.length,0)
    const mesh=new T.InstancedMesh(proto.geometry,proto.material,n)
    mesh.name=id
    mesh.frustumCulled=false
    mesh.castShadow=leafy
    mesh.receiveShadow=true
    mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if(leafy&&!block)animate(mesh,time,power,{flowers:true,seasonal:true})
    scene.add(mesh)
    const b={mesh,kind,refs:[]}
    pools.set(id,b)
    return b
  }
  function draw(plan:Plan,light:boolean){
    for(const {mesh} of pools.values())mesh.count=0
    const block=plan.style==='voxel',u=plan.day/365
    for(const tree of data.trees){
      const {species,seed,id}=tree,forms=must(trees.get(id),id)
      const v=forms[plan.style]
      forms.natural.parent.visible=!block
      forms.voxel.parent.visible=block
      v.pose(u,plan.wind)
      const cfg=plan.trees[id]??{},hidden=new Set(cfg.removed)
      const s=v.state=season(tree,plan)
      const counts:Partial<Record<Layer,number>>=v.counts={}
      const sites=v.stock.anchors
      const lite=light||!['tree-14','tree-15','tree-18','tree-19','tree-23','tree-24'].includes(id)
      const enabled=(k:Layer,i:number,part?:string)=>{
        if(cfg[k]===false||!hidden.size)return cfg[k]!==false
        const path=plan.style+'/'+k+'/'+i
        return !hidden.has(path)&&(!part||!hidden.has(path+'/'+part))
      }
      function emit(b:Pool,layer:Layer,i:number,color:T.Color){
        const {mesh,refs}=b,j=mesh.count++
        if(j>=mesh.instanceMatrix.count)throw Error('Attachment budget exceeded')
        mesh.setMatrixAt(j,temp.matrix)
        mesh.setColorAt(j,color)
        refs[j]={id,layer,i,part:b.kind==='petal'||b.kind==='leaf'?b.kind:null}
        counts[layer]=(counts[layer]??0)+1
      }
      for(const [kind,amount] of [['flowers',s.flowers+s.pollen],['leaves',s.leaves],['buds',s.buds],['fruit',s.fruit+s.cones]] as const){
        if(amount<=0||cfg[kind]===false)continue
        const b=pool(species,kind,block,lite)
        const leafy=kind==='leaves'||kind==='flowers'&&(!block||species==='sakura')
        for(let i=0;i<sites.length;i++){
          if(!enabled(kind,i)||!leafy&&i%(kind==='fruit'?9:3)!==0)continue
          const [joint,x,y,z,a,size,raise]=sites[i]
          const r=random(seed,i),rank=random(seed,i,1)
          const k=species==='pine'&&kind==='leaves'?amount:openFraction(amount,rank,.54)
          if(k<.001)continue
          temp.position.set(x,y,z)
          if(block){
            temp.rotation.set(0,0,0)
            if(!leafy){
              const face=v.stock.outward?.[i]
              if(!face)continue
              temp.position.addScaledVector(direction.fromArray(face),size*.5)
            }
          }else{
            direction.set(cos(a),raise-.48+.93*r,sin(a)).normalize()
            temp.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,direction)
            temp.rotateY(rank*TAU)
          }
          const spread=leafy?block?size*.996:size*(species==='pine'?1.96:2.25)*(.84+.39*rank):1
          temp.scale.setScalar(spread*k)
          temp.updateMatrix()
          temp.matrix.premultiply(v.world[joint])
          const tintColor=tint(tree,s,kind,r,y/v.stock.recipe.height,plan.frost?s.snow:0)
          if(block&&!leafy)tintColor.setHex(kind==='fruit'?(species==='oak'?0xc37f39:0x9b562e):
            kind==='flowers'?0xffc849:species==='sakura'?0xe699b8:0xb4c44f)
          emit(b,kind,i,tintColor)
        }
      }
      // Seeded spirals follow the twig to the garden surface.
      // The litter pool uses the same endpoints, independent of seek order.
      for(const [kind,air,ground] of [['leaf',s.fall,s.litter],['petal',s.petals,s.carpet]] as const){
        if(!air&&!ground)continue
        const poolRef=pool(species,kind,block,true)
        const petal=kind==='petal'
        for(let i=0;i<sites.length;i++){
          const flying=i%5===0
          if(!flying&&i%(light?4:2))continue
          const layer=flying?'falling':'litter'
          if(!enabled(layer,i,kind))continue
          const r=random(seed,i,4),q=random(seed,i,5)
          const k=openFraction(flying?air:ground,random(seed,i,6),.66)
          if(k<.002)continue
          const [joint,x,y,z]=sites[i]
          point.set(x,y,z).applyMatrix4(v.parent.matrix)
          const theta=TAU*r
          const dx=(plan.wind?.92:0)+cos(theta)*1.78*q,dz=sin(theta)*1.81*q
          const X=point.x+dx,Z=point.z+dz,H=surface(X,Z,5)+.013
          if(H<-.17&&species==='pine')continue
          let scale=(petal?1.52:.96)*(.74+.67*q)*k
          if(flying){
            const t=(u*(7+i%6)+r)%1,spin=TAU*t*3+theta
            const fall=t*t*(2-t)
            temp.position.set(x,y,z).applyMatrix4(v.world[joint]).lerp(direction.set(X,H,Z),fall)
            const sway=t*(1-t)
            temp.position.x+=sway*.86*sin(spin)
            temp.position.z+=sway*.94*cos(spin*.7)
            temp.rotation.set(.69*sin(spin),theta+TAU*2*t,.68*cos(spin+.33))
            scale*=smooth(t/.09)*smooth((1-t)/.12)
          }else{
            temp.position.set(X,H+.014*q,Z)
            temp.rotation.set(.04*r,theta,.1*q)
          }
          temp.scale.setScalar(scale)
          temp.updateMatrix()
          const tone=petal?shade.setHex(0xffbcd7):shade.copy(gold).lerp(red,r).multiplyScalar(.31+.67*q)
          emit(poolRef,layer,i,tone)
        }
      }
    }
    for(const update of palettes)update(block)
    for(const {mesh} of pools.values()){
      mesh.visible=mesh.count>0
      if(mesh.visible){
        mesh.instanceMatrix.needsUpdate=true
        must(mesh.instanceColor,'instance colours').needsUpdate=true
      }
    }
  }
  function snapshot(id:string,style:Style){
    const v=must(trees.get(id),id)[style],inverse=v.parent.matrix.clone().invert(),rows=[]
    for(const {mesh,kind,refs} of pools.values()){
      const row:OrnamentRow={kind,geometry:mesh.geometry,material:mesh.material,matrices:[],colors:[]}
      for(let j=0;j<mesh.count;j++){
        const ref=refs[j]
        if(ref.id!==id||['falling','litter'].includes(ref.layer))continue
        const m=new T.Matrix4(),color=new T.Color()
        mesh.getMatrixAt(j,m);mesh.getColorAt(j,color)
        row.matrices.push(m.premultiply(inverse))
        row.colors.push(color)
      }
      if(row.matrices.length)rows.push(row)
    }
    return {wood:v.wood,rows}
  }
  function pick(camera:T.Camera,xy:T.Vector2){
    const ray=new T.Raycaster()
    ray.setFromCamera(xy,camera)
    let hit,d=Infinity
    for(const {mesh,refs} of pools.values())if(mesh.visible){
      mesh.computeBoundingSphere()
      const closest=ray.intersectObject(mesh,false)[0]
      if(closest&&closest.instanceId!==undefined&&closest.distance<d){
        d=closest.distance
        hit=refs[closest.instanceId]
      }
    }
    return hit
  }
  return {draw,pick,snapshot,trees,pools}
}
