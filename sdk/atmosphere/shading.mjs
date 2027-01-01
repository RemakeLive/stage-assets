// SPDX-License-Identifier: MIT
// Perspective background. Ignore camera translation and any oblique near plane
// applied by a planar mirror. This also supports an asymmetric perspective frustum.
export const vertexShader = /* glsl */ `
varying vec3 worldRay;
void main() {
  vec2 xy = (position.xy + projectionMatrix[2].xy) /
            vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
  worldRay = vec3(xy,-1.) * mat3(viewMatrix);
  gl_Position = vec4(position.xy,1.,1.);
}
`
export const fragmentShader = /* glsl */ `
precision highp sampler3D;
uniform sampler3D field;
uniform sampler2D table;
uniform vec2 drift;
uniform vec3 sun,moon,sunColor,cloudSun,cloudBase,cloudTop,lightDirection;
uniform float coverage,cirrus,density,day,night,lunar,stars,sunRadius,haze,grey;
uniform bool disk;
varying vec3 worldRay;

float grain(vec2 pixel) {
  uvec2 p=uvec2(pixel);
  uint k=p.x*1331789u+p.y*336983u;
  k=(k^(k>>13u))*1663589u;
  return float(k^(k>>16u))*(1./4294967296.);
}
vec3 skyRadiance(vec3 d) {
  vec2 uv=vec2(sqrt(length(sun-d)*.5),sqrt(max(0.,d.y)));
  return textureLod(table,(uv*vec2(127.,63.)+.5)/vec2(128.,64.),0.).rgb;
}
vec2 noiseAt(vec3 p) {
  return textureLod(field,p,0.).rg;
}
float starsAt(vec3 d) {
  // Sparse direction-space points avoid seams at the meridian.
  vec3 cell=floor(d*245.);
  vec3 u=fract(cell*vec3(.1731,.1629,.1163));
  u+=dot(u,u.yzx+19.52);
  vec3 centre=fract((u.xyz+u.zxy)*u.yzx);
  float rank=fract(dot(centre,vec3(17.71,2.18,13.19)));
  float dist=length(fract(245.*d)-(.29+.42*centre));
  float shape=1.-smoothstep(.0,.24,dist);
  return smoothstep(.95,.998,rank)*shape*(.24+2.*pow(rank,170.));
}
vec3 celestial(vec3 d, out vec3 bodies) {
  bodies=vec3(0.);
  vec3 col=skyRadiance(d);
  float sunDist=length(sun-d);
  float md=length(moon-d);
  col+=vec3(.26,.49,1.)*lunar*.12*exp(-13.*md);
  float limb=smoothstep(-.001,.001,d.y);
  if(disk) {
    float px=max(.00022,.58*fwidth(sunDist));
    bodies+=sunColor*48.*limb*smoothstep(-.009,.018,sun.y)*
      (1.-smoothstep(sunRadius-px,sunRadius+px,sunDist));
    vec3 moonLocal=(d-moon)*120.;
    float mare=noiseAt(moonLocal*.36).x;
    bodies+=vec3(.66,.83,1.)*lunar*limb*(1.3+mare*1.9)*
      (1.-smoothstep(.0075,.009,md));
  }
  if(night>.01) col+=stars*night*starsAt(d)*smoothstep(.04,.48,d.y)*vec3(.81,.9,1.);
  return col;
}

// Separate warped ice-cloud sheet, above the accumulated low deck.
vec3 ice(vec3 d,vec3 behind) {
  if(cirrus<=0.) return behind;
  vec2 uv=(d.xz/(d.y+.04)+drift*.27);
  uv=mat2(.88,.48,-.48,.88)*uv;
  vec3 p=vec3(uv*vec2(.064,.17),.63);
  float warp=noiseAt(p*.51).r;
  p.y+=warp*.32;
  float veil=noiseAt(p).r;
  p.y*=4.;
  float streaks=.6*noiseAt(p*1.83).r+.27*noiseAt(p*4.1).r+.13*noiseAt(p*10.4).r;
  float wisps=smoothstep(.53,.81,.68*veil+.32*streaks+(cirrus-.5)*.16);
  float op=cirrus*wisps*smoothstep(.015,.23,d.y)*(.08+.72*streaks);
  return mix(behind,cloudTop*.85+cloudSun*.72,op);
}

// Distances are in kilometres. A gently curved shell bounds the grazing path.
const float bottom=1.55, depth=1.35, curve=.000092;
float layerHeight(vec3 p) {
  return (p.y+curve*dot(p.xz,p.xz)-bottom)/depth;
}
float cloud(vec3 p,float h,bool detail) {
  vec3 q=(p+vec3(drift.x,0.,drift.y))*vec3(.057,.13,.065);
  q.z+=q.x*.37;
  q.x+=h*.021;
  vec2 flow=noiseAt(q*2.54+.37);
  q.xz+=vec2(flow.x-.5,flow.y-.68)*.061;
  vec2 seed=noiseAt(q);
  float weather=noiseAt(q*.48+.65).x;
  float billow=noiseAt(q*3.2+.23).g;
  float value=seed.r+.41*(weather-.48)+.085*(seed.g-.7)+.127*(billow-.7);
  if(detail) {
    vec2 edge=noiseAt(q*8.1+vec3(.63,.47,.21));
    value+=.075*(edge.y-.7)+.132*(edge.x-.51);
    #ifndef LIGHT
      value+=.078*(noiseAt(q*26.7).r-.5);
    #endif
  }
  float heightFalloff=.25*pow(max(0.,h-.16),1.39)+.14*(1.-smoothstep(.0,.23,h));
  float base=value-heightFalloff-(.826-coverage*.628);
  return density*smoothstep(0.,.065,h)*(1.-smoothstep(.78,1.,h))*smoothstep(-.02,.22,base);
}

float cloudLight(vec3 p) {
  // Growing intervals allocate most samples to nearby occluders.
  float path=0., width=.064;
  float tau=0.;
  for(int j=0;j<SHADOW_STEPS;j++) {
    vec3 s=p+lightDirection*(path+width*.62);
    float h=layerHeight(s);
    if(h>1.||h<0.) break;
    tau+=width*cloud(s,h,false);
    path+=width;
    width*=2.18;
  }
  return exp(-7.*tau)*.78+.22*exp(-1.37*tau);
}
float intersection(float y,float altitude) {
  return 2.*altitude/(y+sqrt(y*y+4.*curve*altitude*(1.-y*y)));
}

vec3 traceClouds(vec3 d,vec3 behind,vec3 bodies) {
  if(coverage<=0.||density<=0.)return behind+bodies;
  float nearT=intersection(d.y,bottom),farT=intersection(d.y,bottom+depth);
  float stepT=(farT-nearT)/float(VIEW_STEPS);
  float shift=.5+(grain(gl_FragCoord.xy)-.5)*.32;
  float t=nearT+shift*stepT;
  float mu=max(0.,dot(d,lightDirection));
  float halo=.56+.18*mu*mu+1.05*pow(mu,23.)+2.75*pow(mu,186.);
  vec3 result=vec3(0.);
  float through=1.;
  for(int i=0;i<VIEW_STEPS;i++,t+=stepT) {
    vec3 p=d*t;
    float h=layerHeight(p);
    float vapor=cloud(p,h,true);
    if(vapor>.0005) {
      float trans=exp(-vapor*stepT*14.4);
      float direct=cloudLight(p);
      vec3 diffuse=mix(cloudBase,cloudTop,smoothstep(.05,.81,h));
      vec3 scatter=diffuse*(.46+.54*direct)+cloudSun*halo*direct*(.66+.34*sqrt(min(1.,vapor*4.)));
      result+=through*scatter*(1.-trans);
      through*=trans;
      if(through<.006){through=0.;break;}
    }
  }
  float distanceFade=exp(-(.018+haze*.069)*max(0.,nearT-2.));
  float aerial=smoothstep(.008,.082,d.y)*distanceFade;
  return mix(behind,result+through*behind,aerial)+bodies*mix(1.,through,mix(smoothstep(.008,.126,d.y),1.,grey));
}

void main() {
  vec3 d=normalize(worldRay);
  vec3 bodies;
  vec3 col=celestial(d,bodies);
  if(d.y>.008) col=traceClouds(d,ice(d,col),bodies);
  else col+=bodies;
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
