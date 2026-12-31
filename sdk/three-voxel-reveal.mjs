import * as T from 'three'
import { groupByMaterial, visiblePieces, visibleInGroup } from './voxel-composition.mjs'

// Reuse the exact imported GLB material instances (including the original pixel
// maps), while rebuilding each pre-merge box as one GPU instance.
export function createVoxelReveal(doc, model) {
  const materials = new Map()
  model.traverse((o) => {
    if (o.isMesh)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (materials.has(m.name) && materials.get(m.name) !== m)
          throw Error('Ambiguous voxel material ' + m.name)
        materials.set(m.name, m)
      }
  })
  const groups = groupByMaterial(doc),
    prepared = [...groups].map(([key, rows]) => {
      const material = materials.get(doc.palette[key].texture)
      if (!material) throw Error(`Missing GLB material: ${key}`)
      return { material, rows }
    })
  const geometry = new T.BoxGeometry(1, 1, 1),
    object = new T.Group(),
    batches = [],
    matrix = new T.Matrix4(),
    position = new T.Vector3(),
    scale = new T.Vector3(),
    q = new T.Quaternion()
  for (const { material, rows } of prepared) {
    const mesh = new T.InstancedMesh(geometry, material, rows.length)
    rows.forEach(({ piece }, i) => {
      matrix.compose(position.fromArray(piece.position), q, scale.fromArray(piece.size))
      mesh.setMatrixAt(i, matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
    mesh.count = 0
    mesh.castShadow = true
    mesh.receiveShadow = true
    object.add(mesh)
    batches.push({ mesh, rows })
  }
  function seek(timeMs, startMs = 0, durationMs = 4000) {
    const n = visiblePieces(doc, timeMs, startMs, durationMs)
    for (const { mesh, rows } of batches) mesh.count = visibleInGroup(rows, n)
    return n
  }
  let disposed = false
  return {
    object,
    seek,
    dispose() {
      if (disposed) return
      disposed = true
      object.removeFromParent()
      for (const { mesh } of batches) mesh.dispose()
      geometry.dispose()
    },
  }
}
