import type { Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import { bollard, charger } from './transit-power.mjs'
import { fig } from './transit-tree.mjs'
import { bicycle } from './transit-cycle.mjs'
import { shelter } from './transit-shelter.mjs'

export const transit: CostaDefinition[] = [
  ['costa-shelter', 'Canopy stop 07', 'Streets', shelter],
  ['costa-cycle', 'Marigold commuter + rack', 'Streets', bicycle],
  ['costa-fig', 'Street fig + grate', 'Landscape', fig],
  ['costa-bollard', 'Iroko light bollard', 'Streets', bollard],
  ['costa-charge', 'Curbside EV charger', 'Streets', charger],
]
