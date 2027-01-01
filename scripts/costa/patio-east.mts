import type { Definition as CostaDefinition, Part as CostaPart } from '../../sdk/shared/types.mjs'
// Local X follows the length of Forma and +Z looks out to the plaza.
// The storefront and the cycle station have independent local origins.
import { atelier } from './patio-east-shell.mjs'
import { reception, desks, maquette } from './patio-east-studio.mjs'
import { rental, trike } from './patio-east-hub.mjs'
export const patioEast: CostaDefinition[] = [
  ['costa-patio-atelier', 'Patio Sur · Forma studio', 'Buildings', atelier, { height: 0 }],
  ['costa-patio-materials', 'Patio Sur · material library', 'Furniture', reception, { height: 0 }],
  ['costa-patio-desks', 'Patio Sur · drawing office', 'Furniture', desks, { height: 0 }],
  ['costa-patio-maquette', 'Patio Sur · contour model', 'Furniture', maquette, { height: 0 }],
  ['costa-patio-dock', 'Patio Sur · cycle station', 'Buildings', rental, { height: 0 }],
  ['costa-patio-carga', 'Patio Sur · cargo tricycle', 'Furniture', trike, { height: 0 }],
]
export const patioEastPlan: CostaPart[] = [
  ['patio-atelier', 20, 0, 0, -90],
  ['patio-materials', 20, 0, 0, -90],
  ['patio-desks', 20, 0, 0, -90],
  ['patio-maquette', 18.48, 0, 5.43, -90],
  ['patio-dock', 10.5, 0, 11.825, 0],
  ['patio-carga', 12.492, 0, 11.94, -67],
]
