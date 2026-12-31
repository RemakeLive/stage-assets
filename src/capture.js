import {loadPrefab} from './prefab.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {fit,release,studio} from './studio.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.append(renderer.domElement)
const scene=new T.Scene(), camera=new T.PerspectiveCamera()
const rig=studio(renderer,scene,2048)
let model
window.capture=async (id,options={})=>{
 if(model){scene.remove(model);release(model)}
 const {width=640,height=480,eye,target,fov=32,direction,padding,format='webp'}=options
 renderer.setSize(width,height)
 camera.fov=fov
 camera.aspect=width/height
 model=options.prefab?await loadPrefab("./assets/"+id+".stage-prefab.json"):(await new GLTFLoader().loadAsync('./assets/'+id+'.glb')).scene
 if(options.cutaway)model.getObjectByName('Roof_and_lighting').visible=false
 if(options.cargo){
   model.getObjectByName('CargoDoorL').rotation.y=-1.73
   model.getObjectByName('CargoDoorR').rotation.y=1.73
 }
 scene.add(model)
 const {center,span}=rig.light(model,options)
 fit(camera,model,center,span,direction,padding)
 if(eye){camera.position.fromArray(eye);camera.lookAt(...target)}
 renderer.render(scene,camera)
 const surface=options.photo?await photograph(renderer,scene,camera,width,height):renderer.domElement
 return surface.toDataURL('image/'+format,.93).split(',')[1]
}

// Warm render cost including GPU completion. One-pixel readback synchronizes
// software and hardware drivers. This intentionally excludes the first draw.
window.measureOrbit=async(id,prefab=false)=>{
 const width=640,height=360,frames=60
 const start=performance.now()
 await window.capture(id,{prefab,width,height})
 const firstCaptureMs=performance.now()-start
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 const pixel=new Uint8Array(4),times=[]
 const center=new T.Box3().setFromObject(model,true).getCenter(new T.Vector3())
 const offset=camera.position.clone().sub(center),axis=new T.Vector3(0,1,0)
 let calls=0,triangles=0
 for(let i=0;i<frames;i++) {
   const t=performance.now()
   camera.position.copy(offset).applyAxisAngle(axis,i*2*Math.PI/frames).add(center)
   camera.lookAt(center)
   renderer.render(scene,camera)
   gl.readPixels(width/2,height/2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   if(gl.isContextLost())throw Error('WebGL context lost')
   times.push(performance.now()-t)
   calls+=renderer.info.render.calls
   triangles+=renderer.info.render.triangles
   if(i%10===9)await new Promise(r=>setTimeout(r,0))
 }
 times.sort((a,b)=>a-b)
 return {id,width,height,frames,gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unavailable',
   firstCaptureMs:Math.round(firstCaptureMs),medianMs:times[29],p95Ms:times[56],
   meanCalls:Math.round(calls/frames),meanTriangles:Math.round(triangles/frames)}
}

// Still photography only. Keep the interactive gallery on standard PBR.
// Occlusion is computed from opaque surfaces, so glass lets the interior read.
async function photograph(renderer,scene,camera,width,height) {
  const {GTAOPass}=await import('three/addons/postprocessing/GTAOPass.js')
  const output=document.createElement('canvas')
  output.width=width
  output.height=height
  const ctx=output.getContext('2d')
  ctx.drawImage(renderer.domElement,0,0)
  const hidden=[]
  scene.traverse(o=>{
    if(o.visible && o.isMesh && o.material.transparent && !o.material.isShadowMaterial){
      hidden.push(o)
      o.visible=false
    }
  })
  const sky=scene.background
  scene.background=null
  const pass=new GTAOPass(scene,camera,width,height)
  pass.output=GTAOPass.OUTPUT.Denoise
  pass.renderToScreen=true
  pass.updateGtaoMaterial({radius:.59,thickness:.48,distanceExponent:1.45,scale:1.15,samples:18})
  pass.updatePdMaterial({radius:6,samples:12})
  try{
    pass.render(renderer)
    ctx.globalAlpha=.62
    ctx.globalCompositeOperation='multiply'
    ctx.drawImage(renderer.domElement,0,0)
  }finally{
    pass.dispose()
    scene.background=sky
    for(const o of hidden)o.visible=true
  }
  return output
}
