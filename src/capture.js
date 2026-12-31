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
 scene.add(model)
 const {center,span}=rig.light(model,options)
 fit(camera,model,center,span,direction,padding)
 if(eye){camera.position.fromArray(eye);camera.lookAt(...target)}
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/'+format,.93).split(',')[1]
}
