import {section as cutWalls} from './section.js'
import {loadPrefab} from './prefab.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {fit,release,studio,type LightingOptions} from './studio.js'
import {required,type Catalog,type XYZ} from './catalog.js'

interface CaptureOptions extends LightingOptions {
  width?: number
  height?: number
  eye?: XYZ
  target?: XYZ
  fov?: number
  direction?: XYZ
  padding?: number
  format?: 'png'|'jpeg'|'webp'
  prefab?: boolean
  position?: XYZ
  cutaway?: boolean
  cargo?: boolean
  city?: boolean
  valley?: boolean
  photo?: boolean
  near?: number
  drawing?: {height: number; background: T.ColorRepresentation; near?: number; caps?: boolean; cut?: number}
}
interface Move {eye: XYZ; end: XYZ; target: XYZ; fov: number}
type Track=CaptureOptions & Move & {moves?: Move[]; samples?: number[]}
declare global {
  interface Window {
    capture: typeof capture
    measureOrbit: typeof measureOrbit
  }
}

const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.append(renderer.domElement)
const scene=new T.Scene(), camera=new T.PerspectiveCamera()
const rig=studio(renderer,scene,2048)
const references=new Map<number,Uint8ClampedArray>()
let model: T.Group,backdrop: T.Group | null=null
async function capture(id: string,options: CaptureOptions={}){
 if(model){scene.remove(model);release(model)}
 if(backdrop){scene.remove(backdrop);release(backdrop);backdrop=null;scene.fog=null}
 const {width=640,height=480,eye,target,fov=32,direction,padding,format='webp'}=options
 renderer.setSize(width,height)
 camera.fov=fov
 camera.aspect=width/height
 model=options.prefab?await loadPrefab("./assets/"+id+".stage-prefab.json"):(await new GLTFLoader().loadAsync('./assets/'+id+'.glb')).scene
 if(options.position)model.position.fromArray(options.position)
 const part=(name: string)=>required(model.getObjectByName(name),name)
 if(options.cutaway)part('Roof_and_lighting').visible=false
 if(options.cargo){
   part('CargoDoorL').rotation.y=-1.73
   part('CargoDoorR').rotation.y=1.73
 }
 scene.add(model)
 const {center,span}=rig.light(model,options)
 if(id.startsWith('animal-'))scene.background=new T.Color('#c6d8d2')
 if(options.valley||options.city){
   // Keep the distant horizon outside the house shadow frustum.
   const catalog: Catalog=await (await fetch('./assets/catalog.json')).json()
   const row=catalog.assets.find(a=>a.id===(options.city?'costa-patio-edge':'costa-alto-valley'))
   if(!row?.placement)throw Error('Missing backdrop placement')
   backdrop=(await new GLTFLoader().loadAsync('./assets/'+row.model)).scene
   backdrop.position.fromArray(row.placement)
   scene.add(backdrop)
   scene.fog=new T.Fog(0xdce1d9,options.city?34:23,84)
 }
 if(options.drawing){
   const {height:extent,background,near=.01}=options.drawing,h=extent/2,w=h*camera.aspect
   const drawing=new T.OrthographicCamera(-w,w,h,-h,near,200)
   if(options.drawing.caps)model.add(cutWalls(model,options.drawing.cut))
   drawing.position.fromArray(required(eye,'camera position'))
   drawing.lookAt(...required(target,'camera target'))
   scene.background=new T.Color(background)
   const shadow=rig.floor
   shadow.visible=false
   renderer.render(scene,drawing)
   shadow.visible=true
   return renderer.domElement.toDataURL().split(',')[1]
 }
 fit(camera,model,center,span,direction,padding)
 if(eye){camera.position.fromArray(eye);camera.lookAt(...required(target,'camera target'))}
 if(options.near){camera.near=options.near;camera.updateProjectionMatrix()}
 renderer.render(scene,camera)
 const surface=options.photo?await photograph(renderer,scene,camera,width,height):renderer.domElement
 return surface.toDataURL('image/'+format,.93).split(',')[1]
}

// Warm render cost including GPU completion. One-pixel readback synchronizes
// software and hardware drivers. This intentionally excludes the first draw.
async function measureOrbit(id: string,prefab=false,track: Track|null=null){
 const width=640,height=360,frames=60
 const start=performance.now()
 await window.capture(id,{prefab,width,height,...track})
 const firstCaptureMs=performance.now()-start
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 const pixel=new Uint8Array(4),times: number[]=[]
 const center=new T.Box3().setFromObject(model,true).getCenter(new T.Vector3())
 const offset=camera.position.clone().sub(center),axis=new T.Vector3(0,1,0)
 const samples: {frame:number;meanRgbError:number;png:string}[]=[]
 let calls=0,triangles=0
 for(let i=0;i<frames;i++) {
   const t=performance.now()
   if(track){
     const span=frames/(track.moves?.length??1)
     const move=track.moves?.[Math.floor(i/span)]??track
     if(camera.fov!==move.fov){
       camera.fov=move.fov
       camera.updateProjectionMatrix()
     }
     camera.position.fromArray(move.eye).lerp(new T.Vector3(...move.end),(i%span)/(span-1))
     camera.lookAt(...move.target)
   }else{
     camera.position.copy(offset).applyAxisAngle(axis,i*2*Math.PI/frames).add(center)
     camera.lookAt(center)
   }
   renderer.render(scene,camera)
   gl.readPixels(width/2,height/2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   if(gl.isContextLost())throw Error('WebGL context lost')
   times.push(performance.now()-t)
   calls+=renderer.info.render.calls
   triangles+=renderer.info.render.triangles
   if(track&&(track.samples??[0,30,59]).includes(i)){
     const canvas=document.createElement('canvas')
     canvas.width=width
     canvas.height=height
     const ctx=required(canvas.getContext('2d'),'comparison canvas')
     ctx.drawImage(renderer.domElement,0,0)
     const pixels=ctx.getImageData(0,0,width,height).data
     if(prefab)references.set(i,pixels)
     const ref=required(references.get(i),'reference frame '+i)
     let sum=0
     for(let j=0;j<pixels.length;j++)if(j%4!==3)sum+=Math.abs(pixels[j]-ref[j])
     samples.push({frame:i,meanRgbError:+(sum/(width*height*3)).toFixed(3),
       png:canvas.toDataURL().split(',')[1]})
   }
   if(i%10===9)await new Promise(r=>setTimeout(r,0))
 }
 times.sort((a,b)=>a-b)
 return {id,width,height,frames,samples,gpu:info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):'unavailable',
   firstCaptureMs:Math.round(firstCaptureMs),medianMs:times[29],p95Ms:times[56],
   meanCalls:Math.round(calls/frames),meanTriangles:Math.round(triangles/frames)}
}
window.capture=capture
window.measureOrbit=measureOrbit

// Still photography only. Keep the interactive gallery on standard PBR.
// Occlusion is computed from opaque surfaces, so glass lets the interior read.
async function photograph(renderer: T.WebGLRenderer,scene: T.Scene,camera: T.Camera,width: number,height: number) {
  const {GTAOPass}=await import('three/addons/postprocessing/GTAOPass.js')
  const output=document.createElement('canvas')
  output.width=width
  output.height=height
  const ctx=required(output.getContext('2d'),'photograph canvas')
  ctx.drawImage(renderer.domElement,0,0)
  const hidden: T.Object3D[]=[]
  scene.traverse(o=>{
    if(o.visible && o instanceof T.Mesh && !Array.isArray(o.material) && o.material.transparent && !(o.material instanceof T.ShadowMaterial)){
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
    // Denoise renders to screen from the pass's internal targets.
    pass.render(renderer,pass.gtaoRenderTarget,pass.pdRenderTarget,0,false)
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
