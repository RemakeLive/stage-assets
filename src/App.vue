<script setup lang="ts">
import type {AnimationMixer, Group, Scene, Object3D, WebGLRenderer, AnimationClip} from 'three'
import type {OrbitControls as Controls} from 'three/addons/controls/OrbitControls.js'
import type {ComponentPublicInstance} from 'vue'
import type {studio as createStudio, release as disposeObject} from './studio.js'
import type {createVoxelReveal} from '../sdk/three-voxel-reveal.mjs'
import {validateComposition,type Composition} from '../sdk/voxel-composition.mjs'
import {required, type Asset, type Catalog, type Item, type Prefab, type Project, type Structure, type View, type XYZ} from './catalog.js'
import {timeline} from '../sdk/architecture/assembly.mjs'
import Spotlight from './Spotlight.vue'
import AssetGrid from './AssetGrid.vue'
import Projects from './Projects.vue'
import Icon from './Icon.vue'
import {engine, studios, collections, collectionStyles} from './library.js'
import {computed,onMounted,onBeforeUnmount,ref,watch,nextTick} from 'vue'
import {assemble,assemblyDuration} from './alto-build.js'
import {views,tours,actions} from './views.js'
import {kiriOptions,kiriFile,configureKiri} from './kiri-layout.js'
import {elevations,refit} from './patio-bays.js'
interface Edition { url: string; name: string; label: string; triangles: number; bytes: number }
interface AssemblyRecipe {
  id: string
  rooms: {items: {id: string; ref: string}[]}[]
  parts: Record<string, unknown>
  assembly: {order: string[]; start: number; step: number; lift: number}
}
const scenes=ref<(Structure & Item)[]>([])
const downloads=ref<Project[]>([])
const projectIndex=computed(()=>new Map(downloads.value.map(project=>[project.id,project])))
const byId=(id:string)=>computed(()=>projectIndex.value.get(id))
const parks=computed(()=>downloads.value.filter(p=>p.id.startsWith('hanami-')))
const showParks=computed(()=>parks.value.length>0&&!query.value&&category.value==='All'&&(style.value==='All'||style.value.startsWith('Hanami')))
const layout=ref(0)
const senda=computed(()=>scenes.value.find(x=>x.id==='costa-trazo'))
const trazoProjects=computed(()=>downloads.value.filter(p=>p.id.startsWith('costa-trazo-')))
const supportedAnimals=new Set(__FAUNA_SPECIES__)
const canCustomize=(a: Item)=>!a.compact && !!a.species && supportedAnimals.has(a.species) && ['animal-'+a.species,'animal-voxel-'+a.species].includes(a.id)
const petUrl=import.meta.env.BASE_URL+'recipes/pet-studio.html'
const recipeUrl=import.meta.env.BASE_URL+'recipes/trazo.json'
const sequential=computed(()=>selected.value?.id==='costa-trazo'&&quality.value==='high')
const steps=ref(0),duration=ref(0)
let saveStep=()=>{}
const court=computed(()=>scenes.value.find(x=>x.id==='costa-kiri'))
const kiriTour=byId('costa-kiri-tour'), kiriLite=byId('costa-kiri-lite-tour')
const district=computed(()=>scenes.value.find(x=>x.id==='costa-patio'))
const districtTour=byId('costa-patio-tour'), rehearsal=byId('costa-patio-lite-tour')
const facade=ref(0),edition=ref<Edition|null>(null)
function exploreDistrict(detail: string){
  quality.value=detail
  facade.value=0
  selected.value=district.value??null
}
const tour=byId('costa-tour'), walkthrough=byId('costa-lumbre-tour'), drive=byId('costa-sol-tour')
const studioTour=byId('costa-nido-tour'), assemblyTour=byId('costa-alto-tour')
const hill=computed(()=>scenes.value.find(x=>x.id==='costa-alto'))
const stack=computed(()=>scenes.value.find(x=>x.id==='costa-alto-stack'))
const exploded=computed(()=>selected.value?.id==='costa-alto-stack')
const activeTours=computed(()=>{
  const id=level.value?.id
  if(id && ['costa-alto-distant','costa-patio-distant','costa-kiri-distant','costa-trazo-distant'].includes(id))return tours[id]
  return selected.value ? tours[selected.value.id] : undefined
})
const flat=computed(()=>scenes.value.find(x=>x.id==='costa-nido'))
const cook=computed(()=>scenes.value.find(x=>x.id==='costa-nido-cook'))
const wash=computed(()=>scenes.value.find(x=>x.id==='costa-nido-wash'))
const street=computed(()=>scenes.value.find(x=>x.id==='costa-sol'))
const cafe=computed(()=>scenes.value.find(x=>x.id==='costa-miga-corner'))
const residence=computed(()=>scenes.value.find(x=>x.id==='costa-lumbre'))
const lot=computed(()=>scenes.value.find(x=>x.id==='costa-lumbre-lot'))
const parada=computed(()=>scenes.value.find(x=>x.id==='costa-parada'))
const featured=computed(()=>scenes.value.find(x=>x.id==='costa-paseo'))
const editable=computed(()=>scenes.value.find(x=>x.id==='costa-mirador'))
const costa='Costa / Architecture'
const showFeature=computed(()=>featured.value && !query.value && category.value==='All' && ['All',costa].includes(style.value))
let setView: (view?: View | null)=>void=()=>{}
const base=import.meta.env.BASE_URL+'assets/'
const collection=new URLSearchParams(location.search).get('collection')
const compact=ref(false),turning=ref(false),detailView=ref('Overview')
const detailViews=['Overview','Front','Profile','Close-up']
const items=ref<Asset[]>([]),query=ref(''),category=ref('All'),style=ref(collection && Object.hasOwn(collectionStyles,collection)?collectionStyles[collection]:'All')
const selected=ref<Item|null>(null),canvas=ref<HTMLCanvasElement|null>(null),error=ref(''),loading=ref(false)
const file=computed(()=>compact.value&&selected.value?.compact||selected.value)
const quality=ref('medium')
const level=computed(()=>items.value.find(a=>a.lod?.source===selected.value?.id && a.lod?.level===quality.value))
const styles=computed(()=>['All',...new Set(items.value.map(x=>x.style))])
const swimming=ref(false)
const matchesStyle=(x: Asset)=>style.value==='Animals'?x.id.startsWith('animal-'):style.value==='All'||x.style===style.value
const categories=computed(()=>['All',...new Set(items.value.filter(matchesStyle).map(x=>x.category))])
watch(style,()=>{category.value='All'})
const filtered=computed(()=>items.value.filter(x=>(category.value==='All'||x.category===category.value)&&matchesStyle(x)&&[x.name,x.id,x.category,x.species,x.style].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())))
const buildProgress=ref(100),buildCount=ref(0),building=ref(false)
let buildStart=0
const stepMs=()=>sequential.value?duration.value/100:exploded.value?assemblyDuration/100:40
function playBuild(){if(building.value){building.value=false;return}if(sequential.value)setView(tours['costa-trazo'][1]);if(exploded.value)setView(tours['costa-alto-stack'][0]);if(buildProgress.value>=100){buildProgress.value=0;updateBuild()}buildStart=performance.now()-buildProgress.value*stepMs();building.value=true}
let dispose=()=>{},revision=0,setBuildProgress: (percent: number)=>void=()=>{}
function updateBuild(){setBuildProgress(Number(buildProgress.value));if(building.value)buildStart=performance.now()-buildProgress.value*stepMs()}
const setCanvas=(el: Element|ComponentPublicInstance|null)=>{canvas.value=el instanceof HTMLCanvasElement?el:null}
async function preview(asset: Item|null){
  dispose();dispose=()=>{};building.value=false;setBuildProgress=()=>{};buildProgress.value=100;buildCount.value=0;const current=++revision
  edition.value=null
  if(!asset)return
  loading.value=true;error.value=''
  await nextTick()
  if(current!==revision)return
  if(!canvas.value){loading.value=false;error.value="Preview surface was not mounted.";return}
  let renderer: WebGLRenderer,controls: Controls,observer: ResizeObserver,frame=0,model: Group
  let reveal: ReturnType<typeof createVoxelReveal> | undefined
  let scene: Scene,rig: ReturnType<typeof createStudio> | undefined,backdrop: Object3D | undefined,downloadUrl: string | undefined,caps: ReturnType<typeof import('./section.js').section> | undefined
  const abort=new AbortController()
  let release: typeof disposeObject=()=>{}
  dispose=()=>{setView=()=>{};saveStep=()=>{};abort.abort();if(downloadUrl)URL.revokeObjectURL(downloadUrl);cancelAnimationFrame(frame);observer?.disconnect();controls?.dispose();reveal?.dispose();release(model);release(backdrop);release(caps);rig?.dispose();renderer?.dispose()}
  try{
    let recipe: AssemblyRecipe | undefined
    if(sequential.value){
      const response=await fetch(recipeUrl,{signal:abort.signal})
      if(current!==revision)return
      if(!response.ok){
        error.value=`Could not load the Senda recipe (HTTP ${response.status}). You can still download the prefab.`
        return
      }
      recipe=await response.json()
    }
    const [T,{GLTFLoader},{OrbitControls},studioTools,{section:cutWalls}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js'),import('three/addons/controls/OrbitControls.js'),import('./studio.js'),import('./section.js')]);if(current!==revision)return
    const {studio,fit,orbitDistance}=studioTools
    release=studioTools.release
    scene=new T.Scene();renderer=new T.WebGLRenderer({canvas:canvas.value,antialias:true})
    renderer.setPixelRatio(Math.min(devicePixelRatio,asset.prefab?1:2));renderer.setClearColor('#e8e6df');renderer.toneMapping=T.ACESFilmicToneMapping
    const camera=new T.PerspectiveCamera(36,1,.01,100)
    if(asset.style===costa||asset.style.startsWith('Hanami')||asset.id.startsWith('animal-'))rig=studio(renderer,scene)
    else {const hemi=new T.HemisphereLight('#fcf5e9','#83978f',2.4),sun=new T.DirectionalLight('#fff0ce',3.0);sun.position.set(4,7,5);scene.add(hemi,sun)}
    // Exercise the same single-file path that users download.
    let document: Composition | undefined,gltf: {scene: Group; animations?: AnimationClip[]}
    const assembly: {sequence?: ReturnType<typeof timeline>}={}
    const variant=level.value
    const trazo=asset.id==='costa-trazo'||asset.lod?.source==='costa-trazo'
    if(variant){
      gltf=await new GLTFLoader().loadAsync(base+variant.model)
      gltf.scene.position.fromArray(required(variant.lod,'level placement').position)
    }else if(!asset.model&&asset.prefab){
      const {loadPrefab}=await import('./prefab.js')
      if(current!==revision)return
      const prepare=(doc: Prefab)=>{
        if(current!==revision)return doc
        if(recipe)assembly.sequence=timeline(recipe,doc)
        const house=asset.id==='costa-kiri'&&layout.value
        if(!house&&(asset.id!=='costa-patio'||!facade.value))return doc
        const {prefab,triangles}=house?configureKiri(doc,items.value,layout.value):refit(doc,items.value,facade.value)
        const file=new Blob([JSON.stringify(prefab,null,2)+'\n'],{type:'application/json'})
        downloadUrl=URL.createObjectURL(file)
        edition.value={url:downloadUrl,triangles,bytes:file.size,
          label:house?kiriOptions[layout.value]:elevations[facade.value][0],
          name:house?kiriFile(layout.value):'costa-patio-'+elevations[facade.value][0].toLowerCase()+'.stage-prefab.json'}
        return prefab
      }
      gltf={scene:await loadPrefab(base+asset.prefab,abort.signal,prepare)}
    }else if(asset.composition){
      const r=await fetch(base+asset.composition,{signal:abort.signal})
      if(!r.ok)throw Error('Missing composition')
      const composition: unknown=await r.json()
      if(current!==revision)return
      document=validateComposition(composition)
      const manager=new T.LoadingManager().setURLModifier(url=>{
        if(!/^(blob:|data:)/i.test(url))throw Error('External asset')
        return url
      })
      if(!('glb' in document)||typeof document.glb!=='string'||document.glb.length>12*1024*1024)throw Error('Invalid GLB')
      const data=Uint8Array.from(atob(document.glb),c=>c.charCodeAt(0))
      if(data.byteLength!==asset.bytes)throw Error('Unexpected GLB size')
      gltf=await new GLTFLoader(manager).parseAsync(data.buffer,'')
    }else gltf=await new GLTFLoader().loadAsync(base+required(file.value?.model,'model file'))
    if(current!==revision){release(gltf.scene);return}
    model=gltf.scene;scene.add(model)
    let swimmer: AnimationMixer | undefined
    if(asset.animation&&gltf.animations?.length){
      swimmer=new T.AnimationMixer(model)
      swimmer.clipAction(gltf.animations[0]).play()
      swimming.value=!matchMedia('(prefers-reduced-motion: reduce)').matches
    }
    const patio=asset.id==='costa-patio'||asset.lod?.source==='costa-patio'
    const kiri=asset.id==='costa-kiri'||asset.lod?.source==='costa-kiri'
    if(asset.lod&&(trazo||kiri||patio||asset.lod.source==='costa-alto'))model.position.fromArray(asset.lod.position)
    if(['costa-nido-flat','costa-lumbre-home'].includes(asset.id))model.position.fromArray(required(asset.lod,'level placement').position)
    if(['costa-nido-shell','costa-lumbre-shell'].includes(asset.id))model.position.fromArray(required(asset.placement,'model placement'))
    if(asset.id==='costa-sol'||asset.lod?.source==='costa-sol'){
      backdrop=model.children.find(o=>o.userData.assetId==='costa-horizonte')??model.getObjectByName('Context')
      if(backdrop)scene.attach(backdrop)
    }
    if(asset.id==='costa-lumbre-lot'){
      // The 180 m seascape should not determine framing or shadow resolution.
      backdrop=model.children.find(o=>o.userData.assetId==='costa-bay')
      if(backdrop)scene.add(backdrop)
    }
    if(asset.composition){
      const {createVoxelReveal}=await import('../sdk/three-voxel-reveal.mjs');if(current!==revision)return
      const playback=createVoxelReveal(required(document,'composition'),model)
      reveal=playback;scene.add(playback.object);model.visible=false
      setBuildProgress=p=>{buildCount.value=playback.seek(p*40)};setBuildProgress(100)
    }
    const bounds=new T.Box3().setFromObject(model,true)
    const center=bounds.getCenter(new T.Vector3()),span=bounds.getSize(new T.Vector3()).length()
    const nido=['costa-nido','costa-nido-flat','costa-nido-shell'].includes(asset.id)
    const alto=asset.id==='costa-alto'||asset.lod?.source==='costa-alto'
    rig?.light(model,trazo||kiri||patio||alto||nido?{sky:true,interior:true,sunDirection:[-2,3,6]}:{sky:!asset.model})
    if(asset.id.startsWith('animal-'))scene.background=new T.Color('#c6d8d2')
    controls=new OrbitControls(camera,canvas.value)
    controls.maxDistance=span*9
    controls.enableDamping=true
    let dirty=true,activeView: View|null|undefined=!asset.model?activeTours.value?.[0]:null
    if(kiri&&edition.value){
      activeView=layout.value===1?['Interior',[-6.04,17.34,9.5],[0,0,0],43]:
        activeTours.value?.find(([name])=>name===(layout.value===2?'Salon':'Threshold'))
    }
    const {sequence}=assembly
    if(sequence&&recipe){
      duration.value=sequence.duration
      steps.value=recipe.assembly.order.length
      setBuildProgress=p=>{
        buildCount.value=sequence.seek(model,p*sequence.duration/100)
        renderer.shadowMap.needsUpdate=true
        dirty=true
      }
      setBuildProgress(100)
      saveStep=()=>{
        const doc=sequence.snapshot(buildProgress.value*sequence.duration/100)
        const file=new Blob([JSON.stringify(doc,null,2)+'\n'],{type:'application/json'})
        const link=window.document.createElement('a')
        link.download='costa-trazo-step-'+buildCount.value+'.stage-prefab.json'
        link.href=URL.createObjectURL(file)
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),10000)
      }
    }
    if(exploded.value){
      const seek=assemble(model)
      buildProgress.value=0
      setBuildProgress=p=>{
        buildCount.value=seek(p)
        renderer.shadowMap.needsUpdate=true
        dirty=true
        if(activeView?.[0]==='Layers'){
          const t=Math.max(0,Math.min(1,(p-66)/34))
          const eased=t*t*(3-2*t)
          camera.position.set(-25+9*eased,17-7*eased,41-16*eased)
          controls.target.set(0,12.89-12*eased,1+eased)
          controls.update()
        }
      }
    }
    const plan=new T.OrthographicCamera()
    const part=(name: string)=>required(model.getObjectByName(name),name)
    controls.addEventListener('change',()=>dirty=true)
    setView=shot=>{
      activeView=shot
      const roof=model.getObjectByName("Roof_and_lighting")
      if(roof){roof.visible=shot?.[0]!=="Cutaway";renderer.shadowMap.needsUpdate=true}
      const preset=shot?.[0]
      if(exploded.value&&preset&&preset!=='Layers'){building.value=false;buildProgress.value=0;updateBuild()}
      const action=actions[asset.id]
      if(action){
        const [node,property,axis,closed,open]=action
        part(node)[property][axis]=preset==='Open'?open:closed
        model.updateMatrixWorld(true)
        renderer.shadowMap.needsUpdate=true
      }
      if(asset.id==='costa-nido-fridge'){
        part('FridgeRight').rotation.y=preset==='Open'?1.52:0
      }
      if(asset.id==='costa-nido-slider'){
        part('Reeded_leaf').position.x=preset==='Close'?0:-1.152
        renderer.shadowMap.needsUpdate=true
      }
      if(asset.id==='costa-vela'){
        const angle=preset==='Cargo bay'?1.73:0
        part('CargoDoorL').rotation.y=-angle
        part('CargoDoorR').rotation.y=angle
        model.updateMatrixWorld(true)
        renderer.shadowMap.needsUpdate=true
      }
      // A horizontal near plane cuts the building 1.5 m above the
      // finished floor. Orthographic zoom leaves the cut height unchanged.
      const section=preset==='Ground plan'||preset==='Upper plan'
      if(sequence&&preset!=='Assembly'){building.value=false;buildProgress.value=100;updateBuild()}
      if((trazo||kiri||patio)&&section&&caps?.name!==preset){
        if(caps){scene.remove(caps);release(caps)}
        caps=cutWalls(model,preset==='Upper plan'?4.7373:1.4973)
        caps.name=preset
        scene.add(caps)
      }
      if(caps)caps.visible=section
      controls.enableRotate=!section
      controls.object=section?plan:camera
      if(section){
        const half=trazo||kiri?Math.max(6.2,8.4/camera.aspect):patio?Math.max(9.4,14.8/camera.aspect):alto?Math.max(7.56,9.6/camera.aspect):Math.max(6.62,7.06/camera.aspect)
        const top=preset==='Upper plan'?4.74:1.5
        Object.assign(plan,{left:-half*camera.aspect,right:half*camera.aspect,
          top:half,bottom:-half,near:20-top,far:21,zoom:1})
        const origin=patio?-7.13:alto?3:0
        plan.position.set(0,20,origin+.0001)
        controls.target.set(0,0,origin)
        plan.lookAt(controls.target)
        plan.updateProjectionMatrix()
      }else if(shot?.length===4){
        const [,eye,target,fov]=shot
        camera.near=Math.max(.001,span*.0005)
        camera.far=Math.max(100,span*14)
        camera.fov=Math.min(98,fov*Math.max(1,1.36/camera.aspect))
        camera.position.fromArray(eye)
        controls.target.fromArray(target)
        camera.lookAt(controls.target)
        camera.updateProjectionMatrix()
      }else{
        camera.fov=asset.compact?25:36
        const angle: XYZ=asset.compact&&detailView.value==='Profile'?[1,.05,0]:
          asset.compact&&detailView.value==='Front'?[0,.03,1]:preset==='Cutaway'?[.18,3,1]:preset==='Cargo bay'?[1.1,.51,-1.6]:asset.direction??views[asset.id]
        fit(camera,model,center,span,angle)
        controls.target.copy(center)
        if(asset.compact&&turning.value){
          const distance=orbitDistance(camera,model,center,angle)
          camera.position.copy(center).addScaledVector(new T.Vector3(...angle).normalize(),distance)
        }else if(asset.compact&&detailView.value==='Close-up'){
          const {target,direction,distance}=required(asset.closeup,'camera close-up')
          controls.target.fromArray(target)
          camera.position.copy(controls.target).addScaledVector(new T.Vector3(...direction).normalize(),
            distance*Math.max(1,1.27/camera.aspect))
        }
      }
      if(exploded.value&&preset==='Layers')updateBuild()
      controls.update()
      dirty=true
    }
    const resize=()=>{
      const box=canvas.value?.getBoundingClientRect()
      if(!box?.width||!box.height)return
      renderer.setSize(box.width,box.height,false)
      camera.aspect=box.width/box.height
      setView(activeView)
    }
    observer=new ResizeObserver(resize);observer.observe(canvas.value);resize()
    let previous=performance.now()
    const loop=()=>{
      if(asset.compact){
        const now=performance.now()
        controls.autoRotate=turning.value
        controls.autoRotateSpeed=3
        controls.update(Math.min(.12,(now-previous)/1000))
        previous=now
      }
      if(swimmer){
        const now=performance.now()
        if(swimming.value){
          swimmer.update(Math.min((now-previous)/1000,.1))
          renderer.shadowMap.needsUpdate=true
          dirty=true
        }
        previous=now
      }
      if(building.value){buildProgress.value=Math.min(100,(performance.now()-buildStart)/stepMs());setBuildProgress(buildProgress.value);if(buildProgress.value>=100)building.value=false}if(!asset.compact)controls.update();if(dirty||reveal){renderer.render(scene,controls.object===plan?plan:camera);dirty=false}frame=requestAnimationFrame(loop)};loop()
  }catch(e){if(current===revision){dispose();dispose=()=>{};error.value='Interactive preview is unavailable. You can still download the file.'}}
  finally{if(current===revision)loading.value=false}
}
function toggleTurntable(){
  turning.value=!turning.value
  if(turning.value){
    detailView.value='Overview'
    setView()
  }
}
function animalView(name: string){
  turning.value=false
  detailView.value=name
  setView()
}
watch(selected,()=>{layout.value=0;compact.value=false;turning.value=false;detailView.value='Overview'})
watch([selected,quality,facade,layout,compact],()=>preview(selected.value),{flush:'post'})

const modal=ref<HTMLDialogElement>()
watch(selected, async (asset, previous)=>{
  if(!asset){modal.value?.close();return}
  await nextTick()
  if(!previous)modal.value?.showModal()
})
const route=ref(location.hash)
const projects=computed(()=>['#projects','#archive'].includes(route.value))
const kits=computed(()=>['#collections','#garden','#architecture'].includes(route.value))
const library=computed(()=>!projects.value&&!['#studios','#collections'].includes(route.value))
const busy=ref(true)
const failed=ref(false)
const controller=new AbortController()
function navigate(){
  route.value=location.hash
  if(kits.value)reset()
  selected.value=null
  if(route.value==='#browse'){
    nextTick(()=>document.getElementById('browse')?.scrollIntoView())
  }else{
    window.scrollTo(0,0)
  }
}
function studioCover(path:string){
  return (import.meta.env.DEV && path.startsWith('api/')?'./dist/':'./')+path
}
function browse(search:string, art:string){
  category.value='All'
  style.value=art
  query.value=search
  nextTick(()=>document.getElementById('browse')?.scrollIntoView())
}
function reset(){
  query.value=''
  category.value='All'
  style.value='All'
}
async function refresh(){
  busy.value=true
  failed.value=false
  try{
    const response=await fetch(base+'catalog.json',{signal:controller.signal})
    if(!response.ok)throw Error()
    const catalog:Catalog=await response.json()
    if(!Array.isArray(catalog.assets)||!catalog.assets.length)throw Error()
    downloads.value=catalog.projects??[]
    items.value=catalog.assets
    scenes.value=(catalog.scenes??[]).map(x=>({...x,style:costa,category:'Stage structure'}))
  }catch{
    failed.value=true
  }finally{
    busy.value=false
    if(route.value==='#browse')nextTick(()=>document.getElementById('browse')?.scrollIntoView())
  }
}
onMounted(()=>{
  window.addEventListener('hashchange',navigate)
  refresh()
})
onBeforeUnmount(()=>{
  window.removeEventListener('hashchange',navigate)
  controller.abort()
  revision++
  dispose()
})
function bytes(n: number){return n>1048576?(n/1048576).toFixed(1)+' MiB':(n/1024).toFixed(1)+' KiB'}
</script>
<template>
<a class="skip" href="#browse" v-if="library">Skip to assets</a>
<header>
  <div class="wrap mast">
    <a class="brand" href="./" aria-label="Stage Assets home">
      <svg viewBox="0 0 38 32" aria-hidden="true" fill="currentColor">
        <path d="M8 1h29l-4 8H4zm-4 11h25l-4 8H0zm5 11h25l-4 8H5z"/>
      </svg>Stage Assets
    </a>
    <nav aria-label="Main">
      <a href="#library" @click="reset" :aria-current="library&&!kits?'page':undefined">Assets</a>
      <a href="#collections" :aria-current="kits?'page':undefined">Collections</a>
      <a href="#projects" :aria-current="projects?'page':undefined">Projects</a>
      <a href="#studios" :aria-current="route==='#studios'?'page':undefined">Studios</a>
    </nav>
    <a class="docs" href="https://github.com/RemakeLive/stage-assets#readme">Docs <Icon name="launch"/></a>
    <a class="engine" :href="engine">Stage Engine <Icon name="launch"/></a>
  </div>
</header>
<main class="wrap">
  <Projects v-if="projects" :key="route" :archived="route==='#archive'" :downloads="downloads"/>
  <template v-else-if="route==='#collections'">
    <div class="titlebar"><h1>Collections</h1></div>
    <div class="showcase">
      <a class="work" v-for="[name,caption,path,image] in collections" :key="path" :href="path" @click="reset">
        <div class="shot" :class="{object:path.startsWith('?'),animal:image.includes('animal-')}"><img :src="base+image+'.webp'" loading="lazy" alt=""></div>
        <h3>{{name}} <Icon name="next"/></h3><p>{{caption}}</p>
      </a>
    </div>
  </template>
  <template v-else-if="route==='#studios'">
    <div class="titlebar"><h1>Studios</h1></div>
    <div class="showcase">
      <a class="work" v-for="[name,path,caption,image] in studios" :key="path" :href="'./recipes/'+path+'.html'">
        <div class="shot" :class="{object:image.startsWith('assets/animal-')||image==='assets/hanami-oak-autumn.webp',animal:image.includes('animal-')}"><img :src="studioCover(image)" loading="lazy" alt=""></div>
        <h3>{{name}} <Icon name="next"/></h3><p>{{caption}}</p>
      </a>
    </div>
  </template>
  <template v-else>
    <Spotlight v-if="!['#browse','#garden','#architecture'].includes(route)&&(!collection||route==='#library')" :downloads="downloads"/>
    <div v-if="busy" class="notice" role="status">Loading assets…</div>
    <p v-else-if="failed" class="notice" role="alert">The asset library couldn't load. <button @click="refresh">Try again</button></p>
    <template v-else>
      <div v-if="route==='#garden'">
<section v-if="showParks" class="hanami" aria-label="Hanami park">
  <a href="./recipes/year.html" aria-label="Open annual garden"><img loading="lazy" :src="base+'hanami-year.webp'" alt="The same footbridge seen through cherry blossom, summer leaves and autumn foliage"></a>
  <div><p class="eyebrow">HANAMI / BOTANICAL + VOXEL</p><h2>A year in the park</h2>
    <p>Scrub through bloom, summer growth and falling leaves. Watch koi swim under the lily pads, pick a cluster or export a tree with separate layers.</p>
    <a class="nursery" href="./recipes/year.html">Explore the year →</a>
    <a class="grow" href="./recipes/year.html#pond">Koi pond →</a>
    <a class="grow" href="./recipes/breeze.html" aria-label="Open animated park">Spring breeze →</a>
    <a class="grow" href="./recipes/hanami.html">Grow a tree →</a>
    <button @click="browse('hanami-','All')">Browse kit ↓</button>
    <div class="parks">
      <a v-for="(p,i) in parks" :key="p.id" :href="base+p.file" :download="p.file">{{['Original','Light','Voxel','Spring breeze','Year · Stage'][i]}} · {{bytes(p.bytes)}} ↓</a>
      <a href="./recipes/year.html" download="Hanami-Year.html">Offline year ↓</a>
      <a href="./recipes/breeze.html" download="Breeze.html">Offline spring ↓</a>
      <a href="./recipes/hanami.html" download="Hanami.html">Offline editor ↓</a>
    </div>
    <div class="parks effects">
      <span>Shader ZIP</span>
      <a :href="base+'hanami-early-light.zip'" download="hanami-early-light.zip">Early light ↓</a>
      <a :href="base+'hanami-cut-paper.zip'" download="hanami-cut-paper.zip">Cut paper ↓</a>
    </div>
  </div>
</section>
</div>
<div v-if="route==='#architecture' && showFeature && featured" class="stories">
<section v-if="senda" class="trazo">
  <button class="feature-image" @click="quality='medium';selected=senda" aria-label="Preview Casa Senda"><img loading="lazy" :src="base+'costa-trazo.webp'" alt="Two storeys of timber fins, stone and glass under a butterfly roof"></button>
  <div><p class="eyebrow">TRAZO / ARCHITECTURE KIT</p><h2>Casa Senda</h2>
    <p>Build two floors in 47 steps. In the plan editor, try Alameda’s street setting, adjust the balcony and export an editable Stage project.</p>
    <button class="primary" @click="quality='medium';selected=senda">Tour Casa Senda</button>
    <button class="browse" @click="quality='high';selected=senda">Build in steps</button>
    <div class="extras">
      <a v-for="(p,i) in trazoProjects" :key="p.id" :href="base+p.file" :download="p.file">{{['Full project','Light study','Clay study'][i]}} · {{bytes(p.bytes)}} ↓</a>
      <a :href="recipeUrl.replace('trazo.json','trazo-editor.html')">Edit plan ↗</a>
      <a :href="recipeUrl" download="trazo.json">Senda JSON ↓</a>
      <a :href="recipeUrl.replace('trazo.json','alameda.json')" download="alameda.json">Alameda JSON ↓</a>
      <a :href="recipeUrl.replace('trazo.json','trazo-editor.html')" download="Trazo.html">Offline editor ↓</a>
      <button @click="browse('costa-trazo',costa)">Browse kit ↓</button>
    </div>
  </div>
</section>
<section v-if="kiriTour && court" class="kiri">
  <button class="feature-image" @click="quality='medium';selected=court" aria-label="Preview Kiri"><img loading="lazy" :src="base+'costa-kiri.webp'" alt="A scarlet maple framed by a round cedar window"></button>
  <div><p class="eyebrow">COSTA / COURTYARD HOUSE</p><h2>Kiri</h2>
    <p>Slide the paper screens apart to reveal a maple garden. Explore a cypress soaking bath and lift the planted roof in the editable Stage project.</p>
    <button class="primary" @click="quality='medium';selected=court">Visit Kiri</button>
    <button class="browse" @click="quality='high';selected=court">Edit layers</button>
    <div class="extras">
      <a :href="base+kiriTour.file" :download="kiriTour.file">Kiri project · {{kiriTour.duration/1000}}s · {{bytes(kiriTour.bytes)}} ↓</a>
      <a v-if="kiriLite" :href="base+kiriLite.file" :download="kiriLite.file">Rehearsal · {{bytes(kiriLite.bytes)}} ↓</a>
      <a :href="base+court.prefab" :download="court.prefab">Furnished house ↓</a>
      <button @click="browse('costa-kiri',costa)">Browse Kiri ↓</button>
    </div>
  </div>
</section>
<section v-if="districtTour && district" class="patio">
  <button class="feature-image" @click="exploreDistrict('medium')" aria-label="Preview Patio Sur"><img loading="lazy" :src="base+'costa-patio.webp'" alt="Apartment balconies and a design studio around a courtyard of flowering jacarandas"></button>
  <div><p class="eyebrow">COSTA / MIXED USE</p><h2>Patio Sur</h2>
    <p>Cross the square, visit a design studio and step into a garden flat. Choose a façade for 32 bays and download the district with your changes.</p>
    <button class="primary" @click="exploreDistrict('medium')">Tour the district</button>
    <button class="browse" @click="exploreDistrict('high')">Design façades</button>
    <div class="extras">
      <a :href="base+districtTour.file" :download="districtTour.file">District project · {{districtTour.duration/1000}}s · {{bytes(districtTour.bytes)}} ↓</a>
      <a v-if="rehearsal" :href="base+rehearsal.file" :download="rehearsal.file">Light project · {{bytes(rehearsal.bytes)}} ↓</a>
      <a :href="base+district.prefab" :download="district.prefab">Original district ↓</a>
      <button @click="browse('costa-patio',costa)">Browse Patio Sur ↓</button>
    </div>
  </div>
</section>
<section v-if="assemblyTour && hill && stack" class="alto">
  <button class="feature-image" @click="quality='medium';selected=hill" aria-label="Preview Alto"><img loading="lazy" :src="base+'costa-alto.webp'" alt="Standing seam roof, timber gable and pool overlooking the hillside"></button>
  <div><p class="eyebrow">COSTA / CONSTRUCTION</p><h2>Alto</h2>
    <p>Watch a timber villa take shape on the hillside, from the first piers to the pitched roof. Inspect each layer or walk through the finished home.</p>
    <button class="primary" @click="selected=stack">Explore assembly</button>
    <button class="browse" @click="quality='medium';selected=hill">Tour the villa</button>
    <div class="extras">
      <a :href="base+assemblyTour.file" :download="assemblyTour.file">Assembly project · {{assemblyTour.duration/1000}}s · {{bytes(assemblyTour.bytes)}} ↓</a>
      <a :href="base+hill.prefab" :download="hill.prefab">Furnished villa ↓</a>
      <a :href="base+stack.prefab" :download="stack.prefab">Exploded layers ↓</a>
      <button @click="browse('costa-alto',costa)">Browse Alto ↓</button>
    </div>
  </div>
</section>
<section v-if="studioTour && flat && cook && wash" class="nido">
  <button class="feature-image" @click="quality='medium';selected=flat" aria-label="Preview Nido"><img loading="lazy" :src="base+'costa-nido.webp'" alt="Oak, brass and petrol lacquer in the furnished apartment"></button>
  <div><p class="eyebrow">COSTA / INTERIORS</p><h2>Nido</h2>
    <p>Walk from the lounge to a loggia overlooking the bay. Inspect the fitted kitchen, shower and bedroom or download each piece.</p>
    <button class="primary" @click="quality='medium';selected=flat">Tour the apartment</button>
    <button class="browse" @click="browse('costa-nido',costa)">Browse the kit ↓</button>
    <div class="extras">
      <a :href="base+studioTour.file" :download="studioTour.file">Apartment project · {{studioTour.duration/1000}}s · {{bytes(studioTour.bytes)}} ↓</a>
      <a :href="base+flat.prefab" :download="flat.prefab">Editable apartment ↓</a>
      <a :href="base+cook.prefab" :download="cook.prefab">Kitchen wall ↓</a>
      <a :href="base+wash.prefab" :download="wash.prefab">Bath fittings ↓</a>
    </div>
  </div>
</section>
<section v-if="drive && street && cafe" class="junction">
  <button class="feature-image" @click="quality='medium';selected=street" aria-label="Preview Cruce del Sol"><img loading="lazy" :src="base+'costa-sol.webp'" alt="MIGA bakery and the pedestrian crossing on a coastal avenue"></button>
  <div><p class="eyebrow">COSTA / STREET LIFE</p><h2>Cruce del Sol</h2>
    <p>Visit the corner bakery and its terrace. Explore the crossing, the canopy stop and two new cars on the avenue.</p>
    <button class="primary" @click="quality='medium';selected=street">Explore the block</button>
    <button class="browse" @click="selected=cafe">Inside MIGA</button>
    <div class="extras">
      <a :href="base+drive.file" :download="drive.file">Drive-by project · {{drive.duration/1000}}s · {{bytes(drive.bytes)}} ↓</a>
      <a :href="base+cafe.prefab" :download="cafe.prefab">Editable café ↓</a>
    </div>
  </div>
</section>
<section v-if="walkthrough && residence && lot" class="house">
  <button class="feature-image" @click="quality='medium';selected=residence" aria-label="Preview Casa Lumbre"><img loading="lazy" :src="base+'costa-lumbre.webp'" alt="Casa Lumbre and its timber balcony from the avenue"></button>
  <div><p class="eyebrow">COSTA / RESIDENCE</p><h2>Casa Lumbre</h2>
    <p>Step inside a two-storey home. Follow the oak stair to the suite, inspect the music room or walk out to the water garden.</p>
    <button class="primary" @click="quality='medium';selected=residence">Tour the house</button>
    <button class="browse" @click="selected=lot">Full property</button>
    <div class="extras">
      <a :href="base+walkthrough.file" :download="walkthrough.file">House project · {{walkthrough.duration/1000}}s · {{bytes(walkthrough.bytes)}} ↓</a>
      <a :href="base+residence.prefab" :download="residence.prefab">Editable rooms ↓</a>
    </div>
  </div>
</section>
<section class="feature">
  <button class="feature-image" @click="selected=featured" aria-label="Preview Paseo del Sol"><img loading="lazy" :src="base+'costa-paseo.webp'" alt="Casa Mirador and its palm-lined avenue"></button>
  <div><p class="eyebrow">COSTA / ARCHITECTURE</p><h2>Paseo del Sol</h2>
  <p>Explore a furnished home, a ceramics studio and a corner café along a coastal avenue. Open {{featured.parts}} editable parts in Stage 3D.</p>
  <button class="primary" @click="selected=featured">Explore in 3D</button>
  <button class="browse" @click="browse('',costa)">Browse Costa ↓</button>
  <div class="extras">
    <a href="./recipes/costa.html">Costa at sunrise</a>
    <a href="./recipes/zoom.html">Infinite zoom</a>
    <a v-if="tour" :href="base+tour.file" :download="tour.file">Stage tour · {{tour.duration/1000}}s · {{bytes(tour.bytes)}} ↓</a>
    <button v-if="parada" @click="selected=parada">Explore Parada 07</button>
  </div></div>
</section>
</div>

      <AssetGrid :items="filtered" :categories="categories" :styles="styles" v-model:query="query"
        v-model:art="style" v-model:category="category" @preview="selected=$event" @reset="reset"/>
    </template>
  </template>
</main>
<footer class="wrap">
  <div><b>Collections</b>
    <a href="#architecture" @click="reset">Costa architecture</a>
    <a href="#garden" @click="reset">Hanami garden</a>
    <a href="?collection=animals#browse">Browse animals</a>
    <a href="?collection=detail#browse">Detailed fauna</a>
  </div>
  <div><b>Tools</b>
    <a href="./recipes/coast.html">Coast Studio</a>
    <a :href="petUrl">Pet Studio</a>
    <a href="./recipes/motion.html">Motion Studio</a>
    <a href="./recipes/beaches.html">Cinematic beaches</a>
  </div>
  <div><b>Resources</b>
    <a :href="base+'catalog.json'">Catalog JSON</a>
    <a href="https://github.com/RemakeLive/stage-assets">GitHub</a>
    <a href="https://github.com/RemakeLive/stage-engine">Engine source</a>
    <a href="https://github.com/RemakeLive/stage-assets/blob/main/ASSET-LICENSE.md">Models CC0 1.0 · Code MIT</a>
  </div>
</footer>
<dialog v-if="selected && file" ref="modal" @cancel.prevent="selected=null" @click.self="selected=null" :aria-label="selected.name"><section class="dialog" :class="{construction:exploded||sequential,courtyard:selected.id===court?.id||selected.id===senda?.id}"><div class="dialog-head flex justify-between"><div><p class="eyebrow">{{selected.category}} / {{selected.style}}</p><h2>{{selected.name}}</h2></div><button autofocus aria-label="Close preview" @click="selected=null">×</button></div><div class="viewport"><canvas :ref="setCanvas" :key="quality"></canvas><p v-if="loading" role="status">Loading model…</p><p v-if="error" role="alert">{{error}} <button @click="preview(selected)">Retry</button></p></div><div v-if="activeTours && !loading && !error" class="tour">
  <button @click="setView()">Overview</button>
  <button v-for="shot in activeTours" :key="shot[0]" @click="setView(shot)">{{shot[0]}}</button>
</div>
<div v-if="selected.id===senda?.id || selected.id===court?.id || selected.id===district?.id || selected.id===hill?.id || selected.id===featured?.id || selected.id===residence?.id || selected.id===street?.id || selected.id===flat?.id" class="tour quality" role="group" aria-label="Preview quality">
  <span>Detail</span>
  <button v-for="q in [residence?.id,flat?.id].includes(selected.id)?['high','medium']:['high','medium','distant']" :key="q" :aria-pressed="quality===q" @click="quality=q;facade=0;layout=0">{{q}}</button>
  <a v-if="level" :href="base+level.model" :download="level.model">Static GLB · {{bytes(level.bytes)}} ↓</a>
</div>
<div v-if="selected.id===court?.id && quality==='high'" class="tour quality" role="group" aria-label="Kiri layers">
  <span>Layers</span>
  <button v-for="(name,i) in kiriOptions" :key="name" :aria-pressed="layout===i" @click="layout=i">{{name}}</button>
</div>
<div v-if="selected.id===district?.id && quality==='high'" class="tour quality" role="group" aria-label="District façades">
  <span>Façades</span>
  <button v-for="([name],i) in elevations" :key="name" :aria-pressed="facade===i" @click="facade=i">{{name}}</button>
</div>
<div v-if="sequential && !loading && !error" class="build-controls">
  <label for="step-progress">Step {{buildCount}} / {{steps}}</label>
  <button class="build-play" @click="playBuild">{{building?'Pause':'Play steps'}}</button>
  <input id="step-progress" type="range" min="0" max="100" step="0.1" v-model.number="buildProgress" @input="building=false;setView(tours['costa-trazo'][1]);updateBuild()">
  <button class="build-play" @click="saveStep()">Save step ↓</button>
</div>
<div v-if="exploded && !loading && !error" class="build-controls">
  <label for="assembly-progress">Assembly · {{buildCount}} / 6</label>
  <button class="build-play" @click="playBuild">{{building?'Pause':'Play assembly'}}</button>
  <input id="assembly-progress" type="range" min="0" max="100" v-model.number="buildProgress" @input="updateBuild">
</div>
<div v-if="selected.species" class="row">
  <a class="fauna-link" :href="'./recipes/motion.html?asset='+selected.id+(compact&&selected.compact?'-compact':'')">Animate in Motion Studio</a>
</div>
<div v-if="selected.animation && !loading && !error" class="tour"><button @click="swimming=!swimming">{{swimming?'Pause swim':'Play swim'}}</button></div>
<div v-if="selected.compact" class="tour detail-controls" role="group" aria-label="Animal preview">
  <button :aria-pressed="!compact" @click="compact=false">High detail</button>
  <button :aria-pressed="compact" @click="compact=true">Compact</button>
  <button v-for="view in detailViews" :key="view" :disabled="loading||!!error" @click="animalView(view)">{{view}}</button>
  <button :disabled="loading||!!error" :aria-pressed="turning" @click="toggleTurntable">{{turning?'Pause turntable':'Turntable'}}</button>
</div>
<div v-if="canCustomize(selected)" class="row">
  <a class="fauna-link" :href="petUrl+'?species='+selected.species+'&style='+(selected.id.startsWith('animal-voxel-')?'voxel':'lowpoly')">Customize in Pet Studio</a> ·
  <a class="fauna-link" :href="petUrl" download="pet-studio.html">Offline editor ↓</a>
</div>
<div class="details"><div><b>{{(edition||level||file).triangles.toLocaleString()}}</b><small>Triangles</small></div><div><b>{{bytes(edition?.bytes||file.bytes)}}</b><small>{{selected.model?'GLB size':'Structure size'}}</small></div><div v-if="selected.size"><b>{{file.size?.join(' × ')}}</b><small>{{selected.unit==='block'?'Blocks (W × H × D)':'Meters (W × H × D)'}}</small></div><div><b>CC0</b><small>License</small></div><a v-if="edition" class="primary" :href="edition.url" :download="edition.name">Save {{edition.label}} prefab ↓</a><a v-else-if="selected.prefab" class="primary" :href="base+selected.prefab" :download="selected.prefab">Editable Stage prefab ↓</a><a v-if="selected.id==='costa-villa' && editable" class="primary" :href="base+editable.prefab" :download="editable.prefab">Editable rooms ↓</a><a v-if="selected.modular" class="primary" :href="base+selected.modular" :download="selected.modular">Modular composition ↓</a><a v-if="selected.model" class="primary" :href="base+file.model" :download="file.model">Download GLB ↓</a></div><div v-if="selected.composition && !loading && !error" class="build-controls"><label for="build-progress">Construction · {{buildCount}} / {{selected.blocks}} pieces</label><button class="build-play" @click="playBuild">{{building?'Pause':'Play build'}}</button><input id="build-progress" type="range" min="0" max="100" v-model.number="buildProgress" @input="updateBuild"><a class="primary" :href="base+selected.composition" :download="selected.composition">Voxel composition ↓</a></div><p class="hint">Drag to rotate · Scroll to zoom · Import GLB or editable structure into Stage 3D</p></section></dialog>
</template>
