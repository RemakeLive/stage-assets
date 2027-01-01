import type {Group} from 'three'
export type XYZ = [number,number,number]
export type Detail = boolean|'distant'
export type Builder = (root: Group, lite?: Detail)=>void
export type Definition = [id:string,name:string,category:string,build:Builder,anchor?:{height:number;level?:string;source?:string}]
export type Part = [slug:string,x:number,y:number,z:number,yaw?:number]
export interface Placement {name?:string; asset:string; position:XYZ; rotation:XYZ; scale:XYZ}
export interface ModelEntry {
  id: string; name: string; category: string; style: string; unit: string
  metersPerUnit: number; license: string; model: string; preview: string
  bytes: number; triangles: number; draws: number; size: XYZ
  sha256?: string; modular?: string; placement?: XYZ; lod?: {source?:string;level:string;position:XYZ}
}
export function must<T>(v:T|null|undefined,label:string):T {
  if(v==null)throw Error('Missing '+label)
  return v
}
