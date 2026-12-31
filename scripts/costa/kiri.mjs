import {house} from './kiri-house.mjs'
import {kiriSpa} from './kiri-spa.mjs'
import {kiriRoof} from './kiri-roof.mjs'
import {kiriGarden} from './kiri-garden.mjs'
import {layers,kiriPlan} from './kiri-plan.mjs'
import {nido} from './nido.mjs'
import {dining} from './villa-social.mjs'
import {bakeRooms} from './bake-rooms.mjs'
const parts=[...house,...kiriGarden,...kiriSpa,...kiriRoof]
export const recipes=new Map([...parts,...nido].map(([id,,,fn])=>[id.slice(6),fn]))
recipes.set('dining',dining)
export const compact=(name,list)=>root=>bakeRooms(root,recipes,list,()=>name)
const medium=root=>bakeRooms(root,recipes,kiriPlan,id=>id.startsWith('nido-')?'Interiors':'Garden house')
const distant=root=>bakeRooms(root,recipes,[0,1,5,6,7,8].flatMap(i=>layers[i][1]),
  ()=>'Silhouette','distant')
export const kiri=[...parts,
  ['costa-kiri-medium','Kiri · furnished courtyard house','Buildings',medium,{source:'costa-kiri',height:0,level:'medium'}],
  ['costa-kiri-distant','Kiri · garden silhouette','Buildings',distant,{source:'costa-kiri',height:0,level:'distant'}],
]
