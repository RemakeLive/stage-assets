// SPDX-License-Identifier: MIT
import type {
  ProfileInput,
  Profile,
  RecipeInput,
  Recipe,
  Repaint,
  Geometry,
  Variant,
  CatalogEntry,
  Palette,
} from './types.mjs'
import { maskLabels, unwrap, paint } from './atlas.mjs'
import { png, writeGLB } from './encode.mjs'

const token = (v: unknown): v is string => typeof v === 'string' && /^[a-z][a-z0-9-]*$/.test(v)
const label = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
const standard = ['species', 'shape', 'style', 'pattern', 'seed', 'size', 'resolution', 'palette']
const validPalette = (p: unknown): p is Palette =>
  Array.isArray(p) &&
  p.length === 4 &&
  Array.from(p).every((v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v))

// Snapshot plain descriptor data without freezing the caller's input or
// cloning the trusted geometry and paint functions. Recipes remain editable.
function snapshot<T>(value: T): Readonly<T>
function snapshot(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value
  if (Array.isArray(value)) return Object.freeze(value.map(snapshot))
  return Object.freeze(Object.fromEntries(Object.entries(value).map(([key, v]) => [key, snapshot(v)])))
}

// Profiles are trusted code. User input selects data only, never a module path.
function defineProfile(input: ProfileInput): Readonly<Profile> {
  const defaults = {
    options: {},
    shapes: { standard: [] },
    fixedSeed: [],
    inactive: {},
    patternLabels: {},
  } satisfies Partial<Profile>
  const p: Omit<Profile, 'presets'> & Pick<ProfileInput, 'presets'> = { ...defaults, ...input }
  if (
    !token(p.species) ||
    !token(p.surface) ||
    !label(p.material) ||
    !label(p.category) ||
    ![p.paint, p.meters, p.build].every((fn) => typeof fn === 'function')
  )
    throw Error('Incomplete fauna profile')
  maskLabels(p.masks)
  const patterns = Object.keys(p.patterns)
  if (
    !Array.isArray(p.channels) ||
    p.channels.length !== 4 ||
    !p.channels.every(label) ||
    !patterns.length ||
    !patterns.every((k) => token(k) && validPalette(p.patterns[k]))
  )
    throw Error('Invalid pattern palette for ' + p.species)
  const keys = Object.keys(p.options)
  if (
    keys.some(
      (k) => standard.includes(k) || !token(k) || !Array.isArray(p.options[k]) || !p.options[k].every(token),
    ) ||
    !Object.keys(p.shapes).length
  )
    throw Error('Invalid controls for ' + p.species)
  for (const [shape, choices] of Object.entries(p.shapes)) {
    if (
      !token(shape) ||
      !Array.isArray(choices) ||
      choices.length !== keys.length ||
      keys.some((k, i) => !p.options[k].includes(choices[i]))
    )
      throw Error('Invalid shape for ' + p.species)
  }
  p.presets ??= patterns.map((pattern, i) => ({
    species: p.species,
    pattern,
    shape: Object.keys(p.shapes)[0],
    seed: 37 + i * 29,
  }))
  if (
    !Array.isArray(p.presets) ||
    !p.presets.length ||
    p.presets.some((r) => r.species !== p.species || !patterns.includes(r.pattern))
  )
    throw Error('Invalid presets for ' + p.species)
  return snapshot({ ...p, presets: p.presets })
}

export function createRegistry(definitions: ProfileInput[]) {
  const profiles = Object.freeze(definitions.map(defineProfile))
  const byId = new Map(profiles.map((p) => [p.species, p]))
  if (!profiles.length || profiles.length !== byId.size) throw Error('Expected unique species')
  function getProfile(id: string) {
    const profile = byId.get(id)
    if (!profile) throw Error('Unknown species')
    return profile
  }
  function normalize(input: RecipeInput = {}): Recipe {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Expected a recipe object')
    const species = input.species ?? profiles[0].species
    const p = getProfile(species)
    const shape = input.shape ?? Object.keys(p.shapes)[0]
    const pattern = input.pattern ?? Object.keys(p.patterns)[0]
    if (
      !token(shape) ||
      !token(pattern) ||
      !Object.hasOwn(p.shapes, shape) ||
      !Object.hasOwn(p.patterns, pattern)
    )
      throw Error('Unknown preset')
    const style = input.style ?? 'lowpoly'
    const size = input.size ?? 1
    const seed = input.seed ?? 37
    const resolution = input.resolution ?? 512
    if (!['voxel', 'lowpoly'].includes(style) || ![256, 512, 1024].includes(resolution))
      throw Error('Invalid style or texture size')
    if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295)
      throw Error('Seed must be an unsigned 32-bit integer')
    if (!Number.isFinite(size) || size < 0.5 || size > 1.6) throw Error('Size must be between 0.5 and 1.6')
    const palette = input.palette ?? p.patterns[pattern]
    if (!validPalette(palette)) throw Error('Four hex colors required')
    const recipe: Recipe = { species, shape, style, pattern, seed, size, resolution, palette: [...palette] }
    for (const key of Object.keys(input)) {
      if (!standard.includes(key) && !Object.hasOwn(p.options, key)) throw Error('Unsupported control ' + key)
    }
    Object.keys(p.options).forEach((key, i) => {
      const value = input[key] ?? p.shapes[shape][i]
      if (typeof value !== 'string' || !p.options[key].includes(value)) throw Error('Invalid ' + key)
      recipe[key] = value
    })
    return recipe
  }
  const presets = Object.freeze(profiles.flatMap((p) => p.presets))
  for (const preset of presets) normalize(preset)

  function createVariant(input: RecipeInput = {}): Geometry {
    const recipe = normalize(input)
    const profile = getProfile(recipe.species)
    // Geometry adapters cannot see the palette, pattern or seed. Repaint calls
    // retain the same mesh objects, chart packing and local transforms.
    const { pattern, seed, palette, ...shape } = recipe
    const model = profile.build(shape)
    const atlas = unwrap(model, shape, profile)
    const size = atlas.dimensions.map((n) => +n.toFixed(4))
    const materialId = profile.material
    function regionMap() {
      return png(
        atlas.size,
        paint(atlas, (mask) => profile.masks[mask], 1),
      )
    }
    function render(coat: Repaint = {}): Variant {
      if (!coat || typeof coat !== 'object' || Array.isArray(coat)) throw Error('Expected a repaint object')
      for (const key of Object.keys(coat))
        if (!['pattern', 'seed', 'palette'].includes(key))
          throw Error('Geometry changes require createVariant')
      const r = normalize({
        ...recipe,
        ...coat,
        palette: coat.palette ?? (coat.pattern ? undefined : recipe.palette),
      })
      const texture = png(atlas.size, paint(atlas, profile.paint(r)))
      const result = writeGLB(model, atlas, texture, r, materialId)
      const { species, style, pattern, seed } = r
      const id = ['animal', style, species, r.shape, pattern, seed].join('-')
      const entry: CatalogEntry = {
        id,
        name: species + ' · ' + pattern,
        category: profile.category,
        species,
        style: atlas.voxel ? 'Fauna / Voxel' : 'Fauna / Low poly',
        surface: profile.surface,
        materialId,
        size: [...size],
        bytes: result.glb.length,
        triangles: result.triangles,
        draws: result.draws,
        unit: 'meter',
        metersPerUnit: 1,
        ...(atlas.voxel ? { voxelSize: profile.meters(shape) } : {}),
        license: 'CC0-1.0',
        model: id + '.glb',
      }
      return { glb: result.glb, texture, recipe: r, entry }
    }
    return { render, regionMap, materialId }
  }
  function generateVariant(input?: RecipeInput) {
    return createVariant(input).render()
  }
  return { profiles, presets, getProfile, normalize, createVariant, generateVariant }
}

export async function sha256(bytes: Uint8Array) {
  const hash = await globalThis.crypto.subtle.digest(
    'SHA-256',
    bytes instanceof Uint8Array && bytes.buffer instanceof ArrayBuffer
      ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      : Uint8Array.from(bytes),
  )
  return Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, '0')).join('')
}
