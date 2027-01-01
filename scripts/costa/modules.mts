import type { Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import { stair, rail } from './modules-stair.mjs'
import { pivotDoor, window } from './modules-opening.mjs'
import { island } from './modules-island.mjs'
import { vanity } from './modules-vanity.mjs'

export const modules: CostaDefinition[] = [
  ['costa-stair', 'Mirador · open stair flight', 'Architecture', stair],
  ['costa-rail', 'Mirador · glass balustrade', 'Architecture', rail],
  ['costa-window', 'Mirador · sliding picture window', 'Architecture', window],
  ['costa-door', 'Mirador · pivot entrance', 'Architecture', pivotDoor],
  ['costa-vanity', 'Mirador · double vanity', 'Furniture', vanity],
  ['costa-island', 'Mirador · chef’s island', 'Furniture', island],
]
