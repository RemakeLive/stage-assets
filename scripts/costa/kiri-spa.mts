import type {Definition as CostaDefinition,Part as CostaPart} from '../../sdk/shared/types.mjs'
import {ofuro} from './kiri-spa-ofuro.mjs'
import {wash} from './kiri-spa-wash.mjs'
import {tokonoma} from './kiri-spa-alcove.mjs'

export const kiriSpa:CostaDefinition[]=[
  ['costa-kiri-ofuro','Kiri · hinoki soaking bath','Furniture',ofuro,{height:0}],
  ['costa-kiri-wash','Kiri · bathing ritual','Furniture',wash,{height:0}],
  ['costa-kiri-tokonoma','Kiri · illuminated tokonoma','Furniture',tokonoma,{height:0}],
]
// Local X follows the length of the east window. The low stool, wash pail
// and towel bench are independent of the tub and its bronze water supply.
export const kiriSpaPlan:CostaPart[]=[
  ['kiri-ofuro',6.59,0,-3.416,-90],
  ['kiri-wash',6.59,0,-3.416,-90],
]
