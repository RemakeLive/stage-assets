// Vela trades van. The rear leaves swing from independent pivots on a real opening.
import type {CarPalette} from "./cars-kit.mjs"
type VelaPalette=CarPalette & Record<"ocean"|"amber"|"board"|"tape",T.MeshStandardMaterial>
import * as T from 'three'
import { sides, seq, mix, ease, mirror, finish, palette, mesh, sheet, box, cushion, pipe, wheel, cabin } from './cars-kit.mjs'

const { PI, sin, cos } = Math
const L = 2.584, W = .994, belt = 1.064, sill = .206
const radius = .357, axle = 1.551, arch = .422
const top = 2.302
const width = (z:number, y:number) => W
  - .023 * Math.cos(PI * z / (2 * axle)) ** 2
  - .049 * ((belt - y) / .89) ** 2
  - .012 * Math.exp(-(((y - .746) / .108) ** 2))
  - .161 * ease((z - 2.095) / (L - 2.095)) ** 2
  - .042 * ease((-z - 2.31) / (L - 2.31))
const depth = (z:number, x:number, y:number) => z - ease((z - 2.026) / (L - 2.026))
  * (.197 * (x / W) ** 2 + .101 * ease((y - .861) / .291) + .093 * ease((.452 - y) / .245))
const side = (s:number, z:number, y:number, d = 0) => {
  const x = width(z, y)
  return [s * (x + d), y, depth(z, x, y)]
}

function chassis(root:T.Group, g:T.Group, m:VelaPalette) {
  const lower = (zs:number[], base:(value:number)=>number) => {
    for (const s of sides) {
      sheet(g, m.ocean, zs, [0, .166, .362, .58, .67, .821, .938, 1], (z, t) =>
        side(s, z, mix(base(z), belt, t)), s > 0)
    }
  }
  lower(seq(12, -L, -axle - arch), () => sill)
  lower(seq(16, -axle + arch, axle - arch), () => sill)
  lower(seq(12, axle + arch, L), () => sill)
  for (const end of sides) {
    const center = end * axle, angles = seq(20, 0, PI)
    lower(angles.map(a => center - arch * cos(a)), z => radius + Math.sqrt(Math.max(0, arch ** 2 - (z - center) ** 2)))
    for (const s of sides) {
      const pivot = new T.Group()
      pivot.name = 'Wheel' + (end > 0 ? 'F' : 'R') + (s > 0 ? 'L' : 'R')
      pivot.position.set(s * (W - .149), radius, center)
      root.add(pivot)
      wheel(pivot, m, true, s, radius, true)
      const lip = (a:number, [r, out]:number[]) => {
        const ground = a < 0 || a > PI
        const z = center - r * cos(Math.max(0, Math.min(a, PI)))
        return side(s, z, ground ? sill : radius + r * sin(a), out)
      }
      sheet(g, m.black, [-1, ...angles, 4], [[arch, -.295], [arch, .012], [arch + .014, .021], [arch + .063, .013]], lip, s > 0)
      box(g, m.black, [s * .672, .491, center], [.043, .563, .851])
      box(g, m.black, [s * .808, .796, center], [.262, .027, .801])
      box(g, m.smoke, [s * (W - .068), radius, center - .139], [.036, .145, .074])
    }
  }
  box(g, m.black, [0, .26, 0], [1.36, .093, L * 2 - .235])
  for (const s of sides) {
    for (const [a, b] of [[-L, -axle - arch], [-axle + arch, axle - arch], [axle + arch, L]]) {
      sheet(g, m.black, seq(12, a, b), [[sill, -.166], [.215, .012], [.272, .022], [.33, .011]],
        (z, [y, d]) => side(s, z, y, d), s > 0)
    }
    const seam = (pts:number[][], w = .005) => pipe(g, m.black, pts.map(([z, y]) => side(s, z, y, .008)), w, pts.length * 4)
    seam([[.234, 2.194], [.234, 1.93], [.234, 1.43], [.234, belt], [.234, .598], [.234, .33]])
    seam([[1.961, 1.162], [1.802, .946], [1.381, .891], [1.202, .816], [1.079, .657], [1.064, .328]])
    seam([[-1.038, .335], [-1.038, .736], [-1.038, 1.362], [-1.038, 2.16], [-1.01, 2.213],
      [-.856, 2.217], [.062, 2.217], [.173, 2.193], [.177, 1.427], [.177, .345]])
    for (const [a, b] of [[-1.021, .163], [.259, 1.041]]) {
      sheet(g, m.black, seq(8, a, b), [[.436, .01], [.457, .031], [.497, .031], [.511, .009]],
        (z, [y, d]) => side(s, z, y, d), s > 0)
    }
    for (const z of [.418, .026]) {
      const [x] = side(s, z, .944)
      cushion(g, m.black, [x, .944, z], [.022, .047, .124], 0, 10)
      box(g, m.smoke, [x + s * .024, .956, z], [.029, .024, .175])
    }
    // Sliding-door runner beneath the pressed side panel.
    sheet(g, m.black, seq(10, -2.28, -.981), [[.957, .004], [.967, .013], [1.002, .013], [1.019, .004]],
      (z, [y, d]) => side(s, z, y, d), s > 0)
    sheet(g, m.smoke, seq(10, -2.264, -1.019), [.974, .987], (z, y) => side(s, z, y, .016), s > 0)
    for (const z of [-2.242, 2.145])
      box(g, m.amber, side(s, z, .651, .012), [.029, .034, .097], [0, z < 0 ? -.056 * s : .108 * s, 0])
  }
}

function upper(g:T.Group, m:VelaPalette) {
  // z, roof or hood edge height. Only the middle span is glazed.
  const rows = [[-L, 2.246], [-2.458, 2.291], [-2.328, top], [-1.654, top], [-1.035, top], [-.354, top],
    [.234, top], [.558, 2.29], [.795, 2.251], [1.017, 2.176], [1.149, 2.071],
    [1.299, 1.919], [1.587, 1.617], [1.844, 1.336], [2.018, 1.176], [2.191, 1.144],
    [2.379, 1.124], [2.487, 1.106], [L, belt]]
  const xs = mirror([0, .233, .465, .642, .804, .883, .925, .971, 1])
  const roof = ([z, y]:number[], u:number, lift = 0) => {
    const x = u * width(z, y), arc = 1 - u * u
    const bow = ease((z - .63) / .66) * (1 - ease((z - 2.03) / .47))
    return [x, y + lift + arc * .077 * ease((y - belt) / .3), depth(z, x, y) + arc * .122 * bow]
  }
  const panel = (a:number, b:number, material:T.Material) => {
    const stations = rows.slice(a, b + 1)
    sheet(g, material, stations, xs.slice(2, -2), roof)
    if (material !== m.glass) sheet(g, m.black, stations, xs.slice(2, -2), roof, true)
    for (const s of sides) {
      const band = (mat:T.Material, values:number[]) => sheet(g, mat, stations, values, (row, u) => roof(row, u * s), s < 0)
      band(material === m.glass ? m.gloss : material, [.925, .971])
      band(m.paint, [.971, 1])
      sheet(g, m.black, stations, [.925, .971, 1], (row, u) => roof(row, u * s), s > 0)
    }
  }
  panel(0, 10, m.paint)
  panel(10, 14, m.glass)
  panel(14, 18, m.paint)
  for (const [i, k] of [[10, 1], [14, -1]]) {
    sheet(g, m.gloss, [0, .26], xs.slice(2, -2), (t, u) => {
      const a = roof(rows[i], u, .004), b = roof(rows[i + k], u, .004)
      return a.map((x, j) => mix(x, b[j], t))
    }, k < 0)
  }
  for (const s of sides) {
    const band = (a:number, b:number, lo:(value:number)=>number, hi:(value:number)=>number, material:T.Material) => {
      const stations = rows.slice(a, b + 1)
      const at = ([z, roof]:number[], t:number) => side(s, z, mix(lo(roof), hi(roof), t))
      sheet(g, material, stations, seq(4), at, s > 0)
      if (material !== m.glass) sheet(g, m.black, stations, seq(4), at, s < 0)
    }
    const base = () => belt, peak = (h:number) => h
    const upper = (h:number) => Math.min(2.023, h - .057)
    const lower = () => belt + .035
    const mid = (h:number) => Math.min(2.094, h - .023)
    band(0, 6, base, peak, m.paint)
    band(6, 14, base, lower, m.gloss)
    band(6, 14, lower, upper, m.glass)
    band(6, 14, upper, mid, m.gloss)
    band(6, 14, mid, peak, m.paint)
    band(14, 18, base, peak, m.paint)
    // Inset black window post, quarter light and a contrasting weather strip.
    for (const [z, w, h] of [[.282, .095, .965], [1.555, .036, .502]])
      sheet(g, m.gloss, [z - w / 2, z + w / 2], seq(6), (dz, t) => side(s, dz, belt + h * t, .005), s > 0)
    sheet(g, m.ocean, seq(12, -2.554, .22), [1.088, 1.118], (z, y) => side(s, z, y, .007), s > 0)
    // Pressed sheet-metal recess on the sliding door and load compartment.
    for (const [a, b] of [[-2.43, -1.113], [-.985, .105]]) {
      const edge = [[a, 1.294], [a, 1.976], [a + .06, 2.041], [b - .058, 2.041], [b, 1.976],
        [b, 1.294], [b - .058, 1.234], [a + .06, 1.234], [a, 1.294]]
      sheet(g, m.paint, edge, [[0, .006], [.021, .022], [.044, .005]], ([z, y], [r, d]) =>
        side(s, z + r * Math.sign(a + b - 2 * z), y + r * Math.sign(1.65 - y), d), s < 0)
    }
    // Abstract sails in the recessed panels, with a gap at each door joint.
    const ribbon = (mat:T.Material, pts:number[][]) => sheet(g, mat, pts, [0, 1],
      ([z, a, b], u) => side(s, z, mix(a, b, u), .011), s > 0)
    ribbon(m.ocean, [[-2.264, 1.402, 1.414], [-1.966, 1.356, 1.51], [-1.599, 1.37, 1.907], [-1.554, 1.386, 1.466]])
    ribbon(m.amber, [[-1.504, 1.425, 1.732], [-1.418, 1.393, 1.689], [-1.244, 1.434, 1.457]])
    pipe(g, m.black, [side(s, 1.676, 1.108), [1.091 * s, 1.173, 1.65]], .037, 2, 8)
    cushion(g, m.gloss, [1.129 * s, 1.294, 1.671], [.095, .167, .064], -.085)
    cushion(g, m.alloy, [1.13 * s, 1.293, 1.615], [.076, .139, .017], -.085, 12)
    box(g, m.amber, [1.129 * s, 1.258, 1.734], [.159, .017, .012])
    pipe(g, m.gloss, seq(7, -.4, .366).map(x => roof(rows[13], x + .435 * s, .011)), .012)
    pipe(g, m.gloss, [roof(rows[14], .65 * s, .009), roof(rows[13], .411 * s, .015)], .009)
  }
}

function nose(g:T.Group, m:VelaPalette) {
  const point = (u:number, y:number, d = 0) => {
    const x = u * width(L, y)
    return [x, y, depth(L, x, y) + d]
  }
  const xs = mirror([0, .17, .32, .49, .633, .721, .804, .92, 1])
  const patch = (material:T.Material, uv:number[], d = 0) =>
    sheet(g, material, xs, uv, (u, y) => point(u, y, d))
  patch(m.ocean, [.206, .301, .433, .602, .727, .844, .921, .981, 1.021, belt])
  patch(m.black, [.206, .302, .427, .613], .026)
  patch(m.smoke, [.238, .286], .034)
  patch(m.gloss, [.723, .797, .861, .942], .014)
  patch(m.alloy, [.923, .934], .021)
  patch(m.black, [.999, 1.008], .008)
  for (const s of sides) {
    const band = (mat:T.Material, rows:number[][], d:number) => sheet(g, mat, rows, [0, 1],
      ([u, low, high], t) => point(s * u, mix(low, high, t), d), s < 0)
    band(m.gloss, [[0, .311, .567], [.301, .316, .566], [.561, .332, .557], [.644, .382, .515]], .032)
    for (const t of [.359, .407, .455, .503]) {
      band(m.smoke, [[0, t, t + .012], [.28, t, t + .013], [.58, t + .003, t + .017]], .041)
    }
    band(m.gloss, [[.7, .369, .548], [.784, .349, .557], [.927, .346, .569]], .029)
    band(m.led, [[.737, .408, .445], [.861, .412, .451], [.886, .418, .449]], .038)
    band(m.led, [[.427, .865, .906], [.64, .866, .903], [.914, .862, .894], [1, .865, .892]], .026)
    band(m.led, [[.427, .748, .863], [.474, .753, .887]], .024)
    for (const u of [.572, .726, .865]) {
      const center = point(s * u, .794, .027)
      const tilt = [0, s * u * .32, 0]
      box(g, m.alloy, center, [.091, .074, .015], tilt)
      box(g, m.led, point(s * u, .794, .038), [.067, .044, .012], tilt)
    }
    for (const [mat, lower, upper, dist, d] of [
      [m.black, sill, .613, .346, .026], [m.gloss, .723, .942, .335, .015], [m.led, .865, .893, .27, .027],
    ] as const) {
      sheet(g, mat, seq(8, 0, dist), seq(mat === m.black ? 8 : 2), (t, f) => {
        if (t === 0) return point(s, mix(lower, upper, f), d)
        const y = mat === m.black ? mix(lower, upper - .229 * ease(t / dist), f) :
          mix(lower + .73 * (upper - lower) * (t / dist) ** 2, upper, f)
        return side(s, L - t, y, d)
      }, s < 0)
    }
  }
  box(g, m.black, [0, .436, 2.624], [.509, .136, .026])
  box(g, m.alloy, [0, .436, 2.634], [.48, .108, .009])
  for (const x of [-.196, .196]) box(g, m.smoke, [x, .436, 2.641], [.012, .012, .005])
  box(g, m.alloy, point(0, .822, .032), [.073, .073, .018], [0, 0, PI / 4])
  box(g, m.ocean, point(0, .822, .041), [.044, .044, .009], [0, 0, PI / 4])
}

function rear(root:T.Group, g:T.Group, m:VelaPalette) {
  // Rear aperture between two lamp columns, under the curved rear header.
  const xs = mirror([0, .233, .465, .642, .804, .883, .925, .971, 1])
  const plane = (mat:T.Material, u:number[], y:number[], d:number) =>
    sheet(g, mat, u, y, (x, h) => [x * width(-L, h), h, -L - d], true)
  plane(m.black, xs, [sill, .241, .426, .553], 0)
  sheet(g, m.paint, xs, [0, 1], (u, t) =>
    [width(-L, 2.246) * u, mix(2.118, 2.246 + (1 - u * u) * .077, t), -L], true)
  box(g, m.black, [0, 2.127, -L + .012], [1.676, .053, .052])
  box(g, m.smoke, [0, .422, -L - .043], [1.786, .149, .12])
  box(g, m.black, [0, .489, -L - .056], [1.651, .044, .174])
  box(g, m.red, [0, 2.203, -L - .016], [.526, .049, .037])
  box(g, m.tail, [0, 2.203, -L - .036], [.475, .017, .012])
  for (const s of sides) {
    const hinge = .748 * s
    sheet(g, m.paint, [0, .56, 1], seq(12, .553, 2.118),
      (t, y) => [s * mix(.746, width(-L, y), t), y, -L], s > 0)
    box(g, m.black, [s * .757, 1.338, -L], [.048, 1.571, .048])
    box(g, m.black, [s * .815, 1.394, -L - .021], [.091, 1.174, .065])
    box(g, m.red, [s * .816, 1.394, -L - .052], [.077, 1.155, .036])
    for (const y of [.886, 1.009, 1.119, 1.469, 1.578, 1.687, 1.796, 1.905]) {
      box(g, m.tail, [s * .815, y, -L - .072], [.054, .071, .01])
    }
    box(g, m.led, [s * .815, 1.278, -L - .072], [.052, .079, .011])
    box(g, m.red, [s * .775, .411, -L - .109], [.119, .035, .014])
    const door = new T.Group()
    door.name = s > 0 ? 'CargoDoorL' : 'CargoDoorR'
    door.position.set(hinge, .553, -L - .025)
    root.add(door)
    const part = new T.Group()
    part.position.copy(door.position).negate()
    door.add(part)
    const slab = (mat:T.Material, x:number, y:number, w:number, h:number, d = .076, inset = 0) =>
      box(part, mat, [x * s, y, -L + inset], [w, h, d])
    slab(m.ocean, .374, .812, .731, .511)
    slab(m.paint, .374, 1.129, .731, .121)
    slab(m.paint, .374, 2.041, .731, .151)
    for (const x of [.061, .683]) slab(m.paint, x, 1.578, .106, .781)
    for (const y of [1.197, 1.96]) slab(m.black, .374, y, .541, .036, .067)
    for (const x of [.129, .62]) slab(m.black, x, 1.578, .038, .765, .067)
    // One thin double-sided pane per door. No transparent box sorting.
    mesh(part, m.glass, new T.PlaneGeometry(.482, .741), [.374 * s, 1.574, -L])
    for (const y of [.706, 1.816]) {
      slab(m.black, .698, y, .124, .067, .026, -.047)
      mesh(part, m.black, new T.CylinderGeometry(.023, .023, .089, 10), [hinge, y, -L - .056])
    }
    slab(m.black, .084, .934, .104, .189, .023, -.044)
    slab(m.black, .091, .948, .031, .139, .044, -.062)
    slab(m.paint, .374, .866, .645, .462, .012, .044)
    if (s > 0) {
      slab(m.black, .395, .753, .475, .148, .032, -.051)
      slab(m.paint, .395, .753, .446, .119, .012, -.072)
    }
  }
}
function loadBay(g:T.Group, m:VelaPalette) {
  box(g, m.smoke, [0, 1.373, .194], [1.763, 1.789, .068])
  box(g, m.wood, [0, 1.076, .155], [1.667, 1.023, .025])
  box(g, m.black, [0, .486, -1.16], [1.291, .128, 2.767])
  for (let i = -4; i <= 4; i++) {
    const x = .186 * i
    if (Math.abs(i) === 4) {
      box(g, m.wood, [x, .555, -.426], [.181, .012, 1.167])
      box(g, m.wood, [x, .555, -2.298], [.181, .012, .441])
    } else box(g, m.wood, [x, .555, -1.172], [.181, .012, 2.702])
    box(g, m.smoke, [x, 1.886, .15], [.049, .494, .079])
  }
  for (const s of sides) {
    box(g, m.black, [s * .717, .505, -2.258], [.285, .082, .568])
    box(g, m.black, [s * .717, .505, -.41], [.285, .082, 1.212])
    box(g, m.black, [s * .598, .671, -axle], [.239, .259, .852])
    cushion(g, m.black, [s * .666, .817, -axle], [.201, .085, .448], 0, 12)
    for (const z of [-1.995, -1.107])
      box(g, m.black, [s * .788, .677, z], [.149, .264, .044])
    box(g, m.wood, [s * .849, 1.443, -1.189], [.023, 1.325, 2.695])
    for (const [z, length] of [[-.426, 1.167], [-2.298, .441]])
      box(g, m.wood, [s * .849, .67, z], [.023, .235, length])
    for (const y of [.959, 1.616, 2.073])
      box(g, m.smoke, [s * .826, y, -1.186], [.036, .053, 2.723])
    for (const z of [-2.354, -1.726, -.984, -.343]) {
      box(g, m.black, [s * .848, 1.489, z], [.063, 1.413, .062])
      box(g, m.alloy, [s * .816, 1.453, z], [.038, .073, .09])
      mesh(g, m.smoke, new T.TorusGeometry(.042, .006, 5, 12), [s * .802, 1.432, z], [0, PI / 2, 0])
    }
    box(g, m.black, [s * .514, 2.246, -1.189], [.136, .137, 2.214])
    box(g, m.led, [s * .514, 2.176, -1.189], [.083, .012, 2.101])
  }
  // Bundled delivery cartons and paper tape leave the threshold clear.
  for (const [x, y, z, w, h, d] of [[-.43, .761, -.257, .596, .4, .722],
    [.279, .773, -.271, .722, .424, .687], [.234, 1.156, -.294, .589, .342, .493]]) {
    box(g, m.board, [x, y, z], [w, h, d])
    box(g, m.tape, [x, y, z], [.083, h + .004, d + .004])
    box(g, m.paint, [x - w * .263, y + .024, z - d / 2], [.134, .091, .004])
  }
}

function carrier(g:T.Group, m:VelaPalette) {
  // Rolled standing seams and two raised crossbars carrying a capped plan tube.
  for (const x of seq(6, -.678, .678)) {
    const y = top + .077 * (1 - (x / .852) ** 2)
    box(g, m.paint, [x, y, -.976], [.049, .029, 2.587])
  }
  for (const z of [-1.805, -.104]) {
    for (const s of sides) {
      box(g, m.black, [s * .736, 2.378, z], [.091, .143, .138])
      box(g, m.smoke, [s * .736, 2.331, z], [.135, .051, .235])
    }
    box(g, m.smoke, [0, 2.437, z], [1.738, .047, .075])
    for (const s of sides) box(g, m.black, [s * .866, 2.437, z], [.044, .057, .084])
    box(g, m.black, [.402, 2.476, z], [.178, .039, .121])
    mesh(g, m.black, new T.TorusGeometry(.079, .009, 6, 18), [.402, 2.56, z])
  }
  const tube = (mat:T.Material, z:number, length:number, r:number) =>
    mesh(g, mat, new T.CylinderGeometry(r, r, length, 20), [.402, 2.56, z], [PI / 2, 0, 0])
  tube(m.alloy, -.958, 2.656, .078)
  for (const s of sides) {
    tube(m.black, -.958 + 1.328 * s, .103, .088)
    tube(m.amber, -.958 + 1.302 * s, .027, .09)
  }
}

export function vela(root:T.Group) {
  const g = new T.Group()
  g.name = 'Coachwork'
  root.add(g)
  const m = {
    ...palette(true),
    paint: finish('Shell enamel', 0xe9e0cb, .28, .26),
    ocean: finish('Estuary blue', 0x205767, .27, .29),
    amber: finish('Mandarin', 0xe68129, .31, .18),
    board: finish('Corrugated kraft', 0xbb8558, .86, 0, 'linen'),
    tape: finish('Gummed kraft', 0xe4b47e, .74),
  }
  chassis(root, g, m)
  upper(g, m)
  nose(g, m)
  rear(root, g, m)
  loadBay(g, m)
  carrier(g, m)
  const cockpit = new T.Group()
  cockpit.position.set(0, .202, .972)
  cockpit.scale.set(1.09, 1.044, 1)
  g.add(cockpit)
  cabin(cockpit, m, true, .937, true)
  box(g, m.black, [0, .532, 1.063], [1.287, .193, 1.684])
  box(g, m.black, [0, 1.894, 1.198], [.232, .074, .032])
  box(g, m.alloy, [0, 1.894, 1.178], [.207, .058, .007])
  pipe(g, m.black, [[0, 1.913, 1.201], [0, 1.973, 1.198], [0, 2.113, 1.059]], .012, 5)
  for (const s of sides) box(g, m.black, [.403 * s, 2.128, 1.006], [.515, .052, .194], [.184, 0, 0])
}
