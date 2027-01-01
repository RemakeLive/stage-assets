import type { XYZ } from './catalog.js'
import * as T from 'three'

// Original HDR sky with studio strips just above the horizon to reflect
// in satin metal and glazing.
function skyMap() {
  const width=512,height=256, data=new Float32Array(width*height*4)
  const sky=new T.Color('#92badd'), ground=new T.Color('#bcab92')
  for(let i=0;i<width*height;i++) {
    const u=(i%width)/width,v=Math.floor(i/width)/height
    const y=Math.sin((v-.5)*Math.PI)
    const color=y<0?ground:sky
    const diffuse=y<0?.52:.9
    const strip=(u>.12&&u<.27 || u>.53&&u<.58 || u>.83&&u<.96) && y>.05 && y<.26
    const white=strip?3.2:y<0?.04:.23+.8*(1-y)**5
    data.set([white+color.r*diffuse,white+color.g*diffuse,white+color.b*diffuse,1],4*i)
  }
  const texture=new T.DataTexture(data,width,height,T.RGBAFormat,T.FloatType)
  texture.mapping=T.EquirectangularReflectionMapping
  texture.needsUpdate=true
  return texture
}
export function release(object?: T.Object3D | null) {
  const resources=new Set<T.Material | T.BufferGeometry | T.Texture>()
  object?.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    resources.add(o.geometry)
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      resources.add(m)
      for(const v of Object.values(m))if(v instanceof T.Texture)resources.add(v)
    }
  })
  for(const resource of resources)resource.dispose()
}
export interface LightingOptions { sunDirection?: XYZ; interior?: boolean; sky?: boolean }
export function studio(renderer: T.WebGLRenderer,scene: T.Scene,quality=1024) {
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.setClearColor('#e6e5df')
  scene.environment=skyMap()
  scene.environmentIntensity=.68
  const sun=new T.DirectionalLight('#ffebd2',3.1)
  sun.castShadow=true
  sun.shadow.mapSize.set(quality,quality)
  sun.shadow.bias=-.00012
  sun.shadow.radius=2
  const bounce=new T.HemisphereLight('#fff8f4','#ebe1d3',.83)
  const floor=new T.Mesh(new T.PlaneGeometry(),new T.ShadowMaterial({opacity:.17,color:'#31353d'}))
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  scene.add(sun,sun.target,bounce,floor)
  let sky: T.DataTexture | undefined
  return {
    floor,
    light(model: T.Object3D,{sunDirection=[4,6,3],interior=false,sky:outdoor=false}: LightingOptions={}) {
      scene.background=outdoor?(sky??=coastSky()):null
      const box=new T.Box3().setFromObject(model,true)
      const center=box.getCenter(new T.Vector3()),span=box.getSize(new T.Vector3()).length()
      sun.target.position.copy(center)
      sun.position.copy(center).addScaledVector(new T.Vector3(...sunDirection).normalize(),span)
      const radius=.63*span
      Object.assign(sun.shadow.camera,{left:-radius,right:radius,bottom:-radius,top:radius,near:.1*span,far:2*span})
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.normalBias=span*.00049
      floor.scale.setScalar(span*8)
      floor.position.y=box.min.y-.0008*span
      bounce.intensity=interior?1.6:.83
      model.traverse(o=>{
        if(o instanceof T.Mesh){o.castShadow=Array.isArray(o.material)||!o.material.transparent;o.receiveShadow=true}
      })
      renderer.shadowMap.needsUpdate=true
      return {center,span}
    },
    dispose() {
      release(floor)
      sky?.dispose()
      sun.shadow.dispose()
      scene.environment?.dispose()
    }
  }
}

// Fit the silhouette, including tall buildings and narrow portrait canvases.
export function fit(camera: T.PerspectiveCamera,model: T.Object3D,center: T.Vector3,span: number,direction: XYZ=[1,.62,1.55],padding=1.13) {
  const offset=new T.Vector3(...direction).normalize()
  const right=new T.Vector3().crossVectors(camera.up,offset).normalize()
  const up=new T.Vector3().crossVectors(offset,right)
  const tan=Math.tan(camera.fov*Math.PI/360), point=new T.Vector3()
  let distance=0
  model.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).sub(center)
      const projected=Math.max(Math.abs(point.dot(up)),Math.abs(point.dot(right))/camera.aspect)
      distance=Math.max(distance,point.dot(offset)+padding*projected/tan)
    }
  })
  camera.position.copy(center).addScaledVector(offset,distance)
  camera.lookAt(center)
  camera.near=Math.max(.001,span*.0005)
  camera.far=Math.max(100,distance+span*12)
  camera.updateProjectionMatrix()
}

// Soft, hazy coastal horizon. Keep this separate from the reflection map.
function coastSky() {
  const width=256,height=256,data=new Uint8Array(width*height*4)
  const zenith=new T.Color('#357eb5')
  const horizon=new T.Color('#fff3df')
  const sea=new T.Color('#81a9ad')
  for(let y=0;y<height;y++) {
    const t=Math.sin((y/height-.5)*Math.PI)
    const c=horizon.clone().lerp(t>0?zenith:sea,1-Math.exp(-Math.abs(t)*(t>0?6:24)))
    for(let x=0;x<width;x++)data.set([255*c.r,255*c.g,255*c.b,255],(y*width+x)*4)
  }
  const sky=new T.DataTexture(data,width,height)
  sky.mapping=T.EquirectangularReflectionMapping
  sky.magFilter=sky.minFilter=T.LinearFilter
  sky.needsUpdate=true
  return sky
}

// For a horizontal orbit, maximize projected depth + padded width / height
// over every azimuth. A cos(a) + B sin(a) has maximum hypot(A,B). One pass
// over vertices keeps long silhouettes framed without zooming per frame.
export function orbitDistance(camera: T.PerspectiveCamera,model: T.Object3D,center: T.Vector3,direction: XYZ,padding=1.11) {
  const offset=new T.Vector3(...direction).normalize()
  const c=Math.hypot(offset.x,offset.z),s=offset.y
  const k=padding/Math.tan(camera.fov*Math.PI/360)
  const width=Math.hypot(c,k/camera.aspect)
  const point=new T.Vector3()
  let d=0
  model.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const a=o.geometry.attributes.position
    for(let i=0;i<a.count;i++){
      point.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).sub(center)
      const radius=Math.hypot(point.x,point.z),y=point.y
      d=Math.max(d,y*s+radius*width,
        y*(s+k*c)+radius*Math.abs(c-k*s),y*(s-k*c)+radius*Math.abs(c+k*s))
    }
  })
  return d
}
