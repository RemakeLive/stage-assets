import type {Definition as CostaDefinition} from '../../sdk/shared/types.mjs'
import {buildRight} from './lumbre-day-kitchen.mjs'
import {buildLeft} from './lumbre-day-salon.mjs'
export const day:CostaDefinition[]=[
  ['costa-lumbre-salon','Lumbre · living and music room','Furniture',buildLeft],
  ['costa-lumbre-kitchen','Lumbre · kitchen and dining','Furniture',buildRight],
]
