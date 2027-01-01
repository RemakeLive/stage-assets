import type { Detail as CostaDetail, Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
// Alto · glulam portal frame, warm roof and folded metal rainwater goods.
// Datum is the finished floor. X measures across the gable, +Z faces the valley.
import { group, box, cyl, m, pi } from './villa-kit.mjs'
import { finish } from './street-kit.mjs'
import { drainage } from './alto-roof-water.mjs'

const smoked = finish('Smoked cedar', 0x9b5e38, 0.53, 0, 'oak')
const sapwood = finish('Smoked cedar lamina', 0xa56640, 0.56, 0, 'oak')
const honey = finish('Amber cedar soffit', 0xd9a570, 0.57, 0, 'oak')
const heart = finish('Quarter sawn cedar', 0xcd9461, 0.59, 0, 'oak')
const iron = finish('Blackened cleat', 0x3b3732, 0.42, 0.49)
const slate = finish('Charcoal zinc', 0x42474b, 0.47, 0.47)
const weld = finish('Folded seam', 0x52585a, 0.39, 0.53)
const ridge = 1.5
const eave = 8.25
const rear = -5.35,
  front = 5.7,
  span = front - rear,
  mid = (front + rear) / 2
export const soffit = (x: number) => 5.5 - (Math.abs(x - ridge) * 2.26) / (x < ridge ? 8.4 : 5.4)

// Change only the height of each end of the prism. Both halves retain
// vertical, mating mitres at the ridge and square plumb cuts at the eaves.
function pitched(
  g: CostaObject3D,
  material: CostaMaterial,
  x0: number,
  x1: number,
  base: number,
  height: number,
  z: number,
  depth: number,
) {
  const x = (x0 + x1) / 2,
    datum = soffit(x)
  const b = box(g, material, x, datum + base + height / 2, z, Math.abs(x0 - x1), height, depth)
  const p = b.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const px = x + p.getX(i)
    p.setY(i, p.getY(i) + soffit(px) - datum)
  }
  b.geometry.computeVertexNormals()
  return b
}

function frame(root: CostaGroup, lite: CostaDetail = false) {
  const timber = group(root, 'Cedar posts and ring beams')
  const shoes = group(root, 'Post shoes and girder cleats')
  for (const s of [-1, 1]) {
    const z = s * 3.9
    for (const x of [-6.9, s < 0 ? -4 : -3, ridge, 6.9]) {
      box(timber, smoked, x, 1.528, z, 0.202, 2.944, 0.202, lite ? 0 : 0.003)
      box(shoes, iron, x, 0.028, z, 0.217, 0.056, 0.217)
      if (lite) continue
      // A saddle protects the post end from splash. Two flanges and
      // socket bolts secure the cross-head above the timber shoulders.
      const corner = Math.abs(x) > 6
      for (const side of [-1, 1]) {
        if (corner && side !== s) continue
        box(shoes, iron, x, 0.106, z + side * 0.106, 0.168, 0.105, 0.012)
        box(shoes, iron, x, 2.988, z + side * 0.108, 0.104, 0.296, 0.012)
        box(shoes, iron, x, 3.119, z + side * 0.109, corner ? 0.163 : 0.335, 0.106, 0.012)
        for (const [dx, y] of [
          [0, 0.107],
          [0, 2.896],
          [-0.122, 3.119],
          [0.122, 3.119],
        ] as const) {
          cyl(
            shoes,
            m.brass,
            x + (corner ? dx * 0.4 : dx),
            y,
            z + side * 0.121,
            0.016,
            0.014,
            0.016,
            6,
          ).rotation.x = pi / 2
        }
      }
    }
    box(timber, smoked, ridge, 4.37, z, 0.16, 2.26, 0.16)
    box(shoes, iron, ridge, 3.285, z, 0.177, 0.09, 0.177)
    const layers = lite ? 1 : 5
    for (let i = 0; i < layers; i++) {
      box(
        timber,
        i % 2 ? sapwood : smoked,
        0,
        3 + ((i + 0.5) * 0.24) / layers,
        z,
        14.01,
        0.24 / layers,
        0.206,
      )
    }
    box(timber, smoked, s * 6.9, 3.12, 0, 0.202, 0.24, 7.594)
  }
}

function lining(g: CostaObject3D, lights: CostaObject3D, side: number, lite?: CostaDetail) {
  const edge = eave * side
  // 1.2 m nominal framing bays. The last two exposed rafters double as
  // bargeboards. Splayed downlights follow the ceiling normal.
  const bays = 9,
    rafter = 0.135,
    step = (span - rafter) / bays
  const angle = Math.atan((soffit(edge) - 5.5) / (edge - ridge))
  pitched(g, lite ? honey : m.walnut, ridge, edge - side * 0.012, 0.048, 0.202, mid, span - 0.04)
  for (let i = 0; i <= bays; i++) {
    const z = rear + rafter / 2 + i * step
    pitched(g, smoked, ridge, edge, 0, 0.24, z, rafter)
    if (i === bays) continue
    pitched(g, smoked, ridge, ridge + side * 0.08, 0, 0.053, z + step / 2, step - rafter)
    if (lite) continue
    const boards = 6,
      width = (step - rafter) / boards
    for (let b = 0; b < boards; b++) {
      const pz = z + rafter / 2 + (b + 0.5) * width
      // Slip joints stagger across adjacent rows.
      const cuts = side < 0 ? 3 : 2
      for (let c = 0; c < cuts; c++) {
        const seam = (k: number) =>
          k === 0
            ? ridge + side * 0.08
            : k === cuts
              ? edge
              : ridge + (edge - ridge) * (k / cuts + (((i + b + k) % 3) - 1) * 0.046)
        pitched(
          g,
          (i + c + b) % 3 ? honey : heart,
          seam(c) + side * 0.003,
          seam(c + 1) - side * 0.003,
          0.022,
          0.03,
          pz,
          width - 0.005,
        )
      }
    }
  }
  for (const x of side < 0 ? [-5.78, -3.5, -1.22, 0.92] : [2.94, 5.51]) {
    for (const z of [-4.695, 4.962]) {
      const fitting = group(lights, 'Downlight', x, soffit(x) + (lite ? 0.048 : 0.022), z)
      fitting.rotation.z = angle
      cyl(fitting, iron, 0, -0.024, 0, 0.107, 0.052, 0.107, lite ? 6 : 16)
      cyl(fitting, m.lamp, 0, -0.054, 0, 0.072, 0.008, 0.072, lite ? 6 : 16)
      if (!lite) cyl(fitting, m.brass, 0, -0.05, 0, 0.092, 0.007, 0.092, 16)
    }
  }
}

function standingSeam(g: CostaObject3D, side: number, lite?: CostaDetail) {
  const edge = eave * side,
    joint = span / 24
  // Drip lip at the low end. Seams run down both pitches, never across
  // the falling water. The pan continues over the eaves into the trough.
  pitched(g, slate, ridge, edge + side * 0.043, 0.249, 0.031, mid, span)
  pitched(g, weld, edge + side * 0.037, edge + side * 0.046, 0.221, 0.056, mid, span)
  for (let i = 0; i <= 24; i++) {
    const z = rear + i * joint
    pitched(g, weld, ridge, edge + side * 0.034, 0.279, 0.042, z, lite ? 0.025 : 0.013)
    if (!lite) pitched(g, slate, ridge, edge + side * 0.034, 0.316, 0.014, z, 0.029)
  }
  // Turn the verge flashing down over the bargeboard, exposing the cedar.
  for (const s of [-1, 1]) {
    const z = s > 0 ? front : rear
    pitched(g, slate, ridge, edge, 0.164, 0.164, z + s * 0.015, 0.041)
    if (!lite) pitched(g, weld, ridge, edge, 0.158, 0.02, z + s * 0.023, 0.046)
  }
  // Cleats join the bargeboard halves across the ridge mitre.
  if (!lite)
    for (const end of [-1, 1]) {
      const z = end > 0 ? front : rear
      pitched(g, iron, ridge, ridge + side * 0.292, 0.023, 0.104, z + end * 0.007, 0.015)
      for (const distance of [0.068, 0.217]) {
        const x = ridge + side * distance
        cyl(g, m.brass, x, soffit(x) + 0.074, z + end * 0.022, 0.016, 0.016, 0.016, 6).rotation.x =
          pi / 2
      }
    }
  // A dark insect mesh upstand under a vented, overhanging weather cap.
  pitched(g, iron, ridge, ridge + side * 0.202, 0.279, 0.101, mid, span + 0.068)
  pitched(g, weld, ridge, ridge + side * 0.306, 0.377, lite ? 0.036 : 0.026, mid, span + 0.111)
  pitched(g, weld, ridge + side * 0.29, ridge + side * 0.308, 0.346, 0.047, mid, span + 0.111)
  if (!lite)
    for (let i = 0; i < 12; i++) {
      const z = rear + i * 2 * joint + 0.025
      pitched(g, slate, ridge, ridge + side * 0.308, 0.402, 0.011, z, 0.031)
    }
}

function roof(root: CostaGroup, lite: CostaDetail = false) {
  const timber = group(root, 'Laminated rafters and cedar lining')
  const lights = group(root, 'Eave downlights')
  const zinc = group(root, 'Zinc pans and ventilated ridge')
  for (const s of [-1, 1]) {
    lining(timber, lights, s, lite)
    standingSeam(zinc, s, lite)
  }
}
function rain(root: CostaGroup, lite: CostaDetail = false) {
  drainage(root, lite, soffit)
}

export const altoRoof: CostaDefinition[] = [
  ['costa-alto-frame', 'Alto · glulam frame', 'Buildings', frame, { height: 0 }],
  ['costa-alto-roof', 'Alto · asymmetric standing seam roof', 'Buildings', roof, { height: 0 }],
  ['costa-alto-rain', 'Alto · box gutters and downpipes', 'Buildings', rain, { height: 0 }],
]
