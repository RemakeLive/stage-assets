// SPDX-License-Identifier: MIT
import * as T from 'three'
// Keep the portable joinery and vertex colours. Break up the uniform lacquer
// in the live player with fine grain and wear along the arc of the rails.
export function lacquer(material:T.Material) {
  material.customProgramCacheKey = () => 'vermilion'
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 timber;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntimber=position;')
    s.fragmentShader =
      'varying vec3 timber;\n' +
      s.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      float arc=timber.y-.83+.795*pow(abs(timber.z)/3.85,2.);
      float along=timber.z+timber.x*.42;
      float twist=sin(along*1.72+8.*arc)+.54*cos(along*4.2+arc*3.);
      float grain=sin(arc*138.+twist*3.)*.13+sin(arc*290.+twist*4.)*.074;
      float wear=smoothstep(.0,1.,arc);
      float detail=1.-smoothstep(.004,.02,fwidth(arc));
      diffuseColor.rgb*=vec3(1.24,1.5,1.39)*(.85+.22*wear+.114*twist+detail*grain);
      roughnessFactor=.44+.09*twist+.37*detail*grain;
    `
      )
  }
}

// Keep lamp glass, pools of light, and their reflections on the same clock.
// Four short-range sources illuminate the two bridgeheads and tea house.
// Non-shadowing bulbs are deliberate to bound the number of shadow passes.
export function lanterns(scene:T.Scene, layout:{id:string;position:number[]}[]) {
  const bulbs = new Set<T.MeshStandardMaterial>()
  scene.traverse((m) => {
    if (m instanceof T.Mesh && m.material instanceof T.MeshStandardMaterial && m.material.name === 'Opal 0') bulbs.add(m.material)
  })
  const lights:T.PointLight[] = []
  for (const { id, position } of layout) {
    if (id !== 'hanami-lantern' && id !== 'hanami-tea') continue
    const [x, y, z] = position
    const pavilion = id === 'hanami-tea'
    if (!pavilion && (Math.abs(x) > 2 || Math.abs(z) > 5)) continue
    const lamp = new T.PointLight(0xffac5e, 0, pavilion ? 6 : 4.6, 2)
    lamp.position.set(x, y + (pavilion ? 2.16 : 1.05), z + (pavilion ? 1.7 : 0))
    lights.push(lamp)
    scene.add(lamp)
  }
  return (preset:string) => {
    const level = preset === 'night' ? 1 : preset === 'sunset' ? 0.48 : 0
    for (const material of bulbs) material.emissiveIntensity = 0.32 + level * 3.4
    for (const lamp of lights) {
      lamp.visible = level > 0
      lamp.intensity = level * (lamp.distance === 6 ? 13 : 4.8)
    }
  }
}
