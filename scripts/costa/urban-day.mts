// Local Y zero is the finished floor in every room.
import * as T from 'three'
import {
  halfPi, paving, bronze, brass, timber, walnut, linen, light, group, moss,
  lime, glazing, plaster,
  mesh, box, post, bar, chair, verticalGarden
} from './urban-kit.mjs'
import { clear, ash, ecru, jade, chalk, ink, sienna, textile, pale } from './urban-flat.mjs'

export function books(g:T.Group,x:number,y:number,z:number,n=3) {
  for (let i=0;i<n;i++) {
    const p = group(g,'Monograph',x,y+.043*i,z,Math.sin(4*i)*.23)
    box(p,[jade,sienna,ink,ash][i%4],0,.022,0,.291,.04,.21)
    box(p,linen,0,.022,.011,.294,.028,.206)
  }
}

function ellipse(g:T.Group,m:T.Material,x:number,y:number,z:number,r:number,h:number,d:number) {
  const o = post(g,m,x,y,z,r,h,36)
  o.scale.z = d/r
  return o
}

export function art(g:T.Group,x:number,y:number,z:number,w:number,h:number,angle:number) {
  const p = group(g,'Dune study',x,y,z,angle)
  box(p,brass,0,0,0,w,h,.045)
  box(p,ecru,0,0,.027,w-.024,h-.024,.019)
  box(p,textile,0,0,.04,w*.861,h*.804,.016)
  const r = Math.min(w,h)*.162
  post(p,pale,w*.186,h*.161,.059,r,.014,32).rotation.x = halfPi
  for (const [i,m] of [sienna,jade,ink].entries()) {
    const s = new T.Shape()
    const y0 = h*(.097-i*.151)
    s.moveTo(-w*.431,y0)
    s.bezierCurveTo(-w*.1,y0+.091*h,w*.049,y0-.289*h,w*.431,y0-.031*h)
    s.lineTo(w*.431,-h*.403)
    s.lineTo(-w*.431,-h*.403)
    s.closePath()
    mesh(p,m,new T.ShapeGeometry(s,14),0,0,.069+i*.009)
  }
}

export function porcelain(g:T.Group,x:number,y:number,z:number,r:number,h:number,m:T.Material) {
  const p = group(g,'Bud vase',x,y,z)
  const points = [[.52,0],[.65,.045],[.986,.23],[1,.519],[.843,.704],[.31,.875],[.31,.971],[.329,1],[.209,1],[.202,.895]]
  mesh(p,m,new T.LatheGeometry(points.map(([u,v])=>new T.Vector2(r*u,h*v)),18))
  post(p,ink,0,.89*h,0,.226*r,.01)
}

export function rug(g:T.Group,x:number,z:number,w:number,d:number,m:T.Material) {
  const p = group(g,'Bound rug',x,0,z)
  box(p,m,0,.009,0,w,.018,d)
  for (const s of [-1,1]) {
    for (const [a,material] of [[.04,ecru],[.066,jade],[.081,ecru]] as const) {
      box(p,material,s*(w*.5-a),.018,0,.012,.003,d-2*a)
      box(p,material,0,.018,s*(d*.5-a),w-2*a,.003,.012)
    }
  }
}

function seat(g:T.Group,x:number,z:number,w:number,d:number) {
  box(g,ecru,x,.397,z,w,.225,d,.091)
  const path = new T.Shape()
  const a = w/2-.028, b = d/2-.028, r = .086
  path.moveTo(-a+r,-b)
  path.lineTo(a-r,-b)
  path.quadraticCurveTo(a,-b,a,-b+r)
  path.lineTo(a,b-r)
  path.quadraticCurveTo(a,b,a-r,b)
  path.lineTo(-a+r,b)
  path.quadraticCurveTo(-a,b,-a,b-r)
  path.lineTo(-a,-b+r)
  path.quadraticCurveTo(-a,-b,-a+r,-b)
  const line = path.getPoints(5).map(v=>new T.Vector3(x+v.x,.483,z+v.y))
  for (let i=1;i<line.length;i++) bar(g,linen,line[i-1].toArray(),line[i].toArray(),.005,4)
}

function sofa(g:T.Group) {
  const p = group(g,'Island sectional',2.914,0,1.782,-halfPi)
  for (const s of [-1,1]) for (const z of [-.371,.379]) post(p,bronze,s*1.236,.073,z,.039,.112,8)
  box(p,linen,0,.202,0,2.796,.193,1.023,.088)
  box(p,linen,0,.557,-.412,2.795,.702,.232,.112)
  for (const s of [-1,1]) box(p,linen,s*1.286,.412,.042,.227,.51,.948,.092)
  for (let i=-1;i<=1;i++) {
    const chaise = i===1
    seat(p,i*.781,chaise ? .405 : .111,.778,chaise ? 1.39 : .801)
    box(p,ecru,i*.781,.717,-.194,.778,.565,.252,.119).rotation.x = -.174
    if (chaise) {
      box(p,linen,.781,.198,.779,.803,.204,.657,.081)
      for (const x of [.483,1.057]) post(p,bronze,x,.072,.966,.039,.119,8)
    }
  }
  for (const [x,z,m,t] of [[-.889,.024,sienna,-.184],[-.552,.122,linen,.259],[.87,.072,textile,.32]] as const) {
    box(p,m,x,.711,z,.457,.459,.155,.076).rotation.set(-.308,.29*x,t)
  }
}

function mediaWall(g:T.Group) {
  const p = group(g,'Listening wall',-.385,0,1.758,halfPi)
  box(p,jade,0,1.405,.027,3.226,2.81,.067)
  for (let i=0;i<16;i++) {
    const x = (i<8 ? -1.991 : .997)+i*.061
    box(p,ash,x,1.41,.102,.038,2.813,.073)
  }
  box(p,walnut,0,.34,.264,3.791,.396,.433,.042)
  for (let i=-2;i<=2;i++) {
    box(p,timber,i*.734,.334,.493,.724,.321,.026)
    box(p,brass,i*.734+.234,.397,.518,.176,.021,.026)
  }
  box(p,ink,0,1.446,.115,1.923,1.106,.091,.037)
  box(p,bronze,0,1.446,.161,1.877,1.061,.012)
  box(p,ink,0,.649,.259,1.187,.127,.133,.045)
  for (const s of [-1,1]) {
    box(p,walnut,s*1.397,.781,.253,.277,.498,.271,.034)
    for (const [h,r] of [[.69,.101],[.911,.046]]) {
      post(p,ink,s*1.397,h,.392,r,.027,20).rotation.x=halfPi
      post(p,brass,s*1.397,h,.408,r*.319,.014,14).rotation.x=halfPi
    }
  }
  books(p,-.982,.541,.245)
  for (const y of [2.297,2.397]) box(p,brass,0,y,.095,.937,.012,.08)
}

function reading(g:T.Group) {
  const p = group(g,'Swivel chair',4.881,0,2.631,-2.058)
  post(p,bronze,0,.071,0,.33,.145,28,.371)
  box(p,sienna,0,.331,0,.914,.409,.831,.179)
  const points = [[.334,.216],[.426,.216],[.472,.395],[.467,.842],[.433,.877],[.364,.865],[.322,.78],[.319,.32]]
  const arc = new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),19,halfPi,Math.PI)
  mesh(p,sienna,arc)
  for (const s of [-1,1]) post(p,sienna,s*.395,.58,0,.071,.574,12)
  box(p,linen,0,.713,-.091,.437,.368,.168,.074).rotation.set(-.195,.09,.26)
  post(g,bronze,5.793,.029,1.867,.214,.058,20)
  post(g,brass,5.793,.921,1.867,.019,1.79)
  bar(g,brass,[5.793,1.781,1.867],[5.338,1.94,2.093],.019,8)
  post(g,ink,5.338,1.876,2.093,.105,.183,24,.269)
  post(g,light,5.338,1.775,2.093,.243,.018,24)
}

export function living(g:T.Group) {
  rug(g,2.179,1.854,3.21,3.145,linen)
  sofa(g)
  mediaWall(g)
  reading(g)
  verticalGarden(g,5.728,0,3.323,4)
  ellipse(g,walnut,1.476,.211,1.606,.337,.382,.484)
  ellipse(g,paving,1.476,.416,1.606,.476,.083,.723)
  ellipse(g,brass,1.476,.375,1.606,.453,.017,.69)
  books(g,1.468,.458,1.832,2)
  porcelain(g,1.445,.457,1.304,.128,.32,jade)
  arrangement(g,1.445,.774,1.304)
  post(g,brass,1.351,.281,2.664,.149,.532,24,.204)
  post(g,timber,1.351,.561,2.664,.259,.043,24)
}

function dining(g:T.Group) {
  const p = group(g,'Dining',5.146,0,-.423)
  for (const s of [-1,1]) {
    post(p,walnut,0,.364,.543*s,.138,.729,20,.241)
    post(p,brass,0,.044,.543*s,.241,.046,20)
    for (const v of [-1,1]) chair(p,s*.754,.482*v,-s*halfPi,textile)
    chair(p,0,1.202*s,s===1 ? Math.PI : 0,linen)
    for (const z of [-.431,.431]) {
      setting(p,.254*s,z,s*halfPi)
    }
  }
  ellipse(p,ash,0,.743,0,.546,.061,1.034)
  porcelain(p,0,.774,0,.126,.387,jade)
  arrangement(p,0,1.159,0)
  for (const s of [-1,1]) setting(p,0,.769*s,s===1 ? 0 : Math.PI)
}

function stool(g:T.Group,x:number,z:number) {
  const p = group(g,'Counter stool',x,0,z)
  for (const s of [-1,1]) {
    for (const t of [-1,1]) bar(p,bronze,[s*.21,0,t*.187],[s*.154,.665,t*.152],.022)
    box(p,brass,0,.249,.175*s,.408,.023,.02)
    bar(p,brass,[s*.159,.644,.152],[s*.159,.921,.192],.015)
  }
  box(p,jade,0,.701,0,.438,.11,.394,.053)
  box(p,ash,0,.877,.194,.415,.133,.049,.02).rotation.x=.128
}

export function tap(g:T.Group,x:number,y:number,z:number) {
  post(g,brass,x,y+.154,z,.026,.31,12)
  const spout=mesh(g,brass,new T.TorusGeometry(.116,.023,7,16,Math.PI),x,y+.3,z+.116)
  spout.rotation.y = halfPi
  post(g,brass,x,y+.256,z+.232,.024,.091)
  bar(g,brass,[x,y+.114,z],[x+.117,y+.163,z],.015,8)
}

export function kitchen(g:T.Group) {
  dining(g)
  coffee(g)
  const p = group(g,'Island',2.112,0,-2.422)
  box(p,walnut,0,.076,-.107,2.387,.152,.621)
  box(p,jade,0,.514,-.107,2.393,.738,.731)
  for (let i=0;i<29;i++) box(p,timber,(i-14)*.079,.507,.271,.051,.729,.047)
  box(p,paving,0,.917,0,2.588,.091,1.043,.029)
  for (const s of [-1,1]) {
    box(p,paving,s*1.251,.439,0,.082,.878,1.034,.016)
    stool(p,s*.618,.683)
  }
  post(p,walnut,.458,.999,.016,.244,.069,26,.199)
  for (let i=0;i<5;i++) {
    const a = i*1.257
    mesh(p,i%2 ? sienna : moss,new T.SphereGeometry(.083,10,6),.458+.121*Math.sin(a),1.097,.016+.121*Math.cos(a))
    bar(p,walnut,[.458+.121*Math.sin(a),1.16,.016+.121*Math.cos(a)],[.469+.121*Math.sin(a),1.201,.016+.121*Math.cos(a)],.005,5)
  }
  books(p,-.774,.964,-.067,2)
  // Full-depth cabinet bank beneath two real kitchen windows.
  const z = -5.316
  box(g,walnut,2.171,.102,z,4.932,.204,.546)
  box(g,walnut,2.171,.503,z,4.977,.766,.618)
  for (let i=0;i<7;i++) {
    const x = .045+i*.709
    for (const y of [.311,.681]) {
      box(g,ash,x,y,-4.988,.701,.359,.039)
      box(g,brass,x,y+.107,-4.961,.269,.016,.031)
    }
  }
  box(g,pale,1.773,.914,z,4.151,.072,.732)
  box(g,pale,4.587,.914,z,.116,.072,.732)
  for (const s of [-1,1]) box(g,pale,4.189,.914,z+.291*s,.681,.072,.151)
  box(g,ink,4.189,.894,z,.678,.019,.453)
  tap(g,4.188,.949,z-.275)
  box(g,ink,.529,.964,z,.862,.032,.523,.013)
  for (const x of [.307,.727]) for (const v of [-1,1]) {
    const ring = mesh(g,bronze,new T.TorusGeometry(x>.5 ? .093 : .079,.005,5,22),x,.984,z+.119*v)
    ring.rotation.x=halfPi
  }
  box(g,walnut,1.892,1.374,-5.312,.836,2.747,.712)
  for (const [h,d,m] of [[.681,1.217,ink],[1.729,.855,ink],[2.397,.457,ash]] as const) {
    box(g,m,1.892,h,-4.928,.806,d,.069,.026)
  }
  for (const h of [1.186,1.437]) box(g,brass,1.88,h,-4.874,.586,.034,.059)
  box(g,light,2.121,1.868,-4.887,.148,.028,.019)
  for (const x of [.52,3.613]) {
    box(g,ash,x,2.654,-5.48,1.537,.239,.396)
    box(g,light,x,2.529,-5.357,1.479,.02,.036)
  }
}

export function lights(g:T.Group) {
  // Ceiling fixtures lift clear in the standalone cutaway.
  for (const x of [-3.938,-1.389,1.323,4.005]) post(g,light,x,clear-.015,5.188,.089,.031,12)
  ceilingStrip(g,1.929,1.717,3.717,3.723)
  ceilingStrip(g,-4.387,1.453,3.988,3.847)
  for (let i=0;i<20;i++) box(g,ash,.584+.159*i,clear-.042,-2.353,.097,.086,1.331)
  for (const [x,z] of [[-.771,-1.651],[-3.762,-1.641],[-6.198,-1.604],[-2.649,-4.079],[2.762,-4.194],[6.772,-4.319],[.498,1.298],[-6.831,1.042],[-6.758,4.509]]) {
    post(g,bronze,x,clear-.014,z,.104,.034,16)
    post(g,light,x,clear-.034,z,.073,.014,16)
  }
  for (const [x,y,z,w] of [[2.133,1.924,-2.425,2.178],[2.271,2.281,1.883,1.817]]) {
    for (const s of [-1,1]) {
      const u = x+s*w*.353
      post(g,bronze,u,(clear+y)/2,z,.008,clear-y,6)
      post(g,brass,u,clear-.024,z,.051,.049,10)
    }
    box(g,brass,x,y,z,w,.054,.081,.021)
    box(g,light,x,y-.034,z,w-.028,.018,.053)
  }
  for (let i=0;i<3;i++) {
    const z = -.423+(i-1)*.48, y = 1.777+.23*Math.abs(i-1)
    post(g,bronze,5.146,(clear+y)/2,z,.008,clear-y,6)
    post(g,brass,5.146,y+.181,z,.064,.087,12)
    mesh(g,light,new T.SphereGeometry(.167,14,8),5.146,y,z)
  }
}

// Loose objects are built at their true size, including the foot and hollow lip.
function setting(g:T.Group,x:number,z:number,angle:number) {
  const p=group(g,'Place setting',x,.774,z,angle)
  post(p,jade,0,.011,0,.146,.022,24,.128)
  post(p,chalk,0,.036,0,.127,.028,24,.094)
  box(p,linen,0,.062,0,.147,.024,.078,.011)
  box(p,brass,0,.074,0,.033,.012,.081)
  for (const s of [-1,1]) box(p,brass,s*.169,.008,.038,.013,.015,.137)
  box(p,brass,.169,.01,-.059,.022,.01,.101)
  for (let i=0;i<3;i++) box(p,brass,-.178+i*.009,.01,-.066,.005,.009,.086)
  box(p,brass,-.169,.009,-.029,.023,.01,.016)
  const glass = [[.001,0],[.043,.003],[.043,.008],[.008,.014],[.005,.081],
    [.034,.098],[.047,.129],[.046,.163],[.037,.198],[.034,.198],[.034,.19],[.042,.144],[.031,.11],[.001,.099]]
  mesh(p,glazing,new T.LatheGeometry(glass.map(([u,v])=>new T.Vector2(u,v)),12),.136,0,-.171)
}

function coffee(g:T.Group) {
  const p=group(g,'Espresso machine',2.699,.951,-5.292)
  box(p,ink,0,.032,0,.439,.066,.412,.021)
  box(p,jade,0,.222,-.131,.437,.368,.163,.037)
  box(p,jade,0,.354,0,.438,.143,.366,.036)
  box(p,bronze,0,.371,.176,.394,.091,.033,.012)
  for (let i=0;i<9;i++) box(p,brass,(i-4)*.039,.067,.099,.019,.012,.166)
  for (const x of [-.139,.139]) {
    post(p,brass,x,.372,.199,.024,.023,10).rotation.x=halfPi
    post(p,brass,x,.282,.12,.031,.066,10)
    post(p,chalk,x,.124,.121,.054,.093,14,.039)
    post(p,walnut,x,.173,.121,.047,.004,14)
    mesh(p,chalk,new T.TorusGeometry(.026,.006,6,14),x+Math.sign(x)*.051,.123,.121)
  }
  post(p,linen,0,.371,.201,.033,.023,18).rotation.x=halfPi
  box(p,ink,0,.379,.215,.004,.032,.004).rotation.z=.49
  for (let j=0;j<3;j++) {
    const h=.119+j*.059
    post(g,[jade,pale,ash][j],3.104+j*.196,.95+h/2,-5.398,.079,h,16)
    post(g,walnut,3.104+j*.196,.966+h,-5.398,.083,.034,16)
  }
  for (const [x,w] of [[.497,1.554],[3.394,2.08]]) {
    // Shallow ribbons of shade above the worktop.
    for (let i=0;i<6;i++) box(g,ash,x,2.441-i*.061,-5.572,w,.013,.079).rotation.x=-.422
    for (const s of [-1,1]) post(g,bronze,x+s*w*.398,2.303,-5.572,.005,.511,5)
  }
  const board = box(g,timber,1.088,1.19,-5.531,.325,.485,.033,.015)
  board.rotation.x = -.137
  post(g,brass,1.088,1.36,-5.526,.029,.011,12).rotation.x=halfPi
  porcelain(g,1.092,.951,-5.182,.094,.214,jade)
  for (let i=0;i<3;i++) bar(g,walnut,[1.096,.987,-5.179],[1.012+i*.071,1.359,-5.17],.008)
}

function arrangement(g:T.Group,x:number,y:number,z:number) {
  // Slender eucalyptus leaves spring from branches tucked inside the vase.
  for (let j=0;j<5;j++) {
    const a=2.4*j, h=.25+.133*Math.sin(j*5), w=.121+.109*(j%2)
    const p=group(g,'Gum spray',x,y,z,a)
    bar(p,walnut,[0,-.052,0],[w,h,0],.004,5)
    for (let i=0;i<6;i++) {
      const t=.18+.143*i, s=i%2 ? 1 : -1
      const leaf=mesh(p,i%3 ? moss : lime,new T.CircleGeometry(.032,7),w*t,h*t+.024,s*.028)
      leaf.scale.set(.74,1.63,1)
      leaf.rotation.set(.66*s,.54,.43*Math.sin(i+3*j))
    }
  }
}

function ceilingStrip(g:T.Group,x:number,z:number,w:number,d:number) {
  box(g,walnut,x,clear-.014,z,w,.034,d)
  box(g,light,x,clear-.037,z,w-.071,.016,d-.031)
  box(g,plaster,x,clear-.073,z,w-.119,.061,d-.095)
}
