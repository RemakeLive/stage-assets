import {nido} from '../../scripts/costa/nido.mjs'
import {kiriGarden} from '../../scripts/costa/kiri-garden.mjs'
import {kiriSpa} from '../../scripts/costa/kiri-spa.mjs'
import {house} from '../../scripts/costa/kiri-house.mjs'
import {altoFixtures} from '../../scripts/costa/alto-fixtures.mjs'
import {dining} from '../../scripts/costa/villa-social.mjs'

// Only include reusable modules with suitable survey anchors.
export const library=[
  ...nido.filter(([id])=>!['costa-nido-flat','costa-nido-shell'].includes(id)),
  ...kiriGarden,...kiriSpa,...house.filter(([id])=>id==='costa-kiri-cocoon'),
  ...altoFixtures.filter(([id])=>id==='costa-alto-hearth'),
  ['costa-dining','Mirador dining for four','Furniture',dining],
]
