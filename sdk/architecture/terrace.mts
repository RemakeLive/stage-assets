import type {Recipe} from './types.mjs'
// Orientations in the two Senda plans are deliberate. Keep the outer edge,
// bedroom and spa doors and side windows fixed when moving the upper front.
export function terrace(design:Recipe,depth?:number){
  const items=new Map(design.rooms.flatMap(r=>r.items).map(i=>[i.id,i]))
  const p=design.parts
  const round=(n:number)=>+n.toFixed(5)
  if(!['trazo','alameda'].includes(design.id)||
    !['deck','loggia','sunrise','sunset','bedroom','side','end','canopy','drape'].every(id=>items.has(id))||
    !['loggia','sunrise','sunset','bedroom'].every(id=>p[id]?.type==='wall'&&items.get(id)?.ref===id)||
    p.loggia?.type!=='wall'||p.deck?.type!=='floor'||p.side?.type!=='rail'||p.canopy?.type!=='roof')return null
  const get=(id:string)=>{const value=items.get(id);if(!value)throw Error('Missing terrace item '+id);return value}
  const loggia=get('loggia')
  const deck=get('deck')
  const origin=(id:string)=>{const room=design.rooms.find(r=>r.items.includes(get(id)));if(!room)throw Error('Missing room '+id);return room}
  if(origin('deck').yaw||origin('loggia').yaw||deck.yaw||loggia.yaw||
     !['sunrise','sunset','bedroom'].every(id=>Math.abs(get(id).yaw??NaN)===90))return null
  const edge=origin('deck').origin[2]+deck.at[2]+p.deck.depth/2
  const current=round(edge-origin('loggia').origin[2]-loggia.at[2]-p.loggia.depth/2)
  if(depth===undefined)return current
  const move=current-depth
  for(const id of ['loggia','drape'])get(id).at[2]=round(get(id).at[2]+move)
  for(const id of ['sunrise','sunset','bedroom','side','end','canopy']){
    const item=get(id)
    item.at[2]=round(item.at[2]+move/2)
  }
  p.side.width=round(p.side.width-move)
  p.canopy.depth=round(p.canopy.depth+move)
  for(const id of ['sunrise','sunset','bedroom']){
    const part=p[id]
    if(part.type!=='wall')throw Error('Expected terrace wall '+id)
    part.width=round(part.width+move)
    for(const bay of part.openings)bay.x=round(bay.x+move/2*Math.sign(get(id).yaw??0))
  }
  return depth
}
