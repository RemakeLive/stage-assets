import type {Climate} from './phenology.mjs'
import type {AnnualData,AnnualTree} from './year-data.mjs'
import {phenology} from './phenology.mjs'
export const layers=['buds','flowers','leaves','fruit','falling','litter'] as const
export const wrap=(d:number)=>((d%365)+365)%365
export const smooth=(v:number)=>{
  const x=Math.min(1,Math.max(0,v))
  return x*x*(3-2*x)
}
export function random(seed:number,index:number,salt=0){
  let x=(seed^Math.imul(index+1,0x9e3779b9)^Math.imul(salt,0x456d7b1))>>>0
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
export const skies=['day','sunset','overcast','night'] as const
export type SkyPreset=typeof skies[number]
export type Layer=typeof layers[number]
export type TreeControls=Partial<Record<Layer,boolean>>&{offset?:number;removed?:string[]}
export interface Plan {
  version:1;day:number;climate:Climate;sky:SkyPreset;clarity:number;style:'natural'|'voxel'
  wind:boolean;frost:boolean;trees:Record<string,TreeControls>
}
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const hasLayer=(key:string):key is Layer=>layers.some(layer=>layer===key)
function isSky(value:unknown):value is SkyPreset{return skies.some(preset=>preset===value)}
export function settings():Plan{
  return {version:1,day:89,climate:{latitude:35.68,warmth:0,shift:0},
    sky:'day',clarity:72,style:'natural',wind:true,frost:true,trees:{}}
}
export function readPlan(input:unknown,data:Pick<AnnualData,'trees'|'stock'>){
  const p=settings()
  if(!isRecord(input)||input.version!==1||!(input.style==='natural'||input.style==='voxel')||!isRecord(input.climate)||!isRecord(input.trees))throw Error('Unknown garden format')
  const range=(x:unknown,a:number,b:number)=>{
    if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw Error('Garden setting out of range')
    return x
  }
  p.day=wrap(range(input.day,0,365))
  p.style=input.style
  // Earlier v1 saves have no environment settings.
  if('sky' in input){
    if(!isSky(input.sky))throw Error('Unknown sky preset')
    p.sky=input.sky
  }
  if('clarity' in input)p.clarity=range(input.clarity,0,100)
  for(const [k,a,b] of [['latitude',30,44],['warmth',-4,4],['shift',-30,30]] as const)
    p.climate[k]=range(input.climate[k],a,b)
  for(const k of ['wind','frost'] as const){
    if(typeof input[k]!=='boolean')throw Error('Expected a switch')
    p[k]=input[k]
  }
  for(const [id,value] of Object.entries(input.trees)){
    const tree=data.trees.find(t=>t.id===id)
    if(!tree)throw Error('Unknown tree')
    if(!isRecord(value))throw Error('Unknown tree setting')
    const out:TreeControls=p.trees[id]={}
    for(const [k,v] of Object.entries(value)){
      if(hasLayer(k)&&typeof v==='boolean')out[k]=v
      else if(k==='offset')out[k]=range(v,-20,20)
      else if(k==='removed'&&Array.isArray(v)&&v.length<=20000){
        out.removed=[...new Set(v.map((key:unknown)=>{
          const [style,layer,index,part,rest]=String(key).split('/')
          const stock=data.stock[(style==='voxel'?'block-':'')+tree.stock]
          if(!['voxel','natural'].includes(style)||!hasLayer(layer)||typeof key!=='string'||!/^\d+$/.test(index)||String(+index)!==index
            ||part!==undefined&&(!['falling','litter'].includes(layer)||!['petal','leaf'].includes(part))
            ||part==='petal'&&tree.species!=='sakura'
            ||+index>=stock.anchors.length||rest!==undefined)throw Error('Unknown attachment')
          return key
        }))]
      }else throw Error('Unknown tree setting')
    }
  }
  return p
}
export function season(tree:Pick<AnnualTree,'id'|'species'|'seed'>,plan:Pick<Plan,'trees'|'day'|'climate'>){
  const cfg=plan.trees[tree.id]??{}
  const day=plan.day-(cfg.offset??0)
  const sample=(d:number)=>phenology(tree.species,d,plan.climate,tree.seed)
  const s=sample(day)
  // Petal carpet outlasts the final release by about ten days.
  const carpet=(s.petals+sample(day-3).petals+sample(day-7).petals+sample(day-10).petals)*.31
  return {...s,carpet}
}
export function openFraction(amount:number,rank:number,width=.37){
  return smooth((amount-rank*(1-width))/width)
}
