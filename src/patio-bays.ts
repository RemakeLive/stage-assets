import { required, type Prefab, type Asset, type XYZ } from './catalog.js'
// Floor rows read from bottom to top. Main faces +Z, west faces +X.
// A is an arc, V a louvred veil, N a niche, W a winter garden.
export const elevations: [string, string[], string[]][]=[
  ['Original',['NAVAVN','WVAVAW','NVAVAN','WAVAVW'],['NAVW','WVAN']],
  ['Loggias',['AAWWAA','AAVVAA','VAAAAV','NWWWWN'],['AWWA','VAAV']],
  ['Terracotta',['NVNNVN','VNWWNV','NVNNVN','VNAANV'],['NVVN','VNNV']],
]
const types: Record<string,string>={A:'arc',V:'veil',N:'niche',W:'winter'}
function elevation(pattern: string[],west: boolean){
  return pattern.flatMap((row,i)=>[...row].map<[string,number,number,number,number]>((letter,j)=>{
    const u=(j+.5)*4-row.length*2, y=4+3.2*i
    return ['patio-'+types[letter],west?-15:u,y,west?-u:-2,west?90:0]
  }))
}
export function facadePlan(index: number){
  const [,front,west]=elevations[index]
  return [...elevation(front,false),...elevation(west,true)]
}

// Preserve object identities, rotations and the original asset dictionary.
// A centre-grounded GLB needs its own rotated offset when the panel changes.
export function refit(document: Prefab,rows: Asset[],index: number){
  const catalog=new Map(rows.map(a=>[a.id,a]))
  const previous=facadePlan(0),next=facadePlan(index)
  const ids=new Set(previous.map(([id])=>'costa-'+id))
  let i=0,triangles=0,bytes=0
  const objects=document.objects.map(part=>{
    if(ids.has(part.asset)){
      const [slug,x,y,z,yaw]=next[i]
      if(part.asset!=='costa-'+previous[i++][0]||part.rotation[1]!==yaw)throw Error('Unexpected bay order')
      const row=catalog.get('costa-'+slug)
      if (!row?.placement) throw Error("Missing placement for " + slug)
      const [dx,dy,dz]=row.placement
      const fix=(n: number)=>+n.toFixed(6)
      const position: XYZ=[fix(x+(yaw?dz:dx)),fix(y+dy),fix(z+(yaw?-dx:dz))]
      part={...part,name:row.name,asset:row.id,position}
    }
    const asset=required(catalog.get(part.asset),part.asset)
    triangles+=asset.triangles
    bytes+=asset.bytes
    return part
  })
  if(i!==next.length||bytes>32*1024*1024)throw Error('Invalid district')
  const name=index?'Patio Sur · '+elevations[index][0]:document.name
  return {prefab:{...document,name,objects},triangles,bytes}
}
