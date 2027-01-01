import assert from 'node:assert/strict'

// Authored defaults for the two existing sets. Bind surfaces to the reviewed
// GLB, never to the localized project title or the order of the menu.
export const harbor = {
  object:'costa-bay', water:'Turquoise bay', dome:'Harbor sky',
  level:.04348, azimuth:115, elevation:9, travel:22, clouds:.45, wind:.8,
  ripples:.84, reflectivity:.74,
}
export const garden = {
  object:'planting-0', water:'Jade pond',
  level:.965753, azimuth:315, elevation:35, travel:12, clouds:.4, wind:.45,
  ripples:.62, reflectivity:.97,
}

export function catalogOutdoors(scene, profile) {
  const {object, level, azimuth, elevation, travel, clouds, wind, ripples, reflectivity} = profile
  const model = scene.props.objects.find(item => item.id === object)
  assert(model?.kind === 'model' && !model.voxel && !scene.props.atmosphere?.outdoors)
  const bytes = Buffer.from(model.glb, 'base64')
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  const used = new Set()
  const visited = new Set()
  function visit(index) {
    assert(!visited.has(index))
    visited.add(index)
    const node = doc.nodes[index]
    if (node.mesh !== undefined) for (const part of doc.meshes[node.mesh].primitives) {
      if ((part.mode ?? 4) === 4 && Number.isInteger(part.material)) used.add(part.material)
    }
    for (const child of node.children ?? []) visit(child)
  }
  for (const root of doc.scenes[doc.scene ?? 0].nodes) visit(root)
  function surface(name, unlit = false) {
    const matches = [...used].filter(i => doc.materials[i].name === name)
    assert.equal(matches.length, 1, 'Missing or ambiguous surface ' + name)
    const [slot] = matches
    assert.equal(!!doc.materials[slot].extensions?.KHR_materials_unlit, unlit)
    return {object, material:'material:' + slot}
  }
  return {
    version:1, cycleMs:scene.duration, azimuth, elevation, travel, clouds, wind, rain:0,
    water:{...surface(profile.water), level, ripples, reflectivity, reflection:'planar'},
    ...(profile.dome && {dome:surface(profile.dome, true)}),
  }
}
