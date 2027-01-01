// Original Kohaku carp, CC0-1.0. Proportions and landmarks informed by
// https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_commoncarp.htm
// https://www.fishbase.se/summary/1450 and side and dorsal photography at
// https://www.teichzeit.de/koi-kohaku-rot/weiss-premium-zuchtlinie
// https://wa-gokoro.jp/news/traditional-culture-colored-carp-86/
import * as T from 'three'
const {sin,cos,exp,abs,sqrt,PI}=Math,tau=2*PI
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const mix=(a,b,t)=>a+(b-a)*t
const sq=x=>x*x
const bell=x=>exp(-x*x)
const clamp=x=>Math.max(0,Math.min(1,x))
const rgb=hex=>new T.Color(hex).convertLinearToSRGB().toArray().map(x=>x*255)
const V=(...args)=>new T.Vector3(...args)
const mat=(name,color,roughness=.45,options={})=>new T.MeshStandardMaterial({name,color,roughness,...options})
function add(parent,name,geometry,material,x=0,y=0,z=0){
  const obj=geometry?new T.Mesh(geometry,material):new T.Group()
  obj.name=name
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}

// 35 cycloid scales along each lateral line. The half-pitch shift, arched
// trailing edge and shadow define each shingle. Both maps meet at the belly.
function skin(seed,lite,vermilion){
  const w=lite?512:1024,h=w/2
  const base=new Uint8Array(w*h*4),bump=base.slice(),rough=base.slice()
  const height=new Float32Array(w*h),red=rgb(vermilion),pearl=rgb('#efe8d7')
  const phase=seed*1.537
  function pigment(u,a){
    const z=u+.008*sin(7*a+phase)+.005*sin(19*a-u*17)+.0025*sin(47*a+u*234)
    const side=a+.085*sin(u*36)+.05*sin(u*82+phase)+.032*sin(126*u+8*a)
    const mark=(x,y,rx,ry)=>1-sq((z-x)/rx)-sq((side-y)/ry)
    return Math.max(mark(.131,.04,.087,1.01),mark(.236,-.09,.078,.74),
      mark(.337,-.62,.087,1.17),mark(.385,.64,.103,1.16),
      mark(.569,-.54,.094,.96),mark(.644,.2,.091,1.55),
      mark(.834,.34,.078,.96),mark(.882,-.2,.055,.83))
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h,a=(v-.5)*tau
    const k=y*w+x,i=k*4
    const grain=sin((k+seed)*1.754+sin(k*41.78)*75.49)
    const fleck=.5*sin(175*u+sin(18*a)*5+1.4*cos(39*a+24*u))+.5*sin(132*a+9*sin(u*60))
    const shadow=bell((u-.109)/.033)*bell((abs(a)-1.27)/.42)
    const fold=bell((u-.21+.028*sq(cos(a)))/.013)*sq(sin(a))
    const b=24*v+.26*sin(2*a)*sin(PI*u)
    const row=Math.round(b),dy=b-row
    const s=46*(u-.24)+.5*row+.32*(1-sqrt(1-3.8*dy*dy))
    const dx=s-Math.floor(s),rim=bell((dx-.91)/.06)
    const strength=smooth(u,.21,.27)*(1-.72*smooth(u,.85,.996))*(1-.9*smooth(abs(a),1.9,2.98))
    const edge=sin(row*31+Math.floor(s)*1.546+phase)
    const hi=smooth(pigment(u,a)+strength*(edge*.15+.25*dy)+grain*.035,-.071,.075)
    const line=bell((abs(a)-1.56+.14*sin(PI*u))/.025)*strength
    const relief=(.57*dx+.12*rim-.095*sq(2*dy))*strength+.023*grain+.024*fleck
    height[k]=relief
    const reliefColor=strength*(.053*edge+.075*rim-.092*bell((dx-.06)/.12)+.04*sin(dx*PI))
    const glow=.91+.065*cos(a)+.033*grain+.012*fleck+reliefColor-.11*line-.31*shadow-.095*fold
    const blush=bell((u-.12)/.09)*bell((abs(a)-1.57)/.65)
    for(let j=0;j<3;j++){
      const color=mix(pearl[j]+[14,-9,-14][j]*blush,red[j],hi)
      base[i+j]=Math.round(255*clamp((glow*color+(j===2?14*strength:0))/255))
    }
    rough[i]=rough[i+2]=255
    rough[i+1]=Math.round(168+25*strength-56*relief+9*grain)
    base[i+3]=rough[i+3]=bump[i+3]=255
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=y*w+x,i=k*4
    const nx=(height[k+(x?-1:0)]-height[k+(x+1<w?1:0)])*(lite?.35:.51)
    const ny=(height[((y+h-1)%h)*w+x]-height[((y+1)%h)*w+x])*(lite?.35:.51)
    const d=127/Math.hypot(1,nx,ny)
    bump[i]=Math.round(128+nx*d);bump[i+1]=Math.round(128+ny*d);bump[i+2]=Math.round(128+d)
  }
  function texture(data){
    const t=new T.DataTexture(data,w,h)
    if(data===base)t.colorSpace=T.SRGBColorSpace
    t.wrapT=T.RepeatWrapping
    t.needsUpdate=true
    return t
  }
  return mat('Nacre and hi',0xffffff,.56,{metalness:.035,map:texture(base),normalMap:texture(bump),roughnessMap:texture(rough)})
}

// Longitudinal sections in mm. Half-width, back, belly.
const sections=[
 [0,9,-9,-18],[.016,16,2,-24],[.052,27,15,-32],[.107,36,28,-39],
 [.19,44,44,-47],[.245,48,52,-53],[.32,50,60,-56],[.44,49,63,-54],
 [.57,44,53,-45],[.69,35,40,-33],[.79,26,29,-20],[.90,17,22,-13],
 [.958,14,21,-12],[.985,11,22,-14],[1,.6,15,-9]]
function sample(u,j){
  let i=1
  while(u>sections[i][0]&&i<sections.length-1)i++
  const a=sections[Math.max(i-2,0)],b=sections[i-1],c=sections[i],d=sections[Math.min(i+1,sections.length-1)]
  const h=c[0]-b[0],t=clamp((u-b[0])/h)
  return mix(b[j],c[j],t*t*(3-2*t))+h*t*(1-t)*((1-t)*(c[j]-a[j])/(c[0]-a[0])-t*(d[j]-b[j])/(d[0]-b[0]))
}
function surface(u,a,thickness=1){
  const w=sample(u,1)*thickness,top=sample(u,2),low=sample(u,3)
  const flap=.223-.033*sq(cos(a))+.008*sin(3*abs(a))
  const gill=(2.7*bell((u-flap+.014)/.015)-1.1*bell((u-flap)/.006))*sin(a)**4
  const ridge=.65*sin(a)**2*bell((u-.12)/.067)
  return V((w+gill+ridge)*sin(a),mix(low,top,.5+.5*cos(a)),280-450*u)
}
function grid(nx,ny,fn,reverse=false,wrap=false){
  const xyz=[],uv=[],indices=[],colors=[]
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/ny
    const p=fn(u,v,colors)
    xyz.push(...p.toArray());uv.push(u,v)
    if(i&&j){
      const d=j*(nx+1)+i,b=d-1,c=d-nx-1,a=c-1
      if(!reverse)indices.push(a,c,b,b,c,d)
      else indices.push(a,b,c,b,d,c)
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,array,n] of [['position',xyz,3],['uv',uv,2],['color',colors,3]]){
    if(array.length)g.setAttribute(key,new T.Float32BufferAttribute(array,n))
  }
  g.setIndex(indices)
  g.computeVertexNormals()
  if(wrap){
    const norm=g.attributes.normal
    for(let a=0;a<=nx;a++){
      const b=a+ny*(nx+1)
      const n=V().fromBufferAttribute(norm,a).add(V().fromBufferAttribute(norm,b)).normalize()
      for(const i of [a,b])norm.setXYZ(i,n.x,n.y,n.z)
    }
  }
  return g
}
const axis=V(0,0,1)
function cord(points,width,lite){
  const spline=new T.CatmullRomCurve3(points)
  const seg=lite?9:20
  const {normals}=spline.computeFrenetFrames(seg,false)
  return grid(seg,lite?5:8,(t,v)=>{
    const normal=normals[Math.round(t*seg)].clone()
    return spline.getPointAt(t).addScaledVector(normal.applyAxisAngle(spline.getTangentAt(t),tau*v),width*(1-.94*t*t))
  },true,true)
}

export function build({seed=17,lod='hero',vermilion='#e1260b',thickness=1}={}){
  if(!(thickness>=.84&&thickness<=1.18))throw Error('Invalid carp thickness')
  const lite=lod==='compact'
  const root=new T.Group()
  root.name='Kohaku'
  root.scale.setScalar(.001)
  const body=grid(lite?80:180,lite?40:78,(u,v)=>surface(u,(v-.5)*tau,thickness),true,true)
  add(root,'Trunk',body,skin(seed,lite,vermilion))
  const lip=mat('Lip edge',0xe8ad89,.46),slit=mat('Gill cleft',0x915342)
  const dark=mat('Apertures',0x4d2722,.4),glass=mat('Cornea',0x0b1620,.12)
  const pale=mat('Opal',0xdad1b8,.29),lustre=mat('Reflection',0xf4ffff,.19)
  const iris=mat('Radial stroma',0xffffff,.34,{vertexColors:true,side:T.DoubleSide})
  function oval(parent,name,m,position,rx,ry,rz){
    const g=new T.SphereGeometry(1,lite?12:24,lite?8:14)
    g.scale(rx,ry,rz)
    return add(parent,name,g,m,...position)
  }
  const mouth=add(root,'Snout',null,null,0,-14,279)
  mouth.rotation.x=.21
  oval(mouth,'Oral cavity',dark,[0,0,1],10.4,4.6,1.8)
  const ring=grid(lite?32:56,lite?7:12,(u,v)=>{
    const a=u*tau,b=v*tau,m=3.4+.65*sin(a)
    return V((11+m*cos(b))*cos(a),(4.6+m*cos(b))*sin(a)-.34*cos(2*a),.2+m*sin(b)-2.4*sq(cos(a)))
  })
  add(mouth,'Upper and lower lips',ring,lip)
  for(const sign of [-1,1]){
    const side=sign<0?'R':'L'
    const point=(x,y,z)=>V(sign*x*thickness,y,z)
    const lid=surface(.109,sign*1.27,thickness)
    const eye=add(root,'Orbit.'+side,null,null,...lid.toArray())
    eye.quaternion.setFromUnitVectors(axis,point(.909,.24,.38).normalize())
    oval(eye,'Orbital cushion',pale,[0,0,-2],11.6,10.7,5)
    oval(eye,'Limbus',glass,[0,0,.3],8.9,8.3,4.4)
    const annulus=grid(lite?4:9,lite?32:84,(u,v,colors)=>{
      const a=tau*v,r=mix(3.7,7.9,u)
      const c=(.61+.14*sin(31*a)+.11*cos(a*41)+.18*sin(8*u-21*a))*(.4+.6*bell((u-.52)/.44))
      colors.push(c*.96,c*.79,c*.44)
      return V(cos(a)*r,sin(a)*r*.96,5.12-.04*r*r)
    },false,true)
    add(eye,'Iris',annulus,iris)
    oval(eye,'Pupil',glass,[0,0,4.22],4.6,4.73,1.35)
    oval(eye,'Catchlight',lustre,[1.57,2.28,5.21],.89,.72,.29)
    const nostril=surface(.059,sign*.93,thickness)
    const organ=add(root,'Naris.'+side,null,null,...nostril.toArray())
    organ.quaternion.setFromUnitVectors(axis,point(.59,.59,.55).normalize())
    oval(organ,'Nasal ridge',pale,[0,0,-.45],2.9,3.8,2.6)
    oval(organ,'Nasal recess',dark,[0,.4,1.47],1.55,2,.87)
    for(const [name,pts] of [['Maxillary',[[13,-15,275],[20,-19,268],[25,-27,262],[23,-38,251],[21,-39,243]]],
      ['Rostral',[[11,-9,278],[17,-9,277],[20,-13,271],[22,-18,269]]]]){
      const points=pts.map(p=>point(...p)),start=points[0].clone()
      const g=cord(points.map(p=>p.sub(start)),1.46,lite)
      add(root,name+'.'+side,g,lip,...start.toArray())
    }
    const pts=Array.from({length:16},(_,i)=>{
      const a=.67+1.98*i/15
      return surface(.223-.033*sq(cos(a))+.008*sin(3*a),sign*a,thickness).add(V(sign*.44,0,0))
    })
    add(root,'Operculum.'+side,cord(pts,.84,lite),slit)
  }
  // Each fluted fan spans from a moving base to a shaped trailing edge.
  const membrane=mat('Ivory fin rays',0xffffff,.37,{side:T.DoubleSide,vertexColors:true})
  function fin(name,n,at){
    const origin=at(0,.5)
    const geom=grid(lite?7:17,n*(lite?3:7),(t,f,color)=>{
      const p=at(t,f)
      const wave=cos(tau*f*n),rib=(.5+.5*wave)**2
      const strength=.54+.22*rib+.037*sin(f*44+t*3)+.08*sin(PI*t)
      const rootTint=bell(t/.28)
      color.push(strength+.045-.11*t,strength-.105*rootTint,strength-.22*rootTint+.044*t)
      p.x+=.34*wave*(.35+.65*t)
      p.z+=.9*(1-rib)*t**5
      return p.sub(origin)
    })
    add(root,name,geom,membrane,...origin.toArray())
  }
  fin('Caudal',18,(t,f)=>{
    const d=f*2-1
    const lobe=1.65*sq(d)-.57*abs(d)**6-.21*abs(d)**18-.06*bell(d/.22)
    return V(21*t*t+7*sin(PI*f)*t+6*sq(d)*t,4+d*(16+53*t)+4*t*t,-158-t*(67+59*lobe))
  })
  fin('Dorsal',20,(t,f)=>{
    const u=.403+.354*f
    return V(3*t*sin(5*f),sample(u,2)-3+t*(18+22*exp(-f*7)+3*sin(PI*f)-13*f*f),
      280-450*u-t*(32+8*sin(f*PI)+18*(1-f)**5))
  })
  fin('Anal',7,(t,f)=>V(1.5*t,sample(.73+.09*f,3)+2-t*(28-19*f),-48-40*f-t*(48-12*f)))
  for(const sign of [-1,1]){
    const side=sign<0?'R':'L'
    fin('Pectoral.'+side,15,(t,f)=>{
      const spread=61*(1-f)+28*sin(PI*f)+8*sin(PI*t)
      return V(sign*((38-10*f)*thickness+t*spread),-24-13*f-22*t+8*sin(PI*t),179-25*f-t*(40+43*sin(PI*f)+21*f+11*sin(PI*f*.8)))
    })
    fin('Pelvic.'+side,9,(t,f)=>V(sign*((19-9*f)*thickness+t*(27-22*f)),-39-5*f-t*(28-15*f),28-20*f-t*(51+16*sin(PI*f))))
  }
  return root
}
