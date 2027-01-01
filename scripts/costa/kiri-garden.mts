import type {Definition as CostaDefinition,Part as CostaPart} from '../../sdk/shared/types.mjs'
// Kiri • exterior survey coordinates. The floor is Y = 0. The open
// garden occupies the 4 × 4 m square at its centre. South is +Z.
import {acer} from './kiri-garden-maple.mjs'
import {court,basin} from './kiri-garden-court.mjs'
import {site,enclosure} from './kiri-garden-site.mjs'

export const kiriGarden:CostaDefinition[]=[
  ['costa-kiri-acer','Kiri · scarlet Japanese maple','Landscape',acer,{height:0}],
  ['costa-kiri-court','Kiri · inner moss garden','Landscape',court,{height:0}],
  ['costa-kiri-site','Kiri · lantern walk and stepping stones','Landscape',site,{height:0}],
  ['costa-kiri-screen','Kiri · cedar screens and trained pines','Landscape',enclosure,{height:0}],
  ['costa-kiri-basin','Kiri · stone water basin','Landscape',basin,{height:0}],
]
export const kiriGardenPlan:CostaPart[]=[
  ['kiri-acer',-.156,.079,-.039,0],
  ['kiri-court',0,0,0,0],['kiri-basin',1.057,-.143,.757,-28],
  ['kiri-site',0,0,0,0],
  ['kiri-screen',0,0,0,0],
]
