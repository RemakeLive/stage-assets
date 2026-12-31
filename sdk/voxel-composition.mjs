export const MAX_PIECES = 100000
const label = (s) => typeof s === 'string' && !!s.trim() && s.length <= 100
const finite = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 100000
const vector = (v) => Array.isArray(v) && v.length === 3 && v.every(finite)
export function validateComposition(doc) {
  if (
    !doc ||
    doc.version !== 1 ||
    doc.kind !== 'stage-voxel-composition' ||
    doc.unit !== 'block' ||
    doc.origin !== 'ground-center' ||
    !label(doc.id) ||
    !label(doc.name) ||
    !doc.palette ||
    typeof doc.palette !== 'object' ||
    Array.isArray(doc.palette) ||
    !Array.isArray(doc.pieces) ||
    !doc.pieces.length ||
    doc.pieces.length > MAX_PIECES ||
    Object.keys(doc.palette).length > 256
  )
    throw Error('Invalid voxel composition')
  const ids = new Set()
  for (const [k, m] of Object.entries(doc.palette)) {
    if (
      !/^[a-z][A-Za-z0-9-]{0,63}$/.test(k) ||
      !m ||
      typeof m.color !== 'string' ||
      !/^#[0-9a-f]{6}$/i.test(m.color) ||
      m.texture !== `stage-pixel-${k}`
    )
      throw Error('Invalid material')
  }
  let previous = -Infinity
  for (const p of doc.pieces) {
    if (
      !p ||
      !label(p.id) ||
      typeof p.material !== 'string' ||
      ids.has(p.id) ||
      !Object.hasOwn(doc.palette, p.material) ||
      !vector(p.position) ||
      !vector(p.size) ||
      p.size.some((n) => n <= 0)
    )
      throw Error('Invalid voxel piece')
    ids.add(p.id)
    const bottom = p.position[1] - p.size[1] / 2
    if (bottom < -1e-5 || bottom < previous - 1e-5) throw Error('Invalid construction order')
    previous = bottom
  }
  return doc
}
export function visiblePieces(doc, timeMs, startMs, durationMs) {
  if (
    ![timeMs, startMs, durationMs].every(Number.isFinite) ||
    startMs < 0 ||
    durationMs < 1 ||
    startMs + durationMs > 3600000
  )
    throw Error('Invalid timing')
  return Math.max(
    0,
    Math.min(doc.pieces.length, Math.floor(((timeMs - startMs) / durationMs) * doc.pieces.length)),
  )
}
export function groupByMaterial(doc) {
  validateComposition(doc)
  const groups = new Map()
  doc.pieces.forEach((piece, index) => {
    const rows = groups.get(piece.material) ?? []
    rows.push({ index, piece })
    groups.set(piece.material, rows)
  })
  return groups
}
export function visibleInGroup(rows, visible) {
  let lo = 0,
    hi = rows.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (rows[mid].index < visible) lo = mid + 1
    else hi = mid
  }
  return lo
}
