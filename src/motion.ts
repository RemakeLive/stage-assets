import {AnimationMixer,PerspectiveCamera,Scene,WebGLRenderer} from 'three'
import type {AnimationAction,AnimationClip,Group,Vector3} from 'three'
import type {Motion} from '../sdk/motion/types.mjs'
import {required,type Asset,type Catalog} from './catalog.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createMotion} from '../sdk/motion/index.mjs'
import {loopTime} from '../sdk/motion/pose.mjs'
import {clipEnvelope} from './motion-framing.js'
import {studio,fit,release} from './studio.js'

type Animal = Asset & {species: string; label: string}
interface Playback {
  entry: Animal
  model: Group
  animations: AnimationClip[]
  clips: Motion['clips']
  rig: Motion['rig']
  mixer: AnimationMixer
  ground: number
  framing?: { envelope: ReturnType<typeof clipEnvelope>; center: Vector3; span: number }
}
function get<T extends HTMLElement>(id: string, type: new()=>T): T {
  const node=document.getElementById(id)
  if(!(node instanceof type))throw Error('Missing control '+id)
  return node
}
const species=get('species',HTMLSelectElement),style=get('style',HTMLSelectElement),clip=get('clip',HTMLSelectElement),notice=get('notice',HTMLElement)
const play=get('play',HTMLButtonElement),seek=get('seek',HTMLInputElement),reverse=get('reverse',HTMLButtonElement),loop=get('loop',HTMLButtonElement),speed=get('speed',HTMLSelectElement)
const canvas=required(document.querySelector('canvas'),'animation surface'),pivots=get('pivots',HTMLDetailsElement)
const transport=get('transport',HTMLFieldSetElement),frameButton=get('frame',HTMLButtonElement),time=get('time',HTMLElement)
const details=get('details',HTMLElement),summary=get('summary',HTMLElement)
const glbLink=get('download',HTMLAnchorElement),manifestLink=get('manifest',HTMLAnchorElement)
const query=new URLSearchParams(location.search)
const pressed=(button: HTMLButtonElement)=>button.getAttribute('aria-pressed')==='true'
const option=(name: string,id: string)=>new Option(name,id)
let catalog: Animal[],renderer: WebGLRenderer,controls: OrbitControls,lighting: ReturnType<typeof studio>
let request: AbortController | undefined,current: Playback | undefined,action: AnimationAction | undefined
let frame: number | null=null,last: number,playback={previous: query.get('clip'),autoplay:false}
const scene=new Scene(),camera=new PerspectiveCamera(35)
const render=()=>renderer.render(scene,camera)

function measureClip(){
  if(!current||!action)return
  const {model,mixer,entry}=current
  release(current.framing?.envelope)
  const envelope=clipEnvelope(model,mixer,action)
  current.framing={envelope,...lighting.light(envelope)}
  const {floor}=lighting
  floor.visible=entry.category!=='Fish'&&!['swim','paddle','hover','fly','glide'].includes(clip.value)
  floor.position.y=current.ground
}

function frameModel(){
  if(!current?.framing)return
  const {entry,framing:{envelope,center,span}}=current
  fit(camera,envelope,center,span,entry.direction,1.22)
  controls.target.copy(center)
  controls.minDistance=span*.3
  controls.maxDistance=span*8
  controls.update()
  render()
}

function pause(){
  if(frame!=null)cancelAnimationFrame(frame)
  frame=null
  play.title=play.ariaLabel='Play'
}

// Drive the imported action at an absolute clip time. A zero-delta mixer
// update also samples the last key exactly and leaves reverse seeks valid.
function pose(t: number,resetView=false){
  if(!current||!action)return
  action.time=Math.max(0,Math.min(t,action.getClip().duration))
  current.mixer.update(0)
  seek.value=String(action.time)
  time.textContent=action.time.toFixed(2)+' / '+Number(seek.max).toFixed(2)+' s'
  renderer.shadowMap.needsUpdate=true
  if(resetView)frameModel()
  else render()
}

function tick(now: number){
  if(!action)return
  const duration=action.getClip().duration
  const rate=Number(speed.value)*(pressed(reverse)?-1:1)
  let t=action.time+Math.max(0,now-last)/1000*rate
  last=now
  if(pressed(loop))t=loopTime(t,duration)
  else if(rate>0?t>=duration:t<=0){
    pose(t)
    pause()
    return
  }
  pose(t)
  frame=requestAnimationFrame(tick)
}

function resume(){
  if(!action)return
  const duration=action.getClip().duration
  if(pressed(reverse)&&action.time===0)pose(duration)
  else if(!pressed(reverse)&&action.time===duration)pose(0)
  play.title=play.ariaLabel='Pause'
  last=performance.now()
  frame=requestAnimationFrame(tick)
}

function selectClip(start?: number){
  if(!current)return
  const playing=frame!=null
  pause()
  const {mixer,animations,clips,rig}=current
  mixer.stopAllAction()
  const selected=clips.find(c=>c.id===clip.value)
  action=mixer.clipAction(required(animations.find(a=>a.name===clip.value),clip.value)).play()
  seek.max=String(action.getClip().duration)
  loop.setAttribute('aria-pressed',String(selected?.loop??true))
  pivots.hidden=!selected
  if(selected){
    const nodes=new Set(selected.tracks.map(track=>track.node))
    required(pivots.querySelector('summary'),'pivot summary').textContent=nodes.size+(nodes.size===1?' animated pivot':' animated pivots')
    required(pivots.querySelector('p'),'pivot names').textContent=rig.pivots.filter(p=>nodes.has(p.node)).map(p=>p.name).join(' · ')
  }
  measureClip()
  // Restore the requested frame before the first draw.
  pose(start??(pressed(reverse)?Number(seek.max):0),true)
  if(playing)resume()
}

function download(link: HTMLAnchorElement,name: string,bytes: BlobPart,type: string){
  link.href=URL.createObjectURL(new Blob([bytes],{type}))
  link.download=name
  link.removeAttribute('aria-disabled')
}

function clearModel(){
  pause()
  if(current){
    current.mixer.stopAllAction()
    scene.remove(current.model)
    release(current.model)
    release(current.framing?.envelope)
    current=action=undefined
    render()
  }
  for(const link of [glbLink,manifestLink]){
    if(link.href)URL.revokeObjectURL(link.href)
    link.removeAttribute('href')
    link.setAttribute('aria-disabled','true')
  }
  clip.disabled=transport.disabled=frameButton.disabled=true
  clip.replaceChildren()
  details.hidden=pivots.hidden=true
  seek.value='0'
  time.textContent='0.00 / 0.00 s'
}

async function load(initial=false){
  const entry=catalog.find(row=>row.id===style.value)
  if(!entry)return
  const start=initial&&query.has('time')?Number(query.get('time')):NaN
  // A second selection can arrive while the previous request has already
  // cleared the controls. Keep the last live clip and transport state.
  if(initial)playback={previous:query.get('clip'),autoplay:!Number.isFinite(start)&&!matchMedia('(prefers-reduced-motion: reduce)').matches}
  else if(current)playback={previous:clip.value,autoplay:frame!=null}
  const {previous,autoplay}=playback
  request?.abort()
  request=new AbortController()
  const {signal}=request
  clearModel()
  notice.textContent='Loading '+entry.name+'…'
  try{
    const response=await fetch('../assets/'+entry.model,{signal})
    if(!response.ok)throw Error('Model unavailable (HTTP '+response.status+')')
    const motion: Motion=createMotion(new Uint8Array(await response.arrayBuffer()),entry.species)
    if(!motion.rig.ready)throw Error('Missing animation pivots for '+entry.name+' · '+motion.rig.missing.join(', '))
    const bytes=motion.exportGLB()
    // The viewer and the GLB download always use the same bytes.
    const {scene:model,animations}=await new GLTFLoader().parseAsync(bytes.buffer,'')
    if(signal.aborted){release(model);return}
    const {clips,rig}=motion
    lighting.light(model)
    current={entry,model,animations,clips,rig,mixer:new AnimationMixer(model),ground:lighting.floor.position.y}
    scene.add(model)
    clip.replaceChildren(...clips.map(c=>option(c.id[0].toUpperCase()+c.id.slice(1),c.id)))
    // Fish retain their authored Swim morph clip as well as the new motions.
    for(const {name} of animations){
      if(!clips.some(c=>c.id===name))clip.add(option(name+' (source)',name))
    }
    const preferred=[previous,'walk','fly','swim','run','hop'].find(id=>animations.some(a=>a.name===id))
    if(preferred)clip.value=preferred
    selectClip(Number.isFinite(start)?start:undefined)
    if(autoplay)resume()
    download(glbLink,entry.id+'.motion.glb',bytes,'model/gltf-binary')
    download(manifestLink,entry.id+'.motion.json',JSON.stringify(motion.data)+'\n','application/json')
    summary.textContent=animations.length+' clips · '+(bytes.length/1e6).toFixed(2)+' MB'
    details.hidden=false
    clip.disabled=transport.disabled=frameButton.disabled=false
    notice.textContent=''
  }catch(error){
    if(signal.aborted)return
    clearModel()
    notice.textContent=error instanceof Error?error.message:String(error)
  }
}

function models(initial=false){
  const old=catalog.find(row=>row.id===style.value)
  const choices=catalog.filter(row=>row.species===species.value)
  style.replaceChildren(...choices.map(row=>option(row.label,row.id)))
  const preferred=initial?query.get('asset'):choices.find(row=>row.style===old?.style&&row.recipe?.lod===old?.recipe?.lod)?.id
  if(preferred&&choices.some(row=>row.id===preferred))style.value=preferred
  load(initial)
}

async function init(){
  renderer=new WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  lighting=studio(renderer,scene)
  renderer.setClearAlpha(0)
  controls=new OrbitControls(camera,canvas)
  controls.enablePan=false
  controls.maxPolarAngle=Math.PI*.5
  controls.addEventListener('change',render)
  new ResizeObserver(()=>{
    camera.aspect=canvas.clientWidth/canvas.clientHeight
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    frameModel()
  }).observe(canvas)
  const response=await fetch('../assets/catalog.json')
  if(!response.ok)throw Error('Animal catalog unavailable')
  const {assets}: Catalog=await response.json()
  catalog=assets.flatMap<Animal>(row=>{
    if(!row.species||!row.model)return []
    const label=row.style.split(' / ').at(-1)??row.style
    const species=row.species
    if(!row.compact)return [{...row,species,label}]
    return [
      {...row,species,label:label+' · '+row.name},
      {...row,...row.compact,species,id:row.id+'-compact',label:'Compact · '+row.name},
    ]
  })
  const first=catalog.find(row=>row.id===(query.get('asset')??'animal-fox'))??catalog[0]
  const names=[...new Set(catalog.map(row=>row.species))].sort()
  species.replaceChildren(...names.map(id=>option(required(catalog.find(row=>row.species===id),id).name,id)))
  species.value=first.species
  species.disabled=style.disabled=false
  models(true)
}

species.onchange=()=>models()
style.onchange=()=>load()
clip.onchange=()=>selectClip()
play.onclick=()=>frame==null?resume():pause()
seek.oninput=()=>{pause();pose(Number(seek.value))}
for(const button of [loop,reverse])button.onclick=()=>button.setAttribute('aria-pressed',String(!pressed(button)))
frameButton.onclick=frameModel
init().catch((error: unknown)=>{notice.textContent=error instanceof Error?error.message:String(error)})
