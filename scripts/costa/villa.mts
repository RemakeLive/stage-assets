import type { Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
// Fixed architecture and portable suites use the same source geometry.
// The standalone furniture can be reassembled using the exported ground pivots.
import * as T from 'three'
import { group, pi } from './villa-kit.mjs'
import { shell } from './villa-shell.mjs'
import { dining, kitchen, lounge } from './villa-social.mjs'
import { bedroom, bathroom, study } from './villa-private.mjs'

type Section = [string, string, string, (group: T.Group) => void, number?, number?, number?]
const sections: Section[] = [
  ['costa-villa-shell', 'Casa Mirador shell', 'Buildings', shell],
  ['costa-lounge', 'Mirador lounge suite', 'Furniture', lounge, -4.65, 1.05, -pi / 2],
  ['costa-kitchen', 'Mirador island kitchen', 'Furniture', kitchen],
  ['costa-dining', 'Mirador dining for four', 'Furniture', dining, -0.4, -2.55],
  ['costa-bedroom', 'Mirador bedroom suite', 'Furniture', bedroom],
  ['costa-bathroom', 'Mirador bathroom suite', 'Furniture', bathroom],
  ['costa-study', 'Mirador home office', 'Furniture', study],
]
function install(g: T.Group, [, name, , build, x = 0, z = 0, yaw = 0]: Section) {
  build(build === shell ? g : group(g, name, x, 0.33, z, yaw))
}
export const villaPlacements = sections.map<import('../../sdk/shared/types.mjs').Placement>(
  (section) => {
    const root = new T.Group()
    install(root, section)
    const bounds = new T.Box3().setFromObject(root, true)
    const center = bounds.getCenter(new T.Vector3())
    const position = [center.x, bounds.min.y, center.z].map((n) => +n.toFixed(6)) as [
      number,
      number,
      number,
    ]
    return {
      asset: section[0],
      position,
      rotation: [0, ((section[6] ?? 0) * 180) / pi, 0],
      scale: [1, 1, 1],
    }
  },
)
export const villa: CostaDefinition[] = [
  [
    'costa-villa',
    'Casa Mirador',
    'Buildings',
    (g) => sections.forEach((section) => install(g, section)),
  ],
  ...sections.map<CostaDefinition>(([id, name, category, build]) => [id, name, category, build]),
]
