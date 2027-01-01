// SPDX-License-Identifier: MIT
import * as T from 'three'
import { seed } from '../../sdk/shared/geometry.mjs'

// Pack linear colour and relief into one repeatable 2.6 m tile. Stones occlude
// the sand and the smaller grains below them. The low rim stores contact shade.
function gravel() {
  const n = 512,
    mask = n - 1,
    random = seed(7621)
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < data.length; i += 4) {
    const grain = 0.63 + random() * 0.65
    data[i] = 29 * grain
    data[i + 1] = 37 * grain
    data[i + 2] = 29 * grain
    data[i + 3] = 10 * grain
  }
  const hues = [
    [21, 32, 32],
    [38, 41, 29],
    [40, 50, 43],
    [25, 39, 36],
    [51, 50, 36],
    [18, 25, 23],
  ]
  for (const [count, scale] of [
    [6800, 3],
    [910, 8],
    [114, 16],
  ]) {
    for (let i = 0; i < count; i++) {
      const x = random() * n,
        y = random() * n,
        r = (0.41 + 0.61 * random()) * scale
      const a = random() * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a),
        aspect = 1 + random() * 0.95
      const hue = hues[Math.floor(random() * hues.length)],
        value = 0.7 + 0.66 * random()
      for (let j = Math.floor(y - r * 1.3); j <= y + r * 1.3; j++)
        for (let k = Math.floor(x - r * 1.3); k <= x + r * 1.3; k++) {
          const u = ((k - x) * c + (j - y) * s) / r,
            v = (((j - y) * c - (k - x) * s) * aspect) / r
          const d = u * u + v * v + 0.17 * u * v * (u + v)
          if (d > 1.35) continue
          const index = ((j & mask) * n + (k & mask)) * 4
          if (d > 1) {
            const occlusion = 0.55 + (d - 1) * 1.28
            for (let ch = 0; ch < 3; ch++) data[index + ch] *= occlusion
            continue
          }
          const h = Math.sqrt(1 - d)
          const light = value * (0.53 + 0.45 * h + 0.09 * random())
          for (let ch = 0; ch < 3; ch++) data[index + ch] = hue[ch] * light
          data[index + 3] = Math.min(255, 11 + 14 * h * r)
        }
    }
  }
  const tile = new T.DataTexture(data, n, n)
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.magFilter = T.LinearFilter
  tile.minFilter = T.LinearMipmapLinearFilter
  tile.generateMipmaps = true
  tile.needsUpdate = true
  return tile
}

function shadeBed(material:T.Material, map:T.Texture, level:{value:number}) {
  material.customProgramCacheKey = () => 'hanami-river-gravel'
  material.onBeforeCompile = (s) => {
    s.uniforms.gravel = { value: map }
    s.uniforms.bedDetail = level
    s.vertexShader =
      'varying vec3 bedPoint;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nbedPoint=(modelMatrix*vec4(transformed,1.)).xyz;'
      )
    s.fragmentShader =
      'uniform sampler2D gravel; uniform float bedDetail; varying vec3 bedPoint;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 g=bedPoint.xz;
        if(bedDetail<.5)g=(floor(g*16.)+.5)/16.;
        float patchiness=.5+.25*sin(g.x*3.1+sin(g.y*2.5))+.25*cos(3.6*g.y+sin(2.7*g.x));
        vec4 stone=texture2D(gravel,g/2.6);
        vec4 grit=texture2D(gravel,mat2(.6,.8,-.8,.6)*g*.93);
        float bank=smoothstep(-.74,-.42,bedPoint.y);
        vec4 bed=mix(grit,stone,.12+.42*bank+.4*patchiness);
        vec3 sediment=vec3(.037,.107,.094);
        diffuseColor.rgb=mix(sediment,bed.rgb,.43+.36*bank+.19*patchiness);
        diffuseColor.rgb*=mix(vec3(.74,.89,.98),vec3(1.,.99,.83),bank)*(.77+.34*patchiness);
      `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        // Convert screen-space relief derivatives into a surface gradient.
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
        vec3 rx=cross(sy,normal),ry=cross(normal,sx);
        float determinantBed=dot(sx,rx);
        vec3 slope=(rx*dFdx(bed.a)+ry*dFdy(bed.a))*sign(determinantBed);
        normal=normalize(normal-.016*step(1.5,bedDetail)*slope/max(abs(determinantBed),1.e-9));
      `
        )
  }
}

// Three oblique projections of the existing gravel channels break up the
// broad facets. A dark mineral seam holds the finer patches of moss.
const mineral = `
  vec2 qStone=bankPoint.xz+vec2(.71,-.64)*bankPoint.y;
  vec4 ridge=texture2D(bankGrain,qStone*.33);
  vec4 fleck=texture2D(bankGrain,(bankPoint.xy+vec2(.38,.63)*bankPoint.z)*1.41);
  vec4 speck=texture2D(bankGrain,(bankPoint.zy+vec2(-.33,.51)*bankPoint.x)*3.74);
  float vein=dot(bankPoint,vec3(9.,39.,-13.))+2.9*ridge.a+1.5*fleck.a;
  float fissure=1.-smoothstep(.04,.23,abs(sin(vein)));
  float seam=fissure*(1.-smoothstep(.15,1.2,fwidth(vein)));
  float stoneShade=clamp(.64+ridge.g*1.02+fleck.g*1.44+speck.r*1.36-.33*seam,.43,1.68);
  float mossMask=1.-smoothstep(.9,1.25,abs(bankPoint.z)*.25+max(0.,abs(bankPoint.x)-7.)*.21);
  mossMask*=smoothstep(1.06,1.58,abs(bankPoint.x))*smoothstep(-.16,-.035,bankPoint.y)*(1.-smoothstep(.19,.47,bankPoint.y));
  float moss=mossMask*smoothstep(.36,.66,ridge.a+.6*fleck.a+.33*speck.a+.31*seam);
  vec3 mossTint=mix(vec3(.027,.046,.011),vec3(.119,.164,.037),clamp(speck.g*3.,0.,1.));
  diffuseColor.rgb=mix(diffuseColor.rgb*stoneShade,mossTint,moss*.84);
  roughnessFactor=mix(roughnessFactor,.94,moss);
  float grainHeight=.003*ridge.a+.0014*fleck.a+.00065*speck.a-.0012*fissure;
`
const stoneNormal = `
  vec3 bx=dFdx(-vViewPosition),by=dFdy(-vViewPosition);
  vec3 ux=cross(by,normal),uy=cross(normal,bx);
  float db=dot(bx,ux);
  vec3 bump=(ux*dFdx(grainHeight)+uy*dFdy(grainHeight))*sign(db);
  normal=normalize(normal-bump/max(abs(db),1.e-9));
`

function wetEdge(material:T.Material, map:T.Texture) {
  const previous = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  const stone = material.name === 'stone 0'
  material.customProgramCacheKey = () => key + (stone ? '-mineral' : '-damp-edge')
  material.onBeforeCompile = (s, renderer) => {
    previous(s, renderer)
    s.vertexShader =
      'varying vec3 bankPoint;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nbankPoint=(modelMatrix*vec4(transformed,1.)).xyz;'
      )
    s.fragmentShader =
      'varying vec3 bankPoint;\n' +
      s.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      float dampLine=bankPoint.y+.013*sin(bankPoint.x*20.+sin(bankPoint.z*43.))+.006*sin(bankPoint.z*51.);
      float damp=1.-smoothstep(-.157,-.083,dampLine);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.59,.53),damp);
      roughnessFactor=mix(roughnessFactor,${stone ? '.62' : '.84'},damp);
      ${stone ? mineral : ''}
    `
      )
    if (stone) {
      s.uniforms.bankGrain = { value: map }
      s.fragmentShader =
        'uniform sampler2D bankGrain;\n' +
        s.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n' + stoneNormal
        )
    }
  }
}

// Use the exported shoreline itself. GLB packing can reorder all vertices.
function shallows(floor:T.Mesh) {
  const { geometry } = floor,
    p = geometry.attributes.position
  if (!geometry.index) throw Error('Missing pond floor index')
  const rim = new Set<number>()
  for (let i = 0; i < geometry.index.count; i += 3)
    for (let j = 0; j < 3; j++) {
      const a = geometry.index.getX(i + j),
        b = geometry.index.getX(i + ((j + 1) % 3))
      const edge = Math.min(a, b) * p.count + Math.max(a, b)
      if (!rim.delete(edge)) rim.add(edge)
    }
  const points = []
  for (const edge of rim) {
    const i = Math.floor(edge / p.count),
      j = edge % p.count
    const x = p.getX(i),
      z = p.getZ(i)
    // Skip the tiny inner hub beneath the bridge.
    if (x * x + z * z > 1) points.push([x, z, p.getX(j), p.getZ(j)])
  }
  for (let i = 0; i < p.count; i++) {
    let distance = 1
    for (const [x, z, u, v] of points) {
      const dx = u - x,
        dz = v - z
      const t = T.MathUtils.clamp(((p.getX(i) - x) * dx + (p.getZ(i) - z) * dz) / (dx * dx + dz * dz), 0, 1)
      distance = Math.min(distance, (p.getX(i) - x - t * dx) ** 2 + (p.getZ(i) - z - t * dz) ** 2)
    }
    p.setY(i, p.getY(i) + 0.37 * (1 - T.MathUtils.smoothstep(Math.sqrt(distance), 0, 0.7)))
  }
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  geometry.computeBoundingBox()
  return points
}

function stones(edges:number[][]) {
  const random = seed(82762)
  const group = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ roughness: 0.5 }),
    96
  )
  group.name = 'Submerged cobbles'
  group.receiveShadow = true
  const item = new T.Object3D()
  const palette = [0x45534b, 0x55584a, 0x475659, 0x616154, 0x4c4d45]
  for (let i = 0; i < group.count; i++) {
    const [x, z, u, v] = edges[Math.floor(random() * edges.length)]
    const t = random(),
      k = 1 - (0.023 + 0.131 * random()) / Math.hypot(x, z),
      r = 0.064 + 0.097 * random()
    item.position.set((x + t * (u - x)) * k, -0.395 + 0.045 * random(), (z + t * (v - z)) * k)
    item.scale.set(r, r * (0.45 + 0.4 * random()), r * (0.63 + 0.25 * random()))
    item.rotation.set(random() * 0.4, random() * 6.28, random() * 0.4)
    item.updateMatrix()
    group.setMatrixAt(i, item.matrix)
    group.setColorAt(i, new T.Color(palette[i % palette.length]))
  }
  return group
}

export function pondBed(scene:T.Object3D) {
  const map = gravel(),
    level = { value: 2 },
    wet = new Set<T.Material>()
  let floor:T.Mesh<T.BufferGeometry,T.Material>|undefined
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || Array.isArray(mesh.material)) return
    const material = mesh.material
    const bank = mesh.parent?.name === 'Walking_garden'
    if ((material.name === 'Moss lawn' || (bank && material.name === 'stone 0')) && !wet.has(material)) {
      wetEdge(material, map)
      wet.add(material)
    }
    if (material.name === 'Pool floor') floor = mesh
    if (material.name === 'Pool floor' || material.name === 'Deep teal') shadeBed(material, map, level)
    // Retire the static silver ripple strokes only in the live annual viewer.
    if (bank && material.name === 'Glaze 0') mesh.visible = false
  })
  if (!floor?.parent) throw Error('Missing pond floor')
  floor.material.addEventListener('dispose', () => map.dispose())
  const cobbles = stones(shallows(floor))
  floor.parent.add(cobbles)
  return (light:boolean, voxel:boolean) => {
    level.value = voxel ? 0 : light ? 1 : 2
    cobbles.visible = !voxel
  }
}
