import type { Definition as CostaDefinition, Part as CostaPart } from '../../sdk/shared/types.mjs'
// Patio Sur. The paving and avenue share the survey origin with the buildings.
// The generous central strip and the cross aisle below the offices stay clear.
import { court, crossing } from './patio-land-paving.mjs'
import { jacaranda, bed } from './patio-land-garden.mjs'
import { rill, lamps } from './patio-land-light.mjs'

export const patioLand: CostaDefinition[] = [
  ['costa-patio-court', 'Patio Sur · limestone courtyard', 'Landscape', court, { height: 0 }],
  ['costa-patio-crossing', 'Patio Sur · avenue crossing', 'Streets', crossing, { height: 0 }],
  [
    'costa-patio-jacaranda',
    'Patio Sur · flowering jacaranda and seat',
    'Landscape',
    jacaranda,
    { height: 0 },
  ],
  ['costa-patio-rill', 'Patio Sur · cascade fountain', 'Landscape', rill, { height: 0 }],
  ['costa-patio-bed', 'Patio Sur · clipped corner garden', 'Landscape', bed, { height: 0 }],
  ['costa-patio-lamps', 'Patio Sur · lantern walk', 'Streets', lamps, { height: 0 }],
]
export const patioLandPlan: CostaPart[] = [
  ['patio-court', 0, 0, 0, 0],
  ['patio-crossing', 0, 0, 0, 0],
  ['patio-lamps', 0, 0, 0, 0],
  ['patio-rill', -5.66, 0, 6.24, 0],
  ['patio-bed', 5.66, 0, 6.24, -90],
  ['patio-bed', -8.88, 0, 11.29, 180],
  ['patio-jacaranda', -10.78, 0, 6.24, 90],
  ['patio-jacaranda', 10.78, 0, 6.24, -90],
  ['patio-jacaranda', -19.79, 0, 11.1, 169],
  ['patio-jacaranda', 19.79, 0, 11.1, 191],
  ['patio-jacaranda', -16.9, 0, -12.52, 30],
  ['patio-jacaranda', 16.9, 0, -12.52, -30],
]
