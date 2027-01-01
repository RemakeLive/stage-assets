import type {Definition as CostaDefinition} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Material as CostaMaterial} from 'three'
// Casa Lumbre • all coordinates are in the upper landing frame, Y = finished floor.
import * as T from 'three'
import {
  halfPi, finish, shell, bronze, brass, walnut, linen, light, glazing, group,
  mesh, box, post, bar, geometry, moss, leaf, lime
} from './urban-kit.mjs'

const oak = finish('Honey oak',0xcd9666,.57,0,'oak')
const wool = finish('Alpaca wool',0xfff1e1,.9,0,'linen',{side:T.DoubleSide})
const sage = finish('Sage velvet',0x768981,.87,0,'linen')
const rust = finish('Saffron twill',0xc1693f,.86,0,'linen',{side:T.DoubleSide})
const milk = finish('Milk glaze',0xfff8ee,.22)
const ink = finish('Deep teal slip',0x23494a,.27)
const mirror = finish('Polished mirror',0xc2d3d2,.109,.77)
const {sin,cos,PI}=Math

function lathe(g:CostaObject3D,m:CostaMaterial,x:number,y:number,z:number,points:number[][],segments=24) {
  return mesh(g,m,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),segments),x,y,z)
}

function stack(g:CostaObject3D,x:number,y:number,z:number,n=3) {
  for(let i=0;i<n;i++) {
    const p=group(g,'Monograph',x,y+.04*i,z,.21*sin(4*i))
    const cover=[rust,ink,sage,bronze][i%4]
    box(p,cover,0,.02,0,.279,.038,.207)
    box(p,wool,.002,.02,-.006,.28,.03,.203)
    box(p,brass,-.056,.02,.105,.099,.006,.003)
  }
}

function vase(g:CostaObject3D,x:number,y:number,z:number,h:number,m:CostaMaterial) {
  const p=group(g,'Carved vessel',x,y,z)
  p.scale.setScalar(h)
  lathe(p,m,0,0,0,[[.239,0],[.243,.054],[.384,.242],[.39,.421],
    [.354,.623],[.171,.816],[.135,.934],[.146,1],[.098,1],[.092,.907]],16)
  post(p,bronze,0,.908,0,.097,.018,16)
}

function grid(g:CostaObject3D,m:CostaMaterial,w:number,h:number,f:(u:number,v:number)=>number[],invert=false) {
  const positions:number[]=[],uv:number[]=[],indices:number[]=[]
  for(let j=0;j<=h;j++) for(let i=0;i<=w;i++) {
    const c=positions.length/3,b=c-1,d=c-w-1,a=d-1
    positions.push(...f(i/w,j/h))
    uv.push(i/w,j/h)
    if(i&&j) {
      if(invert) indices.push(a,c,b,a,d,c)
      else indices.push(a,b,c,a,c,d)
    }
  }
  geometry(g,m,positions,uv,indices)
}

function bolster(g:CostaObject3D,x:number,y:number,z:number,width:number,height:number,depth:number,m:CostaMaterial,tilt:number,yaw:number) {
  const p=group(g,'Double gusset',x,y,z,yaw)
  p.rotation.x=tilt
  const form=(u:number,v:number,side:number)=>{
    const a=u*2-1,b=v*2-1
    const swell=((1-a*a)*(1-b*b))**.42
    const dart=.014*(sin(a*19-5*b)*b**6+sin(21*b+2*a)*a**6)
    return [width*a*(.5-.047*b**6),side*swell*(depth*.5+dart),height*b*(.5-.039*a**6)]
  }
  for(const side of [1,-1]) grid(p,m,13,9,(u,v)=>form(u,v,side),side<0)
  const edge=[]
  for(let i=0;i<4;i++) for(const a of [0,.12,.5,.88]){
    const [u,v]=[[a,0],[1,a],[1-a,1],[0,1-a]][i]
    edge.push(new T.Vector3(...form(u,v,1)))
  }
  mesh(p,m,new T.TubeGeometry(new T.CatmullRomCurve3(edge,true),27,.006,4,true))
}

function bedding(g:CostaObject3D) {
  // Three loose edges drape over the padded frame. Undulating folds become
  // deeper and more closely spaced at the two free corners.
  const duvet=(u:number,v:number)=>{
    const d=u*2-1,s=Math.max(0,(Math.abs(d)-.804)/.196),t=Math.max(0,(v-.815)/.185)
    const fold=.012*sin(23*u+9*v)+.009*cos(46*u-8*v)
    return [
      d*(1.161-.091*s*s)+s*.018*cos(38*v),
      .663+fold-.379*s**1.51-.34*t**1.41+.207*s*t+.04*Math.exp(-((v-.032)**2)/.003),
      -.497+v*1.796-.161*t*t+.014*t*sin(43*u)+.04*sin(9*u)*(1-v)
    ]
  }
  grid(g,wool,42,28,duvet)
  grid(g,wool,42,6,(u,v)=>{
    const [x,y,z]=duvet(u,.009+.132*v)
    return [x*1.014,y+.034+.016*sin(v*PI),z-.057]
  })
  const throwPoint=(u:number,v:number)=>{
    const [x,y,z]=duvet(u,.429+.32*v+.035*sin(u*6)+.059*u)
    return [x*1.027,y+.03+.007*cos(v*12+u*18),z+.013*sin(17*u)]
  }
  grid(g,rust,42,14,throwPoint)
  for(const i of [.046,.883,.935]) grid(g,wool,42,1,(u,v)=>{
    const [x,y,z]=throwPoint(u,i+.021*v)
    return [x*1.003,y+.007,z]
  })
  for(const s of [-1,1]) {
    bolster(g,s*.467,.836,-.844,.928,.634,.287,wool,1.037,.031*s)
    bolster(g,s*.46,.77,-.562,.829,.54,.251,linen,.596,-.064*s)
  }
  bolster(g,.021,.826,-.28,.907,.341,.204,sage,1.27,.076)
}

function bedside(g:CostaObject3D,x:number) {
  const p=group(g,'Drum nightstand',x,0,-.79)
  post(p,walnut,0,.24,0,.274,.48,32)
  post(p,brass,0,.047,0,.277,.061,32)
  post(p,bronze,0,.484,0,.257,.023,32)
  post(p,shell,0,.525,0,.309,.065,32)
  for(let i=0;i<26;i++) {
    const a=i*PI/13
    box(p,oak,.272*sin(a),.277,.272*cos(a),.028,.393,.019).rotation.y=a
  }
  if(x<0) stack(p,0,.558,.037)
  else {
    vase(p,-.061,.558,.048,.223,ink)
    post(p,brass,.123,.58,-.065,.051,.044)
    post(p,wool,.123,.631,-.065,.047,.063)
  }
  // A flared ceramic shade with spun bronze trim and opal globe.
  post(p,bronze,0,3.003,0,.092,.034,16)
  post(p,bronze,0,2.364,0,.007,1.256,6)
  post(p,brass,0,1.717,0,.041,.113)
  lathe(p,ink,0,1.496,0,[[.045,.15],[.098,.129],[.156,.088],[.222,.023],
    [.222,.016],[.242,.016],[.242,.029],[.167,.099],[.099,.148],[.041,.177]],26)
  post(p,brass,0,1.505,0,.241,.013,26)
  mesh(p,light,new T.SphereGeometry(.121,16,10),0,1.477,0)
}

function bed(g:CostaObject3D) {
  // Bed-local +Z is toward the central passage. All fixed fittings are
  // contained within the 4.7 m opaque section of the exterior wall.
  const p=group(g,'Platform and textiles',-4.488,0,-.146,halfPi)
  box(p,linen,0,.009,.532,3.449,.018,3.246)
  for(const s of [-1,1]) for(const r of [.068,.104,.196]) {
    box(p,sage,s*(1.724-r),.019,.532,.014,.004,3.246-2*r)
    box(p,sage,0,.019,.532+s*(1.623-r),3.448-2*r,.004,.014)
  }
  box(p,walnut,0,.137,0,1.889,.244,1.982,.093)
  box(p,oak,0,.241,0,2.153,.177,2.238,.072)
  box(p,wool,0,.446,0,1.954,.324,2.057,.126)
  bedding(p)
  for(const s of [-1,1]) {
    box(p,walnut,.702*s,.219,1.588,.074,.401,.423,.031)
    box(p,brass,.702*s,.051,1.588,.081,.063,.431,.027)
  }
  box(p,walnut,0,.389,1.588,1.604,.067,.426,.032)
  box(p,sage,0,.466,1.588,1.744,.181,.487,.089)
  // Stepped inset upholstery echoes the timber relief over the bed.
  const h=group(g,'Headboard and pendants',-4.488,0,-.146,halfPi)
  box(h,walnut,0,1.44,-1.354,4.328,2.88,.102)
  box(h,brass,0,2.894,-1.339,4.328,.029,.112)
  box(h,light,0,2.923,-1.347,4.169,.034,.065)
  for(let i=-5;i<=5;i++) {
    const height=1.084+.32*cos(i*.299)
    box(h,sage,i*.217,.21+height/2,-1.183,.216,height,.188,.087)
  }
  for(const s of [-1,1]) {
    for(let j=0;j<11;j++) box(h,oak,s*(1.246+j*.088),1.447,-1.277,.057,2.868,.077)
    box(h,brass,1.18*s,1.457,-1.279,.012,2.798,.031)
    bedside(h,1.593*s)
  }
  post(h,rust,0,2.153,-1.281,.391,.051,48).rotation.x=halfPi
  post(h,brass,0,2.153,-1.249,.229,.019,40).rotation.x=halfPi
  for(let i=0;i<13;i++) {
    const x=.04+i*.08
    for(const s of [-1,1]) box(h,oak,x*s,1.754+.24*x,-1.263,.047,.393+.223*x,.115)
  }
}

function wardrobe(g:CostaObject3D) {
  const p=group(g,'Wardrobe and niche',-4.033,0,-4.383)
  box(p,walnut,0,.043,.294,3.531,.086,.556)
  box(p,walnut,0,1.492,.045,3.565,2.829,.09)
  for(const x of [-1.77,-.668,.011,1.77]) box(p,walnut,x,1.49,.312,.043,2.846,.624)
  box(p,walnut,0,2.922,.314,3.586,.074,.631)
  for(const x of [-1.484,-.946,.309,.883,1.457]){
    const w=x<0?.532:.568
    box(p,x===.883?mirror:oak,x,1.477,.604,w,2.793,.051)
    if(x!==.883) box(p,brass,x+(x<0?-1:1)*.194,1.161,.658,.027,.728,.062)
  }
  for(let i=0;i<6;i++) {
    const y=.114+i*.464
    box(p,walnut,-.331,y,.325,.655,.052,.6)
    if(i===3||i===5) box(p,light,-.331,y-.034,.567,.592,.024,.016)
    if(i<2) for(let j=0;j<3;j++) box(p,j===0?sage:linen,-.329,y+.081+j*.107,.369,.51,.111,.389,.048)
    else if(i===2) stack(p,-.29,y+.026,.411,4)
    else vase(p,-.364,y+.026,.371,i===3?.331:.298,[ink,sage,rust][i-3])
  }
}

function study(g:CostaObject3D) {
  const p=group(g,'Writing desk',-5.36,0,3.1,halfPi)
  box(p,walnut,0,.741,0,1.808,.084,.719,.037)
  box(p,oak,0,.633,0,1.716,.135,.582,.023)
  for(const s of [-1,1]) {
    for(const v of [-1,1]) bar(p,walnut,[s*.809,.004,v*.278],[s*.771,.727,v*.25],.031,8)
    box(p,brass,s*.799,.125,0,.039,.032,.544)
    box(p,walnut,s*.428,.633,.294,.844,.124,.03)
    box(p,brass,s*.428,.633,.323,.166,.019,.042)
  }
  box(p,sage,.003,.788,.028,.861,.01,.479,.004)
  box(p,bronze,.04,.807,.066,.429,.024,.283,.009)
  const lid=group(p,'Laptop',.04,.817,-.069)
  lid.rotation.x=-.201
  box(lid,bronze,0,.14,0,.429,.289,.016,.007)
  box(lid,ink,0,.14,.012,.404,.263,.008)
  // Floor-plan sketch on the display and a recessed keyboard.
  for(const [x,y,w,h] of [[0,.064,.29,.004],[0,.223,.29,.004],[-.145,.144,.004,.16],
    [.145,.144,.004,.16],[-.023,.101,.004,.072],[-.023,.194,.004,.056],
    [.028,.177,.099,.003],[.128,.177,.034,.003],[-.106,.136,.073,.004],
    [.07,.113,.092,.053],[-.099,.207,.067,.012]] as const) box(lid,wool,x,y,.017,w,h,.002)
  for(let i=0;i<5;i++) box(p,mirror,.04,.821,-.036+i*.024,.361,.006,.019)
  for(let i=0;i<14;i++) box(p,bronze,-.127+i*.025,.825,.013,.003,.004,.121)
  box(p,mirror,.04,.821,.143,.147,.005,.069)
  stack(p,-.657,.784,.039)
  // Pivoted reading arm and counterweight.
  post(p,brass,.667,.805,-.06,.137,.043,18)
  bar(p,brass,[.667,.817,-.06],[.753,1.221,-.134],.014,8)
  bar(p,brass,[.832,1.171,-.141],[.501,1.379,-.109],.016,8)
  post(p,bronze,.753,1.221,-.134,.032,.058).rotation.x=halfPi
  post(p,ink,.501,1.329,-.109,.063,.125,20,.144)
  post(p,light,.501,1.265,-.109,.129,.012,20)
  const c=group(p,'Oak sling chair',.025,0,.834,-.26)
  for(const s of [-1,1]) {
    bar(c,walnut,[s*.247,.008,-.241],[s*.202,.44,-.172],.021)
    bar(c,walnut,[s*.239,.008,.211],[s*.199,.807,.279],.024)
  }
  box(c,rust,0,.452,0,.52,.108,.492,.05)
  box(c,walnut,0,.742,.285,.536,.223,.064,.031).rotation.x=.197
  box(c,rust,0,.752,.235,.511,.203,.058,.028).rotation.x=.197
}

function triptych(g:CostaObject3D) {
  const p=group(g,'Tidal triptych',-1.096,1.603,.008,-halfPi)
  for(const i of [-1,0,1]) {
    const q=group(p,'Panel',i*.853)
    box(q,walnut,0,0,.034,.751,1.391,.068)
    box(q,wool,0,0,.07,.712,1.351,.021)
    post(q,i===0?rust:brass,0,.104-i*.115,.093,.236,.021,36).rotation.x=halfPi
    for(let j=0;j<4;j++) {
      const s=new T.Shape(),w=.289
      const y=(x:number)=>.064-j*.091+.113*sin((i*.732+x)*5+j*.339)
      s.moveTo(-w,y(-w))
      for(let k=1;k<=24;k++) {
        const x=w*(k/12-1)
        s.lineTo(x,y(x))
      }
      s.lineTo(w,-.586)
      s.lineTo(-w,-.586)
      s.closePath()
      mesh(q,[linen,sage,ink,walnut][j],new T.ShapeGeometry(s),0,0,.11+j*.004)
    }
    box(q,brass,0,.753,.129,.515,.035,.059)
    box(q,light,0,.736,.13,.459,.011,.043)
    box(q,bronze,0,.753,.057,.041,.042,.114)
  }
}

// Bifurcating stems with opposite pairs of curled leaves. Small differences
// in petiole angle break up the silhouette without opacity textures.
function olive(g:CostaObject3D,x:number,z:number,seed:number) {
  const p=group(g,'Dwarf olive',x,0,z)
  lathe(p,shell,0,0,0,[[.145,0],[.168,.018],[.232,.377],[.242,.384],
    [.242,.438],[.219,.438],[.211,.359]],20)
  post(p,walnut,0,.39,0,.218,.025,22)
  for(let i=0;i<8;i++) {
    const a=i*2.399+seed,h=1.186+.461*sin(i*6.413+seed)+.326*cos(i*8.24)
    const branch=group(p,'Sprig',0,.393,0,a)
    const reach=.218+.093*cos(a*6.36)
    bar(branch,walnut,[0,0,.037],[.01,h*.44,reach*.39],.012,5)
    bar(branch,walnut,[.01,h*.44,reach*.39],[0,h,reach],.008,5)
    for(let j=0;j<12;j++) {
      const t=j/12,l=.139+.078*cos(t*13+a)
      const q=group(branch,'Olive leaf',.01*(1-t),h*(.44+.56*t),reach*(.39+.61*t),j*2.73+a)
      const v=.064+.043*cos(a*3+j*2)
      grid(q,[leaf,moss,lime][(j+i)%3],2,2,(u,w)=>{
        const r=w===.5?.047:.002
        return [(u-.5)*2*r,v*w+.043*sin(PI*w)+r*Math.abs(u-.5),w*l]
      })
    }
  }
}

function drapery(g:CostaObject3D) {
  const p=group(g,'Balcony drapes',-3.511,0,4.282)
  box(p,bronze,0,2.998,0,4.683,.044,.094)
  for(const s of [-1,1]) {
    grid(p,wool,54,6,(u,v)=>{
      const pleat=17*PI*u+.072*sin(12*v+u*20)
      return [s*(.912+1.371*u+.041*sin(3.19*v+3*u)),
        .044+2.943*v+.012*(1-v)*sin(21*u),
        .064*cos(pleat)+.012*sin(5*v+u*17)]
    })
  }
}

export function buildLeft(g:CostaObject3D) {
  bed(g)
  const builtins=group(g,'Dressing and study')
  wardrobe(builtins)
  study(builtins)
  triptych(builtins)
  drapery(builtins)
  olive(builtins,-1.655,3.588,.37)
}

function pipe(g:CostaObject3D,m:CostaMaterial,path:number[][],r:number,segments=16) {
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  return mesh(g,m,new T.TubeGeometry(curve,segments,r,8,false))
}

function dispenser(g:CostaObject3D,x:number,y:number,z:number,scale:number,m:CostaMaterial) {
  const p=group(g,'Soap',x,y,z)
  p.scale.setScalar(scale)
  post(p,m,0,.076,0,.042,.149,14)
  post(p,linen,0,.079,0,.043,.079,14)
  post(p,bronze,0,.155,0,.025,.017,12,.041)
  post(p,brass,0,.179,0,.014,.035,10)
  box(p,bronze,.024,.203,0,.083,.012,.025)
}

function washstand(g:CostaObject3D) {
  const p=group(g,'Basin and mirror',3.436,0,-4.393)
  box(p,walnut,0,.491,.277,1.593,.488,.554,.041)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.392
    box(p,oak,x,.494,.554,.384,.456,.039,.017)
    for(let j=0;j<7;j++) box(p,walnut,x+.052*(j-3),.487,.575,.012,.391,.018)
    box(p,brass,x,.648,.596,.172,.022,.037)
  }
  box(p,shell,0,.739,.307,1.656,.086,.622,.039)
  const basin=lathe(p,milk,0,.781,.347,[[.107,0],[.141,.022],[.191,.094],[.208,.135],
    [.205,.145],[.192,.145],[.183,.13],[.139,.062],[.104,.036],[.013,.029]],28)
  basin.scale.x=1.441
  post(p,brass,0,.819,.347,.033,.018,16)
  // Bridge mixer and lever.
  post(p,brass,0,.811,.077,.043,.059)
  pipe(p,brass,[[0,.823,.077],[0,1.123,.077],[0,1.155,.114],[0,1.155,.281],
    [0,1.116,.314],[0,1.068,.314]],.022,21)
  post(p,bronze,0,1.064,.314,.022,.016)
  post(p,brass,.118,.833,.095,.031,.106)
  box(p,brass,.148,.891,.095,.097,.021,.047)
  box(p,walnut,-.524,.802,.321,.289,.041,.313,.019)
  dispenser(p,-.581,.823,.241,1.096,ink)
  dispenser(p,-.467,.823,.326,.856,milk)
  for(let j=0;j<3;j++) box(p,j===0?sage:wool,.571,.815+.061*j,.361,.297,.065,.332,.029)

  // Capsule mirror with a warm projecting backlight and bronze frame.
  const layer=(m:CostaMaterial,r:number,z:number,t:number)=>{
    const s=new T.Shape()
    s.moveTo(-r,.167)
    s.absarc(0,.167,r,PI,0,true)
    s.lineTo(r,-.167)
    s.absarc(0,-.167,r,0,-PI,true)
    s.closePath()
    mesh(p,m,new T.ExtrudeGeometry(s,{bevelEnabled:false,depth:t,curveSegments:10}),0,1.86,z)
  }
  layer(walnut,.409,.001,.041)
  layer(light,.494,.038,.022)
  layer(brass,.477,.059,.022)
  layer(mirror,.457,.08,.011)
  for(const s of [-1,1]) {
    box(p,brass,s*.672,1.791,.041,.093,.467,.093)
    post(p,light,s*.672,1.791,.11,.049,.607,14)
    for(const t of [-1,1]) post(p,brass,s*.672,1.791+t*.31,.11,.054,.043,14)
  }
}

function shower(g:CostaObject3D) {
  // Walk-in entry is on the left between the vanity and the screen return.
  const p=group(g,'Rain shower',5.144,0,-3.548)
  box(p,shell,0,.033,.079,1.478,.066,1.842,.026)
  box(p,bronze,0,.069,-.608,.998,.008,.076)
  for(let j=0;j<20;j++) box(p,brass,(j-9.5)*.049,.075,-.608,.033,.005,.049)
  box(p,glazing,0,1.209,.989,1.478,2.286,.016)
  box(p,glazing,-.732,1.209,.931,.014,2.286,.1)
  box(p,brass,0,2.356,.989,1.491,.026,.031)
  box(p,brass,.728,1.218,.99,.031,2.276,.026)
  box(p,brass,-.733,2.359,.079,.024,.022,1.844)
  for(const x of [-.583,.529]) box(p,brass,x,.103,.99,.081,.086,.037)
  // Concealed rain head from the ceiling, with concentric nozzle rings.
  post(p,brass,0,2.749,-.047,.023,.537)
  post(p,brass,0,2.992,-.047,.095,.056)
  post(p,brass,0,2.475,-.047,.194,.039,28)
  post(p,bronze,0,2.454,-.047,.182,.015,28)
  for(let i=1;i<=3;i++) for(let j=0;j<6*i;j++) {
    const a=PI*j/(3*i)
    post(p,brass,i*.049*sin(a),2.447,-.047+i*.049*cos(a),.006,.008,5)
  }
  box(p,brass,0,1.105,-.831,.373,.147,.031)
  for(const x of [-.114,.114]) {
    post(p,bronze,x,1.099,-.793,.04,.062,14).rotation.x=halfPi
    box(p,brass,x,1.122,-.75,.018,.081,.031)
  }
  post(p,brass,.416,1.533,-.753,.014,.961)
  for(const y of [1.108,1.949]) box(p,brass,.416,y,-.789,.039,.043,.112)
  pipe(p,brass,[[.049,1.096,-.761],[.18,.61,-.61],[.4,.564,-.598],
    [.478,1.096,-.633],[.395,1.527,-.653]],.012,19)
  bar(p,brass,[.395,1.511,-.653],[.369,1.828,-.604],.024,8)
  bar(p,brass,[.42,1.608,-.741],[.39,1.607,-.643],.021,8)
  post(p,brass,.365,1.846,-.613,.066,.042,16).rotation.x=1.291
  post(p,bronze,.365,1.856,-.59,.056,.016,16).rotation.x=1.291
  box(p,bronze,.632,1.116,.237,.232,.029,.599)
  for(let j=0;j<3;j++) dispenser(p,.637,1.132,.061+.17*j,1+.15*j,[ink,milk,rust][j])
}

function bath(g:CostaObject3D) {
  const p=group(g,'Freestanding bath',5.074,0,-1.318)
  const tub=lathe(p,milk,0,0,0,[[.004,0],[.252,0],[.286,.043],[.32,.176],
    [.423,.477],[.443,.57],[.441,.608],[.432,.62],[.396,.62],[.386,.603],
    [.381,.554],[.303,.263],[.267,.173],[.21,.136],[.006,.127]],42)
  tub.scale.z=2.152
  // Waste, overflow and deck-mounted filler.
  post(p,brass,0,.141,-.316,.049,.022,18)
  post(p,brass,.358,.492,0,.037,.029,16).rotation.z=halfPi
  post(p,brass,.56,.037,-.054,.076,.074)
  post(p,brass,.56,.416,-.054,.031,.811)
  pipe(p,brass,[[.56,.815,-.054],[.56,.893,-.054],[.502,.932,-.054],
    [.222,.932,-.054],[.189,.904,-.054],[.189,.844,-.054]],.023)
  bar(p,brass,[.56,.796,-.054],[.56,.796,.106],.021)
  // Removable bridge with votive, soap and hand towels.
  for(let j=0;j<4;j++) box(p,walnut,0,.639,.328+j*.066,.892,.038,.059,.017)
  for(const x of [-.243,.243]) box(p,oak,x,.619,.429,.043,.042,.246)
  for(let j=0;j<2;j++) box(p,j===0?sage:wool,.157,.691+j*.06,.421,.312,.065,.206,.03)
  post(p,brass,-.189,.68,.428,.062,.05,16)
  post(p,wool,-.189,.731,.428,.057,.056,16)
  post(p,light,-.189,.78,.428,.005,.05,8,.016)
  box(p,walnut,.694,1.148,.104,.255,.046,1.446)
  for(const s of [-1,1]) box(p,brass,.731,1.073,.109+s*.596,.183,.137,.03)
  for(let i=0;i<3;i++) dispenser(p,.687,1.171,-.387+.163*i,1+.21*i,[milk,ink,rust][i])
  vase(p,.699,1.171,.516,.29,sage)
  for(let i=0;i<7;i++) box(p,oak,-1.033,.019,(i-3)*.131,.585,.038,.119,.017)
}

function wc(g:CostaObject3D) {
  const p=group(g,'Concealed cistern',3.311,0,.041,PI)
  box(p,shell,0,.597,.089,1.064,1.194,.178,.023)
  box(p,walnut,0,1.213,.103,1.106,.045,.212,.022)
  box(p,brass,0,.964,.189,.271,.159,.023)
  for(const x of [-.058,.058]) post(p,bronze,x,.964,.21,x>0?.044:.031,.027,16).rotation.x=halfPi
  // Suspended ceramic pan, soft close seat and dual flush.
  box(p,milk,0,.291,.438,.38,.303,.567,.144)
  box(p,milk,0,.311,.269,.374,.265,.226,.054)
  box(p,bronze,0,.447,.452,.362,.013,.526,.006)
  box(p,milk,0,.465,.453,.392,.031,.571,.015)
  box(p,milk,0,.496,.447,.399,.036,.58,.017)
  box(p,brass,.414,.644,.218,.042,.047,.109)
  bar(p,brass,[.42,.643,.271],[.263,.643,.271],.013)
  post(p,wool,.344,.643,.271,.064,.119,18).rotation.z=halfPi
  box(p,wool,.344,.587,.336,.121,.111,.005)
  vase(p,-.316,1.236,.108,.254,ink)
  // A shallow medicine cabinet, recessed doors and a concealed shelf light.
  box(p,walnut,0,1.978,.082,1.05,.996,.164,.029)
  for(const s of [-1,1]) {
    box(p,oak,s*.254,1.989,.161,.498,.945,.041,.018)
    box(p,brass,s*.054,1.855,.203,.025,.211,.043)
  }
  box(p,light,0,1.476,.113,.928,.016,.051)
  const q=group(g,'Towel warmer',1.094,0,-1.468,halfPi)
  for(const s of [-1,1]) {
    post(q,bronze,.461*s,1.105,.098,.017,1.459,8)
    for(const y of [.482,1.716]) box(q,brass,.461*s,y,.054,.043,.043,.107)
  }
  for(let j=0;j<8;j++) bar(q,brass,[-.463,.49+j*.18,.099],[.463,.49+j*.18,.099],.015,8)
  for(const x of [-.207,.207]) {
    box(q,x<0?sage:wool,x,1.244,.114,.367,.559,.071,.034)
    box(q,linen,x,1.068,.151,.349,.014,.008)
    box(q,linen,x,1.098,.151,.349,.014,.008)
  }
}

function gallery(g:CostaObject3D) {
  const p=group(g,'Library console',4.233,0,.196)
  // A low chest with a recessed plinth, real open shelving and brass bookends.
  box(p,bronze,0,.041,.213,2.807,.082,.414)
  box(p,walnut,0,.404,.026,2.956,.664,.052)
  for(const x of [-1.458,-.615,.395,1.458]) box(p,walnut,x,.408,.261,.045,.663,.522)
  for(const y of [.087,.742]) box(p,walnut,0,y,.269,2.967,.046,.538)
  box(p,shell,0,.781,.261,3.016,.041,.516,.019)
  for(let i=0;i<2;i++) {
    box(p,oak,-1.033,.269+i*.296,.479,.831,.291,.067,.031)
    box(p,brass,-1.033,.34+i*.296,.527,.197,.021,.038)
  }
  for(const [x,n] of [[-.514,11],[.521,15]] as const) {
    for(let i=0;i<n;i++){
      const h=.313+.111*cos(i*5+4*x)
      const z=.301+.016*sin(i*2)
      const m=[ink,sage,wool,bronze,rust,oak][i%6]
      box(p,m,x+i*.051,.109+h*.5,z,.048,h,.31)
      box(p,brass,x+i*.051,.19,z+.156,.046,.013,.004)
      box(p,milk,x+i*.051,.065+h,z+.157,.027,.036,.004)
    }
    box(p,brass,x+n*.051,.226,.314,.017,.227,.288)
  }
  stack(p,.218,.11,.267,4)
  stack(p,.969,.802,.292,3)
  vase(p,-1.187,.802,.287,.411,ink)
  vase(p,-.926,.802,.342,.244,rust)

  // Abstract cut paper assembled from four separate planes in a deep frame.
  const a=group(p,'Cut paper',0,1.859,.013)
  box(a,walnut,0,0,.033,2.354,1.455,.066)
  box(a,brass,0,0,.067,2.316,1.417,.016)
  box(a,wool,0,0,.078,2.301,1.401,.024)
  post(a,rust,.424,.112,.099,.367,.013,42).rotation.x=halfPi
  for(let j=0;j<3;j++) {
    const shape=new T.Shape()
    shape.moveTo(-1.039,.521-.292*j)
    shape.bezierCurveTo(.06,.672-.433*j,-.424,-.596-.052*j,1.037,.114-.205*j)
    shape.lineTo(1.037,-.561)
    shape.lineTo(-1.039,-.561)
    shape.closePath()
    mesh(a,[linen,sage,ink][j],new T.ShapeGeometry(shape,24),0,0,.115+.006*j)
  }
  for(let j=0;j<5;j++) {
    const r=.189+.064*j
    mesh(a,brass,new T.TorusGeometry(r,.007,5,24,PI),-.327,-.146,.149)
    for(const s of [-1,1]) post(a,brass,-.327+s*r,-.34,.149,.007,.393,5)
  }
  box(a,brass,0,.805,.196,1.269,.041,.063)
  box(a,light,0,.783,.196,1.219,.013,.049)
  for(const s of [-1,1]) box(a,bronze,.437*s,.815,.098,.032,.039,.222)
}

function reading(g:CostaObject3D) {
  const p=group(g,'Reading nook',4.114,0,2.474)
  post(p,linen,0,.009,0,1.447,.018,56)
  for(const r of [1.271,1.312,1.366]) {
    mesh(p,rust,new T.RingGeometry(r,r+.015,52),0,.019,0).rotation.x=-halfPi
  }
  const q=group(p,'Bent walnut chair',.625,0,.142,-1.213)
  // A curved plywood bow wraps a deeply cushioned swivel seat. The height of
  // the back falls continuously into the armrests on either side.
  const bow=(m:CostaMaterial,ring:number[][])=>{
    const section=(u:number,[r,h,lift]:number[])=>new T.Vector2(r,h+lift*(.5+.5*cos(3.92*(u-.5))**3))
    const point=(u:number,v:number)=>{
      const a=(u-.5)*4.167
      const {x:r,y}=section(u,ring[Math.round(v*(ring.length-1))])
      return [r*sin(-a),y,-r*cos(a)]
    }
    grid(q,m,32,ring.length-1,point,true)
    for(const end of [0,1]) {
      const shape=ring.slice(0,-1).map(row=>section(end,row))
      const faces=T.ShapeUtils.triangulateShape(shape,[]).flat()
      const vertices=shape.flatMap((v,i)=>point(end,i/(ring.length-1)))
      geometry(q,m,vertices,shape.flatMap(v=>v.toArray()),end?faces.reverse():faces)
    }
  }
  post(q,bronze,0,.081,0,.279,.127,28,.393)
  post(q,brass,0,.164,0,.279,.051,28)
  post(q,walnut,0,.233,0,.509,.108,32,.472)
  bow(walnut,[[.483,.244,0],[.52,.251,0],[.526,.569,.341],[.502,.578,.342],
    [.48,.553,.336],[.469,.257,0],[.483,.244,0]])
  bow(rust,[[.46,.373,0],[.497,.485,.344],[.488,.593,.363],[.458,.618,.366],
    [.418,.612,.365],[.391,.567,.324],[.374,.438,.062],[.398,.386,0],[.46,.373,0]])
  function pad(parent:CostaObject3D,x:number,z:number,r:number,y:number,h:number) {
    lathe(parent,sage,x,y,z,[[.001,0],[r*.886,0],[r*.979,h*.125],[r,h*.477],
      [r*.982,h*.803],[r*.907,h*.963],[r*.759,h],[.109,h*1.024],
      [.037,h*1.007],[.019,h*.961],[.004,h*.967]],32)
    post(parent,walnut,x,y+h*.99,z,.019,h*.043,12)
  }
  pad(q,0,.078,.445,.273,.207)
  bolster(q,0,.688,-.225,.511,.453,.19,wool,1.285,.081)
  const b=group(p,'Ottoman',-.57,0,.457)
  post(b,bronze,0,.106,0,.189,.175,24,.264)
  post(b,walnut,0,.216,0,.318,.068,24,.294)
  pad(b,0,0,.329,.249,.178)
  const t=group(p,'Side table',-.235,0,-.591)
  post(t,walnut,0,.201,0,.081,.366,20,.234)
  post(t,brass,0,.442,0,.147,.128,18,.079)
  post(t,shell,0,.527,0,.334,.046,28)
  stack(t,-.118,.551,.03,2)
  post(t,milk,.127,.615,.047,.059,.129,18,.047)
  post(t,walnut,.127,.683,.047,.051,.009,16)
  mesh(t,milk,new T.TorusGeometry(.037,.009,5,14),.186,.623,.047)
  const l=group(p,'Arched floor lamp',1.178,0,-.794,-.647)
  post(l,bronze,0,.054,0,.187,.072,24)
  pipe(l,brass,[[0,.065,0],[0,1.627,0],[0,1.964,.126],[0,1.974,.448],
    [0,1.765,.612]],.017,24)
  post(l,ink,0,1.69,.612,.094,.181,22,.222)
  post(l,light,0,1.599,.612,.205,.022,22)
}

export function buildRight(g:CostaObject3D) {
  const bathSet=group(g,'Bath and shower')
  shower(bathSet)
  bath(bathSet)
  const joinery=group(g,'Vanity and washroom fittings')
  washstand(joinery)
  wc(joinery)
  const nook=group(g,'Gallery and reading chair')
  gallery(nook)
  reading(nook)
  olive(nook,5.31,3.819,1.93)
}

export const upper:CostaDefinition[]=[
  ['costa-lumbre-suite','Lumbre · bedroom and study','Furniture',buildLeft],
  ['costa-lumbre-spa','Lumbre · bath and gallery','Furniture',buildRight]
]
