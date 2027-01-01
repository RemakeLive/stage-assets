import {must} from '../../sdk/shared/types.mjs'
import {skies,type TreeControls,type Layer} from './year-life.mjs'
import type {AnnualData} from './year-data.mjs'
import {gardenLight} from './pond-light.mjs'
import {lacquer,lanterns} from './pond-joinery.mjs'
import {createStillWater} from '../../sdk/shared/still-water.mjs'
import {pondBed} from './pond-bed.mjs'
import {shoal} from './pond.mjs'
import {school} from './school.mjs'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {loadGarden,grove} from './year-grove.mjs'
import {settings,readPlan,wrap,layers,season} from './year-life.mjs'
import {lights,understory,weather} from './breeze-shading.mjs'
import {matched,cameraAt,duration} from './year-camera.mjs'
import {exportTree} from './year-export.mjs'

function el(id:'screen'):HTMLCanvasElement
function el(id:'tree'|'style'|'speed'|'quality'|'view'|'sky'):HTMLSelectElement
function el(id:Layer|'scrub'|'clarity'|'offset'|'wind'|'frost'|'file'|'latitude'|'warmth'|'shift'):HTMLInputElement
function el(id:string):HTMLElement
function el(id:string){return must(document.getElementById(id),id)}
export type YearAPI=Awaited<ReturnType<typeof init>>
declare global {interface Window {year:YearAPI}}
const canvas=el('screen'),tree=el('tree'),view=el('view')
const data:AnnualData=JSON.parse(must(el('data').textContent,'garden data'))
el('data').remove()
const hint=(message:string)=>el('hint').textContent=message
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const d0=[0,31,59,90,120,151,181,212,243,273,304,334]
function save(name:string,blob:Blob){
  const a=document.createElement('a')
  a.download=name
  a.href=URL.createObjectURL(blob)
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function json(name:string,obj:unknown){save(name+'.json',new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}))}
async function init(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.045,185)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.99
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.info.autoReset=false
  const orbit=new OrbitControls(camera,canvas)
  orbit.enabled=false;orbit.maxDistance=35;orbit.maxPolarAngle=Math.PI*.545
  const loaded=await loadGarden(data),time={value:0},power={value:1}
  const sun=lights(scene,false),lightAt=gardenLight(scene,sun,renderer)
  let irradiance=1
  const baseColors:[T.MeshStandardMaterial,T.Color][]=[],winterGrass={value:0},rime={value:0}
  function annualGrass(mat:T.Material){
    const compile=mat.onBeforeCompile.bind(mat)
    mat.customProgramCacheKey=()=>'year-'+mat.name
    mat.onBeforeCompile=(s,renderer)=>{
      compile(s,renderer)
      s.uniforms.winterGrass=winterGrass;s.uniforms.rime=rime
      s.fragmentShader='uniform float winterGrass,rime;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float value=dot(diffuseColor.rgb,vec3(.27,.63,.10));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.2,.87,.54)*value,winterGrass);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.87,.96)*(.47+value),rime);
      `)
    }
  }
  let waterMesh:T.Mesh|undefined,shrubs:ReturnType<typeof understory>|undefined
  for(const item of data.static){
    const node=loaded.objects[item.id].clone()
    node.position.fromArray(item.position)
    const [x,y,z]=item.rotation.map(T.MathUtils.degToRad)
    node.rotation.set(x,y,z)
    node.scale.fromArray(item.scale)
    scene.add(node)
    node.traverse(m=>{
      if(!(m instanceof T.Mesh)||!(m.material instanceof T.MeshStandardMaterial))return
      const mat=m.material,name=mat.name
      m.castShadow=!item.id.includes('ridges')
      m.receiveShadow=true
      if(name==='Jade pond')waterMesh=m
      if(item.id==='hanami-bridge'&&name==='Glaze 0')lacquer(mat)
      if(name==='grass 0'&&item.id==='hanami-garden')shrubs=understory(m)
      if(['stone 0','grass 0'].includes(name))weather(mat)
      if(name==='Moss lawn')mat.color.set(0xbed0a7)
      if(name==='Moss lawn'||name.startsWith('grass')){annualGrass(mat);baseColors.push([mat,mat.color.clone()])}
    })
  }
  const pond=must(waterMesh,'pond'),hedge=must(shrubs,'shrubs')
  const bed=pondBed(scene)
  const lamps=lanterns(scene,data.static)
  const wakes=school.map(()=>new T.Vector3())
  const pool=createStillWater(renderer,pond,{level:-.18,sources:wakes})
  renderer.shadowMap.autoUpdate=false
  pond.castShadow=false
  const swim=shoal(scene,wakes)
  scene.add(hedge)
  const garden=grove(scene,data,loaded,time,power)
  let plan=settings(),light=false,playing=false,picking=false
  function resize(w:number,h:number){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  function quality(value:string){
    light=value==='light'
    el('quality').value=value
    hedge.visible=!light
    const n=light?1024:2048
    if(sun.shadow.mapSize.x!==n){
      sun.shadow.mapSize.set(n,n);sun.shadow.map?.dispose();sun.shadow.map=null
    }
    resize(light?800:1280,light?450:720)
  }
  const brown=new T.Color(0xb39a65),snowTint=new T.Color(0xf1ffff)
  function weatherAt(d:number){
    const u=d/365,a=u*Math.PI*2
    time.value=u*30
    power.value=plan.wind?(.51+.25*Math.sin(7*a)+.17*Math.sin(17*a))*Math.min(1,Math.sin(a/2)*14):0
    const s=season(data.trees[0],{day:d,climate:plan.climate,trees:{}})
    const snow=plan.frost?s.snow:0
    const winter=.5+.5*Math.cos(a-.08)
    winterGrass.value=.76*winter**3;rime.value=snow*.61
    irradiance=lightAt(plan.sky,u,snow,light,plan.climate.latitude)
    for(const [mat,base] of baseColors)
      mat.color.copy(base).lerp(brown,.64*winter).lerp(snowTint,snow).multiplyScalar(1+snow*1.8)
  }
  const target=new T.Vector3()
  const id=()=>tree.value
  const current=()=>must(garden.trees.get(id()),id())[plan.style]
  const config=():TreeControls=>plan.trees[id()]??={}
  const selected=()=>must(data.trees.find(t=>t.id===id()),id())
  function draw(day=plan.day){
    plan.day=wrap(day)
    const d=plan.day
    weatherAt(d)
    lamps(plan.sky)
    bed(light,plan.style==='voxel')
    swim(d/365,plan.style==='voxel')
    garden.draw(plan,light)
    if(view.value!=='free'){
      const shot=view.value==='pond'?{from:[5.27,2.93,2.37],to:[4.15,-.34,0],fov:47}:
        view.value==='school'?{from:[0,8.8,2.6],to:[0,-.35,0],fov:47}:
        view.value==='bank'?{from:[6.71,.36,1.56],to:[1.5,1.16,-.78],fov:62}:
        view.value==='tour'?cameraAt(d/365*duration):matched
      camera.position.fromArray(shot.from)
      target.fromArray(shot.to)
      if(view.value==='focus'){
        const t=selected(),h=current().stock.recipe.height*t.scale
        target.fromArray(t.position);target.y=h*.49
        camera.position.copy(target).add(new T.Vector3(.31,.04,1).multiplyScalar(h*1.18))
      }
      camera.fov=shot.fov;camera.updateProjectionMatrix();camera.lookAt(target)
      orbit.target.copy(target)
    }
    renderer.shadowMap.needsUpdate=true
    renderFrame()
    status()
  }
  function renderFrame(){
    renderer.info.reset()
    pool.render(scene,camera,{cycle:plan.day/365,sun,light,irradiance,clarity:plan.clarity/100,ripples:.6+power.value*.75})
  }
  function status(){
    const m=d0.findLastIndex(d=>d<=plan.day)
    el('date').textContent=(Math.floor(plan.day)-d0[m]+1)+' '+months[m]
    el('scrub').value=String(plan.day)
    document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-current',String(i===m)))
    const {calls,triangles}=renderer.info.render
    el('status').textContent='Day '+(1+Math.floor(plan.day))+' / 365  ·  '+calls+' draws  ·  '+Math.round(triangles/1000)+'k triangles'
    const v=current(),pine=selected().species==='pine'
    const cfg=plan.trees[id()]??{}
    el('summary').textContent=v.stock.anchors.length+' anchors · '+(cfg.removed?.filter(key=>key.startsWith(plan.style+'/')).length??0)+' removed'
    for(const k of layers){
      el(k).checked=cfg[k]!==false
      el(k+'-count').textContent=String(v.counts?.[k]??0)
    }
    el('fruit-label').textContent=pine?'Cones':'Fruit'
    el('flowers-label').textContent=pine?'Pollen':'Flowers'
    for(const [k,v] of Object.entries({...plan.climate,offset:cfg.offset??0})){
      const control=el(k)
      if(!(control instanceof HTMLInputElement))throw Error('Missing setting '+k)
      control.value=String(v)
      must(control.nextElementSibling,k).textContent=v+(k==='latitude'?'°N':k==='warmth'?' °C':' d')
    }
    el('wind').checked=plan.wind;el('frost').checked=plan.frost
    el('style').value=plan.style
    el('sky').value=plan.sky
    el('clarity').value=String(plan.clarity)
    el('clarityValue').textContent=plan.clarity+'%'
  }
  function play(v:boolean){playing=v;el('play').textContent=v?'Pause':'Play'}
  function seek(d?:number){play(false);draw(d)}
  function load(raw:unknown){plan=readPlan(raw,data);pickMode(false);seek(plan.day)}
  for(const t of data.trees)tree.add(new Option(t.id.slice(5)+' · '+t.name,t.id))
  tree.onchange=()=>seek()
  for(const k of layers){
    const label=document.createElement('label')
    label.innerHTML='<input type="checkbox" id="'+k+'"> <b id="'+k+'-label">'+k[0].toUpperCase()+k.slice(1)+'</b><span id="'+k+'-count"></span>'
    el('layers').append(label)
    el(k).onchange=()=>{config()[k]=el(k).checked;seek()}
  }
  for(const [i,m] of months.entries()){
    const b=document.createElement('button')
    b.textContent=m;b.onclick=()=>seek(d0[i]+14)
    must(document.querySelector('nav'),'months').append(b)
  }
  el('play').onclick=()=>play(!playing)
  el('scrub').oninput=()=>seek(+el('scrub').value)
  el('sky').onchange=()=>{plan.sky=must(skies.find(k=>k===el('sky').value),'sky');seek()}
  el('clarity').oninput=()=>{plan.clarity=+el('clarity').value;seek()}
  el('style').onchange=()=>{plan.style=el('style').value==='voxel'?'voxel':'natural';seek()}
  el('quality').onchange=()=>{quality(el('quality').value);seek()}
  for(const k of ['wind','frost'] as const)el(k).onchange=()=>{plan[k]=el(k).checked;seek()}
  for(const k of ['latitude','warmth','shift'] as const)el(k).oninput=()=>{plan.climate[k]=+el(k).value;seek()}
  el('offset').oninput=()=>{config().offset=+el('offset').value;seek()}
  el('restore').onclick=()=>{delete plan.trees[id()];pickMode(false);hint('All layers and timing restored for '+id()+'.');seek()}
  el('reset').onclick=()=>{view.value='fixed';orbit.enabled=false;tree.selectedIndex=0;load(settings());hint('The original grove is restored.')}
  function peak(k:'flowers'|'autumn'){
    const t=data.trees[0]
    let best=0,score=-1
    for(let d=0;d<365;d++){
      const s=season(t,{...plan,day:d})
      const v=k==='flowers'?s.flowers:s.autumn*s.leaves
      if(v>score){score=v;best=d}
    }
    seek(best)
  }
  el('bloom').onclick=()=>peak('flowers')
  el('color').onclick=()=>peak('autumn')
  el('save').onclick=()=>json('Hanami-plan',plan)
  el('open').onclick=()=>el('file').click()
  el('file').onchange=async()=>{
    try{
      const file=must(el('file').files?.[0],'plan')
      if(file.size>2000000)throw Error('Plan too large')
      load(JSON.parse(await file.text()))
      hint('Garden plan loaded.')
    }catch{hint('Choose a valid Hanami plan.')}
    el('file').value=''
  }
  function pickMode(on:boolean){
    picking=on
    el('pick').classList.toggle('active',on)
    canvas.style.cursor=on?'crosshair':''
    orbit.enabled=!on&&view.value==='free'
  }
  el('pick').onclick=()=>{
    play(false);pickMode(!picking)
    hint(picking?'Click a flower, bud, leaf or fruit cluster to detach it.':'Selection canceled.')
  }
  canvas.onclick=e=>{
    if(!picking)return
    const box=canvas.getBoundingClientRect()
    const hit=garden.pick(camera,new T.Vector2((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2))
    if(!hit){hint('No decoration here. Try the crown.');return}
    tree.value=hit.id
    const key=plan.style+'/'+hit.layer+'/'+hit.i+(hit.part?'/'+hit.part:'')
    ;(config().removed??=[]).push(key)
    pickMode(false)
    hint('Removed '+hit.layer+' at anchor '+hit.i+' on '+id()+'. Restore tree to undo.')
    seek()
  }
  view.onchange=()=>{pickMode(false);seek()}
  orbit.addEventListener('change',()=>{if(orbit.enabled&&!playing)draw()})
  el('png').onclick=()=>canvas.toBlob(b=>save('Hanami-'+Math.floor(plan.day+1)+'.png',must(b,'snapshot')))
  el('sites').onclick=()=>{
    const {wood,...stock}=current().stock
    json(id()+'-anchors',{tree:selected(),...stock,columns:['joint','x','y','z','azimuth','radius','lift']})
  }
  el('wood').onclick=()=>save(id()+'-wood.glb',new Blob([Uint8Array.from(atob(current().stock.wood),c=>c.charCodeAt(0))]))
  el('export').onclick=async()=>{
    play(false)
    const name=id()+'-'+plan.style+'-'+Math.floor(plan.day+1)+'.glb'
    try{
      const {wood,rows}=garden.snapshot(id(),plan.style)
      const raw=await exportTree(wood,rows)
      save(name,new Blob([raw],{type:'model/gltf-binary'}))
      hint('Saved '+name+' with '+rows.length+' attached layers.')
    }catch(e){hint(e instanceof Error?e.message:String(e))}
  }
  if(location.hash==='#pond')view.value='pond'
  quality(innerWidth<800?'light':'fine')
  draw()
  const api={draw,renderFrame,play,load,resize,quality,garden,renderer,camera,scene,plan:()=>plan}
  window.year=api
  let last=performance.now()
  renderer.setAnimationLoop(now=>{
    const dt=Math.max(0,now-last);last=now
    if(playing)draw(plan.day+dt*365/(duration*1000)*Number(el('speed').value))
  })
  return api
}
init().catch(e=>{el('status').textContent=e.message;console.error(e)})
