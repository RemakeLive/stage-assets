// Parametric passenger car bodies share a chassis family. Positive Z is forward.
import type {Definition} from "../../sdk/shared/types.mjs"
import * as T from 'three'
import { vela } from './cars-vela.mjs'
import { sides, seq, mix, sat, ease, mirror, palette, sheet, box, pod, pipe, wheel, cabin } from './cars-kit.mjs'

const { sin, cos, PI } = Math
function coachwork(root:T.Group, tall:boolean) {
  const m = palette(tall)
  const g = new T.Group()
  g.name = 'Coachwork'
  root.add(g)
  const L = tall ? 2.30 : 2.33, W = tall ? .952 : .934
  const floor = tall ? .201 : .147, radius = tall ? .368 : .346
  const axle = tall ? 1.366 : 1.412, arch = radius + (tall ? .072 : .039)
  const rise = tall ? .563 : .431
  const belt = (z:number) => (tall ? .976 : .843) - .043 * z / L
    + .026 * Math.exp(-(((Math.abs(z) - axle) / .41) ** 2))
    - (tall ? .054 : .112) * ease((z - 1.46) / .94) - .055 * ease((-z - 1.69) / .77)
  const width = (z:number) => W - (tall ? .015 : .026) * Math.cos(PI * z / (2 * axle)) ** 2
    - .059 * ease((Math.abs(z) - axle) / (L - axle))
    - .065 * (Math.max(0, Math.abs(z) - L + .17) / .17) ** 2
  const sideX = (z:number, t:number) => width(z) - .046 * (1 - t) ** 2 - .022 * sin(PI * t) ** 2
    - .019 * sin(2 * PI * t) * ease((1.25 - Math.abs(z)) / .57)
    - .016 * Math.exp(-(((t - .27) / .112) ** 2)) * ease((1.05 - Math.abs(z)) / .34)
    + .011 * Math.exp(-(((t - .78) / .066) ** 2)) * ease((1.42 - Math.abs(z)) / .44)
  const longitude = (x:number, y:number, z:number) => z - Math.sign(z) * ease((Math.abs(z) - 1.89) / (L - 1.89)) *
    (.176 * (x / W) ** 2 + Math.max(0, .417 - y) ** 2 * 1.56
      + (z > 0 ? .164 : .083) * sat((y - belt(z) + .194) / .301) ** 3)
  const side = (s:number, z:number, t:number, d = 0) => {
    const y = mix(floor, belt(z), t), x = sideX(z, t)
    return [s * (x + d), y, longitude(x, y, z)]
  }
  const shoulder = (z:number) => belt(z) + .088
  const edge = (z:number) => width(z) * .90
  const fore = tall ? 1.08 : 1.126, aft = tall ? -2.06 : -1.973
  const stations:number[] = []
  const collect = (zs:number[]) => stations.push(...zs)
  const forPanel = (zs:number[], low:(value:number)=>number) => {
    collect(zs)
    for (const s of sides) sheet(g, m.paint, zs, [0, .074, .167, .27, .37, .46, .64, .72, .78, .855, .927, 1],
      (z, u) => side(s, z, mix(low(z), 1, u)), s > 0)
  }
  forPanel(seq(7, -L, -axle - arch), () => 0)
  forPanel(seq(16, -axle + arch, axle - arch), () => 0)
  forPanel(seq(7, axle + arch, L), () => 0)
  for (const end of sides) {
    const a = end * axle
    forPanel(seq(20, 0, PI).map(t => a - arch * cos(t)), z =>
      (radius + Math.sqrt(Math.max(0, arch ** 2 - (z - a) ** 2)) - floor) / (belt(z) - floor))
    for (const s of sides) {
      const pivot = new T.Group()
      pivot.name = 'Wheel' + (end > 0 ? 'F' : 'R') + (s > 0 ? 'L' : 'R')
      pivot.position.set(s * (W - .134), radius, a)
      root.add(pivot)
      wheel(pivot, m, tall, s, radius)
      const arc = [-1, ...seq(20, 0, PI), 4]
      const flare = (angle:number, [expand, offset]:number[]) => {
        const th = sat(angle / PI) * PI
        const z = a - (arch + expand) * cos(th)
        const y = angle < 0 || angle > PI ? floor : radius + (arch + expand) * sin(th)
        return side(s, z, (y - floor) / (belt(z) - floor), offset)
      }
      sheet(g, m.black, arc, [[0, -.32], [0, .006]], flare, s > 0)
      sheet(g, tall ? m.black : m.paint, arc, [[0, .005], [.01, .016], [tall ? .055 : .027, .009]], flare, s > 0)
      // Dark inner faces of the wheel wells are recessed behind the tires.
      sheet(g, m.black, seq(16, 0, PI), [.008, arch + .012], (angle, r) =>
        [s * .598, radius + r * sin(angle), a - r * cos(angle)], s > 0)
      box(g, m.black, [.591 * s, (radius + floor) / 2, a], [.056, radius - floor + .022, arch * 2])
      // The caliper stays on the upright when the wheel turns.
      box(g, m.paint, [s * (W - .053), radius, a - .157], [.028, .124, .052])
    }
  }
  box(g, m.black, [0, floor + .035, 0], [1.18, .07, L * 2 - .30])
  const longitudinal = [...new Set([...stations, fore, aft])].sort((a, b) => a - b)
  const crown = [[1, 0], [.995, .038], [.978, .066], [.95, .084], [.90, .088]]
  for (const s of sides) {
    sheet(g, m.paint, longitudinal, crown, (z, [r, h]) => {
      const x = width(z) * r, y = belt(z) + h
      return [s * x, y, longitude(x, y, z)]
    }, s > 0)
    const start = -axle + arch, end = axle - arch
    const rocker = seq(12, start, end)
    sheet(g, tall ? m.black : m.gloss, rocker, [[0, -.08], [.002, .035], [.05, .029], [tall ? .152 : .09, .006]],
      (z, [t, d]) => side(s, z, t, d), s > 0)
    sheet(g, tall ? m.alloy : m.paint, rocker, [.028, .058], (z, t) => side(s, z, t, .035), s > 0)
    // Door gaps turn inward above the rear arch. Minor trim floats just clear of the skin.
    const B = -.202
    const aft = (t:number) => -axle + arch + .054 - .35 * ease((t - .54) / .48)
    for (const curve of [aft, (t:number) => B - .053 * t, (t:number) => .889 + .089 * t]) {
      sheet(g, m.black, [-.0045, .0045], seq(20, .09, 1), (u, t) => side(s, curve(t) + u, t, .006), s > 0)
      sheet(g, m.black, [-.004, .004], crown, (u, [r, h]) => {
        const z = curve(1) + u
        return [s * (width(z) * r + .0018), belt(z) + h + .0015, z]
      }, s > 0)
    }
    sheet(g, m.black, seq(15, -.96, .90), [.101, .111], (z, t) => side(s, z, t, .003), s > 0)
    const blade = [[-.923, .185, .371], [-.882, .153, .269], [-.742, .146, .218],
      [-.466, .142, .198], [-.228, .141, .186], [.436, .127, .155], [.824, .123, .128]]
    sheet(g, tall ? m.black : m.paint, blade, [0, .31, .67, 1], ([z, low, high], v) =>
      side(s, z, mix(low, high, v), .009 + .015 * sin(PI * v)), s > 0)
    if (tall) sheet(g, m.alloy, blade.slice(1), [.49, .653], ([z, low, high], v) =>
      side(s, z, mix(low, high, v), .027), s > 0)
    for (const z of [-.878, -.074]) {
      const [x, y, dz] = side(s, z, .847)
      pod(g, m.gloss, [x, y, dz], [.016, .025, .099], [.03, 0, 0], 8)
      box(g, tall ? m.alloy : m.paint, [x + .013 * s, y + .003, dz], [.016, .025, .164], [.03, 0, 0])
    }
  }
  // The side rails and panoramic roof share one set of stations. Letterbox window
  // openings are left clear all the way through to the cabin.
  const contour = tall ? [
    [aft, 0], [-1.97, .35], [-1.855, .72], [-1.756, .902], [-1.687, .968], [-1.59, .986],
    [-1.47, .993], [-1.393, .996], [-1.31, .998], [-1.0, 1], [-.70, 1], [-.34, .996],
    [-.267, .994], [-.178, .991], [.08, .975], [.323, .948], [.410, .913], [.59, .68],
    [.79, .399], [.95, .169], [fore, 0],
  ] : [
    [aft, 0], [-1.79, .161], [-1.619, .328], [-1.36, .527], [-1.183, .694], [-1.015, .828],
    [-.936, .872], [-.857, .91], [-.77, .938], [-.545, .984], [-.462, .997], [-.34, 1],
    [-.267, .999], [-.178, .997], [.07, .967], [.206, .903], [.272, .858], [.49, .657],
    [.702, .432], [.916, .207], [fore, 0],
  ]
  const cabX = (z:number, h:number) => edge(z) - h * (tall ? .116 : .165)
  function flank(s:number, [z, h]:number[], v:number, d = 0) {
    return [s * (cabX(z, h * v) + d), shoulder(z) + h * rise * v, z]
  }
  for (const s of sides) {
    const band = (mat:T.Material, a:number, b:number, vs:number[], d = 0) => {
      const rows = contour.slice(a, b + 1)
      sheet(g, mat, rows, vs, (row, v) => flank(s, row, v, d), s > 0)
      if (mat !== m.glass && d === 0)
        sheet(g, m.black, rows, vs, (row, v) => flank(s, row, v), s < 0)
    }
    // Door caps close the gap to the armrest trim on the cabin side.
    sheet(g, m.black, contour, [0, 1], ([z], u) =>
      [s * edge(z) * (1 - .103 * u), shoulder(z) - .085 * u, z], s < 0)
    const rear = tall ? 3 : 4
    band(m.paint, 0, rear, [0, .62, 1])
    band(m.gloss, rear, 19, [0, .069])
    band(m.gloss, rear, 19, [.873, 1])
    band(tall ? m.gloss : m.paint, rear, rear + 1, [.069, .873])
    band(m.glass, rear + 1, 7, [.069, .873])
    band(m.gloss, 7, 8, [.069, .873])
    band(m.glass, 8, 12, [.069, .873])
    band(m.gloss, 12, 13, [.069, .873])
    band(m.glass, 13, 19, [.069, .873])
    band(m.paint, 19, 20, [0, 1])
    band(m.alloy, rear, 19, [.003, .032], .003)
    band(tall ? m.gloss : m.alloy, rear, 19, [.923, .952], .003)
    const mirrorY = shoulder(.768) + .086
    pipe(g, m.gloss, [[s * .801, mirrorY - .067, .767], [s * .91, mirrorY, .72]], .030, 3, 8)
    pod(g, m.gloss, [s * .961, mirrorY + .015, .703], [.126, .061, .065], [0, -.24 * s, 0])
    pod(g, m.paint, [s * .961, mirrorY + .032, .711], [.125, .057, .063], [0, -.24 * s, 0])
    pod(g, m.alloy, [.965 * s, mirrorY + .016, .656], [.098, .042, .014], [0, -.24 * s, 0], 10)
    box(g, m.led, [1.022 * s, mirrorY + .004, .775], [.097, .007, .013], [0, .26 * s, 0])
  }
  const roof = ([z, h]:number[], x:number, d = 0) => {
    const arch = 1 - x * x
    const bow = z >= 0 ? Math.min(.107, z * .167) : Math.max(-.092, z * .08)
    return [cabX(z, h) * x, shoulder(z) + h * rise + arch * (.019 + .031 * h) + d, z + bow * arch]
  }
  const xs = mirror([0, .18, .39, .60, .70, .769, .835, .91, .941, 1])
  const panes = (first:number, last:number, mat:T.Material) => {
    const rows = contour.slice(first, last + 1)
    sheet(g, mat, rows, xs.slice(1, -1), roof)
    if (mat !== m.glass) sheet(g, m.black, rows, xs.slice(1, -1), roof, true)
    for (const s of sides) {
      sheet(g, m.paint, rows, [.941, 1], (row, x) => roof(row, s * x), s < 0)
      sheet(g, m.black, rows, [.941, 1], (row, x) => roof(row, s * x), s > 0)
    }
  }
  const rearGlassEnd = tall ? 3 : 5
  panes(0, rearGlassEnd, m.glass)
  panes(rearGlassEnd, 16, tall ? m.gloss : m.paint)
  panes(16, 20, m.glass)
  // Frit around the curved glass follows the same sample points as the glass.
  const roofAt = (i:number, x:number, d:number, direction:number) => {
    const a = roof(contour[i], x), b = roof(contour[i + direction], x)
    return a.map((n, k) => mix(n, b[k], d) + (k === 1 ? .003 : 0))
  }
  for (const [i, direction, depth] of [[0, 1, .31], [rearGlassEnd, -1, .294], [16, 1, .247], [20, -1, .398]]) {
    sheet(g, m.gloss, [0, depth], xs.slice(1, -1), (f, x) => roofAt(i, x, f, direction), direction < 0)
  }
  for (const s of sides) for (const [first, last] of [[0, rearGlassEnd], [16, 20]])
    sheet(g, m.gloss, contour.slice(first, last + 1), [.895, .944], (row, x) => roof(row, s * x, .003), s < 0)
  if (tall) {
    for (const s of sides) {
      const rail = contour.slice(4, 16).map(row => roof(row, s * .865, .071))
      pipe(g, m.smoke, rail, .023, 13, 8)
      for (const i of [0, 5, rail.length - 1]) {
        const [x, y, z] = rail[i]
        box(g, m.gloss, [x, y - .034, z], [.056, .079, .12])
      }
    }
    box(g, m.gloss, [0, 1.604, -1.935], [1.37, .047, .348], [.08, 0, 0])
    box(g, m.tail, [0, 1.599, -2.111], [.52, .016, .015])
  }
  for (const s of sides) {
    pipe(g, m.gloss, seq(7, -.39, .37).map(x => roof(contour[19], x + .45 * s, .009)), .009)
    pipe(g, m.gloss, [roof(contour[20], .69 * s, .004), roof(contour[19], .455 * s, .016)], .008)
  }

  // Sculpted hood and rear deck, with rolled shoulders and an inset joint.
  const cover = (z:number, x:number, d = 0) => {
    const cross = 1 - x * x, at = z > 0 ? fore : aft
    const fade = 1 - ease((Math.abs(z - at)) / (L - Math.abs(at)))
    const p = x * edge(z)
    const y = shoulder(z) + .019 * cross + d +
      .016 * Math.exp(-(((Math.abs(x) - .768) / .11) ** 2)) * sin(PI * (1 - fade))
    return [p, y, longitude(p, y, z) + (z > 0 ? .107 : -.092) * cross * fade]
  }
  for (const end of sides) {
    const zs = longitudinal.filter(z => end > 0 ? z >= fore : z <= aft)
    sheet(g, m.paint, zs, xs, cover)
    const inside = end > 0 ? zs.slice(0, 4) : zs.slice(-3)
    sheet(g, m.black, inside, xs, cover, true)
    for (const s of sides) {
      const line = (z:number) => .802 - .14 * Math.abs(z - zs[0]) / Math.abs(zs[zs.length-1] - zs[0])
      sheet(g, m.black, zs, [-.005, .005], (z, t) => cover(z, s * (line(z) + t), .003), s < 0)
    }
    sheet(g, m.black, seq(14, -.668, .668), [0, .009], (x, t) => {
      const [a, b, c] = cover(end * (L - t), x)
      return [a, b + .002, c + .003 * end]
    }, end > 0)
    fascia(end)
  }

  function fascia(end:number) {
    const front = end > 0, z = L * end
    const face = (u:number, t:number, d = 0) => {
      const x = u * sideX(z, t), y = mix(floor, belt(z), t)
      return [x, y, longitude(x, y, z) + end * d]
    }
    const patch = (material:T.Material, us:number[], ts:number[], d:number) => sheet(g, material, us, ts, (u, t) => face(u, t, d), !front)
    const ux = [-1, ...xs.map(v => v * .90), 1]
    patch(m.paint, ux, [0, .074, .167, .27, .46, .64, .80, .927, 1], 0)
    // Upper transition follows both the crown and rolled shoulder.
    sheet(g, m.paint, xs, crown, (u, [, h]) => {
      const [x, high] = cover(z, u)
      const y = mix(belt(z), high, h / .088)
      return [x, y, longitude(x, y, z)]
    }, !front)
    for (const s of sides) {
      sheet(g, m.paint, crown, [.90, 1], ([r, h], u) => {
        const x = s * Math.min(r, u) * width(z), y = belt(z) + h
        return [x, y, longitude(x, y, z)]
      }, s * end > 0)
    }
    patch(m.black, ux, [0, .07, tall ? .23 : .133], .011)
    patch(tall ? m.alloy : m.gloss, seq(12, -.78, .78), [.044, .089], .024)
    // Lower edges wrap back underneath the bumpers.
    sheet(g, m.black, ux, [0, .093], (u, setback) => {
      const p = face(u, .001, .011 - setback)
      return [p[0], p[1] + setback * .15, p[2]]
    }, front)
    // Lens and grille outlines are mapped onto the actual curved fascia.
    function inset(material:T.Material, s:number, coords:number[][], d = .016) {
      sheet(g, material, coords, [0, 1], ([x, a, b], v) => face(s * x, mix(a, b, v), d), s * end < 0)
    }
    // Side returns wrap into the bumper. Join the light guides and the lower
    // splitter at the crease between the valance and side panel.
    for (const s of sides) {
      const wrap = (mat:T.Material, coords:number[][], depth:number) =>
        sheet(g, mat, coords, [0, 1], ([travel, a, b], v) => {
          const t = mix(a, b, v)
          if (travel <= 0) return face(s * (1 + travel), t, depth)
          const p = side(s, end * (L - travel), t, depth * .65)
          p[2] += end * .005
          return p
        }, s * end < 0)
      const lip = tall ? .23 : .133, run = L - axle - arch
      wrap(m.black, [[-.035, 0, lip], [0, 0, lip], [.073, 0, lip], [.143, 0, lip], [.212, 0, lip * .958],
        [.286, 0, lip * .91], [.36, 0, lip * .871], [.431, 0, lip * .823], [run, 0, lip * .757]], .018)
      if (front) {
        const top = tall ? .895 : .943, bottom = tall ? .741 : .81
        wrap(m.gloss, [[-.022, bottom, top], [0, bottom, top], [.073, bottom, top],
          [.137, bottom + .038, top], [.255, top - .01, top]], .016)
        wrap(m.led, [[-.021, top - .04, top - .012], [0, top - .04, top - .012],
          [.075, top - .04, top - .012], [.206, top - .024, top - .013]], .027)
        wrap(m.gloss, [[.16, .342, .375], [.228, .300, .392], [.358, .331, .418], [.399, .398, .425]], .014)
        wrap(m.smoke, [[.211, .340, .358], [.252, .333, .354], [.367, .363, .383]], .019)
      } else {
        wrap(m.gloss, [[-.025, .653, .948], [0, .653, .948], [.078, .67, .943],
          [.169, .713, .935], [.23, .779, .942], [.32, .872, .946]], .016)
        wrap(m.red, [[-.047, .697, .919], [0, .697, .919], [.071, .695, .908],
          [.167, .75, .912], [.219, .811, .915], [.288, .875, .914]], .023)
        wrap(m.tail, [[-.056, .735, .785], [0, .735, .785], [.071, .743, .787],
          [.135, .757, .794], [.159, .781, .797]], .031)
        wrap(m.tail, [[-.048, .822, .882], [0, .822, .882], [.069, .827, .882],
          [.147, .831, .884], [.248, .867, .894]], .032)
      }
    }
    if (front) {
      const high = tall ? .58 : .50
      for (const s of sides) {
        inset(m.gloss, s, [[0, .108, high], [.34, .12, high], [.54, .134, high - .035], [.63, .162, high - .245]], .021)
        for (const t of seq(4, .188, high - .09)) {
          inset(m.smoke, s, [[0, t, t + .014], [.27, t + .001, t + .018], [.552, t + .02, t + .043]], .027)
        }
        inset(m.gloss, s, [[.718, .205, .296], [.772, .171, .541], [.94, .153, .596], [.965, .17, .58]])
        for (const t of [.24, .33, .42]) inset(m.smoke, s, [[.794, t, t + .022], [.94, t + .033, t + .064]], .024)
        const lens = tall ? [[.38, .664, .817], [.52, .65, .898], [.817, .67, .90], [.98, .741, .895]]
          : [[.348, .75, .79], [.52, .685, .837], [.817, .70, .929], [.98, .81, .943]]
        inset(m.gloss, s, lens)
        inset(m.led, s, lens.map(([u, a, b]) => [u, b - .04, b - .012]), .027)
        // Recessed optical cells, curved to the front quarter panels.
        for (const u of [.622, .748, .851]) {
          const lensT = tall ? .762 : .786 + .125 * (u - .622)
          const lensPoint = (a:number, [r, h]:number[]) => {
            const sq = (x:number) => Math.sign(x) * Math.sqrt(Math.abs(x))
            return face(s * (u + .046 * r * sq(cos(a))), lensT + .053 * r * sq(sin(a)), h)
          }
          const circle = seq(12, 0, 2 * PI)
          sheet(g, m.alloy, circle, [[1, .016], [.91, .023], [.683, .023]], lensPoint, s < 0)
          sheet(g, m.smoke, circle, [[.683, .023], [.609, .019]], lensPoint, s < 0)
          sheet(g, m.led, circle, [[.609, .019], [0, .026]], lensPoint, s < 0)
        }
        if (tall) {
          inset(m.gloss, s, [[0, .664, .817], [.38, .664, .817]])
          inset(m.smoke, s, [[0, .714, .76], [.38, .714, .76]], .026)
          inset(m.led, s, [[.92, .535, .865], [.962, .628, .86]], .028)
        } else inset(m.led, s, [[.527, .692, .717], [.819, .714, .748], [.939, .794, .824]], .024)
      }
      box(g, m.smoke, face(0, .786, .016), [.064, .064, .021], [0, 0, PI / 4])
      box(g, m.alloy, face(0, .786, .031), [.043, .043, .013], [0, 0, PI / 4])
    } else {
      for (const s of sides) {
        inset(m.gloss, s, [[0, .725, .918], [.39, .725, .918], [.67, .648, .927], [.976, .653, .948]])
        inset(m.red, s, [[0, .794, .90], [.38, .794, .90], [.69, .702, .909], [.96, .697, .919]], .023)
        inset(m.tail, s, [[0, .836, .868], [.38, .836, .868], [.69, .817, .86], [.953, .822, .882]], .032)
        inset(m.tail, s, [[.47, .786, .799], [.704, .731, .762], [.944, .735, .785]], .031)
        inset(m.red, s, [[.736, .205, .241], [.946, .242, .286]], .023)
        inset(m.gloss, s, [[0, .912, .927], [.54, .912, .927], [.75, .927, .94]], .028)
      }
      patch(m.black, seq(10, -.65, .65), [.095, .273], .022)
      for (const x of seq(5, -.53, .53)) box(g, m.gloss, face(x, .135, .039), [.019, .128, .062])
    }
    const t = front ? .376 : .49
    box(g, m.gloss, face(0, t, .035), [.478, .13, .025])
    box(g, m.alloy, face(0, t, .049), [.454, .106, .009])
    const plate = face(0, t, .055)
    // Stylised hill motif, with no real registration number or branding.
    for (let i = 0; i < 5; i++) {
      const h = [.023, .043, .063, .043, .023][i]
      box(g, m.smoke, [(i - 2) * .022, plate[1] + h / 2 - .031, plate[2]], [.015, h, .004], [0, 0, -.31 * end])
    }
    for (const u of [-.189, .189]) box(g, m.smoke, [u, face(0, t)[1], face(0, t, .054)[2]], [.012, .012, .007])
  }

  cabin(g, m, tall, shoulder(0))
}

export const cars:Definition[] = [
  ['costa-nacar', 'Nácar fastback', 'Vehicles', g => coachwork(g, false)],
  ['costa-brasa', 'Brasa crossover', 'Vehicles', g => coachwork(g, true)],
  ['costa-vela', 'Vela service van', 'Vehicles', vela],
]
