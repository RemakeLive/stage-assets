import type {MeshStandardMaterial} from 'three'
import type {Definition, Placement, XYZ} from '../shared/types.mjs'

export type Opening = {kind:'window'|'door'|'slider'|'passage';x:number;width:number;height:number;sill:number}
export type Wall = {type:'wall';width:number;height:number;depth:number;cladding:'plaster'|'timber'|'stone'|'fins';openings:Opening[]}
export type Floor = {type:'floor';width:number;depth:number;thickness:number;finish:'boards'|'tile'|'stone';void?:{x:number;z:number;width:number;depth:number}}
export type Roof = {type:'roof';width:number;depth:number;thickness:number;style:'flat'|'butterfly';overhang:number}
export type Stair = {type:'stair';width:number;rise:number;run:number;steps:number}
export type Rail = {type:'rail';width:number;height:number;style:'glass'|'pickets'}
export type Part = Wall | Floor | Roof | Stair | Rail
export type ColorKey = 'plaster'|'timber'|'shade'|'stone'|'metal'|'trim'|'accent'|'floor'
export type Colors = Partial<Record<ColorKey,string>>
export type Palette = Record<ColorKey|'glass'|'glow',MeshStandardMaterial>
export interface Item {id:string;ref:string;at:XYZ;yaw?:number;exterior?:boolean}
export interface Shot {name:string;ms:number;from:XYZ;end:XYZ;to:XYZ;focus?:XYZ;fov:number}
export interface Recipe {
  version:1;setting?:'garden'|'street';id:string;name:string;colors:Colors;parts:Record<string,Part>
  rooms:{id:string;origin:XYZ;yaw?:number;items:Item[]}[]
  assembly:{start:number;step:number;lift:number;order:string[]}
  lights:{at:XYZ;color:string;intensity:number}[]
  shots:Shot[]
  variants?:{id:string;name:string;colors:Colors;move:Pick<Item,'id'|'at'|'yaw'>[];roof?:Roof['style']}[]
}
export interface Resolved {recipe:Recipe;items:(Item & {room:string;yaw:number})[];duration:number}
export interface Context {
  style?:string
  hero?:ReadonlySet<string>
  surroundings?:(plan:Resolved)=>{id:string;definition:Definition;position?:XYZ;rotation?:XYZ}[]
}
export interface Options {library?:Definition[];context?:Context;variant?:string}
export interface Plan extends Resolved {
  id:string;name:string;context?:Context
  sources:ReadonlyMap<string,Definition>
  definitions:Definition[]
  used:Definition[]
  placements:(rows:{id:string;placement?:XYZ}[])=>Placement[]
}
export interface Issue {id:string;level:'error'|'warning';message:string}
export interface Bounds {pivot:XYZ;size:XYZ}
export type Cut = Pick<Opening,'kind'|'sill'> & {a:number;b:number;top:number}
