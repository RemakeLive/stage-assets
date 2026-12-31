// Floor rows read from bottom to top. Main faces +Z, west faces +X.
// A is an arc, V a louvred veil, N a niche, W a winter garden.
export const elevations=[
  ['Original',['NAVAVN','WVAVAW','NVAVAN','WAVAVW'],['NAVW','WVAN']],
  ['Loggias',['AAWWAA','AAVVAA','VAAAAV','NWWWWN'],['AWWA','VAAV']],
  ['Terracotta',['NVNNVN','VNWWNV','NVNNVN','VNAANV'],['NVVN','VNNV']],
]
const types={A:'arc',V:'veil',N:'niche',W:'winter'}
function elevation(pattern,west){
  return pattern.flatMap((row,i)=>[...row].map((letter,j)=>{
    const u=(j+.5)*4-row.length*2, y=4+3.2*i
    return ['patio-'+types[letter],west?-15:u,y,west?-u:-2,west?90:0]
  }))
}
export function facadePlan(index){
  const [,front,west]=elevations[index]
  return [...elevation(front,false),...elevation(west,true)]
}

// Preserve object identities, rotations and the original asset dictionary.
// A centre-grounded GLB needs its own rotated offset when the panel changes.
export function refit(document,rows,index){
  const catalog=new Map(rows.map(a=>[a.id,a]))
  const previous=facadePlan(0),next=facadePlan(index)
  const ids=new Set(previous.map(([id])=>'costa-'+id))
  let i=0,triangles=0,bytes=0
  const objects=document.objects.map(part=>{
    if(ids.has(part.asset)){
      const [slug,x,y,z,yaw]=next[i]
      if(part.asset!=='costa-'+previous[i++][0]||part.rotation[1]!==yaw)throw Error('Unexpected bay order')
      const row=catalog.get('costa-'+slug)
      const [dx,dy,dz]=row.placement
      const position=[x+(yaw?dz:dx),y+dy,z+(yaw?-dx:dz)].map(n=>+n.toFixed(6))
      part={...part,name:row.name,asset:row.id,position}
    }
    triangles+=catalog.get(part.asset).triangles
    bytes+=catalog.get(part.asset).bytes
    return part
  })
  if(i!==next.length||bytes>32*1024*1024)throw Error('Invalid district')
  const name=index?'Patio Sur · '+elevations[index][0]:document.name
  return {prefab:{...document,name,objects},triangles,bytes}
}
