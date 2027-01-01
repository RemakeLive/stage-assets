import { required, type Prefab } from './catalog.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {release} from './studio.js'

// Preview the same self-contained Stage structure that the download uses.
export async function loadPrefab(url: string,signal?: AbortSignal,prepare: (doc: Prefab)=>Prefab=doc=>doc) {
  const response=await fetch(url,{signal})
  if(!response.ok)throw Error('Missing structure')
  const {assets,objects}=prepare(await response.json())
  const manager=new T.LoadingManager().setURLModifier(url=>{
    if(!/^(blob:|data:)/i.test(url))throw Error('External asset')
    return url
  })
  const model=new T.Group(),cache=new Map<string, T.Group>()
  try {
    for(const part of objects){
      if(signal?.aborted)throw signal.reason
      if(!cache.has(part.asset)){
        const bytes=Uint8Array.from(atob(assets[part.asset]),s=>s.charCodeAt(0))
        const gltf=await new GLTFLoader(manager).parseAsync(bytes.buffer,'')
        cache.set(part.asset,gltf.scene)
      }
      const item=required(cache.get(part.asset),part.asset).clone()
      item.position.fromArray(part.position)
      const [x,y,z]=part.rotation.map(T.MathUtils.degToRad)
      item.rotation.set(x,y,z)
      item.scale.fromArray(part.scale)
      item.name=part.name
      item.userData.assetId=part.asset
      model.add(item)
    }
    return model
  }catch(error){release(model);throw error}
}
