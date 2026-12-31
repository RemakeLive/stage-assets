<script setup>
import {computed,onMounted,onBeforeUnmount,ref,watch,nextTick} from 'vue'
const base=import.meta.env.BASE_URL+'assets/'
const items=ref([]),query=ref(''),category=ref('All'),style=ref('All'),selected=ref(null),canvas=ref(null),error=ref(''),loading=ref(false)
const styles=computed(()=>['All',...new Set(items.value.map(x=>x.style))])
const categories=computed(()=>['All',...new Set(items.value.map(x=>x.category))])
const filtered=computed(()=>items.value.filter(x=>(category.value==='All'||x.category===category.value)&&(style.value==='All'||x.style===style.value)&&[x.name,x.id,x.category].join(' ').toLowerCase().includes(query.value.toLowerCase())))
const buildProgress=ref(100),buildCount=ref(0),building=ref(false)
let buildStart=0
function playBuild(){if(building.value){building.value=false;return}if(buildProgress.value>=100){buildProgress.value=0;updateBuild()}buildStart=performance.now()-buildProgress.value*40;building.value=true}
let dispose=()=>{},revision=0,setBuildProgress=()=>{}
function updateBuild(){setBuildProgress(Number(buildProgress.value));if(building.value)buildStart=performance.now()-buildProgress.value*40}
const setCanvas=el=>{canvas.value=el}
async function preview(asset){
  dispose();dispose=()=>{};building.value=false;setBuildProgress=()=>{};buildProgress.value=100;buildCount.value=0;const current=++revision
  if(!asset)return
  loading.value=true;error.value=''
  await nextTick()
  if(current!==revision)return
  if(!canvas.value){loading.value=false;error.value="Preview surface was not mounted.";return}
  let renderer,controls,observer,frame=0,model,reveal
  let scene
  const abort=new AbortController()
  function release(object){
    const resources=new Set()
    object?.traverse(o=>{
      if(!o.isMesh)return
      resources.add(o.geometry)
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        resources.add(m)
        for(const v of Object.values(m))if(v?.isTexture)resources.add(v)
      }
    })
    for(const resource of resources)resource.dispose()
  }
  dispose=()=>{abort.abort();cancelAnimationFrame(frame);observer?.disconnect();controls?.dispose();reveal?.dispose();release(model);renderer?.dispose()}
  try{
    const [T,{GLTFLoader},{OrbitControls}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js'),import('three/addons/controls/OrbitControls.js')]);if(current!==revision)return
    scene=new T.Scene();renderer=new T.WebGLRenderer({canvas:canvas.value,antialias:true})
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor('#e8e6df');renderer.toneMapping=T.ACESFilmicToneMapping
    const camera=new T.PerspectiveCamera(36,1,.01,100)
    const hemi=new T.HemisphereLight('#fcf5e9','#83978f',2.4),sun=new T.DirectionalLight('#fff0ce',3.0);sun.position.set(4,7,5);scene.add(hemi,sun)
    // Exercise the same single-file path that users download.
    let document,gltf
    if(asset.composition){
      const r=await fetch(base+asset.composition,{signal:abort.signal})
      if(!r.ok)throw Error('Missing composition')
      document=await r.json()
      if(current!==revision)return
      const manager=new T.LoadingManager().setURLModifier(url=>{
        if(!/^(blob:|data:)/i.test(url))throw Error('External asset')
        return url
      })
      if(typeof document.glb!=='string'||document.glb.length>12*1024*1024)throw Error('Invalid GLB')
      const data=Uint8Array.from(atob(document.glb),c=>c.charCodeAt(0))
      if(data.byteLength!==asset.bytes)throw Error('Unexpected GLB size')
      gltf=await new GLTFLoader(manager).parseAsync(data.buffer,'')
    }else gltf=await new GLTFLoader().loadAsync(base+asset.model)
    if(current!==revision){release(gltf.scene);return}
    model=gltf.scene;scene.add(model)
    if(asset.composition){
      const {createVoxelReveal}=await import('../sdk/three-voxel-reveal.mjs');if(current!==revision)return
      reveal=createVoxelReveal(document,model);scene.add(reveal.object);model.visible=false
      setBuildProgress=p=>{buildCount.value=reveal.seek(p*40)};setBuildProgress(100)
    }
    const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),span=bounds.getSize(new T.Vector3()).length()
    camera.position.copy(center).add(new T.Vector3(1,.67,1.35).normalize().multiplyScalar(span*1.65));camera.lookAt(center)
    controls=new OrbitControls(camera,canvas.value);controls.target.copy(center);controls.enableDamping=true;controls.update()
    const resize=()=>{const box=canvas.value?.getBoundingClientRect();if(!box?.width||!box.height)return;renderer.setSize(box.width,box.height,false);camera.aspect=box.width/box.height;camera.updateProjectionMatrix()}
    observer=new ResizeObserver(resize);observer.observe(canvas.value);resize()
    const loop=()=>{if(building.value){buildProgress.value=Math.min(100,(performance.now()-buildStart)/40);setBuildProgress(buildProgress.value);if(buildProgress.value>=100)building.value=false}controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(loop)};loop()
  }catch(e){if(current===revision){dispose();dispose=()=>{};error.value='Interactive preview is unavailable. The GLB and screenshot are still available.'}}
  finally{if(current===revision)loading.value=false}
}
watch(selected,preview,{flush:'post'})
function escape(e){if(e.key==='Escape')selected.value=null}
onMounted(async()=>{window.addEventListener('keydown',escape);try{const r=await fetch(base+'catalog.json');if(!r.ok)throw Error();items.value=(await r.json()).assets}catch{error.value='Could not load the catalog.'}})
onBeforeUnmount(()=>{window.removeEventListener('keydown',escape);revision++;dispose()})
function bytes(n){return (n/1024).toFixed(1)+' KiB'}
</script>
<template>
<header><a class="brand flex items-center" href="./"><span class="logo">S</span><b>Stage Assets</b></a><nav><a href="https://github.com/RemakeLive/stage-engine">Stage Engine ↗</a><a href="https://github.com/RemakeLive/stage-assets">GitHub ↗</a></nav></header>
<main><section class="intro"><div><p class="eyebrow">ASSET LIBRARY / 01</p><h1>Build your world.</h1><p>Original, portable 3D assets. No account, no runtime dependency.</p></div><div class="edition"><span>TWO COLLECTIONS</span><b>Low poly / Voxel</b><span>{{items.length}} CC0 assets · GLB</span></div></section>
<div class="toolbar"><label class="search"><span>⌕</span><input v-model="query" placeholder="Search assets" aria-label="Search assets"></label><label class="style-select"><select v-model="style" aria-label="Art style"><option v-for="s in styles" :key="s" :value="s">{{s==='All'?'All styles':s}}</option></select></label><div class="filters"><button v-for="c in categories" :key="c" :class="{active:category===c}" @click="category=c">{{c}}</button></div><small>{{filtered.length}} results</small></div>
<div class="grid"><article v-for="a in filtered" :key="a.id"><button class="thumb" @click="selected=a" :aria-label="'Preview '+a.name"><img :src="base+a.preview" :alt="a.name" loading="lazy"><span class="badge">3D ↗</span></button><div class="card flex items-center justify-between"><div><h2>{{a.name}}</h2><p>{{a.category}} · {{a.triangles.toLocaleString()}} tris</p></div><a class="download" :href="base+a.model" :download="a.model" :aria-label="'Download '+a.name">↓</a></div></article></div>
<p v-if="filtered.length===0" class="empty">{{error||'No matching assets.'}}</p></main>
<footer><span>Models <b>CC0 1.0</b> · Code MIT</span><a :href="base+'catalog.json'">Catalog JSON ↗</a></footer>
<div v-if="selected" class="backdrop" @click.self="selected=null"><section class="dialog" role="dialog" aria-modal="true" :aria-label="selected.name"><div class="dialog-head flex justify-between"><div><p class="eyebrow">{{selected.category}} / {{selected.style}}</p><h2>{{selected.name}}</h2></div><button aria-label="Close preview" @click="selected=null">×</button></div><div class="viewport"><canvas :ref="setCanvas"></canvas><p v-if="loading">Loading model…</p><p v-if="error">{{error}}</p></div><div class="details"><div><b>{{selected.triangles.toLocaleString()}}</b><small>Triangles</small></div><div><b>{{bytes(selected.bytes)}}</b><small>GLB size</small></div><div><b>{{selected.size.join(' × ')}}</b><small>{{selected.unit==='block'?'Blocks (W × H × D)':'Scene units'}}</small></div><div><b>CC0</b><small>License</small></div><a v-if="selected.prefab" class="primary" :href="base+selected.prefab" :download="selected.prefab">Editable Stage prefab ↓</a><a class="primary" :href="base+selected.model" :download="selected.model">Download GLB ↓</a></div><div v-if="selected.composition && !loading && !error" class="build-controls"><label for="build-progress">Construction · {{buildCount}} / {{selected.blocks}} pieces</label><button class="build-play" @click="playBuild">{{building?'Pause':'Play build'}}</button><input id="build-progress" type="range" min="0" max="100" v-model.number="buildProgress" @input="updateBuild"><a class="primary" :href="base+selected.composition" :download="selected.composition">Voxel composition ↓</a></div><p class="hint">Drag to rotate · Scroll to zoom · Import GLB or editable structure into Stage 3D</p></section></div>
</template>
