import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'

// Instanced bark and blossoms use the same world-space motion in both
// passes. All vertices of a limb share one hierarchy matrix. Secondary
// motion follows the spray UVs and fades at the point of attachment.
type Scalar={value:number}
type Options={palette?:T.DataTexture;stride?:number;flowers?:boolean;grass?:boolean;seasonal?:boolean}
export function animate(mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,time:Scalar,wind:Scalar,{palette,stride=0,flowers=false,grass=false,seasonal=false}:Options={}){
  const {map,alphaTest,side}=mesh.material
  mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest,side})
  const intro=`uniform float seconds, power;
    ${palette?`attribute float joint;
      uniform highp sampler2D poses;
      mat4 fork(){
        int row=gl_InstanceID*${stride}+int(joint+.5);
        return mat4(texelFetch(poses,ivec2(0,row),0),texelFetch(poses,ivec2(1,row),0),
                    texelFetch(poses,ivec2(2,row),0),texelFetch(poses,ivec2(3,row),0));
      }`:''}
  `
  const bend=`#include <begin_vertex>
    ${palette?'transformed=(fork()*vec4(transformed,1.)).xyz;':''}
    ${flowers||grass?`
    vec4 rest=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      rest=instanceMatrix*rest;
    #endif
    vec3 w=(modelMatrix*rest).xyz;
    float phase=seconds*6.45-w.x*2.+w.z*3.62;
    float amount=${grass?'smoothstep(.015,.17,w.y)*.023':'(.38+.62*abs(uv.x-.5))*smoothstep(1.,3.,w.y)*.043'};
    transformed.xz+=power*amount*vec2(sin(phase)+.32*sin(phase*1.53+w.y*7.),.53*cos(phase*.75+w.z));
    transformed.y+=power*amount*.55*sin(phase*1.33+w.y*5.);
    `:''}
  `
  for(const material of [mesh.customDepthMaterial,mesh.material]){
    material.customProgramCacheKey=()=>[stride,flowers,grass,seasonal].join('-')
    material.onBeforeCompile=shader=>{
      shader.uniforms.seconds=time;shader.uniforms.power=wind
      if(palette)shader.uniforms.poses={value:palette}
      shader.vertexShader=intro+shader.vertexShader.replace('#include <begin_vertex>',bend)
      if(palette)shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        objectNormal=mat3(fork())*objectNormal;
        #ifdef USE_TANGENT
          objectTangent=mat3(fork())*objectTangent;
        #endif
      `)
      // Thin surface approximation. Add warm forward scattering where
      // the eye looks through blossoms into the key light.
      if(flowers&&material===mesh.material)shader.fragmentShader=shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        vec3 sun=${seasonal?'directionalLights[0].direction':'normalize(mat3(viewMatrix)*vec3(-9.,12.,-6.))'};
        float through=pow(max(dot(-normalize(vViewPosition),sun),0.),3.);
        float wrapped=max(0.,.22-.78*dot(normal,sun));
        outgoingLight+=diffuseColor.rgb*${seasonal?'directionalLights[0].color*.27':'vec3(1.,.74,.59)'}*(.12+.72*through)*wrapped;
        #include <opaque_fragment>`)
    }
  }
}

export function water(mesh:T.Mesh,clock:Scalar,period=0,clear=false){
  mesh.updateWorldMatrix(true,false)
  const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
  geo.translate(0,.18,0).rotateX(Math.PI/2)
  if(!('ReflectorShader' in Reflector))throw Error('Missing reflection shader')
  const base=Reflector.ReflectorShader
  if(!base||typeof base!=='object'||!('vertexShader' in base)||typeof base.vertexShader!=='string')
    throw Error('Invalid reflection shader')
  const shader={...base,vertexShader:'varying vec3 lake;\n'+base.vertexShader.replace(
    'void main() {','void main() {lake=(modelMatrix*vec4(position,1.)).xyz;'),
    fragmentShader:`varying vec3 lake; uniform float seconds;
    uniform sampler2D tDiffuse; varying vec4 vUv;
    void main(){
      vec2 p=lake.xz;
      float d=length(cameraPosition-lake);
      float incidence=abs(normalize(cameraPosition-lake).y);
      float fresnel=.18+.69*pow(1.-incidence,2.);
      float h=sin(p.y*19.+2.4*seconds+sin(p.x*4.6))+sin(dot(p,vec2(7.,27.))-seconds*1.7);
      float k=sin(dot(p,vec2(13.,-17.))+1.3*seconds+.78*h);
      vec2 uv=vUv.xy/vUv.w+vec2(k*.002,h*.003)*min(1.,3.9/d);
      vec3 reflection=texture2D(tDiffuse,uv).rgb;
      vec3 body=mix(vec3(.017,.067,.07),vec3(.073,.246,.225),smoothstep(0.,1.,incidence+.035*h));
      body*=.61+.39*smoothstep(.45,1.83,abs(p.x));
      gl_FragColor=vec4(mix(body,reflection*vec3(.84,.94,.94),fresnel)+.013*vec3(h+k),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}
  if(period){
    const hz=2*Math.PI/period
    for(const rate of [2.4,1.7,1.3]){
      const match=rate===1.7?'seconds*1.7':rate+'*seconds'
      shader.fragmentShader=shader.fragmentShader.replace(match,(hz*Math.round(rate/hz)).toFixed(8)+'*seconds')
    }
  }
  if(clear)shader.fragmentShader=shader.fragmentShader.replace('vec3(h+k),1.);',
    'vec3(h+k),.23+.68*fresnel);')
  const pond=new Reflector(geo,{textureWidth:640,textureHeight:360,multisample:0,clipBias:.002,shader})
  if(!(pond.material instanceof T.ShaderMaterial))throw Error('Expected a reflection material')
  if(clear){pond.material.transparent=true;pond.material.depthWrite=false}
  pond.material.uniforms.seconds=clock
  pond.rotation.x=-Math.PI/2
  pond.position.y=-.18
  return pond
}

export function lights(scene:T.Scene,withSky=true){
  scene.background=new T.Color(0xffeee1)
  scene.fog=new T.FogExp2(0xf8e6df,.036)
  if(withSky)scene.add(new T.Mesh(new T.SphereGeometry(134,30,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 v;
      void main(){v=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
      void main(){
        vec3 d=normalize(v);
        float a=pow(max(dot(d,normalize(vec3(-9.,5.,-6.))),0.),12.);
        gl_FragColor=vec4(mix(vec3(1.6,1.29,1.09),vec3(.28,.62,.98),smoothstep(-.02,.41,d.y))+a*vec3(1.9,1.3,.87),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })))
  const sun=new T.DirectionalLight(0xffe2bd,3.5)
  sun.position.set(-9,12,-6)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-17,right:17,bottom:-16,top:16,near:.1,far:45})
  sun.shadow.normalBias=.019;sun.shadow.bias=-.00029;sun.shadow.radius=2
  scene.add(sun,new T.HemisphereLight(0xf2f6ff,0xe7c5ad,1.62))
  return sun
}

// Scatter small leaf fans on the actual upward faces of the clipped shrubs.
// Impact stays bounded even with a different source mesh.
export function understory(host:T.Mesh){
  host.updateWorldMatrix(true,false)
  let state=489
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const fan=new T.BufferGeometry(),p=[],c=[]
  for(let i=0;i<5;i++){
    const a=2.4*i,h=.34+rand()*.84,l=.69+rand()*.46,s=Math.sin(a),k=Math.cos(a)
    p.push(0,-.07,0,s*l*.57+k*.22,h*.67,k*l*.57-s*.22,s*l,h,k*l,
      0,-.07,0,s*l,h,k*l,s*l*.57-k*.22,h*.63,k*l*.57+s*.22)
    for(const shade of [.24,.84,1.3,.24,1.3,.69])c.push(shade,shade,shade)
  }
  fan.setAttribute('position',new T.Float32BufferAttribute(p,3))
  fan.setAttribute('color',new T.Float32BufferAttribute(c,3))
  fan.computeVertexNormals()
  const group=new T.InstancedMesh(fan,new T.MeshStandardMaterial({vertexColors:true,roughness:.76,side:T.DoubleSide}),6400)
  const g=host.geometry,up=new T.Vector3(0,1,0),tri=new T.Triangle(),axis=new T.Vector3(),item=new T.Object3D()
  const index=g.index
  if(!index)throw Error('Missing understory index')
  const point=(i:number,v:T.Vector3)=>v.fromBufferAttribute(g.attributes.position,index.getX(i)).applyMatrix4(host.matrixWorld)
  let n=0
  for(let i=0;i<index.count&&n<6400;i+=3){
    point(i,tri.a);point(i+1,tri.b);point(i+2,tri.c)
    tri.getNormal(axis)
    if(axis.y<-.12||Math.max(tri.a.y,tri.b.y,tri.c.y)<.021)continue
    const nearby=tri.a.x< -7&&tri.a.z>1&&tri.a.z<6
    const count=Math.round(tri.getArea()*(nearby?134:tri.a.length()<9?51:2))
    for(let j=0;j<count&&n<6400;j++){
      const u=Math.sqrt(rand()),v=rand()
      item.position.copy(tri.a).multiplyScalar(1-u).addScaledVector(tri.b,u*(1-v)).addScaledVector(tri.c,u*v)
      if(item.position.y<.04)continue
      item.quaternion.setFromUnitVectors(up,axis)
      item.rotateY(rand()*6.28)
      item.scale.setScalar(.049+rand()*.08)
      item.updateMatrix()
      group.setMatrixAt(n,item.matrix)
      group.setColorAt(n++,new T.Color().setHSL(.209+rand()*.068,.31+rand()*.28,.29+rand()*.28,T.SRGBColorSpace))
    }
  }
  group.count=n
  group.receiveShadow=true
  return group
}

export function weather(material:T.Material){
  material.customProgramCacheKey=()=>'rough-stone'
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 place;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nplace=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 place;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 grain=place*vec3(11.,18.,17.);
      float bands=sin(grain.y+grain.z*.6+sin(grain.x+.5*grain.z)+sin(1.5*grain.z));
      float mottling=sin(3.7*place.x+2.6*place.z+bands)*sin(grain.z*.17+place.y);
      diffuseColor.rgb*=.88+.085*bands+.16*mottling;
      diffuseColor.rgb*=mix(.68,1.,smoothstep(.04,.4,place.y));
    `)
  }
}
