import type {Definition} from "../../sdk/shared/types.mjs"
import type {Group as CostaGroup} from 'three'
import {bakeRooms} from './bake-rooms.mjs'
import {nidoBath} from './nido-bath.mjs'
import {nidoKitchen} from './nido-kitchen.mjs'
import {nidoSoft} from './nido-soft.mjs'
import {nidoEnvelope} from './nido-envelope.mjs'
import {nidoPlan} from './nido-plan.mjs'
import {dining} from './villa-social.mjs'

const parts=[...nidoEnvelope,...nidoKitchen,...nidoBath,...nidoSoft]
const recipes=new Map(parts.map(([id,,,fn])=>[id.slice(6),fn]))
recipes.set('dining',dining)

// Keep the silhouette and every placement. Separate finishes by room so
// looking into the spa does not submit every piece of bedroom furniture.
function compact(root:CostaGroup){
  bakeRooms(root,recipes,nidoPlan,(slug,x,y,z)=>
    slug==='nido-shell'||slug==='nido-slider'||slug==='nido-veranda'?'Envelope':
      z>4.1?'Terrace':x>1?z<-.5?'Spa':'Suite':z<0?'Kitchen':'Salon')
}
export const nido:Definition[]=[...parts,
  ['costa-nido-flat','Nido · furnished apartment','Buildings',compact,{source:'costa-nido',height:0,level:'medium'}],
]
