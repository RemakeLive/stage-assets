import * as T from 'three'
import {
  halfPi, finish, plaster, paving, bronze, brass, walnut, linen,
  light, glazing, group, mesh, box, post, bar, geometry, chair, verticalGarden
} from './urban-kit.mjs'
import {ash, ecru, jade, chalk, ink, sienna, textile, pale} from './urban-flat.mjs'
import {books, art, porcelain, rug, tap} from './urban-day.mjs'

const cover = finish('Flax coverlet',0xf9efe2,.87,0,'linen',{side:T.DoubleSide})
const wool = finish('Woven eucalyptus',0x719486,.94,0,'linen',{side:T.DoubleSide})
const mirror = finish('Polished silver glass',0xc5d2d3,.117,.78)

// Parametric cloth. The duvet hangs over the frame with a folded return and
// deeper pleats at the two unsupported corners. Positive winding faces up.
function cloth(g:T.Group,m:T.Material,n:number,k:number,point:(u:number,v:number)=>number[],reverse=false) {
  const v=[],uv=[],indices=[]
  for (let j=0;j<=k;j++) for (let i=0;i<=n;i++) {
    const t=v.length/3
    v.push(...point(i/n,j/k))
    uv.push(i/n,j/k)
    if (i && j) {
      const a=t-n-2,b=t-1,c=t,d=t-n-1
      if (reverse) indices.push(a,c,b,a,d,c)
      else indices.push(a,b,c,a,c,d)
    }
  }
  geometry(g,m,v,uv,indices)
}

function pillow(g:T.Group,x:number,y:number,z:number,w:number,d:number,h:number,m:T.Material,roll:number,angle:number) {
  const p = group(g,'Pillow',x,y,z,angle)
  p.rotation.x = roll
  const shape=(u:number,v:number,s:number)=>{
    const a=u*2-1,b=v*2-1
    const q = (1-a*a)*(1-b*b)
    const crease = Math.sin(17*a+5*b)*.018*(b**6)+Math.sin(21*b)*.017*(a**6)
    return [w*a*(.5-.041*b**8),s*(h*.5*q**.46+crease*q),d*b*(.5-.048*a**8)]
  }
  for (const s of [-1,1]) cloth(p,m,15,10,(u,v)=>shape(u,v,s),s<0)
  const points=[]
  for (const [u,v] of [[0,0],[.2,0],[.8,0],[1,0],[1,.2],[1,.8],[1,1],[.8,1],[.2,1],[0,1],[0,.8],[0,.2]]) {
    points.push(new T.Vector3(...shape(u,v,1)))
  }
  mesh(p,m,new T.TubeGeometry(new T.CatmullRomCurve3(points,true),32,.004,4,true))
}

function bedding(g:T.Group) {
  const sheet=(u:number,v:number)=>{
    const d = u*2-1, a=Math.abs(d), side=Math.max(0,(a-.82)/.18), foot=Math.max(0,(v-.864)/.136)
    const height=.67+.014*Math.sin(21*u+12*v)+.009*Math.cos(37*u-9*v)
    return [
      d*(1.155-.084*side*side)+side*.012*Math.sin(v*43),
      height-.329*side**1.76-.277*foot**1.47+.146*side*foot+.035*Math.exp(-((v-.038)**2)/.002),
      -.422+1.661*v-.097*foot*foot+foot*.012*Math.cos(27*u)+.028*Math.sin(u*9)*(1-v)
    ]
  }
  cloth(g,cover,39,26,sheet)
  cloth(g,wool,37,11,(u,v)=>{
    const [x,y,z]=sheet(u,.526+v*.279+.024*Math.cos(4*u))
    return [x*1.029,y+.026+.008*Math.sin(13*v+11*u),z+.008*Math.sin(19*u)]
  })
  cloth(g,cover,37,5,(u,v)=>{
    const [x,y,z]=sheet(u,.018+.126*v)
    return [x*1.011,y+.028+.018*Math.sin(Math.PI*v),z-.039]
  })
  for (const s of [-1,1]) {
    pillow(g,s*.48,.836,-.801,.937,.644,.259,ecru,.939,s*.046)
    pillow(g,s*.49,.763,-.539,.833,.553,.244,linen,.472,s*.089)
  }
  pillow(g,.024,.83,-.277,.758,.346,.217,sienna,1.109,-.093)
}

function bedside(g:T.Group,x:number) {
  const p = group(g,'Bedside',x,0,-.756)
  for (const s of [-1,1]) for (const v of [-1,1]) post(p,brass,s*.237,.089,v*.183,.017,.178,8)
  box(p,walnut,0,.361,0,.607,.396,.456,.034)
  box(p,ash,0,.412,.229,.568,.225,.038,.012)
  box(p,brass,0,.405,.261,.129,.016,.028)
  box(p,pale,0,.564,0,.64,.041,.483,.017)
  if (x<0) books(p,0,.586,0,2)
  else porcelain(p,.071,.586,-.031,.097,.236,jade)
}

function bureau(g:T.Group) {
  const p=group(g,'Window desk',-6.693,0,5.516,Math.PI)
  box(p,walnut,0,.76,0,1.944,.084,.645,.036)
  for (const s of [-1,1]) {
    for (const v of [-1,1]) box(p,bronze,s*.901,.375,v*.245,.048,.75,.047)
    box(p,bronze,s*.901,.067,0,.038,.036,.483)
  }
  chair(p,.021,.718,Math.PI,textile)
  box(p,ink,.067,.814,.027,.434,.024,.282,.009)
  box(p,bronze,.067,.958,-.124,.431,.282,.021,.01).rotation.x=-.17
  box(p,jade,.067,.961,-.109,.405,.255,.007).rotation.x=-.17
  for (let i=0;i<5;i++) box(p,bronze,.067,.828,-.042+i*.026,.359,.006,.021)
  books(p,.679,.803,.041,3)
  post(p,brass,-.651,.832,-.017,.127,.058,16)
  bar(p,brass,[-.651,.84,-.017],[-.651,1.324,-.017],.017)
  post(p,jade,-.651,1.278,-.017,.077,.145,18,.191)
  post(p,light,-.651,1.204,-.017,.166,.019,18)
}

export function bedroom(g:T.Group) {
  const p=group(g,'Sleeping bay',-4.411,0,.487)
  rug(p,0,.511,3.779,3.352,textile)
  box(p,walnut,0,.152,0,1.916,.276,1.969,.073)
  box(p,ash,0,.257,0,2.134,.212,2.203,.058)
  box(p,ecru,0,.447,0,1.989,.339,2.116,.141)
  box(p,jade,0,1.412,-1.202,4.214,2.808,.079)
  for (let i=0;i<11;i++) box(p,linen,(i-5)*.196,.804,-1.096,.194,1.112,.139,.068)
  box(p,brass,0,1.341,-1.136,2.204,.023,.056)
  for (const s of [-1,1]) {
    for (let j=0;j<10;j++) box(p,walnut,s*(1.208+j*.091),1.407,-1.128,.047,2.808,.072)
    bedside(p,s*1.473)
    box(p,brass,s*1.48,1.198,-1.046,.111,.336,.131)
    post(p,light,s*1.48,1.198,-.972,.059,.381,14)
    post(p,brass,s*1.48,1.405,-.972,.064,.054,14)
    post(p,brass,s*1.48,.985,-.972,.064,.054,14)
  }
  art(p,0,2.034,-1.151,1.557,.781,0)
  bedding(p)
  // Upholstered bench at the foot, clear of the sliding doors.
  for (const s of [-1,1]) {
    box(p,walnut,s*.684,.217,1.515,.089,.404,.362)
    box(p,brass,s*.684,.054,1.515,.091,.041,.369)
  }
  box(p,sienna,0,.423,1.515,1.571,.152,.447,.065)
  const closet = group(g,'Wardrobe',-.867,0,2.622,-halfPi)
  box(closet,walnut,0,1.379,0,2.942,2.742,.588)
  for (let i=0;i<5;i++) {
    const x=(i-2)*.577
    box(closet,i===2 ? mirror : ash,x,1.397,.308,.566,2.631,.037)
    if (i!==2) box(closet,brass,x+.197,1.196,.353,.023,.656,.073)
  }
  bureau(g)
  verticalGarden(g,-7.091,0,2.838,2)
}

function tub(g:T.Group) {
  // Hollow asymmetric oval basin with an undercut foot and rolled lip.
  const section = [[.001,0],[.326,0],[.341,.05],[.409,.419],[.423,.536],
    [.414,.563],[.386,.568],[.366,.548],[.338,.371],[.282,.169],[.238,.127],[.001,.127]]
  const body = mesh(g,chalk,new T.LatheGeometry(section.map(([u,v])=>new T.Vector2(u,v)),40),-4.147,.011,-4.521)
  body.scale.z=2.114
  post(g,brass,-4.147,.143,-4.769,.052,.014,16)
  post(g,brass,-4.652,.398,-4.63,.037,.797)
  post(g,brass,-4.652,.028,-4.63,.081,.056)
  bar(g,brass,[-4.652,.791,-4.63],[-4.259,.791,-4.63],.027,9)
  post(g,brass,-4.259,.748,-4.63,.029,.102)
  // Timber bath bridge and a shallow shelf over the long edge.
  for (const z of [-4.272,-4.195,-4.118]) box(g,ash,-4.147,.589,z,.963,.032,.069,.009)
  post(g,brass,-3.959,.628,-4.193,.069,.053,16)
  post(g,linen,-3.959,.687,-4.193,.063,.096,16)
  box(g,walnut,-4.718,1.215,-4.513,.282,.063,1.759,.018)
  for (const z of [-5.101,-4.899,-4.716]) porcelain(g,-4.689,1.249,z,.073,.232,jade)
  for (let i=0;i<3;i++) box(g,i%2 ? textile : ecru,-4.696,1.309+i*.112,-4.071,.221,.115,.51,.042)
  for (let j=0;j<13;j++) box(g,ash,-4.793,1.913,-5.405+j*.146,.084,1.787,.066)
}

function shower(g:T.Group) {
  const p=group(g,'Rain shower',-1.206,0,-4.929)
  box(p,paving,0,.033,0,1.279,.066,1.453,.029)
  box(p,bronze,0,.07,-.443,.777,.009,.075)
  for (let i=0;i<14;i++) box(p,ink,(i-6.5)*.051,.076,-.443,.028,.006,.044)
  box(p,glazing,0,1.162,.72,1.286,2.221,.013)
  box(p,glazing,-.641,1.162,-.419,.012,2.221,.607)
  box(p,brass,0,2.271,.72,1.349,.025,.024)
  box(p,brass,-.641,2.271,0,.025,.025,1.465)
  post(p,brass,.579,1.625,-.113,.024,1.249)
  bar(p,brass,[.581,2.243,-.113],[.041,2.243,-.113],.024)
  post(p,brass,.041,2.211,-.113,.17,.064,24)
  post(p,ink,.041,2.176,-.113,.153,.018,24)
  box(p,brass,.606,1.117,-.113,.138,.103,.34)
  for (const y of [.994,1.943]) box(p,brass,.624,y,-.113,.122,.052,.074)
}

function vanity(g:T.Group) {
  const p=group(g,'Floating vanity',-.576,0,-3.268,-halfPi)
  box(p,walnut,0,.529,.262,1.392,.487,.528,.033)
  for (const x of [-.341,.341]) {
    box(p,ash,x,.531,.524,.665,.45,.039)
    box(p,brass,x,.66,.573,.152,.024,.071)
  }
  box(p,pale,0,.781,.285,1.425,.064,.588,.021)
  const section = [[.131,0],[.197,.096],[.204,.132],[.185,.132],[.137,.052],[.017,.033]]
  mesh(p,chalk,new T.LatheGeometry(section.map(([u,v])=>new T.Vector2(u,v)),24),0,.811,.326)
  post(p,brass,0,.846,.326,.032,.015)
  tap(p,0,.817,.071)
  for (const [r,z,m] of [[.449,.032,walnut],[.476,.055,light],[.452,.064,brass],[.433,.081,mirror]] as const) {
    post(p,m,0,1.712,z,r,.032,36).rotation.x=halfPi
  }
  post(p,jade,.475,.898,.31,.049,.166,14)
  post(p,brass,.475,1.003,.31,.024,.045,10)
}

export function bathroom(g:T.Group) {
  const east=group(g,'Zellige',-.562,0,-4.056,-halfPi)
  for (let j=0;j<9;j++) for (let i=0;i<14;i++) {
    box(east,(i+3*j)%19===0 ? textile : jade,(i-6.5)*.228,.155+j*.308,.009,.225,.304,.069)
  }
  box(g,pale,-2.687,.01,-4.048,4.279,.018,3.257)
  for (let i=0;i<6;i++) box(g,paving,-2.687,.02,-5.398+.533*i,4.271,.004,.005)
  for (let i=0;i<7;i++) box(g,paving,-4.522+.611*i,.022,-4.048,.006,.004,3.249)
  tub(g)
  shower(g)
  vanity(g)
  for (let i=0;i<5;i++) {
    const z=-4.215+i*.089
    box(g,ash,-2.846,.038,z,1.121,.028,.083,.008)
  }
  for (const x of [-3.923,-1.047]) box(g,brass,x,1.182,-5.626,1.018,.025,.211)
  // Wall hung WC, flush plate and towel rail.
  const p=group(g,'Washroom fittings',-4.813,0,-3.048,halfPi)
  box(p,pale,0,.612,.068,.888,1.224,.182)
  box(p,brass,0,.961,.166,.263,.154,.021)
  for (const x of [-.052,.052]) post(p,bronze,x,.964,.186,.037,.022,14).rotation.x=halfPi
  box(p,chalk,0,.336,.389,.407,.324,.562,.158)
  box(p,ecru,0,.511,.393,.409,.049,.576,.024)
  box(p,chalk,0,.543,.394,.395,.048,.573,.022)
  const rack=group(g,'Towels',-3.819,0,-2.484,Math.PI)
  bar(rack,brass,[-.452,1.24,.062],[.452,1.24,.062],.016,8)
  for (const x of [-.431,.431]) box(rack,brass,x,1.24,0,.033,.033,.141)
  for (const x of [-.195,.195]) {
    box(rack,x<0 ? ecru : textile,x,.992,.081,.338,.516,.053,.023)
    box(rack,linen,x,.818,.11,.331,.023,.011)
  }
}

export function laundry(g:T.Group) {
  const p = group(g,'Laundry',6.34,0,-5.622)
  box(p,walnut,0,.061,.336,2.703,.122,.634)
  box(p,paving,0,1.029,.337,2.781,.083,.716,.03)
  box(p,walnut,-1.239,.542,.351,.196,.869,.607)
  for (let i=0;i<7;i++) box(p,ash,-1.237,.192+.114*i,.663,.172,.046,.047)
  for (const x of [-.793,-.071]) {
    box(p,chalk,x,.55,.337,.677,.879,.626,.034)
    box(p,ink,x,.894,.653,.639,.115,.029)
    post(p,bronze,x-.181,.892,.682,.049,.043,16).rotation.x=halfPi
    box(p,light,x+.136,.893,.683,.109,.027,.018)
    for (const [m,r,z] of [[ink,.252,.663],[bronze,.221,.672],[jade,.182,.688]] as const) {
      post(p,m,x,.484,z,r,.028,28).rotation.x=halfPi
    }
    mesh(p,brass,new T.TorusGeometry(.197,.009,6,28),x,.484,.701)
    box(p,bronze,x+.209,.483,.689,.062,.139,.052,.012)
    for (let i=0;i<4;i++) post(p,brass,x+.051+i*.061,.858,.682,.008,.01,8).rotation.x=halfPi
  }
  box(p,ash,.833,.545,.326,.953,.872,.63)
  for (let i=0;i<3;i++) {
    box(p,walnut,.835,.25+.289*i,.648,.909,.261,.033)
    box(p,brass,.835,.261+.289*i,.677,.221,.022,.037)
  }
  for (let i=0;i<4;i++) box(p,i%2 ? linen : textile,.667,1.127+i*.106,.371,.632,.107,.365,.049)
  const cupboard=group(g,'Linen press',7.649,0,-3.312,-halfPi)
  box(cupboard,walnut,0,1.392,0,1.317,2.771,.63)
  for (const s of [-1,1]) {
    box(cupboard,ash,s*.323,1.413,.33,.633,2.641,.04)
    box(cupboard,brass,s*.091,1.187,.371,.022,.464,.045)
  }
  box(g,ash,6.551,.78,-2.982,1.231,.076,.59,.033)
  for (const x of [6.03,7.084]) box(g,walnut,x,.389,-2.977,.059,.778,.522)
  for (const y of [1.466,1.928]) {
    box(g,walnut,6.551,y,-2.814,1.242,.056,.348)
    for (let i=0;i<4;i++) post(g,i%2 ? jade : chalk,6.181+i*.244,y+.147,-2.842,.081,.237,14)
  }
}

export function entry(g:T.Group) {
  // Arrival hall outside the suite. The elevator is a closed landing door.
  box(g,plaster,-6.436,1.396,-4.511,2.946,2.798,2.365)
  box(g,bronze,-6.437,1.173,-3.302,1.972,2.372,.117)
  for (const s of [-1,1]) {
    box(g,jade,-6.437+s*.422,1.088,-3.236,.835,2.168,.036)
    box(g,brass,-6.437+s*.84,1.114,-3.198,.03,2.224,.046)
  }
  box(g,ink,-6.437,2.267,-3.221,.286,.136,.031)
  for (const s of [-1,1]) box(g,light,-6.437+s*.026,2.271,-3.202,.069,.014,.022).rotation.z=-s*.73
  box(g,brass,-5.268,1.223,-3.309,.148,.487,.052)
  for (const y of [1.169,1.29]) post(g,light,-5.268,y,-3.274,.029,.021,14).rotation.x=halfPi
  box(g,walnut,-6.744,.242,-1.117,1.934,.471,.402,.031)
  box(g,textile,-6.744,.539,-1.129,1.931,.114,.422,.056)
  art(g,-6.717,1.72,-.921,1.418,1.047,Math.PI)
  // Sculptural wall relief in the passage, separate from the bedroom print.
  box(g,walnut,-1.439,1.564,-2.249,1.076,1.483,.056)
  box(g,linen,-1.439,1.564,-2.221,1.036,1.443,.023)
  for (let i=0;i<5;i++) {
    const arc = new T.TorusGeometry(.113+.067*i,.023,6,23,Math.PI)
    mesh(g,i%2 ? jade : sienna,arc,-1.439,1.563,-2.19)
    for (const s of [-1,1]) post(g,i%2 ? jade : sienna,-1.439+s*(.113+.067*i),1.377,-2.191,.023,.374,8)
  }
  // Doors drawn open against the return wall, beyond the clear walking line.
  for (const [x,z,angle] of [[-4.357,-1.078,0],[-.943,-.264,-halfPi],[-3.194,-2.88,halfPi],[5.389,-2.856,0]]) {
    const p = group(g,'Oak door',x,0,z,angle)
    box(p,ash,0,1.124,0,1.003,2.241,.049)
    for (const v of [-1,1]) {
      box(p,brass,.372,1.029,v*.031,.076,.169,.028)
      box(p,bronze,.326,1.039,v*.065,.168,.032,.061)
    }
  }
}
