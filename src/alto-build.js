import {phases} from '../scripts/costa/alto-plan.mjs'

// Match Stage's per-group smooth transform interpolation. The input is the
// exploded structure, so a fully settled assembly subtracts its entire lift.
export const assemblyDuration=phases.at(-1)[3]
export function assemble(model){
  let index=0
  const steps=phases.map(([,lift,start,end,parts])=>{
    const items=parts.map(([slug])=>{
      const item=model.children[index++]
      if(item.userData.assetId!=='costa-'+slug)throw Error('Invalid assembly order')
      return [item,item.position.y]
    })
    return ms=>{
      if(!lift)return 0
      const t=Math.min(1,Math.max(0,(ms-start)/(end-start)))
      const travel=lift*t*t*(3-2*t)
      for(const [item,y] of items)item.position.y=y-travel
      return Number(ms>=end)
    }
  })
  return p=>steps.reduce((n,step)=>n+step(p*assemblyDuration/100),0)
}
