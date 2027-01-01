import {must} from '../../sdk/shared/types.mjs'
import type {Breeze} from './types.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {breeze,springs,duration,emitter} from './wind.mjs'
import {drift} from './drift.mjs'
import {animate,lights,water,understory,weather} from './breeze-shading.mjs'

function el(id:'screen'):HTMLCanvasElement
function el(id:'panel'):HTMLFieldSetElement
function el(id:'mode'|'quality'):HTMLSelectElement
function el(id:'scrub'):HTMLInputElement
function el(id:string):HTMLElement
function el(id:string){return must(document.getElementById(id),id)}
type Live=Omit<Breeze,'models'> & {models?:Breeze['models']}
type Stand={rigs:Breeze['rigs'];palette:T.DataTexture;data:Float32Array;stride:number;solvers:ReturnType<typeof springs>[]}
export type ParkAPI=Awaited<ReturnType<typeof init>>
declare const window:Window & {park:ParkAPI}
const status=el('status'),canvas=el('screen')
async function init(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,16/9,.04,180)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.97
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.info.autoReset=false
  const controls=new OrbitControls(camera,canvas)
  controls.enabled=false;controls.maxDistance=29;controls.maxPolarAngle=Math.PI*.58
  const clock={value:0},power={value:1},sun=lights(scene)
  const source:Live=JSON.parse(must(el('data').textContent,'garden data'))
  el('data').remove()
  const master=new Map<string,T.Group>(),loader=new GLTFLoader()
  for(const [key,bin] of Object.entries(must(source.models,'garden models'))){
    const bytes=Uint8Array.from(atob(bin),c=>c.charCodeAt(0))
    const {scene:object}=await loader.parseAsync(bytes.buffer,'')
    master.set(key,object)
  }
  delete source.models
  let pond:T.Mesh|undefined,grass:T.Group|undefined,shrubs:ReturnType<typeof understory>|undefined
  for(const item of source.static){
    const node=must(master.get(item.file),item.file).clone()
    node.position.fromArray(item.position)
    const [x,y,z]=must(item.rotation,item.id).map(T.MathUtils.degToRad)
    node.rotation.set(x,y,z)
    node.scale.fromArray(must(item.scale,item.id))
    scene.add(node)
    if(item.id==='understory')grass=node
    node.traverse(m=>{
      if(!(m instanceof T.Mesh)||!(m.material instanceof T.MeshStandardMaterial))return
      const name=m.material.name
      m.castShadow=!/ridges/.test(item.file);m.receiveShadow=true
      if(name==='Jade pond')pond=m
      if(name==='grass 0'&&item.file==='hanami-garden')shrubs=understory(m)
      if(name==='stone 0'||name==='grass 0')weather(m.material)
      if(name==='Moss lawn')m.material.color.set(0xbfcda6)
      if(name==='Bending sedges'||name==='Azalea and meadow florets')animate(m,clock,power,{grass:true})
      if(name==='Needle sprays'||name==='Sunlit leaves'){
        m.material=m.material.clone()
        animate(m,clock,power,{flowers:true})
      }
    })
  }
  const surface=must(pond,'pond'),meadow=must(grass,'meadow'),hedge=must(shrubs,'hedge')
  const mirror=water(surface,clock)
  scene.add(mirror,hedge)
  // One indexed surface per material per cultivar. The instance ID indexes a
  // contiguous run of joint transforms in a small floating-point texture.
  const stands:Stand[]=[]
  for(const id of new Set(source.rigs.map(r=>r.file))){
    const rigs=source.rigs.filter(r=>r.file===id)
    const stride=rigs[0].parts.length
    const data=new Float32Array(16*stride*rigs.length)
    const palette=new T.DataTexture(data,4,stride*rigs.length,T.RGBAFormat,T.FloatType)
    const surfaces=new Map<T.MeshStandardMaterial,T.BufferGeometry[]>()
    must(master.get(id),id).traverse(m=>{
      if(!(m instanceof T.Mesh)||!(m.material instanceof T.MeshStandardMaterial))return
      const j=Number(must(m.parent,'tree joint').name.slice(5))
      if(!Number.isInteger(j)||j>=stride)throw Error('Unknown joint')
      const g=m.geometry
      g.setAttribute('joint',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(j),1))
      if(!surfaces.has(m.material))surfaces.set(m.material,[])
      must(surfaces.get(m.material),'surface').push(g)
    })
    for(const [mat,geos] of surfaces){
      const m=new T.InstancedMesh(mergeGeometries(geos),mat,rigs.length)
      for(const [i,{plant:[,x,y,z,yaw,k]}] of rigs.entries()){
        const transform=new T.Matrix4().makeRotationY(yaw*Math.PI/180).scale(new T.Vector3(k,k,k)).setPosition(x,y,z)
        m.setMatrixAt(i,transform)
      }
      m.castShadow=m.receiveShadow=true
      m.frustumCulled=false
      animate(m,clock,power,{palette,stride,flowers:!mat.normalMap})
      scene.add(m)
    }
    stands.push({rigs,palette,data,stride,solvers:[]})
  }
  let petal:T.Mesh|undefined
  must(master.get('petal'),'petal').traverse(m=>{if(m instanceof T.Mesh)petal=m})
  if(!petal)throw Error('Missing petal mesh')
  const capacity=800
  const flakes=new T.InstancedMesh(petal.geometry,petal.material,capacity)
  flakes.frustumCulled=false
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for(let i=0;i<capacity;i++)flakes.setColorAt(i,new T.Color([0xffeba9,0xffffff,0xff839c,0xffc4d4][i%4]))
  scene.add(flakes)
  let air:ReturnType<typeof drift>,field:ReturnType<typeof breeze>,fine=true,mode='gust',t=6,playing=false
  const temp=new T.Object3D(),sample:number[]=[]
  function wind(value:string){
    mode=value;field=breeze(value)
    for(const stand of stands)stand.solvers=stand.rigs.map(({parts,plant})=>springs(parts,plant,field))
    const emitters=new Map<Breeze['rigs'][number],ReturnType<typeof emitter>>()
    for(const {rigs,solvers} of stands)rigs.forEach((r,i)=>emitters.set(r,emitter(r.plant,solvers[i])))
    const moving=new Map(source.sources.map((p,i)=>[p,source.tips[i]]))
    function release(p:number[],time:number){
      const [index,joint,tip]=must(moving.get(p),'blossom')
      return must(emitters.get(source.rigs[index]),'emitter')(tip,joint,time)
    }
    air=drift({sources:source.sources,wind:field,release,count:capacity,duration})
  }
  function resolution(w:number,h:number){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  function quality(value:string){
    fine=value==='fine'
    mirror.visible=fine;surface.visible=!fine
    meadow.visible=hedge.visible=fine
    flakes.count=fine?capacity:300
    const n=fine?2048:1024
    if(sun.shadow.mapSize.x!==n){
      sun.shadow.mapSize.set(n,n)
      sun.shadow.map?.dispose()
      sun.shadow.map=null
    }
    resolution(fine?1280:832,fine?720:468)
  }
  const eye=new T.Vector3(),target=new T.Vector3()
  function pose(time:number){
    let a,b
    for(let i=0;i<source.shots.length;i+=2){
      a=source.shots[i];b=source.shots[i+1]
      if(time*1000<=b.at)break
    }
    if(!a||!b)throw Error('Missing shots')
    const f=T.MathUtils.clamp((1000*time-a.at)/(b.at-a.at),0,1)
    const at=(out:T.Vector3,from:number[],to:number[])=>out.fromArray(from).lerp(eye.fromArray(to),f)
    at(camera.position,a.from,b.from);at(target,a.to,b.to)
    camera.fov=a.fov;camera.updateProjectionMatrix()
    camera.lookAt(target)
  }
  function draw(seconds:number){
    t=T.MathUtils.clamp(seconds,0,duration)
    clock.value=t
    power.value=field(t,0,3,0)[0]*.33
    for(const {data,solvers,stride,palette} of stands){
      solvers.forEach((s,i)=>s.matrices(t,data,i*stride*16))
      palette.needsUpdate=true
    }
    if(mode==='off')flakes.count=0
    else flakes.count=fine?capacity:300
    for(let i=0;i<flakes.count;i++){
      const [x,y,z,a,b,c,size]=air.sample(i,t,sample)
      temp.position.set(x,y,z);temp.rotation.set(a,b,c);temp.scale.setScalar(size)
      temp.updateMatrix()
      flakes.setMatrixAt(i,temp.matrix)
    }
    flakes.instanceMatrix.needsUpdate=true
    if(!controls.enabled)pose(t)
    renderer.info.reset()
    renderer.render(scene,camera)
    el('scrub').value=String(Math.round(t*1000))
    el('time').textContent=t.toFixed(1)+' / 22 s'
    status.textContent=renderer.info.render.calls+' draws · '+flakes.count+' petals'
  }
  function toggle(on:boolean){playing=on;el('play').textContent=playing?'Pause':'Play'}
  const view=el('view')
  function free(on:boolean){
    controls.enabled=on
    controls.target.copy(target)
    view.textContent=on?'Tour camera':'Explore'
    draw(t)
  }
  controls.addEventListener('change',()=>{if(controls.enabled&&!playing)draw(t)})
  view.onclick=()=>free(!controls.enabled)
  el('play').onclick=()=>toggle(!playing)
  el('scrub').oninput=()=>{toggle(false);draw(+el('scrub').value/1000)}
  el('mode').onchange=()=>{wind(el('mode').value);draw(t)}
  el('quality').onchange=()=>{quality(el('quality').value);draw(t)}
  el('still').onclick=()=>{
    const a=document.createElement('a')
    a.href=canvas.toDataURL('image/png');a.download='Hanami-'+Math.round(t*1000)+'.png';a.click()
  }
  wind(mode)
  if(innerWidth<800)el('quality').value='light'
  quality(el('quality').value);draw(t)
  el('panel').disabled=false
  const api={draw,wind,quality,resolution,toggle,renderer,scene,camera,
    stats:()=>({windBytes:stands.reduce((v,s)=>v+s.solvers.reduce((n,sim)=>n+sim.data.byteLength,0),0),
      poseBytes:stands.reduce((v,s)=>v+s.data.byteLength,0),petalBytes:air.bytes,geometry:renderer.info.memory.geometries,
      textures:renderer.info.memory.textures,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})}
  window.park=api
  let previous=performance.now()
  renderer.setAnimationLoop(now=>{
    const delta=(now-previous)/1000
    previous=now
    if(playing)draw((t+delta)%duration)
  })
  return api
}
init().catch(error=>{status.textContent=error.message;console.error(error)})
