import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {breeze,springs,duration,emitter} from './wind.mjs'
import {drift} from './drift.mjs'
import {animate,lights,water,understory,weather} from './breeze-shading.mjs'

const el=id=>document.getElementById(id)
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
  const source=JSON.parse(el('data').textContent)
  el('data').remove()
  const master=new Map(),loader=new GLTFLoader()
  for(const [key,bin] of Object.entries(source.models)){
    const bytes=Uint8Array.from(atob(bin),c=>c.charCodeAt(0))
    const {scene:object}=await loader.parseAsync(bytes.buffer,'')
    master.set(key,object)
  }
  delete source.models
  let mirror,surface,meadow,hedge
  for(const item of source.static){
    const node=master.get(item.file).clone()
    node.position.fromArray(item.position)
    node.rotation.set(...item.rotation.map(T.MathUtils.degToRad))
    node.scale.fromArray(item.scale)
    scene.add(node)
    if(item.id==='understory')meadow=node
    node.traverse(m=>{
      if(!m.isMesh)return
      const name=m.material.name
      m.castShadow=!/ridges/.test(item.file);m.receiveShadow=true
      if(name==='Jade pond')surface=m
      if(name==='grass 0'&&item.file==='hanami-garden')hedge=understory(m)
      if(name==='stone 0'||name==='grass 0')weather(m.material)
      if(name==='Moss lawn')m.material.color.set(0xbfcda6)
      if(name==='Bending sedges'||name==='Azalea and meadow florets')animate(m,clock,power,{grass:true})
      if(name==='Needle sprays'||name==='Sunlit leaves'){
        m.material=m.material.clone()
        animate(m,clock,power,{flowers:true})
      }
    })
  }
  mirror=water(surface,clock)
  scene.add(mirror,hedge)
  // One indexed surface per material per cultivar. The instance ID indexes a
  // contiguous run of joint transforms in a small floating-point texture.
  const stands=[]
  for(const id of new Set(source.rigs.map(r=>r.file))){
    const rigs=source.rigs.filter(r=>r.file===id)
    const stride=rigs[0].parts.length
    const data=new Float32Array(16*stride*rigs.length)
    const palette=new T.DataTexture(data,4,stride*rigs.length,T.RGBAFormat,T.FloatType)
    const surfaces=new Map()
    master.get(id).traverse(m=>{
      if(!m.isMesh)return
      const j=Number(m.parent.name.slice(5))
      if(!Number.isInteger(j)||j>=stride)throw Error('Unknown joint')
      const g=m.geometry
      g.setAttribute('joint',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(j),1))
      if(!surfaces.has(m.material))surfaces.set(m.material,[])
      surfaces.get(m.material).push(g)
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
    stands.push({rigs,palette,data,stride})
  }
  master.get('petal').traverse(m=>{if(m.isMesh)master.set('petalMesh',m)})
  const petal=master.get('petalMesh'),capacity=800
  const flakes=new T.InstancedMesh(petal.geometry,petal.material,capacity)
  flakes.frustumCulled=false
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for(let i=0;i<capacity;i++)flakes.setColorAt(i,new T.Color([0xffeba9,0xffffff,0xff839c,0xffc4d4][i%4]))
  scene.add(flakes)
  let air,field,fine=true,mode='gust',t=6,playing=false
  const temp=new T.Object3D(),sample=[]
  function wind(value){
    mode=value;field=breeze(value)
    for(const stand of stands)stand.solvers=stand.rigs.map(({parts,plant})=>springs(parts,plant,field))
    const emitters=new Map()
    for(const {rigs,solvers} of stands)rigs.forEach((r,i)=>emitters.set(r,emitter(r.plant,solvers[i])))
    const moving=new Map(source.sources.map((p,i)=>[p,source.tips[i]]))
    function release(p,time){
      const [index,joint,tip]=moving.get(p)
      return emitters.get(source.rigs[index])(tip,joint,time)
    }
    air=drift({sources:source.sources,wind:field,release,count:capacity,duration})
  }
  function resolution(w,h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  function quality(value){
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
  function pose(time){
    let a,b
    for(let i=0;i<source.shots.length;i+=2){
      a=source.shots[i];b=source.shots[i+1]
      if(time*1000<=b.at)break
    }
    const f=T.MathUtils.clamp((1000*time-a.at)/(b.at-a.at),0,1)
    const at=(out,from,to)=>out.fromArray(from).lerp(eye.fromArray(to),f)
    at(camera.position,a.from,b.from);at(target,a.to,b.to)
    camera.fov=a.fov;camera.updateProjectionMatrix()
    camera.lookAt(target)
  }
  function draw(seconds){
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
    el('scrub').value=Math.round(t*1000)
    el('time').textContent=t.toFixed(1)+' / 22 s'
    status.textContent=renderer.info.render.calls+' draws · '+flakes.count+' petals'
  }
  function toggle(on){playing=on;el('play').textContent=playing?'Pause':'Play'}
  const view=el('view')
  function free(on){
    controls.enabled=on
    controls.target.copy(target)
    view.textContent=on?'Tour camera':'Explore'
    draw(t)
  }
  controls.addEventListener('change',()=>{if(controls.enabled&&!playing)draw(t)})
  view.onclick=()=>free(!controls.enabled)
  el('play').onclick=()=>toggle(!playing)
  el('scrub').oninput=e=>{toggle(false);draw(+e.target.value/1000)}
  el('mode').onchange=e=>{wind(e.target.value);draw(t)}
  el('quality').onchange=e=>{quality(e.target.value);draw(t)}
  el('still').onclick=()=>{
    const a=document.createElement('a')
    a.href=canvas.toDataURL('image/png');a.download='Hanami-'+Math.round(t*1000)+'.png';a.click()
  }
  wind(mode)
  if(innerWidth<800)el('quality').value='light'
  quality(el('quality').value);draw(t)
  el('panel').disabled=false
  window.park={draw,wind,quality,resolution,toggle,renderer,scene,camera,
    stats:()=>({windBytes:stands.reduce((v,s)=>v+s.solvers.reduce((n,sim)=>n+sim.data.byteLength,0),0),
      poseBytes:stands.reduce((v,s)=>v+s.data.byteLength,0),petalBytes:air.bytes,geometry:renderer.info.memory.geometries,
      textures:renderer.info.memory.textures,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})}
  let previous=performance.now()
  renderer.setAnimationLoop(now=>{
    const delta=(now-previous)/1000
    previous=now
    if(playing)draw((t+delta)%duration)
  })
}
init().catch(error=>{status.textContent=error.message;console.error(error)})
