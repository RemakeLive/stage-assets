import type {Part} from "../../sdk/shared/types.mjs"
import type {Definition as CostaDefinition} from '../../sdk/shared/types.mjs'
import {canopy} from './kiri-roof-frame.mjs'
import {rain} from './kiri-roof-rain.mjs'
import {meadow} from './kiri-roof-garden.mjs'

// The rigid trays and the hanging copper cups can be animated separately.
export const kiriRoof:CostaDefinition[]=[
  ['costa-kiri-canopy','Kiri · cedar lattice roof','Architecture',canopy,{height:0}],
  ['costa-kiri-sedum','Kiri · planted roof garden','Landscape',meadow,{height:0}],
  ['costa-kiri-rain','Kiri · copper rain chains','Architecture',rain,{height:0}],
]
export const kiriRoofPlan:Part[]=kiriRoof.map(([id])=>[id.slice(6),0,0,0,0])
