import type { Object3D as CostaObject3D } from 'three'
import * as T from 'three'
import { m, pi, group, mesh, box, cyl, lathe, beam, curve } from './villa-kit.mjs'
import { clear, enamel, steel, screw } from './modules-kit.mjs'

const copper = new T.MeshStandardMaterial({
  name: 'Satin hammered copper',
  color: 0xd88c5d,
  roughness: 0.36,
  metalness: 0.64,
})

// The return is a true half-circle with an eased edge, tangent to the two
// straight edges of the stone top. The fluted cabinet follows the same centre.
function top(g: CostaObject3D) {
  const outline = new T.Shape()
  outline.moveTo(-1.195, -0.545)
  outline.lineTo(0.65, -0.545)
  outline.absarc(0.65, 0, 0.545, -pi / 2, pi / 2, false)
  outline.lineTo(-1.195, 0.545)
  outline.closePath()
  const geo = new T.ExtrudeGeometry(outline, {
    depth: 0.033,
    curveSegments: 24,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  })
  geo.rotateX(-pi / 2)
  mesh(g, m.stone, geo, 0, 0.862, 0)
  box(g, m.stone, -1.178, 0.429, 0, 0.044, 0.858, 1.1, 0.004)
  box(g, m.brass, -1.153, 0.436, 0.486, 0.007, 0.845, 0.012)
  for (const [x, y, z, w, h, d, mat] of [
    [-0.19, 0.058, 0, 1.73, 0.116, 0.784, m.frame],
    [-0.19, 0.117, 0, 1.739, 0.019, 0.805, m.brass],
    [-0.226, 0.493, -0.25, 1.853, 0.736, 0.407, m.walnut],
  ] as const)
    box(g, mat, x, y, z, w, h, d)
  cyl(g, m.frame, 0.65, 0.058, 0, 0.392, 0.116, 0.392, 44)
  cyl(g, m.brass, 0.65, 0.117, 0, 0.399, 0.019, 0.399, 44)
  cyl(g, m.walnut, 0.65, 0.49, 0, 0.446, 0.734, 0.446, 48)
  box(g, m.walnut, 0.568, 0.49, 0.197, 0.214, 0.733, 0.494)
  for (let i = 0; i <= 35; i++) {
    const a = (i * pi) / 35
    box(
      g,
      i % 5 ? m.oak : m.timber,
      0.65 + 0.451 * Math.sin(a),
      0.485,
      0.451 * Math.cos(a),
      0.027,
      0.708,
      0.029,
    ).rotation.y = a
  }
  for (let i = 0; i < 5; i++) box(g, m.oak, -0.936 + 0.354 * i, 0.49, -0.462, 0.347, 0.717, 0.031, 0.005)
}

function drawers(g: CostaObject3D, x: number) {
  box(g, m.walnut, x, 0.49, 0.193, 0.473, 0.738, 0.481)
  for (const [y, h] of [
    [0.237, 0.211],
    [0.484, 0.262],
    [0.738, 0.221],
  ] as const) {
    box(g, m.timber, x, y, 0.451, 0.461, h, 0.037, 0.006)
    for (const d of [-1, 1]) box(g, m.brass, x + 0.119 * d, y + h / 2 - 0.047, 0.483, 0.021, 0.015, 0.03)
    box(g, m.brass, x, y + h / 2 - 0.048, 0.502, 0.271, 0.02, 0.013, 0.006)
  }
}

// The low independent hinge lets the door lay flat clear of the fascia.
function oven(g: CostaObject3D, x: number) {
  const casework = group(g, 'ConvectionOven', x, 0, 0)
  box(casework, enamel, 0, 0.47, -0.039, 0.656, 0.693, 0.025)
  for (const s of [-1, 1]) {
    box(casework, m.frame, s * 0.314, 0.49, 0.198, 0.045, 0.733, 0.502)
    box(casework, m.frame, 0, 0.433 + s * 0.276, 0.616 / 3, 0.619, 0.056, 0.501)
  }
  box(casework, m.frame, 0, 0.776, 0.426, 0.668, 0.154, 0.072, 0.007)
  box(casework, enamel, 0, 0.777, 0.463, 0.618, 0.124, 0.009)
  for (const s of [-1, 1]) {
    cyl(casework, steel, s * 0.237, 0.791, 0.482, 0.033, 0.034).rotation.x = pi / 2
    cyl(casework, m.dark, s * 0.237, 0.791, 0.501, 0.027, 0.005).rotation.x = pi / 2
    box(casework, m.bone, s * 0.237, 0.807, 0.505, 0.003, 0.017, 0.003)
    for (let j = 0; j < 6; j++) {
      const a = 0.61 * j
      box(
        casework,
        steel,
        s * 0.237 + 0.044 * Math.cos(a),
        0.791 + 0.044 * Math.sin(a),
        0.471,
        0.004,
        0.004,
        0.003,
      )
    }
    box(casework, m.frame, s * 0.281, 0.186, 0.463, 0.048, 0.056, 0.047)
    screw(casework, s * 0.281, 0.186, 0.487)
  }
  for (let j = 0; j < 15; j++) box(casework, m.dark, (j - 7) * 0.023, 0.737, 0.472, 0.015, 0.009, 0.006)
  box(casework, m.lamp, 0, 0.797, 0.471, 0.078, 0.018, 0.004)
  // Bright enamel cavity with two wire racks and an embossed fan grille.
  for (const y of [0.287, 0.463]) {
    for (const z of [0.033, 0.4]) beam(casework, steel, [-0.286, y, z], [0.286, y, z], 0.006, 0.006, 6)
    for (let i = 0; i < 13; i++)
      beam(casework, steel, [(i - 6) * 0.045, y, 0.026], [(i - 6) * 0.045, y, 0.408], 0.004, 0.004, 6)
    for (const s of [-1, 1]) box(casework, steel, 0.282 * s, y - 0.009, 0.188, 0.029, 0.018, 0.456)
  }
  cyl(casework, m.frame, 0, 0.438, -0.023, 0.131, 0.023, 0.131, 36).rotation.x = pi / 2
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    box(
      casework,
      enamel,
      0.076 * Math.cos(a),
      0.438 + 0.076 * Math.sin(a),
      -0.011,
      0.083,
      0.017,
      0.006,
    ).rotation.z = a
  }
  const door = group(g, 'OvenDoor', x, 0.19, 0.464)
  for (const s of [-1, 1]) {
    box(door, enamel, s * 0.291, 0.251, 0, 0.069, 0.494, 0.037, 0.005)
    box(door, enamel, 0, 0.25 + s * 0.209, 0, 0.516, 0.079, 0.037, 0.005)
  }
  box(door, clear, 0, 0.25, 0, 0.518, 0.342, 0.018)
  for (const s of [-1, 1]) {
    box(door, steel, s * 0.235, 0.442, 0.044, 0.026, 0.019, 0.052)
    screw(door, s * 0.235, 0.442, 0.081, 0.006)
  }
  box(door, steel, 0, 0.442, 0.073, 0.534, 0.03, 0.023, 0.009)
}

function hob(g: CostaObject3D) {
  const plate = group(g, 'Induction', -0.33, 0.9, 0.054)
  box(plate, steel, 0, 0.003, 0, 0.889, 0.006, 0.551, 0.004)
  box(plate, enamel, 0, 0.008, 0, 0.877, 0.007, 0.539, 0.004)
  for (const x of [-0.239, 0.239])
    for (const z of [-0.132, 0.091]) {
      for (const r of [0.076, 0.095])
        mesh(plate, m.basalt, new T.TorusGeometry(r, 0.0019, 4, 32), x, 0.013, z).rotation.x = pi / 2
      for (const angle of [0, pi / 2])
        box(plate, m.basalt, x, 0.014, z, 0.062, 0.002, 0.004).rotation.y = angle
    }
  // Flush downdraft slot, ribs and control sliders.
  box(plate, m.frame, 0, 0.014, -0.022, 0.091, 0.008, 0.417, 0.004)
  for (let i = 0; i < 7; i++) box(plate, enamel, (i - 3) * 0.011, 0.019, -0.022, 0.007, 0.003, 0.397)
  for (let i = 0; i < 5; i++) {
    box(plate, m.basalt, (i - 2) * 0.142, 0.013, 0.227, 0.101, 0.003, 0.009)
    box(plate, m.clay, (i - 2) * 0.142 - 0.027, 0.015, 0.227, 0.047, 0.003, 0.009)
    cyl(plate, m.lamp, (i - 2) * 0.142 + 0.062, 0.014, 0.227, 0.003, 0.004, 0.003, 8)
  }
  const pot = group(g, 'Braiser', -0.569, 0.912, -0.078, 0.24)
  lathe(
    pot,
    copper,
    0,
    0,
    0,
    [
      [0, 0],
      [0.096, 0],
      [0.119, 0.014],
      [0.125, 0.071],
      [0.124, 0.093],
      [0.117, 0.094],
      [0.111, 0.033],
      [0, 0.023],
    ],
    28,
  )
  lathe(
    pot,
    steel,
    0,
    0.09,
    0,
    [
      [0, 0],
      [0.132, 0],
      [0.132, 0.006],
      [0.127, 0.011],
      [0.114, 0.013],
      [0.076, 0.023],
      [0.032, 0.029],
      [0, 0.029],
    ],
    28,
  )
  cyl(pot, enamel, 0, 0.133, 0, 0.019, 0.028, 0.03, 16)
  for (const s of [-1, 1]) {
    curve(
      pot,
      steel,
      [
        [0.119 * s, 0.069, -0.048],
        [0.156 * s, 0.079, -0.04],
        [0.161 * s, 0.079, 0],
        [0.156 * s, 0.079, 0.04],
        [0.119 * s, 0.069, 0.048],
      ],
      0.008,
    )
  }
}

function prep(g: CostaObject3D) {
  const board = group(g, 'ServingBoard', 0.551, 0.9, 0.093, 0.134)
  box(board, m.oak, 0, 0.02, 0, 0.626, 0.041, 0.413, 0.019)
  box(board, m.oak, 0.373, 0.02, 0, 0.172, 0.04, 0.098, 0.018)
  for (const s of [-1, 1]) box(board, m.walnut, s * 0.241, 0.041, 0, 0.014, 0.002, 0.387)
  cyl(board, m.brass, 0.412, 0.042, 0, 0.023, 0.004)
  cyl(board, m.dark, 0.412, 0.044, 0, 0.016, 0.003)
  // Shallow ceramic dish, citrus fruit and leaves.
  lathe(
    board,
    m.art,
    -0.051,
    0.041,
    0.003,
    [
      [0, 0],
      [0.073, 0],
      [0.129, 0.019],
      [0.163, 0.061],
      [0.159, 0.068],
      [0.121, 0.026],
      [0.071, 0.011],
      [0, 0.012],
    ],
    24,
  )
  for (let j = 0; j < 6; j++) {
    const a = (2 * pi * j) / 6
    const fruit = group(
      board,
      'Citrus',
      -0.051 + 0.087 * Math.cos(a),
      0.101,
      0.003 + 0.087 * Math.sin(a),
      a,
    )
    const sphere = mesh(fruit, j % 3 ? m.umber : m.olive, new T.SphereGeometry(0.041, 12, 8), 0, 0, 0)
    sphere.scale.set(0.976, 1.109, 0.968)
    beam(fruit, m.walnut, [0, 0.041, 0], [0, 0.051, 0], 0.003, 0.003, 6)
    if (j % 2) {
      const leaf = mesh(fruit, m.sage, new T.SphereGeometry(1, 10, 6), 0.031, 0.053, 0)
      leaf.scale.set(0.033, 0.004, 0.012)
      leaf.rotation.z = 0.265
    }
  }
  for (const [x, z, mat, h] of [
    [0.298, -0.224, m.olive, 0.203],
    [0.461, -0.239, m.bone, 0.12],
  ] as const) {
    const bottle = group(g, 'Cruet', x, 0.9, z)
    lathe(
      bottle,
      mat,
      0,
      0,
      0,
      [
        [0, 0],
        [0.051, 0],
        [0.061, 0.019],
        [0.061, h - 0.02],
        [0.024, h],
        [0.018, h + 0.068],
        [0, h + 0.068],
      ],
      20,
    )
    cyl(bottle, m.timber, 0, h + 0.07, 0, 0.019, 0.027, 0.021)
    cyl(bottle, m.brass, 0, h + 0.039, 0, 0.022, 0.008)
  }
  const towel = m.blue.clone()
  towel.name = 'Indigo tea towel'
  towel.side = T.DoubleSide
  const geo = new T.PlaneGeometry(0.188, 0.568, 24, 14)
  const p = geo.attributes.position
  for (let j = 0; j <= 14; j++)
    for (let i = 0; i <= 24; i++) {
      const ix = 25 * j + i,
        x = p.getX(ix),
        t = j / 14
      const y = t < 0.43 ? 0.623 + 0.413 * t : t > 0.57 ? 0.8 - 0.709 * (t - 0.57) : 0.822
      const z =
        0.502 + 0.02 * Math.max(-1, Math.min(1, (t - 0.5) * 14)) + 0.005 * Math.sin(84 * x + 0.95 * t)
      p.setXYZ(ix, -0.907 + x, y, z)
    }
  geo.computeVertexNormals()
  mesh(g, towel, geo, 0, 0, 0)
}

export function island(g: CostaObject3D) {
  const carcass = group(g, 'TambourCabinet')
  top(carcass)
  for (const x of [-0.907, 0.252]) drawers(carcass, x)
  oven(g, -0.33)
  hob(g)
  prep(g)
}
