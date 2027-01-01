import type {ModelEntry} from '../../sdk/shared/types.mjs'
import type {CatalogAsset,Tour} from '../catalog-contract.mjs'
import type {Group} from 'three'

export interface Recipe {
  species:string; voxel:boolean; seed:number; height:number
  season:string; branching:number; fullness:number; color?:string; lite?:boolean
}
export interface Tree {id:string;name:string;recipe:Recipe}
export interface BotanicalEntry extends ModelEntry {recipe?:Recipe}
export interface Model {entry:BotanicalEntry;glb:Buffer}
export interface RawModel {entry:BotanicalEntry;glb:Uint8Array}
export type Catalog={assets:BotanicalEntry[]; projects:Tour[]}
export type SourceCatalog={assets:CatalogAsset[]}
export type Plant=[id:string,x:number,y:number,z:number,yaw:number,scale:number]
export interface Key {at:number;position:number[];rotation:number[];scale:number[];interpolation?:string}
export interface ObjectRow {
  id:string;name:string;kind:string;position:number[];rotation?:number[];scale?:number[]
  keys?:Key[];glb?:string;parent?:string
}
export interface Shot {at:number;from:number[];to:number[];fov:number;cut?:boolean}
export interface ParkProps {
  actors:unknown[];objects:ObjectRow[];shots:Shot[];lighting:{exposure:number;fill:number}
  atmosphere:{sky:string;horizon:string;fogColor:string;sunColor:string;sunPower:number;fogNear:number;fogFar:number;floor:boolean}
  shaderPack?:{version:number;name:string;varying:string;fragment:string}
}
export interface CameraDocument {
  name:string
  width:number;height:number;background:string
  scenes:{duration:number;layers:{name:string;props:ParkProps}[]}[]
}
export interface Branch {parent:number;anchor:number[];radius:number;length:number}
export interface Limb extends Branch {root:Group; tips:number[][]}
export interface Breeze {
  models:Record<string,string>;rigs:{plant:Plant;parts:Branch[];file:string}[]
  sources:number[][];tips:[number,number,number[]][]
  static:(ObjectRow&{file:string})[];shots:Shot[]
}
export type ParkExport={entry:Tour&{placementBytes:number;triangles:number;draws:number};bytes:Buffer}
export interface Validation {validateBytes(input:Uint8Array):Promise<{issues:{numErrors:number;numWarnings:number;messages:unknown[]}}>;version():string}
export interface Package {dependencies:{three:string};devDependencies:{vite:string}}
export interface Manifest {models:Omit<BotanicalEntry,'preview'>[];projects:Tour[]}
export interface Seed extends Omit<Partial<Recipe>,'color'> {
  color?:string|number|null;sites?:number[][];outward?:(number[]|null)[]
}
export type GardenRow=Pick<BotanicalEntry,'id'|'name'|'model'|'sha256'|'triangles'|'draws'|'placement'|'recipe'>
export interface Garden {assets:GardenRow[]}
export interface GardenModel {entry:GardenRow;glb:Buffer}
type GLBLayout=Parameters<typeof import('../accessor.mjs').accessor>[0]
export interface TestGLB extends GLBLayout {
  meshes:{primitives:{attributes:Record<string,number>;material:number;indices:number}[]}[]
  materials:{name:string;alphaMode?:string;normalTexture?:unknown;extras?:{tile?:string};pbrMetallicRoughness:{
    roughnessFactor?:number;metallicFactor?:number;baseColorTexture:{index:number};metallicRoughnessTexture?:unknown
  }}[]
  textures:{source:number;sampler:number}[]
  extensionsRequired?:string[]; nodes:{name?:string}[];images:{bufferView:number;mimeType:string;name?:string;uri?:string}[]
  samplers:{magFilter:number}[]
}
