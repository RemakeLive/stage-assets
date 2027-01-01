import type {Definition as CostaDefinition} from '../../sdk/shared/types.mjs'
// Nido • fixtures face +Z, finished floor at y=0 and wall at z=0.
import { basin } from './nido-bath-vanity.mjs'
import { shower } from './nido-bath-shower.mjs'
import { toilet } from './nido-bath-wc.mjs'
import { towel } from './nido-bath-towel.mjs'

export const nidoBath:CostaDefinition[] = [
  ['costa-nido-basin', 'Nido · pedestal basin and mirror', 'Furniture', basin, { height: 0 }],
  ['costa-nido-toilet', 'Nido · wall-hung washlet', 'Furniture', toilet, { height: 0 }],
  ['costa-nido-shower', 'Nido · walk-in rain shower', 'Furniture', shower, { height: 0 }],
  ['costa-nido-towel', 'Nido · heated towel rail', 'Furniture', towel, { height: 0 }],
]
