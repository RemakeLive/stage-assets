import {must} from '../../sdk/shared/types.mjs'
import type {Recipe} from './types.mjs'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {grow,presets} from './tree-core.mjs'

type Field = 'slide'|'seed'|'height'|'branching'|'fullness'|'file'|'lite'|'color'
type Menu = 'species'|'style'|'palette'|'season'|'preset'
function el(id:Field):HTMLInputElement
function el(id:Menu):HTMLSelectElement
function el(id:'open'|'save'|'recipe'|'wind'|'reset'):HTMLButtonElement
function el(id:'title'|'stats'):HTMLElement
function el(id:string){return must(document.getElementById(id),id)}
const form=must(document.querySelector('form'),'form'),canvas=must(document.querySelector('canvas'),'canvas')
form.onsubmit=e=>e.preventDefault()
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.025,210)
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const controls=new OrbitControls(camera,canvas)
controls.autoRotateSpeed=.72
controls.maxPolarAngle=Math.PI*.505
const floor=new T.Mesh(new T.PlaneGeometry(130,130),new T.ShadowMaterial({opacity:.19,color:0x1d3629}))
floor.rotation.x=-Math.PI/2
floor.receiveShadow=true
const sun=new T.DirectionalLight(0xffedd6,2.26)
sun.position.set(-16,29,14)
sun.castShadow=true
sun.shadow.mapSize.set(1024,1024)
sun.shadow.normalBias=.014
sun.shadow.bias=-.0004
const rim=new T.DirectionalLight(0xffdccb,1.4)
rim.position.set(7,2,-6)
scene.add(floor,sun,rim,new T.HemisphereLight(0xf3faff,0xfff0dd,1.51))
const time={value:0},height={value:1},amplitude={value:1}
let wind=!matchMedia('(prefers-reduced-motion: reduce)').matches
let model:T.Group|undefined,last:Awaited<ReturnType<typeof grow>>|undefined,version=0,dirty=true
// Use the same wind field for colour and depth. Adjacent faces sample
// identical world coordinates so the moving voxel seams stay closed.
function bend(shader:Parameters<T.Material['onBeforeCompile']>[0]){
  Object.assign(shader.uniforms,{clock:time,treeHeight:height,strength:amplitude})
  shader.vertexShader='uniform float clock,treeHeight,strength;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
    vec3 p=(modelMatrix*vec4(position,1.)).xyz;
    float h=clamp(p.y/treeHeight,0.,1.);
    float gust=sin(clock*1.42+p.z*.47)+.37*sin(clock*2.1+p.x*.77);
    transformed.x+=gust*treeHeight*.018*h*h*strength;
    transformed.z+=sin(clock*2.7+p.x)*treeHeight*.006*h*h*strength;`)
}
function frame(){
  if(!last)return
  const [x,y,z]=last.entry.size
  const radius=Math.max(x,y,z)*.68
  const fov=T.MathUtils.degToRad(camera.fov)
  const range=radius/Math.tan(fov/2)/Math.min(1,camera.aspect)
  controls.target.set(0,y*.49,0)
  camera.position.copy(controls.target).addScaledVector(new T.Vector3(.39,.13,1).normalize(),range)
  controls.maxDistance=range*2.4
  controls.minDistance=.07
  camera.far=Math.max(210,range*3)
  camera.updateProjectionMatrix()
  Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius*1.65,bottom:-radius,far:85})
  sun.shadow.camera.updateProjectionMatrix()
  dirty=true
}
controls.addEventListener('change',()=>dirty=true)
new ResizeObserver(()=>{
  const {clientWidth:w,clientHeight:h}=canvas
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  camera.updateProjectionMatrix()
  frame()
}).observe(canvas)
el('reset').onclick=frame
function setWind(){
  el('wind').textContent=wind?'Wind on':'Wind off'
  el('wind').setAttribute('aria-pressed',String(wind))
  dirty=true
}
el('wind').onclick=()=>{wind=!wind;setWind()}
setWind()
let start=0
renderer.setAnimationLoop(now=>{
  const elapsed=Math.min(.1,(now-start)*.001)
  if(elapsed<.032)return
  start=now
  controls.autoRotate=el('slide').checked
  controls.update(elapsed)
  if(!model||!last||!dirty&&!wind)return
  if(wind)time.value+=elapsed
  amplitude.value=wind?(last.entry.recipe?.voxel?.25:1):0
  renderer.render(scene,camera)
  dirty=false
})
const ranges=['height','branching','fullness'] as const
function labels(){
  for(const key of ranges)must(el(key).previousElementSibling,key).textContent=el(key).value+(key==='height'?' m':'×')
}
function fields(r:Recipe){
  for(const key of [...ranges,'seed'] as const)el(key).value=String(r[key])
  for(const key of ['species','season'] as const)el(key).value=r[key]
  el('style').selectedIndex=+r.voxel
  el('palette').selectedIndex=+!!r.color
  el('color').value=r.color??'#ffd4df'
  el('lite').checked=!!r.lite
  labels()
}
function release(object:T.Group|undefined){
  if(!object)return
  scene.remove(object)
  object.traverse(m=>{
    if(!(m instanceof T.Mesh)||!(m.material instanceof T.MeshStandardMaterial))return
    m.material.map?.dispose()
    m.material.dispose()
    m.customDepthMaterial?.dispose()
    m.geometry.dispose()
  })
}
const status=(msg:string)=>el('stats').textContent=msg
const disable=(v:boolean)=>el('save').disabled=el('recipe').disabled=v
async function show(input?:Partial<Recipe>){
  const token=++version
  disable(true)
  status('Growing…')
  try{
    await new Promise<number>(resolve=>requestAnimationFrame(resolve))
    if(!form.checkValidity()&&!input)throw Error('Check seed')
    const record=await grow(input??{
      species:el('species').value,voxel:!!el('style').selectedIndex,seed:+el('seed').value,
      season:el('season').value,lite:el('lite').checked,
      ...Object.fromEntries(ranges.map(k=>[k,+el(k).value])),
      ...(el('palette').selectedIndex?{color:el('color').value}:{})
    })
    const {glb,entry:{triangles}}=record
    const r=must(record.entry.recipe,'tree recipe')
    const {scene:root}=await new GLTFLoader().parseAsync(glb.slice().buffer,'')
    if(token!==version){release(root);return}
    if(input)fields(r)
    last=record
    height.value=r.height
    root.traverse(m=>{
      if(!(m instanceof T.Mesh)||!(m.material instanceof T.MeshStandardMaterial))return
      m.castShadow=m.receiveShadow=true
      m.material.onBeforeCompile=bend
      const {map,alphaTest,side}=m.material
      m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest,side})
      m.customDepthMaterial.onBeforeCompile=bend
    })
    release(model)
    scene.add(model=root)
    frame()
    el('title').textContent=el('species').selectedOptions[0].text+' · '+r.height+' m'
    status(triangles.toLocaleString('en-US')+' tris · '+(glb.length/1048576).toFixed(2)+' MiB')
    disable(false)
  }catch(error){if(token===version)status(error instanceof Error?error.message:String(error))}
}
const choice=el('preset')
for(const [id,name] of presets)choice.add(new Option(name,id))
choice.add(new Option('Custom','custom',false,false))
choice.options[choice.options.length-1].disabled=true
function preset(){
  const [id,,seed,height,opts]=presets[choice.selectedIndex]
  show({species:id.split('-')[0],height,seed,voxel:!!el('style').selectedIndex,...opts})
}
form.oninput=e=>{
  if(e.target===el('color'))el('palette').selectedIndex=1
  if(e.target===el('slide')||e.target===el('file')||e.target===choice)return
  ++version
  disable(true)
  labels()
  status('Release to update')
}
form.onchange=e=>{
  if(e.target===el('file')||e.target===el('slide'))return
  if(e.target===choice)return preset()
  if(e.target!==el('style'))choice.value='custom'
  show()
}
function download(json:boolean){
  if(!last)return
  const {glb}=last
  const r=must(last.entry.recipe,'tree recipe')
  const a=document.createElement('a')
  a.download='hanami-'+(r.voxel?'voxel-':'')+r.species+'-'+r.seed+(json?'.json':'.glb')
  a.href=URL.createObjectURL(new Blob([json?JSON.stringify(r,null,2):glb.slice()],{type:json?'application/json':'model/gltf-binary'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
el('save').onclick=()=>download(false)
el('recipe').onclick=()=>download(true)
el('open').onclick=()=>el('file').click()
el('file').onchange=async()=>{
  const file=el('file').files?.[0]
  if(!file)return
  el('file').value=''
  try{
    if(file.size>8192)throw Error()
    const r:Partial<Recipe>=JSON.parse(await file.text())
    if(!r?.species)throw Error()
    choice.value='custom'
    await show(r)
  }catch{status('Invalid recipe file')}
}
preset()
