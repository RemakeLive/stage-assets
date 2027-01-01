import type { XYZ } from '../../src/catalog.js'
export interface Frame {
  width?: number
  height?: number
  direction?: XYZ
  target?: XYZ
  zoom?: number
  distance?: number
  format?: string
  quality?: number
  rim?: boolean
  orbit?: boolean
}
declare global {
  interface Window {
    openAnimal: (path: string) => Promise<void>
    frameAnimal: (options: Frame) => string
  }
}
export type Specimen = {
  key: string
  name: string
  species: string
  category: string
  coat?: string
  direction: XYZ
  closeup: Frame
}
export interface Recipe {
  species: string
  lod: string
  seed: number
  coat?: string
  girth?: number
  blaze?: boolean
  headColor?: string
  breastColor?: string
  thickness?: number
  vermilion?: string
  palette?: string[]
  iris?: string
  size?: number
  build?: string
}
export interface Entry {
  model: string
  recipe: Recipe
  sha256: string
  size: number[]
  bytes: number
  triangles: number
  texels: number
  draws: number
}
export interface Full extends Entry {
  id: string
  species: string
  name: string
  style: string
  license: string
  metersPerUnit: number
  direction: XYZ
  closeup: Frame
  preview: string
}
export type Row = Full & { compact: Entry }
