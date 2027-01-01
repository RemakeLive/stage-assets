import type { Object3D } from 'three'
import { phases } from '../scripts/costa/alto-plan.mjs'
import { required } from './catalog.js'

// Narrow the generator's mixed tuples at the recipe boundary.
const sequence = phases.map(([,lift,start,end,parts]) => {
  if (typeof lift !== 'number' || typeof start !== 'number' || typeof end !== 'number' || !Array.isArray(parts))
    throw Error('Invalid assembly phase')
  return { lift, start, end, parts }
})

// Match Stage's per-group smooth transform interpolation. The input is the
// exploded structure, so a fully settled assembly subtracts its entire lift.
export const assemblyDuration=required(sequence.at(-1),'assembly phase').end
export function assemble(model: Object3D){
  let index=0
  const steps=sequence.map(({lift,start,end,parts})=>{
    const items=parts.map(([slug])=>{
      const item=model.children[index++]
      if(item.userData.assetId!=='costa-'+slug)throw Error('Invalid assembly order')
      return {item,y:item.position.y}
    })
    return (ms: number)=>{
      if(!lift)return 0
      const t=Math.min(1,Math.max(0,(ms-start)/(end-start)))
      const travel=lift*t*t*(3-2*t)
      for(const {item,y} of items)item.position.y=y-travel
      return Number(ms>=end)
    }
  })
  return (p: number)=>steps.reduce((n,step)=>n+step(p*assemblyDuration/100),0)
}
