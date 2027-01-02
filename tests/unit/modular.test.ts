import { test, expect } from 'bun:test'
import { parseComposition, readModuleRecord, moduleGeometry, placementMatrix } from '../../src/modular.ts'

// One quad module record: 4 verts, 2 tris, uv + RGB colour (flags 1|2).
function fixtureRecord(): ArrayBuffer {
  const verts = 4, tris = 2, flags = 1 | 2
  const floats = [
    0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, // positions
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, // normals
    0, 0, 1, 0, 1, 1, 0, 1, // uv
    1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, // colour
  ]
  const indices = [0, 1, 2, 0, 2, 3]
  const bytes = 9 + floats.length * 4 + indices.length * 4
  const buffer = new ArrayBuffer(3 + bytes) // 3 prefix bytes: records need not be aligned
  const view = new DataView(buffer)
  view.setUint32(3, verts, true); view.setUint32(7, tris, true); view.setUint8(11, flags)
  floats.forEach((n, i) => view.setFloat32(12 + i * 4, n, true))
  indices.forEach((n, i) => view.setUint32(12 + floats.length * 4 + i * 4, n, true))
  return buffer
}

test('readModuleRecord decodes an unaligned pack record', () => {
  const data = readModuleRecord(fixtureRecord(), 3)
  expect(data.triangles).toBe(2)
  expect([...data.positions]).toEqual([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0])
  expect(data.uv?.length).toBe(8)
  expect(data.colorComponents).toBe(3)
  expect([...data.indices]).toEqual([0, 1, 2, 0, 2, 3])
  const geometry = moduleGeometry(data)
  expect(geometry.getAttribute('position').count).toBe(4)
  expect(geometry.getIndex()?.count).toBe(6)
})

const valid = {
  version: 3, name: 'Fixture', source: 'fixture.glb', sourceSha256: '0'.repeat(64),
  assemblies: ['Walls'],
  modules: [['m-abc', 0, 3, 4, 2, 0, 3]],
  objects: [[0, 1, 2, 3, 90, 0]],
}

test('placementMatrix places a module at its position and yaw', () => {
  const plain = placementMatrix([0, 1, 2, 3, 0, 0]).elements
  expect([plain[12], plain[13], plain[14]]).toEqual([1, 2, 3])
  const turned = placementMatrix([0, 0, 0, 0, 90, 0]).elements
  // Ry(+90deg): local +Z maps to +X, local +X maps to -Z.
  expect(turned[8]).toBeCloseTo(1); expect(turned[2]).toBeCloseTo(-1)
})

test('parseComposition accepts a v3 composition and rejects bad rows', () => {
  expect(parseComposition(valid).objects.length).toBe(1)
  expect(() => parseComposition({ ...valid, version: 2 })).toThrow()
  expect(() => parseComposition({ ...valid, objects: [[9, 0, 0, 0, 0, 0]] })).toThrow()
  expect(() => parseComposition({ ...valid, objects: [[0, 0, 0, 0, 45, 0]] })).toThrow()
  expect(() => parseComposition({ ...valid, objects: [[0, 0, 0, 0, 0, 4]] })).toThrow()
  expect(() => parseComposition(null)).toThrow()
})
