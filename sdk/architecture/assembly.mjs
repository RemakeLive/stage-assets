// Browser-safe helpers for reusing an exported recipe and its prefab.
// IDs, not mesh names, determine order, so repeated rails can be independent.
export function timeline(recipe,prefab){
  const items=recipe.rooms.flatMap(room=>room.items)
  const {order,start,step,lift}=recipe.assembly
  if(prefab.objects.length!==items.length)throw Error('Recipe and prefab counts differ')
  const index=new Map(order.map((id,i)=>[id,i]))
  const sequence=items.map(({id,ref},i)=>{
    const asset=Object.hasOwn(recipe.parts,ref)?'costa-'+recipe.id+'-'+ref:ref
    if(asset!==prefab.objects[i].asset)throw Error('Recipe and prefab disagree at '+id)
    return index.get(id)??-1
  })
  const duration=start+step*order.length
  function count(ms){
    return Math.max(0,Math.min(order.length,Math.floor((ms-start+1)/step)))
  }
  function seek(model,ms){
    for(const [i,n] of sequence.entries()){
      if(n<0)continue
      const t=Math.min(1,Math.max(0,(ms-start-n*step)/(step-1)))
      const node=model.children[i]
      node.visible=ms>=start+n*step
      node.position.y=prefab.objects[i].position[1]+lift*(1-t*t*(3-2*t))
    }
    return count(ms)
  }
  // Store only settled pieces. Reuse each embedded GLB once even if
  // several items in the current step reference the same part.
  function snapshot(ms){
    const n=count(ms)
    const objects=prefab.objects.filter((_,i)=>sequence[i]<n)
    const assets=Object.fromEntries(objects.map(({asset})=>[asset,prefab.assets[asset]]))
    return {...prefab,name:prefab.name+' · '+n,objects,assets}
  }
  return {duration,seek,snapshot,count}
}
