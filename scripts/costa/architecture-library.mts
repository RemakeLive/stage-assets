import type {Definition} from '../../sdk/shared/types.mjs'
import type {Context} from '../../sdk/architecture/types.mjs'
import {nido} from './nido.mjs'
import {kiriGarden} from './kiri-garden.mjs'
import {kiriSpa} from './kiri-spa.mjs'
import {house} from './kiri-house.mjs'
import {altoFixtures} from './alto-fixtures.mjs'
import {dining} from './villa-social.mjs'

import {solCars} from './sol-cars.mjs'
import {street,vehicle} from './trazo-street.mjs'
import {hills} from './kiri-hills.mjs'
import {style} from './export-core.mjs'

// Only include reusable modules with suitable survey anchors.
export const library:Definition[]=[
  ...nido.filter(([id])=>!['costa-nido-flat','costa-nido-shell'].includes(id)),
  ...kiriGarden,...kiriSpa,...house.filter(([id])=>id==='costa-kiri-cocoon'),
  ...altoFixtures.filter(([id])=>id==='costa-alto-hearth'),
  ['costa-dining','Mirador dining for four','Furniture',dining],
]

// Collection decisions live with their recipes. The SDK only needs a list
// of optional models and a set of part IDs to retain for the camera.
export const context:Context={
  style,
  hero:new Set(['entrance','loggia','flight','canopy','costa-kiri-acer','costa-kiri-cocoon',
    'costa-nido-bed','costa-nido-sofa','costa-nido-sink','costa-nido-range','costa-kiri-tokonoma']),
  surroundings({recipe,items}){
    if(recipe.setting==='street'){
      const savia=solCars.find(d=>d[0]===vehicle.id)
      if(!savia)throw Error('Missing vehicle '+vehicle.id)
      return [
        {id:'street',definition:['alameda-street','Alameda','Landscape',street,{height:0}]},
        {id:'savia',definition:savia,position:vehicle.position,rotation:vehicle.rotation},
      ]
    }
    if(items.some(i=>i.ref==='costa-kiri-site'&&i.at.every(v=>v===0)&&!i.yaw))
      return [{id:'hills',definition:['trazo-context','Colinas','Landscape',hills,{height:0}]}]
    return []
  }
}
