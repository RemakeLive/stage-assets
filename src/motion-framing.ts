import type { Object3D, AnimationAction, AnimationMixer } from 'three'
import {BufferGeometry,Float32BufferAttribute,Mesh,Vector3} from 'three'

// Fit once per action, including landing travel, wing sweeps and swim depth.
// The studio helpers can frame and light a single cloud of box corners. It
// stays off-scene and independent of the current pose during playback.
export function clipEnvelope(model: Object3D,mixer: AnimationMixer,action: AnimationAction){
  const corners: number[]=[],point=new Vector3()
  const duration=action.getClip().duration
  // Use a prime number of intervals to avoid repeating a wingbeat phase.
  for(let i=0;i<=43;i++){
    action.time=duration*i/43
    mixer.update(0)
    model.updateMatrixWorld(true)
    model.traverse(part=>{
      if(!(part instanceof Mesh))return
      const geometry=part.geometry
      if(!geometry.boundingBox)geometry.computeBoundingBox()
      if(!geometry.boundingBox)return
      const {min,max}=geometry.boundingBox
      for(let j=0;j<8;j++){
        point.set(j&1?max.x:min.x,j&2?max.y:min.y,j&4?max.z:min.z)
        point.applyMatrix4(part.matrixWorld).toArray(corners,corners.length)
      }
    })
  }
  return new Mesh(new BufferGeometry().setAttribute('position',new Float32BufferAttribute(corners,3)))
}
