// SPDX-License-Identifier: MIT
import * as T from 'three'
import { patterns } from './water-patterns.mjs'
import { waterOptics } from './water-optics.mjs'

const finish = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`
const fragment =
  waterOptics +
  `
varying vec3 point;
uniform sampler2D bed, depthMap, mirrorMap, tile;
uniform vec2 planes, pixels;
uniform vec3 extinction, body, sun, beam;
uniform float cycle, ripples, irradiance, gloss;
uniform bool lite;
#if SOURCES > 0
uniform vec3 sources[SOURCES];
#endif

// Integer windings on the noise torus and in each angular term. No history,
// simulation ticks, or speed discontinuities at the calendar boundary.
vec2 slopes(vec2 p,float angle) {
  vec2 w=texture2D(tile,p*.145+cycle*vec2(1.,2.)).rg-.5;
  vec2 q=p+.042*w;
  vec2 a=texture2D(tile,q*.38-cycle*vec2(1.,0.)).rg-.5;
  vec2 b=texture2D(tile,q*.87+cycle*vec2(0.,1.)).rg-.5;
  vec2 slope=.077*w+.061*a+.042*b;
  if(!lite)slope+=.018*(texture2D(tile,p*1.9+cycle*vec2(2.,-1.)).rg-.5);
  slope+=vec2(.009,.022)*cos(dot(p,vec2(9.,23.))+angle*11.+sin(8.*p.x-angle*4.));
  slope+=vec2(.015,-.006)*cos(dot(p,vec2(35.,-17.))-angle*19.+2.*a.x);
  slope*=ripples;
  // Local circular disturbances are slopes only. Fade smoothly before the
  // edge of each patch. XY stores the centre in metres, Z stores the strength.
  #if SOURCES > 0
  for(int i=0;i<SOURCES;i++){
    vec2 delta=p-sources[i].xy;
    float r2=dot(delta,delta);
    if(r2<.36){
      float radius=sqrt(r2);
      float strength=smoothstep(.04,.18,radius)*(1.-smoothstep(.19,.60,radius));
      float wave=sin(50.*radius-angle*23.+float(i)*2.39);
      slope+=delta*(wave*strength*sources[i].z/max(radius,.04));
    }
  }
  #endif
  return slope;
}

void main(){
  vec2 uv=gl_FragCoord.xy/pixels;
  float range=1./gl_FragCoord.w;
  float path=viewRange(texture2D(depthMap,uv).x,planes)-range;
  if(path<=.0001)discard;
  vec3 V=normalize(cameraPosition-point);
  vec2 p=point.xz;
  vec2 tilt=slopes(p,cycle*6.2831853);
  vec3 N=normalize(vec3(tilt.x,1.,tilt.y));
  vec3 R=reflect(-V,N);
  float facing=clamp(dot(V,N),0.,1.);
  vec2 slope=(mat3(viewMatrix)*vec3(tilt.x,0.,tilt.y)).xy;
  vec2 aspect=vec2(pixels.y/pixels.x,1.);
  float optical;
  vec2 bend=-slope*aspect*min(.18,.83*path/max(range,1.));
  vec2 sampleUV=refractedUV(depthMap,planes,uv,bend,range,path,.12,optical);
  vec3 floorColour=texture2D(bed,sampleUV).rgb;

  // Project sunlight onto the refracted receiver, including passing fish.
  float distanceM=optical*length(cameraPosition-point)/range;
  vec2 hit=p-V.xz*min(2.5,distanceM);
  vec2 angle=sun.xz*.32*min(1.,distanceM*V.y);
  vec2 st=(hit+angle)*.43;
  vec2 warp=(texture2D(tile,st*.53+vec2(cycle,0.)).rg-.5)*.105;
  float lattice=texture2D(tile,st+warp+vec2(.0,cycle)).a;
  if(!lite)lattice+=.67*texture2D(tile,st*.87-warp-vec2(cycle,0.)).a;
  float lit=clamp(dot(floorColour,vec3(1.6,3.6,1.3)),0.,1.);
  floorColour*=1.+lattice*1.07*beam*lit*smoothstep(.06,.41,distanceM);
  vec3 under=mix(body*irradiance,floorColour,transmission(extinction,distanceM));

  // Reflection across a level plane. Filter and taper distortion at the frame edge.
  vec2 border=min(uv,1.-uv);
  vec2 distortion=vec2(slope.x,-slope.y)*aspect*.97*smoothstep(.0,.065,min(border.x,border.y));
  vec3 mirrored=reflectedLight(mirrorMap,uv,distortion);
  float fresnel=waterFresnel(facing);
  float sheen=clamp(fresnel+gloss*(1.-fresnel),0.,1.);
  vec3 result=mix(under,mirrored,sheen);
  float spec=max(0.,dot(R,sun));
  result+=beam*(2.2*pow(spec,1250.)+.055*pow(spec,95.));
  float film=smoothstep(0.,.026,distanceM*max(.22,V.y));
  gl_FragColor=vec4(mix(texture2D(bed,uv).rgb*.85,result,film),1.);
` +
  finish +
  '}'

// Horizontal, static footprint and a standard unparented Y-up perspective
// camera. Owns the two render targets, not the source geometry or renderer.
export function createStillWater(
  renderer:T.WebGLRenderer,
  surface:T.Mesh,
  { level = 0, extinction = [1.51, 0.65, 0.73], colour = 0x105656, gloss = 0.046, sources = [] }: {level?:number;extinction?:[number,number,number];colour?:T.ColorRepresentation;gloss?:number;sources?:T.Vector3[]} = {}
) {
  if (sources.length > 16 || !sources.every((p) => p && 'isVector3' in p && p.isVector3))
    throw RangeError('Expected up to 16 disturbance vectors')
  surface.updateWorldMatrix(true, false)
  const meshGeometry = surface.geometry.clone().applyMatrix4(surface.matrixWorld)
  const type = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
  // Floating-point renderability alone does not guarantee four samples.
  const gl = renderer.getContext()
  if(!('getInternalformatParameter' in gl))throw Error('Still water requires WebGL 2')
  const supported = (format:number): Int32Array => gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES)
  const colourSamples = supported(type === T.HalfFloatType ? gl.RGBA16F : gl.RGBA8)
  const depthSamples = supported(gl.DEPTH_COMPONENT24)
  const multisamples = Math.max(0, ...colourSamples.filter((n) => n <= 4 && depthSamples.includes(n)))
  const frustum = new T.Frustum(),
    projection = new T.Matrix4()
  meshGeometry.computeBoundingBox()
  const box = meshGeometry.boundingBox
  if(!box)throw Error('Missing water footprint')
  const footprint=box
  box.min.y = box.max.y = level
  const frame = new T.WebGLRenderTarget(1, 1, { type, depthTexture: new T.DepthTexture(1, 1) })
  const mirror = new T.WebGLRenderTarget(1, 1, { type })
  const tiles = new Map<boolean,T.DataTexture>()
  const params = {
    sources,
    bed: frame.texture,
    depthMap: frame.depthTexture,
    mirrorMap: mirror.texture,
    tile: null,
    pixels: new T.Vector2(),
    planes: new T.Vector2(),
    level,
    lite: false,
    cycle: 0,
    ripples: 1,
    body: new T.Color(colour),
    extinction: new T.Vector3(...extinction),
    gloss,
    sun: new T.Vector3(),
    beam: new T.Color(),
    irradiance: 1,
  }
  const uniforms = Object.fromEntries(Object.entries(params).map(([k, value]) => [k, { value }]))
  const copy = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { bed: uniforms.bed },
      depthWrite: false,
      depthTest: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        `uniform sampler2D bed;
      void main(){
        gl_FragColor=texture2D(bed,gl_FragCoord.xy/vec2(textureSize(bed,0)));
        ` +
        finish +
        '}',
    })
  )
  copy.frustumCulled = false
  copy.renderOrder = -1
  const water = new T.Mesh(
    meshGeometry,
    new T.ShaderMaterial({
      defines: { SOURCES: sources.length },
      uniforms,
      depthWrite: false,
      vertexShader: `varying vec3 point;
      uniform float level;
      void main(){
        point=vec3(position.x,level,position.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
      fragmentShader: fragment,
    })
  )
  water.frustumCulled = false // cull against the shader's flat world-space footprint below
  const composite = new T.Scene()
  composite.add(copy, water)
  const reflected = new T.PerspectiveCamera(),
    look = new T.Vector3()
  const plane = new T.Plane(),
    clip = new T.Vector4(),
    corner = new T.Vector4()
  function reflect(camera:T.PerspectiveCamera) {
    reflected.copy(camera)
    reflected.position.y = 2 * level - camera.position.y
    camera.getWorldDirection(look)
    look.y *= -1
    reflected.lookAt(look.add(reflected.position))
    reflected.updateMatrixWorld()
    // Move the near plane onto the pond. Reject the bed and fish before
    // rasterization, without compiling a clipped variant of every material.
    plane.normal.set(0, 1, 0)
    plane.constant = -level
    plane.applyMatrix4(reflected.matrixWorldInverse)
    clip.set(...plane.normal.toArray(), plane.constant)
    const p = reflected.projectionMatrix
    corner.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(camera.projectionMatrixInverse)
    clip.multiplyScalar(2 / clip.dot(corner))
    p.elements[2] = clip.x
    p.elements[6] = clip.y
    p.elements[10] = clip.z + 1
    p.elements[14] = clip.w
    reflected.projectionMatrixInverse.copy(p).invert()
  }
  function render(scene:T.Scene, camera:T.PerspectiveCamera, { cycle, sun, ripples = 1, irradiance = 1, clarity = 0.72, light = false }: {cycle:number;sun:T.DirectionalLight;ripples?:number;irradiance?:number;clarity?:number;light?:boolean}) {
    const { x: w, y: h } = renderer.getDrawingBufferSize(params.pixels)
    let texture=tiles.get(light)
    if(!texture){texture=patterns(light);tiles.set(light,texture)}
    uniforms.tile.value = texture
    uniforms.lite.value = light
    uniforms.cycle.value = cycle - Math.floor(cycle)
    uniforms.ripples.value = ripples
    uniforms.irradiance.value = irradiance
    params.extinction
      .fromArray(extinction)
      .multiplyScalar(Math.exp((0.72 - T.MathUtils.clamp(clarity, 0, 1)) * 2.1))
    params.planes.set(camera.near, camera.far)
    params.sun.copy(sun.position).normalize()
    params.beam.copy(sun.color).multiplyScalar(sun.intensity * 0.28)
    const samples = light ? 0 : multisamples
    if (frame.samples !== samples) {
      frame.dispose()
      frame.samples = samples
    }
    frame.setSize(w, h)
    const scale = light ? 0.25 : 0.5
    mirror.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)))
    const target = renderer.getRenderTarget()
    const auto = renderer.shadowMap.autoUpdate,
      visible = surface.visible
    try {
      surface.visible = false
      renderer.setRenderTarget(frame)
      renderer.render(scene, camera)
      // The same light-space shadows are valid in both views.
      renderer.shadowMap.autoUpdate = false
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      water.visible =
        camera.position.y > level + 0.001 && frustum.setFromProjectionMatrix(projection).intersectsBox(footprint)
      if (water.visible) {
        reflect(camera)
        renderer.setRenderTarget(mirror)
        renderer.render(scene, reflected)
      }
      renderer.setRenderTarget(target)
      renderer.render(composite, camera)
    } finally {
      surface.visible = visible
      renderer.shadowMap.autoUpdate = auto
      renderer.setRenderTarget(target)
    }
  }
  function dispose() {
    for (const m of [water, copy]) {
      m.geometry.dispose()
      m.material.dispose()
    }
    for (const tile of tiles.values()) tile.dispose()
    frame.dispose()
    mirror.dispose()
  }
  return { render, dispose }
}
