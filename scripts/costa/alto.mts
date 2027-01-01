import type { Group as CostaGroup } from 'three'
import { altoRoof } from './alto-roof.mjs'
import { altoLand } from './alto-land.mjs'
import { altoDeck } from './alto-deck.mjs'
import { altoShell } from './alto-shell.mjs'
import { altoFixtures } from './alto-fixtures.mjs'
import { altoValley } from './alto-valley.mjs'
import { altoPlan, phases } from './alto-plan.mjs'
import { nido } from './nido.mjs'
import { dining } from './villa-social.mjs'
import { bakeRooms } from './bake-rooms.mjs'

const modules = [...altoLand, ...altoShell, ...altoRoof, ...altoDeck, ...altoFixtures, altoValley]
const recipes = new Map([...modules, ...nido].map(([id, , , fn]) => [id.slice(6), fn]))
recipes.set('dining', dining)
const zones = new Map(phases.flatMap(([label, , , , list]) => list.map(([id]) => [id, label])))
function medium(root: CostaGroup) {
  bakeRooms(root, recipes, altoPlan, (id, x, y, z) =>
    zones.get(id) === 'Equipamiento' ? (x > 1 ? (z < 0 ? 'Spa' : 'Suite') : 'Salon') : zones.get(id)!,
  )
}
function distant(root: CostaGroup) {
  const facade = altoPlan.filter(
    ([id]) =>
      zones.get(id) !== 'Equipamiento' ||
      ['alto-grill', 'alto-chaises', 'nido-curtains', 'nido-sofa', 'nido-bed'].includes(id),
  )
  bakeRooms(root, recipes, facade, () => 'Exterior')
}
export const alto: import('./contracts.mjs').CostaDefinition[] = [
  ...modules,
  [
    'costa-alto-medium',
    'Alto · furnished hillside villa',
    'Buildings',
    medium,
    { source: 'costa-alto', level: 'medium', height: 0 },
  ],
  [
    'costa-alto-distant',
    'Alto · landscape silhouette',
    'Buildings',
    distant,
    { source: 'costa-alto', level: 'distant', height: 0 },
  ],
]
