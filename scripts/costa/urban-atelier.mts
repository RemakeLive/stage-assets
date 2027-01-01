// Bruma • two-storey ceramicist's atelier. Ground gallery + open work loft.
// Width 7 m, party walls on X, gallery entrance on +Z. All elevations in metres.
import * as T from 'three'
import {
  halfPi, finish, shell, plaster, paving, shadow, bronze, brass, timber,
  walnut, linen, clay, leaf, dark, light, glazing, railGlass, group,
  mesh, box, post, bar, geometry, garden, chair, pendant, doorHardware,
  verticalGarden
} from './urban-kit.mjs'

const brick = finish('Apricot brick',0xd08460,.78,0,'concrete')
const blush = finish('Rose brick',0xdb9273,.77,0,'concrete')
const celadon = finish('Celadon glaze',0x68a396,.21,.13)
const cobalt = finish('Deep blue glaze',0x254960,.25,.14)
const ochre = finish('Saffron earthenware',0xd3943f,.34,.11)
const teal = finish('Oxidised copper',0x486b68,.49,.29)
const ground = .135, height = 3.42, loft = ground+height, eave = 7.316
const arches = [
  {x:-1, r:2.087, spring:4.69},
  {x:2.366, r:.734, spring:6.043}
]

function solid(g:T.Group,m:T.Material,shape:T.Shape,z:number,depth:number,chamfer = .009) {
  return mesh(g,m,new T.ExtrudeGeometry(shape,{
    depth:depth-2*chamfer,curveSegments:16,
    bevelEnabled:chamfer>0,bevelThickness:chamfer,bevelSize:chamfer,bevelSegments:1
  }),0,0,z+chamfer)
}

// Real openings beneath a continuous parapet. Wedge-shaped voussoirs reveal
// the bond around both arches. The joints remain visible at street distance.
function arcade(g:T.Group) {
  const a = new T.Shape()
  a.moveTo(-3.49,ground)
  for (const {x,r,spring} of arches) {
    a.lineTo(x-r,ground)
    a.lineTo(x-r,spring)
    a.absarc(x,spring,r,Math.PI,0,true)
    a.lineTo(x+r,ground)
  }
  a.lineTo(3.49,ground)
  a.lineTo(3.49,eave)
  a.lineTo(-3.49,eave)
  a.closePath()
  solid(g,brick,a,4.753,.337)
  box(g,teal,0,eave+.041,4.902,7.045,.074,.45)
  box(g,shell,0,eave-.086,4.997,7.02,.112,.337)
  for (const {x,r,spring} of arches) {
    const count = r>1 ? 37 : 17
    const w = r>1 ? .202 : .154
    for (let i=0;i<count;i++) {
      const s = new T.Shape()
      const t0 = i*Math.PI/count+.008/r, t1 = (i+1)*Math.PI/count-.008/r
      const tip = i===(count-1)/2
      const outer = r+w+(tip ? .045 : 0)
      s.moveTo(x+(r-.025)*Math.cos(t0),spring+(r-.025)*Math.sin(t0))
      for (const [t,d] of [[t1,r-.025],[t1,outer],[t0,outer]]) s.lineTo(x+d*Math.cos(t),spring+d*Math.sin(t))
      s.closePath()
      solid(g,tip ? shell : i%4===0 ? blush : brick,s,5.066,tip ? .143 : .098,.004)
    }
    for (const side of [-1,1]) {
      box(g,blush,x+side*(r+.5*w-.013),spring/2+.09,5.113,w+.012,spring-.18,.097)
      box(g,shell,x+side*(r+.5*w-.013),.317,5.04,w+.043,.359,.294)
      const n = Math.round(spring/.246)
      for (let j=2;j<n;j++) {
        box(g,clay,x+side*(r+.5*w-.013),ground+(spring-ground)*j/n,5.161,w+.014,.009,.004)
      }
    }
  }
}
function archWindow(g:T.Group,{x,r,spring}:{x:number;r:number;spring:number},z:number) {
  const pane = new T.Shape()
  pane.moveTo(x-r,ground)
  pane.lineTo(x-r,spring)
  pane.absarc(x,spring,r,Math.PI,0,true)
  pane.lineTo(x+r,ground)
  pane.closePath()
  mesh(g,glazing,new T.ShapeGeometry(pane,20),0,0,z)
  const ring = new T.Shape()
  ring.absarc(x,spring,r,0,Math.PI,false)
  ring.absarc(x,spring,r-.087,Math.PI,0,true)
  ring.closePath()
  solid(g,bronze,ring,z-.059,.119,0)
  const soffit = new T.Shape()
  soffit.absarc(x,spring,r+.104,0,Math.PI,false)
  soffit.absarc(x,spring,r-.005,Math.PI,0,true)
  soffit.closePath()
  solid(g,plaster,soffit,z+.012,.746,0)
  for (const side of [-1,1]) box(g,bronze,x+side*(r-.044),(ground+spring)/2,z,.087,spring-ground,.122)
  for (const y of [ground+.049,2.466,loft,spring]) box(g,bronze,x,y,z,r*2,.084,.121)
  const wide = r>1
  const count = wide ? 4 : 2
  for (let i=1;i<count;i++) {
    const dx = r*(2*i/count-1)
    const top = spring+Math.sqrt(r*r-dx*dx)
    const bottom = wide && i===2 ? 2.491 : ground
    box(g,bronze,x+dx,(top+bottom)/2,z,.054,top-bottom,.094)
  }
  for (let i=0;i<2;i++) {
    const dx = x+(i===0 ? -1 : 1)*(r+.081)
    box(g,plaster,dx,(spring+ground)/2,(z+4.753)/2,.161,spring-ground,4.753-z)
  }
}

function facade(g:T.Group) {
  arcade(g)
  const plane = 4.021
  const inner = new T.Shape()
  inner.moveTo(-3.362,ground)
  for (const {x,r,spring} of arches) {
    inner.lineTo(x-r,ground)
    inner.lineTo(x-r,spring)
    inner.absarc(x,spring,r,Math.PI,0,true)
    inner.lineTo(x+r,ground)
  }
  inner.lineTo(3.362,ground)
  inner.lineTo(3.362,7.197)
  inner.lineTo(-3.362,7.197)
  inner.closePath()
  solid(g,plaster,inner,plane-.103,.127,0)
  for (const arch of arches) archWindow(g,arch,plane)
  doorHardware(g,-1,ground,plane)
  box(g,teal,-1,ground+.028,plane,2.119,.055,.298)
  // Open screen beyond the stair. A slender brass wall light marks the entry.
  for (let j=0;j<9;j++) {
    const dx = (j-4)*.146
    const max = 6.042+Math.sqrt(.713**2-dx**2)
    box(g,timber,2.366+dx,(max+.149)/2,4.331,.059,max-.149,.202).rotation.y = -.521
  }
  for (const y of [.186,3.543,5.912]) box(g,bronze,2.366,y,4.331,1.438,.046,.211)
  box(g,brass,1.364,1.934,5.162,.084,.792,.168)
  post(g,light,1.364,1.935,5.269,.069,.643,16)
  post(g,brass,1.364,2.277,5.269,.081,.062)
  post(g,brass,1.364,1.591,5.269,.081,.062)
  box(g,bronze,1.364,1.142,5.108,.151,.216,.036)
  post(g,brass,1.364,1.141,5.136,.038,.023).rotation.x = halfPi
  // Recessed display ledges either side of the double door.
  for (const s of [-1,1]) {
    const x = -1+s*1.55
    box(g,shell,x,.344,4.466,.908,.419,.666,.036)
    pot(g,x,.551,4.474,.202,s===1 ? .527 : .664,s===1 ? cobalt : ochre,s===1 ? 1 : 0)
  }
  garden(g,2.366,ground,4.764,1.184,0)
}

function envelope(g:T.Group) {
  box(g,shadow,0,.055,0,6.99,.11,10.201)
  box(g,paving,0,.122,0,6.994,.026,10.228)
  for (const s of [-1,1]) {
    box(g,plaster,s*3.377,(eave+ground)/2,-.141,.227,eave-ground,9.821)
    box(g,shell,s*3.4,eave-.018,-.141,.234,.137,9.84)
    box(g,teal,s*3.409,eave+.056,-.141,.231,.032,9.84)
    box(g,brick,s*3.487,.436,-.141,.024,.604,9.821)
    for (let i=0;i<6;i++) box(g,shell,s*3.489,3.998,-4.009+1.592*i,.037,6.466,.048)
    for (const y of [loft,6.863]) box(g,shell,s*3.488,y,-.141,.048,.067,9.821)
    box(g,plaster,s*2.765,3.721,-4.946,1.096,7.182,.209)
  }
  box(g,brick,0,eave-.373,-4.945,6.664,.757,.218)
  box(g,teal,0,eave+.039,-4.938,6.681,.079,.329)
  box(g,shell,0,loft-.095,-4.954,4.448,.235,.214)
  for (const y of [ground,loft]) {
    box(g,glazing,0,y+1.63,-4.933,4.443,3.26,.018)
    for (let i=-2;i<=2;i++) box(g,bronze,i*1.101,y+1.63,-4.933,.071,3.26,.155)
    for (const h of [.046,2.583,3.224]) box(g,bronze,0,y+h,-4.944,4.48,.087,.154)
    for (let i=0;i<10;i++) box(g,timber,1.213+i*.103,y+1.623,-5.07,.046,3.19,.126).rotation.y = -.457
  }
  for (const x of [-2.57,2.57]) {
    post(g,teal,x,3.653,-5.105,.054,7.064)
    for (let i=0;i<4;i++) box(g,bronze,x,.649+i*1.897,-5.101,.132,.038,.166)
  }
  ceramicMural(g)
}

// Low-relief seascape on the exposed party wall, set in a narrow grout grid.
function ceramicMural(g:T.Group) {
  const p = group(g,'Pacific mural',3.512,3.778,-.117,halfPi)
  box(p,shell,0,0,.026,7.212,4.412,.055)
  box(p,linen,0,0,.058,6.861,4.061,.021)
  post(p,ochre,-1.341,.703,.082,.854,.026,48).rotation.x = halfPi
  // Bézier shorelines have a thin, solid edge where an oblique shot can see it.
  const coast = new T.Shape()
  coast.moveTo(-3.36,-.773)
  coast.bezierCurveTo(-1.6,-.352,.11,-.492,1.336,.75)
  coast.bezierCurveTo(1.86,1.2,2.14,.24,3.36,.533)
  coast.lineTo(3.36,-1.963)
  coast.lineTo(-3.36,-1.963)
  coast.closePath()
  solid(p,brick,coast,.091,.014,0)
  for (const [i,m] of [celadon,teal,cobalt].entries()) {
    const y = -.346-i*.489
    const s = new T.Shape()
    s.moveTo(-3.36,y)
    s.bezierCurveTo(-.49,y+1.524-i*.15,-.166,y-1.099+i*.186,3.36,y+.026)
    s.lineTo(3.36,-1.963)
    s.lineTo(-3.36,-1.963)
    s.closePath()
    solid(p,m,s,.102+i*.009,.012,0)
  }
  for (let i=-8;i<=8;i++) box(p,paving,.392*i,0,.102,.009,3.926,.068)
  for (let j=-5;j<=5;j++) box(p,paving,0,.392*j,.103,6.723,.009,.069)
}

function roof(g:T.Group) {
  // Steel-framed monitor skylight lights the full-height exhibition void.
  const y = 7.089
  box(g,plaster,0,y,-2.776,6.604,.19,4.294)
  box(g,plaster,0,y,4.027,6.604,.19,1.594)
  for (const s of [-1,1]) {
    box(g,plaster,s*2.84,y,.802,.926,.19,4.869)
    box(g,teal,s*2.38,y+.106,.802,.101,.165,4.946)
    box(g,bronze,s*2.312,y+.155,.802,.124,.16,4.924)
    const slope = Math.atan2(.928,2.327)
    const roof = group(g,'Skylight',s*1.161,y+.637,.802)
    roof.rotation.z = -s*slope
    box(roof,glazing,0,0,0,2.493,.031,4.884)
    for (let i=0;i<7;i++) box(roof,teal,0,0,(i-3)*.805,2.537,.104,.078)
    box(roof,bronze,0,0,0,.065,.061,4.912)
    geometry(g,railGlass,[-2.322,y+.153,.802+2.415*s,2.322,y+.153,.802+2.415*s,0,y+1.099,.802+2.415*s],
      [0,0,1,0,.5,1],[0,1,2])
  }
  box(g,teal,0,y+1.097,.802,.178,.131,4.939)
  for (let i=0;i<7;i++) {
    const z = .802+(i-3)*.805
    box(g,timber,0,y-.044,z,6.546,.202,.104)
    box(g,brass,0,y+.53,z,.028,1.047,.033)
    for (const s of [-1,1]) {
      bar(g,bronze,[s*1.024,y+.048,z],[s*1.562,y+.472,z],.022)
    }
  }
  for (const x of [-2.334,.437,2.619]) {
    box(g,timber,x,y-.148,-3.254,.104,.229,3.241)
  }
}

function guard(g:T.Group,a:number[],b:number[],n:number) {
  const [x,z] = a, [u,v] = b
  const w = Math.hypot(x-u,z-v)
  const p = group(g,'Gallery rail',(x+u)/2,loft,(z+v)/2,Math.atan2(z-v,u-x))
  box(p,timber,0,1.035,0,w,.054,.078,.018)
  box(p,bronze,0,.105,0,w,.044,.028)
  for (let i=0;i<=n;i++) box(p,bronze,w*(i/n-.5),.515,0,.021,1.03,.021)
}

function stair(g:T.Group) {
  const count = 19, run = .263, rise = height/count
  const x = 2.583, z = 3.017, end = z-run*(count-1)
  for (let i=0;i<count-1;i++) {
    const zi = z-run*(i+.5), yi = ground+rise*(i+1)
    box(g,timber,x,yi-.029,zi+.012,1.172,.058,run+.024,.012)
    box(g,brass,x,yi-.004,zi+.108,1.135,.009,.012)
    for (const offset of [-.39,.39]) box(g,bronze,x+offset,yi-.091,zi,.075,.089,.119)
    for (const t of [-1,1]) {
      const h = .998-t*rise*.25
      box(g,bronze,2.018,yi+h/2,zi+t*run*.25,.023,h,.023)
    }
  }
  const string = Math.atan2(height,count*run)
  for (const offset of [-.39,.39]) {
    const dz = run*(count-1)-.019
    box(g,bronze,x+offset,ground+height/2-.117,z-dz/2,.079,.145,dz/Math.cos(string)).rotation.x = string
  }
  for (const tx of [2.018,3.181]) {
    const rail = box(g,timber,tx,ground+height/2+1.006,(z+end)/2,.059,.058,(z-end+.312)/Math.cos(string),.022)
    rail.rotation.x = string
  }
  for (let i=0;i<5;i++) box(g,brass,3.211,ground+rise*(i*4+1)+.977,z-(i*4+.5)*run,.132,.034,.041)
  // Mezzanine wraps the west wall and lands flush with the nineteenth riser.
  const rearDepth = end+4.851
  const rearZ = (end-4.851)/2
  box(g,walnut,0,loft-.137,rearZ,6.551,.21,rearDepth)
  box(g,timber,0,loft-.019,rearZ,6.554,.038,rearDepth)
  const depth = 1.64-end
  box(g,walnut,-2.213,loft-.137,end+depth/2,2.127,.21,depth)
  box(g,timber,-2.213,loft-.019,end+depth/2,2.127,.038,depth)
  box(g,bronze,-.626,loft-.253,end-.084,5.28,.203,.143)
  box(g,bronze,-1.235,loft-.253,(1.64+end)/2,.143,.203,depth)
  box(g,bronze,-1.235,(loft-.213+ground)/2,1.522,.136,loft-.213-ground,.136)
  guard(g,[-1.185,end-.04],[2.018,end-.04],24)
  guard(g,[-1.184,end-.024],[-1.184,1.601],26)
  guard(g,[-3.24,1.6],[-1.193,1.6],16)
}

// Thrown profiles include a return to the hollow interior at the lip.
function pot(g:T.Group,x:number,y:number,z:number,r:number,h:number,m:T.Material,shape = 0) {
  const contours = [
    [[0,0],[.51,0],[.56,.07],[.94,.27],[1,.48],[.93,.67],[.48,.81],[.36,.87],[.36,.96],[.396,.975],[.39,1],[.298,1],[.29,.961],[.29,.821],[0,.814]],
    [[0,0],[.71,0],[.741,.048],[.81,.606],[1,.855],[.995,.971],[.975,1],[.892,1],[.903,.892],[.694,.586],[.621,.08],[0,.08]],
    [[0,0],[.55,0],[.586,.1],[.91,.25],[1,.497],[.966,.801],[.852,.96],[.854,1],[.78,1],[.788,.952],[.871,.764],[.888,.491],[.721,.251],[0,.241]]
  ]
  const points = contours[shape].map(([u,v])=>new T.Vector2(r*u,h*v))
  // Three emits two triangles per profile segment even at the two poles.
  const vessel = new T.LatheGeometry(points,r>.18 ? 24 : 16)
  const stride = (points.length-1)*6
  if(!vessel.index)throw Error("Expected indexed pottery")
vessel.setIndex(Array.from(vessel.index.array).filter((_,i)=>i%stride>=3 && i%stride<stride-3))
  mesh(g,m,vessel,x,y,z)
  if (r>.18) {
    const idx = shape===1 ? 3 : 4
    const [u,v] = contours[shape][idx]
    mesh(g,brass,new T.CylinderGeometry((u+.008)*r,(u+.008)*r,.018*h,24,1,true),x,y+v*h,z)
  }
}

function shelves(g:T.Group,x:number,y:number,z:number,w:number,levels:number,angle:number) {
  const p = group(g,'Glaze studies',x,y,z,angle)
  for (const side of [-1,1]) {
    for (const v of [-1,1]) box(p,bronze,side*(w/2-.055),levels*.257,.136*v,.026,levels*.514,.026)
  }
  for (let i=0;i<levels;i++) {
    const h = .12+i*.504
    box(p,walnut,0,h,0,w,.045,.352)
    box(p,light,0,h-.025,.142,w-.056,.011,.017)
    if (i===0) {
      for (let j=0;j<4;j++) box(p,linen,-w*.351+j*w*.232,h+.162,0,.202*w,.288,.31)
    } else {
      const n = Math.floor(w/.506)
      for (let j=0;j<n;j++) {
        const m = [shell,cobalt,celadon,ochre,clay][(i+2*j)%5]
        const r = .12+.025*Math.sin(i*7+j*5)
        pot(p,w*((j+.5)/n-.5),h+.023,0,r,.261+.115*Math.cos(i*5+j),m,(i+j)%3)
      }
    }
  }
}

function relief(g:T.Group,x:number,y:number,z:number,w:number,h:number,angle:number,variant:number) {
  const p = group(g,'Wall relief',x,y,z,angle)
  box(p,walnut,0,0,0,w,h,.041)
  box(p,linen,0,0,.024,w-.072,h-.072,.023)
  if (variant%3===2) {
    for (let j=0;j<3;j++) post(p,[ochre,brick,teal][j],.074*w*(-1)**j,(1-j)*.246*h,.051,.179*w,.022,24).rotation.x = halfPi
    box(p,cobalt,.303*w,0,.062,.025*w,.796*h,.014)
    return
  }
  const alt = variant%2
  const ink = alt ? cobalt : clay
  post(p,alt ? brick : ochre,-.113*w,.126*h,.047,.299*w,.017,26).rotation.x = halfPi
  box(p,ink,.149*w,-.13*h,.062,.442*w,.42*h,.017)
  post(p,ink,.149*w,.076*h,.062,.221*w,.017,24).rotation.x = halfPi
  box(p,alt ? celadon : leaf,-.189*w,-.185*h,.083,.295*w,.31*h,.023)
  for (let i=0;i<4;i++) box(p,linen,(i*.058-.268)*w,-.195*h,.1,.013,.233*h,.014)
}

function gallery(g:T.Group) {
  const p = group(g,'Gallery',0,ground,0)
  const displays = [[-.386,1.376,.756,.215,.51,cobalt,1],[.385,1.726,.928,.224,.285,ochre,2],[.062,.818,.617,.194,.631,celadon,0]] as const
  for (const [x,z,h,r,v,m,shape] of displays) {
    box(p,shell,x,h/2,z,.568,h,.568,.018)
    box(p,brass,x,h*.691,z+.285,.217,.091,.011)
    pot(p,x,h,z,r,v,m,shape)
  }
  for (let i=0;i<3;i++) relief(p,-3.233,1.646,2.912-i*1.291,1.108,1.634,halfPi,i)
  for (let i=0;i<3;i++) relief(p,3.236,2.808+i*.972,2.365-i*1.435,1.12,1.504,-halfPi,3+i)
  verticalGarden(p,-2.64,0,-.869,2)
  shelves(p,-3.034,0,-3.053,2.289,4,halfPi)
  box(p,walnut,-.069,.553,-1.807,2.047,1.08,.632)
  box(p,paving,-.069,1.112,-1.807,2.218,.068,.77,.029)
  for (let i=0;i<25;i++) box(p,timber,-1.01+i*.0784,.545,-1.482,.052,1.054,.048)
  box(p,bronze,.52,1.199,-1.817,.078,.138,.094)
  box(p,dark,.52,1.311,-1.817,.321,.213,.034,.015).rotation.x = .32
  for (const x of [-.911,.853]) pendant(p,x,height-.249,-2.219,1.086)
  box(p,bronze,-2.215,height-.259,-.093,.064,.044,3.151)
  for (let i=0;i<3;i++) {
    post(p,bronze,-2.215,height-.379,1.092-i*1.128,.077,.206).rotation.z = -.513
    post(p,light,-2.266,height-.472,1.092-i*1.128,.064,.021).rotation.z = -.513
  }
  for (const [x,z,d] of [[-.684,2.412,2.546],[.766,1.607,2.177],[-.029,-.003,2.834]]) {
    pendant(p,x,6.875,z,d)
  }
}

function studio(g:T.Group) {
  const p = group(g,'Work loft',0,loft,0)
  // Model making bench with a timber stool, task light and clay blanks.
  const x = -.552, z = -3.047
  for (const s of [-1,1]) for (const t of [-1,1]) {
    box(p,bronze,x+s*1.068,.401,z+t*.351,.057,.802,.057)
  }
  box(p,timber,x,.833,z,2.424,.078,.896,.025)
  chair(p,x,z-.817,.172,clay)
  for (let j=0;j<3;j++) {
    box(p,j%2 ? linen : clay,x+.344,.883+j*.03,z-.121,.458,.031,.341).rotation.y = j*.151
  }
  post(p,brass,x-.906,.891,z+.146,.129,.038,16)
  bar(p,bronze,[x-.906,.899,z+.146],[x-.951,1.491,z+.146],.021,8)
  bar(p,bronze,[x-.951,1.491,z+.146],[x-.531,1.699,z+.146],.021,8)
  post(p,teal,x-.531,1.634,z+.146,.081,.146,14,.164).rotation.z = .418
  post(p,light,x-.499,1.562,z+.146,.139,.024,14).rotation.z = .418
  pot(p,x+.903,.873,z+.175,.124,.193,celadon,1)
  for (let i=0;i<6;i++) {
    const o = post(p,i%2 ? walnut : timber,x+.904+.039*Math.cos(i*2.4),1.079,z+.175+.054*Math.sin(i*2.4),.008,.294,6)
    o.rotation.x = Math.sin(i*2.4)*.22
  }
  // Wheel station in the projecting work bay.
  box(p,teal,-2.28,.334,.618,.536,.604,.691,.068)
  post(p,bronze,-2.28,.655,.618,.336,.057,24)
  post(p,shell,-2.28,.701,.618,.301,.052,24)
  pot(p,-2.28,.727,.618,.167,.358,clay,0)
  post(p,bronze,-2.28,.265,-.021,.041,.53)
  post(p,bronze,-2.28,.029,-.021,.196,.057)
  post(p,walnut,-2.28,.554,-.021,.194,.073,20)
  for (let i=0;i<3;i++) relief(p,-3.232,1.456,-.281-1.621*i,1.41,1.923,halfPi,5-i)
  shelves(p,3.021,0,-3.55,2.172,4,-halfPi)
  pendant(p,-2.285,3.42,.802,1.074)
  pendant(p,-.413,3.451,-3.024,1.098)
}

export function atelier(g:T.Group) {
  const building = group(g,'Brick arcade')
  envelope(building)
  facade(building)
  roof(group(g,'Monitor skylight'))
  stair(group(g,'Stair and mezzanine'))
  gallery(group(g,'Exhibition'))
  studio(group(g,'Ceramics studio'))
}
