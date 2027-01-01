// SPDX-License-Identifier: MIT
import type { Vector3, Quaternion } from 'three'
import type { GLBDocument, Transform, Node } from '../types.mjs'

export type Action = 'walk' | 'trot' | 'run' | 'idle' | 'rest' | 'turn'
export type Place = (index: number, point: Vector3, rotation: Quaternion, scale?: number[]) => void
export interface Limb {
  name: string
  hip: number
  origin: Vector3
  height: number
}
export interface SingleLeg extends Limb {
  single: (origin: Vector3, target: Vector3, place: Place) => void
}
export interface JointedLeg extends Limb {
  single?: never
  shin: number
  foot: number
  proximal: Vector3
  distal: Vector3
  bend: number
  sole: number
}
export type Leg = SingleLeg | JointedLeg
export type BindNode = Node & Transform
export interface Anatomy {
  json: { nodes: BindNode[] }
  root: Vector3
  base: Vector3
  body: number
  head: number
  tail: number
  neck: number
  legs: Leg[]
  joints: number[]
  followBody?: number[]
  followHead?: number[]
}
export interface Prepared extends Anatomy {
  source: Uint8Array<ArrayBuffer>
  json: GLBDocument & { nodes: BindNode[] }
  legs: JointedLeg[]
}
export interface SolverOptions {
  species?: string
  turnAngle?: number
}
export interface Stride {
  name: string
  duration: number
  distance: number
  angle: number
}
export interface Contact {
  planted: boolean
  point: number[]
}
export interface Solution {
  nodes: Transform[]
  contacts: Record<string, Contact>
}
export interface Solver extends Anatomy {
  species: string
  clip: (action: Action) => Stride
  events: (action: Action) => number[]
  sample: (action: Action, time: number, options?: { travel?: boolean }) => Solution
}
export type PreparedSolver = Prepared & Solver

export interface StageRig {
  source: Uint8Array
  joints: number[]
  clip: (action: Action) => { duration: number }
  sample: (action: Action, time: number, options: { travel: boolean }) => { nodes: Transform[] }
  events?: (action: Action) => number[]
}
export interface StageOptions {
  fps?: number
  cycles?: number
  travel?: boolean
  id?: string
}
export interface TransformKey {
  at: number
  position: number[]
  rotation: number[]
  scale: number[]
  interpolation: 'linear'
}
interface Entity {
  id: string
  name: string
}
export interface RootGroup extends Entity {
  kind: 'group'
  position: number[]
  keys?: never
}
export interface JointGroup extends Entity {
  kind: 'group'
  parent: string
  keys: TransformKey[]
  position?: number[]
  rotation?: number[]
  scale?: number[]
}
export interface RigidModel extends Entity {
  kind: 'model'
  parent: string
  position: number[]
  glb: string
  keys?: never
}
export type StageObject = RootGroup | JointGroup | RigidModel
export interface StageScene {
  actors: never[]
  objects: StageObject[]
  shots: { at: number; from: number[]; to: number[]; fov: number }[]
}
