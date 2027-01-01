// SPDX-License-Identifier: MIT
import type { Environment } from './location.mjs'
import * as T from 'three'
import { seed as random } from '../../shared/geometry.mjs'

// A repeating 12 km patch of air. Precompute cloud density and optical depth
// towards the sun once, avoiding a second ray march for every view sample.
function cloudVolume(n: number, layers: number, sun: T.Vector3, seed: number) {
  const cells = n * n
  const volume = new Uint8Array(2 * cells * layers)
  const field = new Float32Array(cells * layers)
  const rand = random(seed)
  for (let freq = 4, gain = 1; freq <= n; freq *= 2, gain *= 0.64) {
    const nz = Math.max(1, freq / 8)
    const lattice = Float32Array.from({ length: freq * freq * (nz + 1) }, () => (rand() - 0.5) * gain)
    for (let z = 0, i = 0; z < layers; z++) {
      const w = (z / layers) * nz,
        plane = freq * freq
      const k = Math.floor(w),
        t = ease(w - k)
      for (let y = 0; y < n; y++) {
        const v = (y / n) * freq,
          b = Math.floor(v)
        const r = (freq * k + b) * freq,
          s = (freq * k + ((b + 1) % freq)) * freq
        const fy = ease(v - b)
        for (let x = 0; x < n; x++) {
          const u = (x / n) * freq,
            a = Math.floor(u),
            f = u - a
          const fx = ease(f),
            h = (a + 1) % freq
          const lower =
            (lattice[r + a] * (1 - fx) + lattice[r + h] * fx) * (1 - fy) +
            (lattice[s + a] * (1 - fx) + lattice[s + h] * fx) * fy
          const upper =
            (lattice[r + a + plane] * (1 - fx) + lattice[r + h + plane] * fx) * (1 - fy) +
            (lattice[s + a + plane] * (1 - fx) + lattice[s + h + plane] * fx) * fy
          field[i++] += lower * (1 - t) + upper * t
        }
      }
    }
  }
  const dx = (sun.x * n * 0.056) / (sun.y * layers),
    dy = (sun.z * n * 0.056) / (sun.y * layers)
  const a = Math.floor(dx),
    b = Math.floor(dy),
    u = dx - a,
    v = dy - b
  let prev = new Float32Array(cells),
    next = new Float32Array(cells)
  for (let z = layers - 1; z >= 0; z--) {
    const altitude = (z + 0.5) / layers
    for (let y = 0; y < n; y++) {
      const r = n * ((y + b + n) % n),
        s = (r + n) % cells
      for (let x = 0; x < n; x++) {
        const ix = (x + a + n) % n,
          jx = (ix + 1) % n
        const i = x + n * y,
          j = i + z * cells
        const density = Math.max(
          0,
          Math.min(1, 0.49 + field[j] - 0.69 * altitude ** 2 - 0.55 * Math.exp(-16 * altitude))
        )
        const depth =
          (prev[r + ix] * (1 - u) + prev[r + jx] * u) * (1 - v) +
          (prev[s + ix] * (1 - u) + prev[s + jx] * u) * v
        next[i] = depth + (Math.max(0, density - 0.42) * 16) / (sun.y * layers)
        volume[j * 2] = 255 * density
        volume[j * 2 + 1] = 255 * Math.exp(-depth)
      }
    }
    const tmp = prev
    prev = next
    next = tmp
  }
  const map = new T.Data3DTexture(volume, n, n, layers)
  map.format = T.RGFormat
  map.minFilter = map.magFilter = T.LinearFilter
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.needsUpdate = true
  return map
}

function ease(t: number) {
  return t * t * (3 - 2 * t)
}

const vertexShader = `
  varying vec3 ray;
  void main(){
    ray = position;
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
  }
`

const fragmentShader = `
  varying vec3 ray;
  uniform highp sampler3D clouds;
  uniform vec3 sun, haze, zenith, beam, shade;
  uniform float cover;

  void main(){
    vec3 d = normalize(ray);
    float h = max(0., d.y);
    float angle = length(d-sun);
    float aureole = exp(-4.2*angle);
    vec3 sky = mix(zenith, haze, exp(-8.2*h));
    sky += beam * (aureole*.66 + 5.*exp(-25.*angle) + 58.*(1.-smoothstep(.004,.006,angle)));
    if(h > 0.){
      // Screen-stable billows soften the layer steps towards the horizon.
      vec2 grain = vec2(d.z + .31*d.x, d.y - .43*d.x) / (.27+h*.7);
      float detail = texture(clouds,vec3(grain,.3)).r-.4;
      #ifndef LIGHT
        detail += .48*(texture(clouds,vec3(grain*3.17,.42)).r-.4);
        detail += .14*(texture(clouds,vec3(grain*11.31,.32)).r-.4);
      #endif
      vec2 dir = d.xz / (h+.024+detail*.016);
      float gap = .24*exp(-7.*angle);
      vec3 scatter = vec3(0.);
      float through = 1.;
      for(int i=0; i<STEPS; i++){
        float z = (float(i)+.5+detail*.82)/float(STEPS);
        vec2 uv = dir*(.068+z*.056);
        vec2 parcel = texture(clouds,vec3(uv,z)).rg;
        float fray = detail*.46 + .35*(texture(clouds,vec3(uv*4.57,z*.49)).r-.4);
        float density = max(0.,parcel.r+fray*.30-cover-gap);
        float alpha = 1.-exp(-density*23./(float(STEPS)*(.32+h)));
        vec3 lit = shade*(.58+z) + beam*(.022+parcel.g*parcel.g)*(1.25+4.*aureole);
        scatter += through*alpha*lit;
        through *= 1.-alpha;
        if(through<.008)break;
      }
      gl_FragColor = vec4(mix(sky, scatter+through*sky, smoothstep(.018,.12,h)),1.);
    }else gl_FragColor = vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const skies: Record<string, [number[], number[], number[], number]> = {
  cove: [[0.011, 0.188, 0.61], [1.7, 1.66, 1.54], [0.47, 0.6, 0.84], 0.56],
  basalt: [[0.027, 0.065, 0.118], [1.32, 0.62, 0.23], [0.104, 0.159, 0.22], 0.393],
  cape: [[0.038, 0.098, 0.24], [2.5, 0.66, 0.154], [0.205, 0.155, 0.155], 0.49],
}

export function sky({ id, light, seed, sun, haze }: Environment) {
  const [zenith, beam, shade, cover] = skies[id]
  const clouds = cloudVolume(light ? 64 : 128, light ? 16 : 32, sun, seed)
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    defines: light ? { LIGHT: 1, STEPS: 8 } : { STEPS: 16 },
    uniforms: {
      clouds: { value: clouds },
      sun: { value: sun },
      haze: { value: haze },
      zenith: { value: zenith },
      beam: { value: beam },
      shade: { value: shade },
      cover: { value: cover },
    },
  })
  material.addEventListener('dispose', () => clouds.dispose())
  const dome = new T.Mesh(new T.SphereGeometry(1250, 32, 16), material)
  dome.name = 'Atmosphere'
  dome.frustumCulled = false
  return dome
}
