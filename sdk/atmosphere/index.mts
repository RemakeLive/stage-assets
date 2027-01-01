// SPDX-License-Identifier: MIT
import * as T from 'three'
import {air,evaluate,qualityFor,type SkyFrame,type SkyInput} from './atmosphere.mjs'
import {size,volume,visibility} from './volume.mjs'
import {fragmentShader,vertexShader} from './shading.mjs'
export {evaluate,presets,recipe,qualityFor,direction,sampleSky,sampleReflection} from './atmosphere.mjs'
export {toStage,toStageTrack} from './stage.mjs'

export type {SkyFrame,SkyInput,SkySettings} from './atmosphere.mjs'
export type {StageFrame,StageOptions} from './stage.mjs'
export interface Lighting {
  key?: Pick<T.DirectionalLight,'position' | 'color' | 'intensity'> & { target?: T.Object3D }
  fill?: Pick<T.Light,'color' | 'intensity'> & { groundColor?: T.Color }
  fog?: { color: T.Color }
  renderer?: Pick<T.WebGLRenderer,'toneMappingExposure'>
  distance?: number
}
function bake(texture: T.DataTexture,frame: SkyFrame) {
  const data=texture.image.data
  if (!data) throw Error('Missing sky lookup texture')
  let cursor=0
  for(let y=0;y<64;y++) for(let x=0;x<128;x++){
    const d=2*(x/127)**2
    const rgb=air(frame,(y/63)**2,1-.5*d*d)
    for(const c of rgb) data[cursor++]=T.DataUtils.toHalfFloat(c)
    data[cursor++]=15360 // 1.0 binary16
  }
  texture.needsUpdate=true
}

// Keep the light and material in the host's linear space. The host owns output transforms.
export function applyLighting(frame: SkyFrame, {key,fill,fog,renderer,distance=24}: Lighting = {}) {
  if(key) {
    key.position.fromArray(frame.lightDirection).multiplyScalar(distance)
    if (key.target) key.position.add(key.target.position)
    key.color.fromArray(frame.lightColor)
    key.intensity=frame.lightPower
  }
  if(fill) {
    fill.color.fromArray(frame.ambient)
    fill.intensity=3.45
    if(fill.groundColor) fill.groundColor.fromArray(frame.fog)
    if(fill.groundColor) fill.groundColor.multiplyScalar(.21)
  }
  if(fog) fog.color.fromArray(frame.fog)
  if(renderer) renderer.toneMappingExposure=frame.exposure
}

export function createSky(quality='hero') {
  if(!['hero','light'].includes(quality)) throw TypeError('Use hero or light')
  const budget=qualityFor(1,1,1,quality)
  const field=new T.Data3DTexture(null,size,size,size)
  field.format=T.RGFormat
  field.minFilter=field.magFilter=T.LinearFilter
  field.wrapS=field.wrapT=field.wrapR=T.RepeatWrapping
  const table=new T.DataTexture(new Uint16Array(128*64*4),128,64,T.RGBAFormat,T.HalfFloatType)
  table.magFilter=table.minFilter=T.LinearFilter
  const uniforms: Record<string, T.IUniform<unknown>> = {table:{value:table},field:{value:field},disk:{value:true}}
  const material=new T.ShaderMaterial({
    depthWrite:false,depthTest:true,side:T.DoubleSide,vertexShader,fragmentShader,uniforms,
    defines:{VIEW_STEPS:budget.viewSteps,SHADOW_STEPS:budget.shadowSteps,...(quality==='light'?{LIGHT:1}:{})}
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Stage Sky'
  mesh.frustumCulled=false
  mesh.renderOrder=9000
  let airKey='',volumeKey: number | undefined,disposed=false
  function seek(config: SkyInput = {},seconds=0){
    if(disposed) throw Error('Sky is disposed')
    const raw=evaluate(config,seconds)
    const c=raw.settings
    const nextKey=[raw.sun[1],raw.lunar,c.rayleigh,c.mie,c.anisotropy,c.turbidity,raw.grey].join()
    if(airKey!==nextKey) {
      bake(table,raw)
      airKey=nextKey
    }
    if(volumeKey!==c.seed) {
      field.image.data=volume(c.seed)
      field.needsUpdate=true
      volumeKey=c.seed
    }
    const bytes = field.image.data
    if (!(bytes instanceof Uint8Array)) throw Error('Missing cloud field')
    const frame = Object.assign(raw, { visibility: visibility(bytes,raw) })
    frame.lightPower*=frame.visibility
    frame.sunPower*=frame.visibility
    const values={...c,...frame,sunRadius:c.sunRadius*Math.PI/180}
    for (const name of ['sun','moon','sunColor','cloudSun','cloudBase','cloudTop','lightDirection',
      'drift','coverage','cirrus','density','day','night','lunar','stars','sunRadius','haze','grey'] as const) {
      uniforms[name]??={value:null}
      uniforms[name].value=values[name]
    }
    return frame
  }
  function dispose(){
    if(disposed) return
    disposed=true
    mesh.removeFromParent()
    material.dispose()
    geometry.dispose()
    table.dispose()
    field.dispose()
  }
  return {mesh,seek,dispose,setDisk(show: boolean){uniforms.disk.value=!!show}}
}

// Optional GPU reflection capture. Excluding the disks keeps isolated HDR
// texels out of a prefiltered map when a separate key light already exists.
export type Sky = ReturnType<typeof createSky>
interface ProbeContext { extensions: { has(name: string): boolean } }
function canRender(renderer: ProbeContext): renderer is T.WebGLRenderer {
  return 'isWebGLRenderer' in renderer && renderer.isWebGLRenderer === true
}
export function createProbe(renderer: ProbeContext,sky: Sky,size=128) {
  if(![32,64,128,256,512].includes(size)) throw RangeError('Unsupported probe edge')
  const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
  const target=new T.WebGLCubeRenderTarget(size,{type})
  const camera=new T.CubeCamera(.1,2,target)
  const scene=new T.Scene()
  const copy=sky.mesh.clone()
  scene.add(copy)
  let disposed=false
  return {
    texture:target.texture,
    update({disk=false}={}){
      if(disposed) throw Error('Probe is disposed')
      const u=copy.material.uniforms
      if(!u.sun) throw Error('Call sky.seek() before probe.update()')
      const previous=u.disk.value
      try{
        sky.setDisk(disk)
        if (!canRender(renderer)) throw Error('Expected WebGL renderer')
        camera.update(renderer,scene)
      } finally { sky.setDisk(previous) }
      return target.texture
    },
    dispose(){
      if(disposed) return
      disposed=true
      scene.remove(copy)
      target.dispose()
    }
  }
}
