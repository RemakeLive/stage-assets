// SPDX-License-Identifier: MIT
// Lengths in metres. Viscosity and turbidity are dimensionless artistic controls.
const liquid = (
  shallow: string, deep: string, foam: string, amplitude: number, wavelength: number,
  speed: number, current: number, viscosity: number, turbidity: number
) => ({
  shallow,
  deep,
  foam,
  amplitude,
  wavelength,
  speed,
  current,
  viscosity,
  turbidity,
})

export const fluids = {
  ocean: liquid('#4fe1c6', '#075697', '#f6ffff', 0.18, 4.8, 1.4, 0, 0.05, 0.21),
  lake: liquid('#77c9bc', '#11486c', '#d9fbff', 0.09, 3, 0.86, 0, 0.08, 0.32),
  river: liquid('#70c9a9', '#0b6d83', '#f5ffed', 0.11, 2.1, 0.7, 1.6, 0.12, 0.45),
  pond: liquid('#a6cf72', '#23665a', '#e7ffc4', 0.045, 1.55, 0.45, 0, 0.22, 0.56),
  waterfall: liquid('#99e8e0', '#1781ae', '#ffffff', 0.14, 2, 0.96, 2.9, 0.04, 0.35),
  stream: liquid('#a8e5d3', '#299797', '#ffffff', 0.07, 1.35, 0.64, 1, 0.05, 0.15),
  lava: liquid('#b82413', '#ff9309', '#fff48a', 0.11, 1.8, 0.4, 0.46, 0.84, 1),
  mud: liquid('#ad8253', '#553529', '#deba84', 0.07, 1.4, 0.34, 0.36, 0.73, 0.94),
}

const ground = (dry: string, wet: string, rock: string, green: string, slope: number, trees: string | null) => ({ dry, wet, rock, green, slope, trees })
export const beaches = {
  tropical: ground('#ffe2a5', '#d8a965', '#937d68', '#68b655', 0.24, 'palm'),
  cliffs: ground('#d9b690', '#958074', '#655768', '#659050', 0.28, 'pine'),
  pebbles: ground('#cfbca9', '#908581', '#7e7680', '#799945', 0.29, 'pine'),
  volcanic: ground('#494055', '#262437', '#302736', '#978342', 0.33, null),
  dunes: ground('#f8cc86', '#c38355', '#b07453', '#adaf4e', 0.22, null),
  marsh: ground('#a8aa62', '#826542', '#655147', '#769947', 0.19, null),
}

export const shapes = [
  'straight',
  'crescent',
  'rugged',
  'island',
  'cove',
  'lagoon',
  'pools',
  'basin',
  'channel',
] as const
export const styles = ['low-poly', 'voxel', 'detailed'] as const
export type Fluid = keyof typeof fluids
export type Beach = keyof typeof beaches
export type Shape = typeof shapes[number]
export type Style = typeof styles[number]
export type Liquid = ReturnType<typeof liquid>
export interface CoastRecipe {
  version: 1
  fluid: Fluid
  shape: Shape
  beach: Beach
  style: Style
  seed: number
  level: number
  shore?: number[]
  outline?: [number, number][]
  properties?: Partial<Liquid>
}
export interface Preset { id: string; title: string; recipe: CoastRecipe }
const preset = (id: string, title: string, fluid: Fluid, shape: Shape, beach: Beach,
  style: Style, seed: number): Preset => ({
  id,
  title,
  recipe: { version: 1, fluid, shape, beach, style, seed, level: 0 },
})
export const catalog = [
  preset('sol', 'Playa del Sol', 'ocean', 'crescent', 'tropical', 'low-poly', 45),
  preset('sierra', 'North headland', 'ocean', 'rugged', 'cliffs', 'detailed', 223),
  preset('pearl', 'Pearl strand', 'ocean', 'straight', 'pebbles', 'low-poly', 310),
  preset('ceniza', 'Black sand', 'ocean', 'cove', 'volcanic', 'detailed', 73),
  preset('brisa', 'Lagoon dunes', 'ocean', 'lagoon', 'dunes', 'detailed', 291),
  preset('cayo', 'Palm island', 'ocean', 'island', 'tropical', 'detailed', 66),
  preset('pozas', 'Tidal pools', 'ocean', 'pools', 'pebbles', 'detailed', 32),
  preset('pixel', 'Cube cove', 'ocean', 'cove', 'tropical', 'voxel', 121),
  preset('pino', 'Alpine lake', 'lake', 'basin', 'cliffs', 'low-poly', 37),
  preset('rio', 'Meander', 'river', 'channel', 'pebbles', 'detailed', 25),
  preset('junco', 'Reed pond', 'pond', 'basin', 'marsh', 'low-poly', 9),
  preset('salto', 'Cascade', 'waterfall', 'channel', 'cliffs', 'detailed', 67),
  preset('arroyo', 'Forest brook', 'stream', 'channel', 'pebbles', 'voxel', 170),
  preset('magma', 'Caldera', 'lava', 'channel', 'volcanic', 'low-poly', 86),
  preset('limo', 'Mud spring', 'mud', 'basin', 'marsh', 'detailed', 143),
]

function fields(object: unknown, allowed: object): asserts object is Record<string, unknown> {
  if (
    !object ||
    Object.getPrototypeOf(object) !== Object.prototype ||
    Object.keys(object).some((key) => !Object.hasOwn(allowed, key))
  )
    throw Error('Invalid recipe fields')
}
function range(value: unknown, min: number, max: number): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw RangeError('Outside recipe bounds')
}
const limits: Record<string, [number, number]> = {
  amplitude: [0, 0.28],
  wavelength: [1, 10],
  speed: [0, 4],
  current: [-4, 4],
  viscosity: [0, 1],
  turbidity: [0, 1],
}

// Accept JSON data only. Selection is explicit so changing fluid never inherits
// the previous fluid's defaults. Shore samples are evenly spaced along X.
export function recipe(input: unknown = {}): CoastRecipe {
  const base = catalog[0].recipe
  fields(input, { ...base, properties: null, shore: null, outline: null })
  const r: CoastRecipe = { ...base, ...input }
  if (
    r.version !== 1 ||
    !Object.hasOwn(fluids, r.fluid) ||
    !Object.hasOwn(beaches, r.beach) ||
    typeof r.fluid !== 'string' ||
    typeof r.beach !== 'string' ||
    !styles.includes(r.style) ||
    !shapes.includes(r.shape) ||
    !Number.isInteger(r.seed)
  )
    throw Error('Unknown coastal recipe')
  range(r.seed, 0, 0xffffffff)
  range(r.level, -0.75, 0.75)
  if ('properties' in r) {
    fields(r.properties, fluids.ocean)
    r.properties = { ...r.properties }
    for (const [key, value] of Object.entries(r.properties)) {
      if (Object.hasOwn(limits, key)) range(value, ...limits[key])
      else if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw Error('Expected #rrggbb')
    }
  }
  if ('shore' in r) {
    if (!Array.isArray(r.shore)) throw Error('Expected shore samples')
    range(r.shore.length, 2, 64)
    r.shore = [...r.shore]
    for (const value of r.shore) range(value, -9, 9)
  }
  if ('outline' in r) {
    if ('shore' in r || !Array.isArray(r.outline)) throw Error('Use one shoreline profile')
    range(r.outline.length, 3, 64)
    r.outline = Array.from(r.outline, (p) => {
      if (!Array.isArray(p) || p.length !== 2) throw Error('Expected an XZ pair')
      range(p[0], -12, 12)
      range(p[1], -10, 10)
      return [p[0], p[1]]
    })
  }
  return r
}
