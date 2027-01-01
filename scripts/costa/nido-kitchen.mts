import type {Definition as CostaDefinition} from '../../sdk/shared/types.mjs'
import {fridge,oven} from './nido-kitchen-towers.mjs'
import {sink} from './nido-kitchen-sink.mjs'
import {range} from './nido-kitchen-range.mjs'

// In order along a 4.65 m run. All are authored about the centre of the back
// edge, so adjacent sides meet when centres are half the sum of the widths apart.
export const nidoKitchen:CostaDefinition[]=[
  ['costa-nido-fridge','Nido · French-door fridge','Furniture',fridge,{height:0}],
  ['costa-nido-sink','Nido · sink and dishwasher','Furniture',sink,{height:0}],
  ['costa-nido-range','Nido · hybrid cooktop and extractor','Furniture',range,{height:0}],
  ['costa-nido-oven','Nido · oven and coffee tower','Furniture',oven,{height:0}],
]
