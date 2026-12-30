import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(640,480);renderer.setClearColor('#e6e5dc');renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;document.body.append(renderer.domElement)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,640/480,.01,100)
const sun=new T.DirectionalLight('#fff1df',3.1);sun.position.set(5,8,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.01;scene.add(sun,new T.HemisphereLight('#fef7e7','#84958a',2.4))
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:'#e6e5dc',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.008;floor.receiveShadow=true;scene.add(floor)
let model
window.capture=async id=>{
 if(model){scene.remove(model);model.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}})}
 model=(await new GLTFLoader().loadAsync('./assets/'+id+'.glb')).scene;scene.add(model)
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
 const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),span=bounds.getSize(new T.Vector3()).length()
 camera.position.copy(center).add(new T.Vector3(1,.69,1.55).normalize().multiplyScalar(span*1.52));camera.lookAt(center);renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/webp',.88).split(',')[1]
}
