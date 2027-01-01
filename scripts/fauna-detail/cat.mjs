// SPDX-License-Identifier: MIT
// Original CC0 adult domestic shorthair. Sculpt in mm, output in metres.
// Observational references only, no third-party images or geometry used.
//   https://animaldiversity.org/accounts/Felis_catus/  adult length, retractile claws
//   https://cfa.org/breed/american-shorthair/  eyes, forehead and tabby pattern
//   https://tica.org/breed/american-shorthair/  profile, ear spacing, tail taper
//   https://www.anicura.de/leistungen/katze/orthopaedische-untersuchung-katze/
//   Walking photograph for limb alignment, hock and mass distribution.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {chartUV,coat as paint,tabby} from './cat-coat.mjs'

const {cos,sin,exp,PI,abs,max,min,sqrt}=Math
const vec=(...p)=>new T.Vector3(...p)
const sides=[-1,1]
const bell=x=>exp(-x*x)
const angle=u=>2*PI*(u-.5)
const clamp=t=>min(1,max(0,t))

function profile(rows) {
  const last=rows.length-1
  return t=>{
    const s=clamp(t)*last,i=min(last-1,Math.floor(s)), f=s-i
    const a=rows[max(0,i-1)], b=rows[i], c=rows[i+1], e=rows[min(last,i+2)]
    return b.map((v,j)=>{
      const p=.5*(c[j]-a[j]), q=.5*(e[j]-v)
      return v+f*(p+f*(3*(c[j]-v)-2*p-q+f*(2*(v-c[j])+p+q)))
    })
  }
}

// Parametric tube with duplicate UV seam and welded shading normals.
// A second mapping lets a domed iris use planar coordinates.
function surface(chart,U,V,sample,project,reverse=false,caps=[0,V]) {
  const positions=[],uv=[],indices=[],step=U+1
  function add(p) {
    positions.push(...p.map(v=>v*.001))
    return positions.length/3-1
  }
  function tri(a,b,c) {if(reverse)indices.push(a,c,b);else indices.push(a,b,c)}
  for(let j=0;j<=V;j++) {
    const v=j/V
    for(let i=0;i<=U;i++) {
      const u=i/U
      const index=add(sample(i===U?0:u,v))
      uv.push(...(chart?chartUV(chart,...(project?project(u,v):[u,v])):[u,v]))
      if(i&&j) {
        tri(index-step-1,index-step,index)
        tri(index-step-1,index,index-1)
      }
    }
  }
  for(const j of caps) {
    const m=vec()
    for(let i=0;i<U;i++) m.add(vec().fromArray(positions,(j*step+i)*3))
    const pole=m.multiplyScalar(1000/U).toArray()
    for(let i=0;i<U;i++){
      // Split the UV pole too. No cap spans an entire atlas island.
      const center=add(pole), k=j*step+i
      const p=project?[.5,.5]:[(i+.5)/U,j?.998:.002]
      uv.push(...(chart?chartUV(chart,...p):p))
      if(j)tri(center,k,k+1)
      else tri(center,k+1,k)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const normal=g.attributes.normal
  for(let j=0;j<=V;j++){
    const a=j*step,b=a+U
    const p=vec().fromBufferAttribute(normal,a).add(vec().fromBufferAttribute(normal,b)).normalize()
    for(const k of [a,b]) normal.setXYZ(k,p.x,p.y,p.z)
  }
  return g
}

// Tapered guard hairs at the cheeks, nape and chest break the contour.
// Roots inherit their UV and growth direction from the skin. No alpha cards.
function tufts(chart,sample,count,seed) {
  const positions=[],normals=[],uv=[],indices=[]
  function rnd() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  for(let i=0;i<count;i++) {
    const face=chart==='face', side=i%2?1:-1
    const u=.5+side*(face?.13+.20*rnd():.02+.46*rnd())
    const v=face?.13+.38*rnd():.11+.74*rnd()
    const p=vec(...sample(u,v))
    const du=vec(...sample(u+.001,v)).sub(p).normalize()
    const dv=vec(...sample(u,v+.001)).sub(p).normalize()
    const n=du.clone().cross(dv).normalize()
    const tangent=face?du.clone().multiplyScalar(side).addScaledVector(dv,-.25-.6*rnd()):
      dv.clone().addScaledVector(du,side*(.1+.56*rnd()))
    tangent.normalize()
    const lateral=n.clone().cross(tangent).normalize()
    const width=.32+.28*rnd(),length=(face?3.65:5.4)*(1+rnd())
    const base=p.clone().addScaledVector(n,-.65)
    const apex=p.clone().addScaledVector(tangent,length).addScaledVector(n,.65+1.35*rnd())
    const axis=apex.clone().sub(base).normalize()
    const up=axis.clone().cross(lateral).normalize()
    const offset=positions.length/3
    for(let j=0;j<4;j++) {
      const a=j*PI*2/3
      const vertex=j===3?apex:base.clone().addScaledVector(lateral,width*cos(a))
        .addScaledVector(up,width*sin(a))
      positions.push(...vertex.multiplyScalar(.001).toArray())
      const radial=lateral.clone().multiplyScalar(cos(a)).addScaledVector(up,sin(a))
      const normal=j===3?axis.clone().addScaledVector(n,.42).normalize():radial.addScaledVector(axis,.38).normalize()
      normals.push(...normal.toArray())
      uv.push(...chartUV(chart,u+.001*cos(a),v+(j===3?.005:.001*sin(a))))
    }
    for(let j=0;j<3;j++) indices.push(offset+j,offset+(j+1)%3,offset+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  return g
}

function sweep(points,radius,U,V,chart) {
  const spine=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
  const {normals,binormals}=spine.computeFrenetFrames(V,false)
  const centers=spine.getSpacedPoints(V)
  return surface(chart,U,V,(u,v)=>{
    const j=Math.round(v*V), a=angle(u), r=radius(v)
    return centers[j].clone().addScaledVector(normals[j],r*cos(a)).addScaledVector(binormals[j],r*sin(a)).toArray()
  })
}

function oval(center,axes,U=12,V=8,chart) {
  const g=new T.SphereGeometry(1,U,V)
  g.scale(...axes.map(d=>d*.001))
  g.translate(...center.map(d=>d*.001))
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++) {
    const u=.5+(uv.getX(i)-.5)*.85,v=uv.getY(i)
    uv.setXY(i,...(chart?chartUV(chart,u,v):[u,v]))
  }
  return g
}

// [half breadth, centre Z, depth radius]. Includes chin, zygomatic arch,
// stop and transition to the crown.
const skull=profile([
  [2,220,3],[26,214,36],[40,205,44],[50,196,52],[54,195,49],[54,195,47],
  [52,196,48],[51,195,49],[49,193,48],[43,192,42],[30,192,30],[2,192,2]
])
function frontDepth(x,y) {
  const [breadth,z,depth]=skull((y-234)/94)
  const w=abs(x), c=sqrt(max(0,1-(x/breadth)**2))
  const socket=bell((w-21)/13)*bell((y-281-.18*(w-21))/9)
  const cheek=bell((w-34)/16)*bell((y-265)/13)
  const brow=bell((w-22)/15)*bell((y-294)/7)
  const pad=bell((w-10)/13)*bell((y-255)/9.5)
  const stop=bell(w/9)*bell((y-268)/14)
  const chin=bell(w/15)*bell((y-244)/5.5)
  const lip=bell((y-248+2*sin(w*.18))/1.2)*bell(w/18)
  return z+c*depth+c*(5*cheek-4*socket+3.0*brow+11.2*pad+14.5*stop+3.9*chin-1.6*lip)
}
function headPoint(u,v) {
  const y=234+v*94, a=angle(u), [breadth,z,depth]=skull(v),x=breadth*sin(a)
  // Ease the polar rings into a round crown and chin.
  const h=v>.905?319.07+5.6*(1-(1-v)**2/.095**2):v<.091?242.554-6.8*(1-v*v/.091**2):y
  return [x,h,cos(a)>0?frontDepth(x,y):z+depth*cos(a)]
}

const tuxedo=['#39383e','#1f2027','#333136','#fff9f1']
export function build({seed=17,lod='hero',coat='tabby',palette=coat==='tabby'?tabby:tuxedo,iris='#a9cb71',size=1,build='standard'}={}) {
  if(!['hero','compact'].includes(lod)||!['tabby','tuxedo'].includes(coat)) throw Error('Expected hero or compact LOD and tabby or tuxedo coat')
  if(!Number.isInteger(seed)||seed<0||seed>4294967295) throw Error('Invalid seed')
  if(!Array.isArray(palette)||palette.length!==4||![...palette,iris].every(s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s))) throw Error('Expected four coat colors and iris in hex')
  if(!Number.isFinite(size)||size<.5||size>1.6||!['standard','slender','stocky'].includes(build)) throw Error('Invalid cat proportions')
  const compact=lod==='compact'
  const d=(n,low)=>compact?low:n
  const mass=build==='slender'?.9:build==='stocky'?1.1:1
  const root=new T.Group()
  root.name='Domestic shorthair'
  const legs={}
  function mat(name,color,roughness,extras={}) {
    return new T.MeshStandardMaterial({name,color,roughness,...extras})
  }
  const fur=mat(coat==='tabby'?'Ticked mackerel':'Dinner jacket',0xffffff,1)
  const leather=mat('Paw pads',0x935f5a,.74)
  const lining=mat('Lid and lip',0x231418,.53)
  const rose=mat('Nose leather',0xb96259,.47)
  const hair=mat('Vibrissae',0xffeed5,.59)
  const gleam=mat('Corneal glint',0xffffff,.12)
  const origins=new Map([[root,vec()]])
  function joint(parent,name,p) {
    const group=new T.Group(), origin=vec(...p).multiplyScalar(.001)
    origins.set(group,origin)
    group.name=name
    group.position.copy(origin).sub(origins.get(parent))
    parent.add(group)
    return group
  }
  function part(parent,name,material,...geometries) {
    const g=geometries.length===1?geometries[0]:mergeGeometries(geometries)
    g.translate(...origins.get(parent).clone().negate().toArray())
    const m=new T.Mesh(g,material)
    m.name=name
    parent.add(m)
  }
  // The loft changes direction at the withers. A single continuous skin
  // from throat to pelvis avoids a joint around the entire neckline.
  // Each row gives dorsal Z/Y, ventral Z/Y and flank half-breadth.
  const trunk=profile([
    [172,290,205,266,29],[146,287,214,246,46],[117,270,202,216,53],
    [93,259,185,182,56],[74,255,166,147,59],[51,253,143,120,60],
    [27,253,110,108,61],[0,254,69,110,61],[-39,258,16,116,60],
    [-75,264,-42,124,57],[-99,265,-89,132,59],[-129,265,-128,132,62],
    [-160,260,-163,134,60],[-184,249,-186,153,49],
    [-199,236,-199,175,34],[-203,222,-203,218,2]
  ])
  function trunkPoint(u,v) {
    const a=angle(u), [back,top,breast,bottom,width]=trunk(v)
    return [mass*width*sin(a),(top+bottom)*.5+(top-bottom)*.5*cos(a),
      (back+breast)*.5+(back-breast)*.5*cos(a)]
  }
  part(root,'Thorax, ruff and lumbar arch',fur,surface('body',d(72,42),d(67,35),trunkPoint),
    tufts('body',trunkPoint,d(1350,190),seed))
  // Project the outside of each shoulder and haunch onto the body chart.
  // Use the same projection when blending the coat and its shading normals.
  function flank([x,y,z]) {
    let lo=0,hi=1,t,c,w
    for(let k=0;k<12;k++) {
      t=(lo+hi)/2
      const [back,top,breast,bottom,width]=trunk(t)
      w=width
      c=clamp((y-bottom)/(top-bottom))
      if(back*c+breast*(1-c)>z) lo=t
      else hi=t
    }
    const s=Math.sign(x), a=Math.acos(2*c-1)
    const amount=clamp((y-126)/38)*clamp((x*s-29)/11)*clamp((w*mass*sin(a)-abs(x)+20)/18)
    return [.5+s*a/(2*PI),t,amount]
  }
  const tail=joint(root,'Tail',[0,221,-185])
  part(tail,'Ringed tail',fur,sweep([[0,221,-174],[0,237,-213],[0,263,-248],
    [0,306,-271],[0,353,-273],[0,389,-259],[0,413,-232],[0,421,-203],[0,414,-180]],
    t=>(22-8*t+1.1*sin(t*7))*(t>.95?sqrt(1-.987*((t-.95)/.05)**2):1),d(32,18),d(72,38),'tail'))

  // High, forward stifle, caudal hock and a fine metatarsus at the back.
  // Forelegs carry a small carpal stop and the elevated fifth digit.
  for(const hind of [false,true]) for(const s of sides) {
    const hand=s===1?'L':'R', tag=(hind?'Hind':'Fore')+hand, axis=hind?-145:125
    const upper=joint(root,tag,[s*41,199,axis])
    const z0=hind?-140:126, x0=hind?40:37
    const limb=profile(hind?[
      [9,x0,z0,14,17],[22,x0,z0-2,16,18],[45,41,-152,14,16],[71,42,-165,16,19],
      [83,42,-166,18,22],[103,43,-150,22,28],[128,43,-134,27,43],
      [154,42,-129,32,54],[188,39,-139,31,53],[217,31,-146,27,44],[240,29,-146,18,28]
    ]:[
      [9,x0,z0,14,16],[23,x0,z0-3,16,17],[43,37,119,15,16],[68,37,115,16,17],
      [99,37,107,19,21],[125,39,103,22,27],[151,37,111,27,33],[179,36,117,28,39],
      [203,34,116,28,37],[227,29,109,22,31],[244,26,107,14,23]
    ])
    const chart=hind?'hind':'fore'
    function limbPoint(u,v) {
      const [y,x,z,w,r]=limb(v), a=angle(u)
      return [s*(x+w*sin(a))*mass,y,z+r*cos(a)]
    }
    if(s>0) legs[chart]=(u,v)=>flank(limbPoint(u,v))
    const g=surface(chart,d(36,22),d(44,24),limbPoint,null,s<0)
    const {position,normal}=g.attributes
    for(let i=0;i<position.count;i++) {
      const [u,v,amount]=flank(vec().fromBufferAttribute(position,i).multiplyScalar(1000).toArray())
      if(!amount) continue
      const p=vec(...trunkPoint(u,v))
      const du=vec(...trunkPoint(u+.001,v)).sub(p)
      const dv=vec(...trunkPoint(u,v+.001)).sub(p)
      const blend=vec().fromBufferAttribute(normal,i)
      const bodyNormal=du.cross(dv).normalize()
      if(blend.dot(bodyNormal)<=0) continue
      blend.lerp(bodyNormal,amount).normalize()
      normal.setXYZ(i,blend.x,blend.y,blend.z)
    }
    part(upper,tag+' outline',fur,g)
    const x=s*x0*mass
    const foot=joint(upper,tag+' paw',[x,29,z0])
    const toes=[oval([x,14,z0+5],[19,13,23],d(22,14),d(13,9),'toe')]
    const pads=[oval([x,4,z0+4],[12,3.85,11],d(14,10),d(8,6))]
    for(let j=0;j<4;j++){
      const k=j-1.5, toeZ=z0+25-4*abs(k), toeX=x+k*9.65
      toes.push(oval([toeX,10,toeZ],[6.8,9.4,12],d(15,9),d(10,6),'toe'))
      pads.push(oval([toeX,3.1,toeZ+2],[3.5,3.1,4.9],d(11,8),d(7,5)))
    }
    if(!hind){
      toes.push(oval([x-14*s,43,z0-4],[4,7,6],d(12,8),d(8,6),'toe'))
      pads.push(oval([x,45,z0-21],[6,6,3],d(12,8),d(8,6)))
    }
    part(foot,tag+' digits',fur,...toes)
    part(foot,tag+' pads',leather,...pads)
  }

  const head=joint(root,'Head',[0,261,166])
  part(head,'Brow, sockets, cheekbones and muzzle',fur,surface('face',d(132,80),d(76,42),headPoint),
    tufts('face',headPoint,d(690,110),seed))
  const nose=profile([[260,.9,261,1],[262,3.4,262,2.3],[265,7.1,262,3.1],[267,7.7,261,3],[269,5,260,2.5],[270,1,260,.75]])
  part(head,'Rhinarium',rose,surface(null,d(28,18),d(14,8),(u,v)=>{
    const [y,w,z,r]=nose(v), a=angle(u)
    return [w*sin(a),y-.6*bell(sin(a)/.24)*bell((y-265)/3),z+r*cos(a)]
  }))
  const philtrum=[261,259,257,255,253,251,249,248].map(y=>[0,y,frontDepth(0,y)+.25])
  const ink=[sweep(philtrum,t=>.52-.18*t,6,12)]
  const whiskers=[]
  for(const s of sides){
    const hand=s===1?'L':'R'
    const ear=joint(head,'Ear'+hand,[s*34,298,186])
    const pinna=profile([[286,37,181,13,9],[299,39,185,20,14],[311,41,187,21,14],
      [327,45,189,16,10],[341,49,190,10,6],[351,53,192,5,3.2],[354,54,193,1,.8]])
    const earPoint=(u,v)=>{
      const [y,x,z,w,d]=pinna(v), a=angle(u), c=cos(a)
      const cup=max(0,c)**4*(1.36*bell((v-.45)/.43))
      return [s*(x+w*sin(a)),y,z+d*(c-cup)-w*.48*sin(a)]
    }
    part(ear,'Pinna'+hand,fur,surface('ear',d(46,28),d(28,16),earPoint,null,s<0))
    const filaments=[]
    for(let h=0;h<d(18,6);h++) {
      const side=h%2===1?1:-1, v=.32+.44*(h/d(18,6))
      const [x,y,z]=earPoint(.5+.168*side,v)
      filaments.push(sweep([[x,y,z-1],[x-s*side*3,y+2,z+2],[x-s*side*(8+4*sin(h)),y+11+4*cos(h*2),z+6]],t=>.52*(1-.94*t),3,3))
    }
    part(ear,'Conchal hairs'+hand,hair,...filaments)
    // Aperture follows the sculpted skull surface. The arched lid and
    // projected iris meet the orbit at the same depth.
    const eye=joint(head,'Eye'+hand,[s*21,281,230])
    const aperture=(u,r)=>{
      const a=angle(u), x=10.65*r*cos(a), dy=r*(sin(a)>0?7.2:8.7)*sin(a)
      return [21+x,281+.2*x+dy*(1-.16*(x/10.65)**2)]
    }
    const lensPoint=(u,v)=>{
      const r=.014+.986*v, [x,y]=aperture(u,r)
      return [s*x,y,frontDepth(x,y)+1.1+5.55*(1-r*r)]
    }
    part(eye,'Iris and pupil'+hand,fur,surface('eye',d(64,40),d(13,8),lensPoint,(u,v)=>{
      const [x,y]=aperture(u,.014+.986*v)
      return [.5+(x-21)/21.6,.5+(y-281)/19.2]
    },s>0,[0]))
    const eyelid=surface(null,d(64,40),d(8,4),(u,v)=>{
      const [x,y]=aperture(u,.971+.19*v)
      return [s*x,y,frontDepth(x,y)+1.25+sin(v*PI)*.6-1.8*v**3]
    },null,s>0,[])
    const glints=[]
    for(const [k,r] of [[-.28,1.37],[.01,.48]]) {
      const x=21+s*10.65*k, y=284.5+3*k
      const l=k*k+((y-281-.20*(x-21))/7.2)**2
      glints.push(oval([s*x,y,frontDepth(x,y)+1.2+5.55*(1-l)],[r,r*.84,.42],d(12,8),d(8,5)))
    }
    part(eye,'Catchlight'+hand,gleam,...glints)
    part(head,'Lid'+hand,lining,eyelid)
    ink.push(sweep([[s*6.1,266.7,263],[s*5.2,265.4,264.2],[s*3,264.3,264.5]],t=>.84-.48*t,6,5))
    const lip=[]
    for(let i=0;i<=6;i++){
      const x=i*3.1,y=248-2*sin(x*.18)
      lip.push([s*x,y,frontDepth(x,y)+d(.28,.72)])
    }
    ink.push(sweep(lip,t=>.63-.45*t,6,d(16,8)))
    for(const i of compact?[0,1,2,5,7,8,11]:Array.from({length:12},(_,j)=>j)) {
      const row=i%3, x=7+3*(i%4)+row*1.5, y=260-2.75*row-.24*x, z=frontDepth(x,y)
      ink.push(oval([s*x,y,z],[.69,.63,.69],7,5))
      const length=55+(i*31)%23, slope=15-3.1*i
      whiskers.push(sweep([[s*x,y,z-1],[s*(x+13),y+slope*.28,z+6],
        [s*(x+length*.63),y+slope*.72,z+12-i*.35],[s*(x+length),y+slope-5,z+10-i*.86]],
        t=>.34*(1-.9*t),d(5,3),d(11,6)))
    }
    for(let i=0;i<3;i++){
      const x=17+i*4, y=298-i, z=frontDepth(x,y)
      whiskers.push(sweep([[s*x,y,z-1],[s*(x+5),y+10,z+6],[s*(x+15+3*i),y+26-i*3,z+10]],t=>.36*(1-.88*t),3,6))
    }
  }
  part(head,'Nostrils, whisker follicles and mouth',lining,...ink)
  part(head,'Vibrissae',hair,...whiskers)
  Object.assign(fur,paint(seed,compact,palette,iris,coat==='tuxedo',legs))
  head.scale.setScalar(1.055)
  head.rotation.x=-.07
  root.scale.setScalar(size)
  return root
}
