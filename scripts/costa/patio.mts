import type { Group as CostaGroup } from 'three'
import { patioEdge } from './patio-edge.mjs'
import * as T from 'three'
import { patioLand } from './patio-land.mjs'
import { patioEast } from './patio-east.mjs'
import { patioUpper } from './patio-upper.mjs'
import { arcadeParts } from './patio-arcade.mjs'
import { patioGround } from './patio-ground.mjs'
import { patioInside } from './patio-inside.mjs'
import { patioPlan, precincts } from './patio-plan.mjs'
import { nido } from './nido.mjs'
import { dining } from './villa-social.mjs'
import { lightMarea } from './sol-cars.mjs'
import { bakeRooms } from './bake-rooms.mjs'

const parts = [...patioLand, ...patioUpper, ...arcadeParts, ...patioGround, ...patioInside, ...patioEast]
const recipes = new Map([...parts, ...nido].map(([id, , , fn]) => [id.slice(6), fn]))
recipes.set('dining', dining)
recipes.set('marea', (g) => {
  const car = new T.Group()
  lightMarea(car)
  const b = new T.Box3().setFromObject(car, true)
  b.getCenter(car.position).negate()
  car.position.y = -b.min.y
  g.add(car)
})
const zones = new Map(precincts.flatMap(([zone, list]) => list.map(([id]) => [id, zone])))
// A rolling wagon replaces the parked car in the lightweight Stage document.
export function rehearsal(root: CostaGroup) {
  bakeRooms(
    root,
    recipes,
    patioPlan.filter(([id]) => id !== 'marea'),
    (id) => zones.get(id)!,
  )
}
function medium(root: CostaGroup) {
  bakeRooms(root, recipes, patioPlan, (id) => zones.get(id)!)
}
function distant(root: CostaGroup) {
  const omit = [
    'patio-stair',
    'patio-lift',
    'patio-post',
    'patio-library',
    'patio-landing',
    'patio-maquette',
    'patio-materials',
    'patio-desks',
    'patio-carga',
  ]
  const plan = patioPlan.filter(
    ([id]) => !omit.includes(id) && (zones.get(id) !== 'Vivienda' || id === 'nido-sash'),
  )
  bakeRooms(root, recipes, plan, () => 'District', 'distant')
}
export const patio: import('./contracts.mjs').CostaDefinition[] = [
  ...parts,
  patioEdge,
  [
    'costa-patio-medium',
    'Patio Sur · furnished district',
    'Buildings',
    medium,
    { source: 'costa-patio', level: 'medium', height: 0 },
  ],
  [
    'costa-patio-distant',
    'Patio Sur · distant district',
    'Buildings',
    distant,
    { source: 'costa-patio', level: 'distant', height: 0 },
  ],
]
