// SPDX-License-Identifier: MIT
import type { Environment } from './location.mjs'
import * as T from 'three'
import { waterOptics } from '../../shared/water-optics.mjs'

// Concentrate triangles on the intertidal strip and extend to the horizon.
function axis(min: number, max: number, steps: number, outside: number) {
  const values = Array.from({ length: steps + 1 }, (_, i) => min + ((max - min) * i) / steps)
  for (let i = 1; i <= 24; i++) {
    const k = (i / 24) ** 3
    values.push(max + (outside - max) * k)
    values.unshift(min + (-outside - min) * k)
  }
  return values
}
function grid(env: Environment, water: boolean) {
  const { light, shore, bed } = env
  const xs = axis(-30, 52, light ? 124 : 320, water ? 1240 : 480)
  const zs = axis(water ? -5 : -17, water ? 35 : 16, light ? 72 : 172, water ? 1150 : 420)
  const positions = [],
    indices = [],
    coast = [],
    gradient = []
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i],
        z = zs[j]
      positions.push(x, water ? 0 : bed(x, z), z)
      coast.push(z - shore(x))
      if (water) gradient.push((shore(x - 0.1) - shore(x + 0.1)) * 5)
      const a = j * xs.length + i,
        b = a + xs.length
      if (i && j < zs.length - 1) indices.push(a - 1, b - 1, a, a, b - 1, b)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('coast', new T.Float32BufferAttribute(coast, 1))
  if (water) g.setAttribute('gradient', new T.Float32BufferAttribute(gradient, 1))
  g.setIndex(indices)
  if (!water) g.computeVertexNormals()
  return g
}
export function sand(env: Environment, grain: T.Texture) {
  const material = new T.MeshStandardMaterial({ color: env.sand, roughness: 0.88 })
  material.onBeforeCompile = (s) => {
    s.uniforms.pattern = { value: grain }
    s.vertexShader =
      'attribute float coast; varying vec3 beachPoint; varying float beachDistance;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n beachPoint=position; beachDistance=coast;'
      )
    s.fragmentShader =
      'uniform sampler2D pattern; varying vec3 beachPoint; varying float beachDistance;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
   vec2 q=beachPoint.xz;
   vec4 patchA=texture2D(pattern,q*.031);
   vec4 patchB=texture2D(pattern,q*.13);
   vec4 sand=texture2D(pattern,q*.55);
   vec4 grit=texture2D(pattern,q*1.92);
   float speck=texture2D(pattern,q*2.2,-1.2).r;
   float wet=smoothstep(-5.,-1.,beachDistance+patchB.b*1.4);
   float surf=(1.-smoothstep(.3,1.,beachDistance));
   float ripple=sin(20.*q.y+2.*q.x+patchB.b*29.+sand.b*8.);
   float shade=.76+.35*patchA.b+.28*(patchB.b-.5)+.32*(sand.b-.5)+.4*(grit.r-.5)+.48*(speck-.5);
   shade+=.062*ripple*(1.-wet*surf)*smoothstep(.25,.84,patchA.b);
   shade-=.21*smoothstep(.54,.95,grit.a)*smoothstep(.4,.75,sand.b);
   float drift=smoothstep(.41,.74,patchA.b+.28*(patchB.b-.5)+.3*(sand.b-.5));
   vec3 colour=diffuseColor.rgb*shade*mix(vec3(1.12,1.07,1.),vec3(.59,.52,.43),wet*surf);
   colour=mix(colour,vec3(.086,.117,.064)*shade,smoothstep(3.,9.,beachDistance)*drift*.87);
   diffuseColor.rgb=mix(colour,vec3(.07,.104,.034)*shade,smoothstep(13.,22.,-beachDistance+patchB.b*4.)*.84);
   `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     normal=normalize(normal+mat3(viewMatrix)*vec3((sand.r-.5)*.34+(grit.r-.5)*.47,0.,(sand.g-.5)*.36+(grit.g-.5)*.47+.041*ripple)*(1.-.75*wet));
   `
        )
  }
  const mesh = new T.Mesh(grid(env, false), material)
  mesh.name = 'Shore and seabed'
  mesh.receiveShadow = true
  return mesh
}
const common = waterOptics + `
uniform sampler2D baseMap,depths,reflectionMap,pattern;
uniform vec2 dimensions;
uniform vec3 sun,skyline,sunlight;
uniform float seconds,energy;
float rangeAt(vec2 uv){
 float d=texture2D(depths,uv).x;
 return viewRange(d,vec2(.12,1800.));
}
float wash(vec2 p){
 return .13*energy*sin(seconds*1.26+.39*p.x+.65*sin(.69*p.x))+.046*sin(2.42*seconds-.92*p.x)+.017*cos(3.52*p.x-seconds);
}
`
const end = `
gl_FragColor.rgb*=1.04-.26*dot(uv-.5,uv-.5);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 gl_FragColor.rgb+=.013*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
`
export function background(uniforms: Record<string, T.IUniform<unknown>>, light: boolean) {
  const mat = new T.ShaderMaterial({
    defines: { AO: light ? 0 : 1 },
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:
      common +
      `
 uniform mat4 unproject;
 vec3 scenePosition(vec2 uv){
  vec4 point=unproject*vec4(uv*2.-1.,texture2D(depths,uv).x*2.-1.,1.);
  return point.xyz/point.w;
 }
 float ambient(vec3 p,vec2 uv){
  vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
  float distanceM=length(cameraPosition-p);
  if(distanceM>90.||p.y<-.32)return 1.;
  float radius=min(.83,.075*distanceM);
  float pixels=radius/(distanceM*1.22);
  float theta=6.283*fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)));
  float sum=0.;
  for(int i=0;i<12;i++){
   float t=(float(i)+.5)/12.;
   float a=theta+float(i)*2.39996;
   vec2 offset=vec2(cos(a)*dimensions.y/dimensions.x,sin(a))*t*t*pixels;
   vec3 delta=scenePosition(uv+offset)-p;
   float len=length(delta);
   sum+=max(.0,(dot(normal,delta)-.004)/(len+.001)-.1)*(1.-smoothstep(radius*.15,radius,len));
  }
  return max(.37,1.-sum*.165);
 }
 void main(){
  vec2 uv=gl_FragCoord.xy/dimensions;
  vec3 base=texture2D(baseMap,uv).rgb;
  vec3 p=scenePosition(uv);
  #if AO
   base*=ambient(p,uv);
  #endif
  if(p.y<.61 && p.y>-.35 && length(cameraPosition-p)<105.){
   vec3 v=normalize(cameraPosition-p);
   vec4 n=texture2D(pattern,p.xz*.3);
   float edge=.21*energy+.063+wash(p.xz)*.46+.21*(n.b-.5);
   float wet=1.-smoothstep(edge-.04,edge+.17,p.y);
   vec3 sky=texture2D(reflectionMap,vec2(uv.x,1.-uv.y)+(n.rg-.5)*.021).rgb;
   float f=.046+.93*pow(1.-clamp(v.y,0.,1.),4.);
   base=mix(base,mix(base*.66,sky,f),wet);
  }
  gl_FragColor=vec4(base,1.);
 ` +
      end +
      '}',
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  return mesh
}
export function ocean(env: Environment, uniforms: Record<string, T.IUniform<unknown>>) {
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader:
      common +
      `
 attribute float coast,gradient;
 varying vec3 point,waveNormal;
 varying float shoreDistance,breaker,phase;
 float swell(vec2 p,float d,out float angle,out float comb){
  float t=seconds;
  float deep=smoothstep(0.,16.,d);
  float nearFactor=smoothstep(-.7,3.8,d);
  float jitter=.8*sin(.54*p.x+.1*p.y)+.5*sin(.85*p.x-.31*p.y+.48*t)+.24*sin(2.5*p.x+t);
  float front=mix(d,p.y,deep)+.18*p.x+1.15*sin(.21*p.x+.13*t)+.29*jitter;
  angle=front*.94+t*1.45;
  float pulse=.5+.5*cos(angle);
  float height=pow(pulse,6.)*(.81+.19*sin(.23*p.x+1.5*p.y));
  float steep=smoothstep(.4,3.,d)*(1.-smoothstep(6.,15.,d));
  comb=steep*height;
  float waves=.19*sin(p.y*.63+p.x*.16+t*1.05)+.105*sin(p.y*1.6-p.x*.41+t*1.88)
             +.074*sin(p.x*.72+p.y*.84+t*1.38)+.035*sin(p.x*1.9+p.y*3.15+t*2.41);
  float swash=wash(p)+.034*sin(angle+1.07)+.018*jitter;
  float y=mix(swash,energy*(.18*cos(angle)+.26*comb+waves*(.34+.66*deep)),nearFactor);
  y*=1.-smoothstep(90.,350.,length(p));
  return y;
 }
 void main(){
  vec2 p=position.xz;
  float d=coast;
  float y=swell(p,d,phase,breaker);
  float a,b;
  float nextX=swell(p+vec2(.048,0.),d+.048*gradient,a,b);
  float nextZ=swell(p+vec2(0.,.048),d+.048,a,b);
  waveNormal=normalize(vec3(y-nextX,.048,y-nextZ));
  point=vec3(p.x,y,p.y);
  shoreDistance=d;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`,
    fragmentShader:
      common +
      `
 varying vec3 point,waveNormal;
 varying float shoreDistance,breaker,phase;
 uniform vec3 deepColour,lagoon,extinction;
 uniform float fogPower;
 void main(){
  vec2 uv=gl_FragCoord.xy/dimensions;
  float range=1./gl_FragCoord.w;
  float path=rangeAt(uv)-range;
  if(path<=0.)discard;
  float t=seconds;
  vec2 p=point.xz;
  vec3 V=normalize(cameraPosition-point);
  vec3 N=normalize(waveNormal);
  vec2 q=p+vec2(.06*t,.35*t)+vec2(.23*sin(p.y+1.14*t),.24*sin(p.x*.67+t));
  vec4 a=texture2D(pattern,q*vec2(.018,.041));
  vec4 b=texture2D(pattern,(p-vec2(.065*t,-.19*t))*.18);
  vec4 c=texture2D(pattern,(p+vec2(.14,.078)*t)*.58);
  vec4 fine=texture2D(pattern,(p-vec2(.041,-.03)*t)*1.65);
  float roughness=(.42+.66*energy)*mix(.29,1.,smoothstep(-1.,4.,shoreDistance));
  vec2 chop=((a.rg-.5)*.25+(b.rg-.5)*.21+(c.rg-.5)*.135+(fine.rg-.5)*.084)*roughness;
  N=normalize(N+vec3(chop.x,0.,chop.y));
  float nv=clamp(dot(N,V),.0,1.);
  float fresnel=waterFresnel(nv);
  vec3 R=reflect(-V,N);
  // Reject refracted samples that cross foreground silhouettes.
  vec2 bend=N.xz*min(.036,path*.009);
  float optical;
  vec2 through=refractedUV(depths,vec2(.12,1800.),uv,bend,range,path,.45,optical);
  vec3 floorColour=texture2D(baseMap,through).rgb;
  vec2 bedPoint=p-V.xz*min(6.,optical);
  vec2 warp=(texture2D(pattern,bedPoint*.084+vec2(.02*t)).rg-.5)*.068;
  float caustic=texture2D(pattern,bedPoint*.18+warp+vec2(.014*t,.021*t)).a;
  caustic+=texture2D(pattern,bedPoint*.12-warp+vec2(-.022*t,.018*t)).a;
  floorColour*=1.+caustic*.5*smoothstep(.16,1.,path);
  vec3 attenuation=transmission(extinction,optical);
  vec3 scatter=mix(lagoon,deepColour,smoothstep(2.,26.,shoreDistance))*(.62+.46*max(.0,dot(N,sun)));
  vec3 submerged=mix(scatter,floorColour,attenuation);
  submerged*=1.-.15*smoothstep(.4,2.8,shoreDistance)*(1.-smoothstep(2.8,7.,shoreDistance));
  vec3 reflection=reflectedLight(reflectionMap,uv,vec2(N.z*.074,N.x*.145));
  float distanceFog=1.-exp(-pow(max(range,0.)*fogPower,2.));
  float waveShade=.85+.23*dot(N,sun)+.12*(a.b-.5);
  vec3 surface=mix(submerged*waveShade,reflection,fresnel);
  surface+=vec3(.025,.15,.14)*max(0.,point.y)*smoothstep(.2,.6,1.-nv);
  float spec=clamp(dot(R,sun),.0,1.);
  surface+=sunlight*(pow(spec,1050.)*4.8+pow(spec,84.)*.1)*smoothstep(0.,.12,path);
  // White water is transported in strands as each crest folds and disperses.
  vec2 pull=vec2(.27*sin(.91*t+p.y*.84),.43*t+.27*sin(phase));
  vec2 flow=p+pull+.94*(a.bg-.5)+.31*(b.rb-.5)+.16*(c.bg-.5);
  vec4 froth=texture2D(pattern,flow*.21);
  vec4 film=texture2D(pattern,flow*.84);
  float lace=froth.a*.45+film.a*.35+fine.a*.2;
  float bubbles=.6*froth.b+.27*film.b+.13*c.b;
  float shallows=path*max(.11,V.y);
  float rim=1.-smoothstep(.01,.15*energy+.044,shallows+.118*(b.b-.5));
  float streak=(1.-smoothstep(.0,2.1+.95*energy,shoreDistance))*.38;
  float crest=breaker*(.76+.25*energy);
  float spray=clamp(max(rim*.58,crest)+streak+.07*energy,0.,1.);
  float foam=smoothstep(.79,1.13,bubbles+.36*spray+.69*lace+.084*(c.r-.5));
  float holes=smoothstep(.34,.77,film.b+.22*fine.r);
  float margin=1.-smoothstep(.0,.072+.035*froth.b,shallows);
  foam=max(foam,.64*margin*holes+.14*rim+.066*(b.g-.5));
  foam*=smoothstep(.08,.46,spray+.31*bubbles);
  foam*=.54+.32*film.g+.27*fine.r;
  foam*=1.-smoothstep(18.,50.,shoreDistance);
  vec3 white=vec3(.74,.86,.89)*(.44+.81*bubbles+.51*lace+.24*fine.r)*(.56+.73*sunlight*max(.32,dot(N,sun)));
  float aeration=smoothstep(.16,.67,breaker+(.25*lace+.39*(a.r-.5)+.23*(fine.r-.5)))*smoothstep(.25,1.2,shoreDistance);
  surface=mix(surface,white,clamp(foam+.61*aeration,0.,1.));
  surface=mix(surface,skyline,distanceFog*.85);
  // Thin contact film at the leading edge of each wave.
  surface=mix(texture2D(baseMap,uv).rgb*.67,surface,smoothstep(.0,.012,shallows));
  gl_FragColor=vec4(surface,1.);
 ` +
      end +
      '}',
  })
  const mesh = new T.Mesh(grid(env, true), mat)
  mesh.name = 'Breaking surf'
  return mesh
}
