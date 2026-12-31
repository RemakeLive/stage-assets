import * as T from 'three'
import {m,pi,group,mesh,box,cyl,lathe,beam,curve,soft,books,vase,globe,artwork} from './villa-kit.mjs'

// Quilted runner folds down both sides, outlined by a contrasting bound edge.
function throwBlanket(g) {
  const throwMat=m.moss.clone()
  throwMat.name='Olive wool'
  throwMat.side=T.DoubleSide
  const vi=32,vj=12, blanket=new T.PlaneGeometry(1,1,vi,vj)
  const p=blanket.attributes.position
  for(let i=0;i<=vi;i++)for(let j=0;j<=vj;j++){
    const t=(i-vi/2)/12, u=j/vj
    const off=Math.max(0,Math.abs(t)-1)
    const x=Math.sign(t)*(.987*Math.min(1,Math.abs(t))+.104*off)
    const y=.635-.014*t*t-.77*off+.008*Math.sin(34*u+1.6*t)
    p.setXYZ(i+j*(vi+1),x,y,1.718+.541*u+.044*t+.012*Math.sin(i*1.14))
  }
  blanket.computeVertexNormals()
  mesh(g,throwMat,blanket,0,0,0)
  for(const j of [0,vj]){
    const pts=Array.from({length:vi+1},(_,i)=>new T.Vector3().fromBufferAttribute(p,i+j*(vi+1)).toArray())
    curve(g,m.canvas,pts,.007,36)
  }
}

export function bedroom(g) {
  const bed=group(g,'Platform bed',4.09,0,.086)
  box(bed,m.canvas,.126,.009,1.976,2.97,.018,2.38,.009)
  for(const s of [-1,1]){
    box(bed,m.wool,.126+s*1.41,.02,1.976,.033,.004,2.38)
    box(bed,m.wool,.126,.02,1.976+s*1.118,2.83,.004,.034)
  }
  box(bed,m.walnut,0,.653,.038,3.38,1.306,.072,.013)
  for(let j=0;j<46;j++)
    box(bed,j%7?m.oak:m.timber,(j-22.5)*.073,.658,.084,.047,1.29,.03)
  box(bed,m.moss,0,.697,.14,1.908,.951,.142,.067)
  box(bed,m.walnut,0,.124,1.213,1.689,.247,1.927)
  box(bed,m.oak,0,.259,1.241,2.025,.131,2.194,.026)
  box(bed,m.linen,0,.417,1.238,1.849,.21,2.054,.054)
  box(bed,m.wool,0,.547,1.555,1.931,.117,1.495,.057)
  box(bed,m.linen,0,.601,.914,1.918,.102,.284,.051)
  throwBlanket(bed)
  for(const s of [-1,1]){
    soft(bed,m.linen,s*.477,.731,.43,.868,.56,.307).rotation.x=-.24
    soft(bed,s<0?m.rust:m.blue,s*.377,.71,.675,.627,.337,.248).rotation.set(-.19,.06*s,.08*s)
    const night=group(bed,'Nightstand',s*1.354,0,.339)
    box(night,m.dark,0,.285,0,.518,.46,.408)
    box(night,m.stone,0,.536,0,.585,.052,.481,.012)
    for(const y of [.172,.392]){
      box(night,m.oak,0,y,.214,.53,.21,.037,.008)
      box(night,m.brass,0,y+.056,.243,.13,.013,.034)
    }
    // Projected opal wall sconces on brass backplates.
    cyl(night,m.brass,0,1.095,-.223,.091,.045).rotation.x=pi/2
    beam(night,m.brass,[0,1.094,-.209],[0,1.094,-.038],.016)
    globe(night,0,1.094,.02,.115)
    if(s<0)books(night,0,.562,.016,2,.12)
    else vase(night,.065,.562,-.025,m.clay,.677,3)
  }
  artwork(bed,0,2.079,.021,1.257,1.217)
  const robes=group(g,'Wardrobe',1.789,0,2.876,pi/2)
  box(robes,m.walnut,0,1.349,.286,2.168,2.698,.572)
  for(const x of [-.81,-.27,.27,.81]){
    box(robes,m.timber,x,1.355,.58,.532,2.631,.031,.006)
    box(robes,m.brass,x-Math.sign(x)*.215,1.123,.615,.017,.537,.047)
  }
  const bureau=group(g,'Chest of drawers',7.074,0,1.228,-pi/2)
  box(bureau,m.walnut,0,.361,.235,1.53,.657,.469,.009)
  for(const x of [-.379,.379])for(const y of [.176,.37,.564]){
    box(bureau,m.oak,x,y,.481,.747,.187,.04,.006)
    box(bureau,m.brass,x,y,.513,.154,.012,.026)
  }
  box(bureau,m.stone,0,.702,.247,1.559,.047,.524,.011)
  books(bureau,-.5,.726,.222)
  vase(bureau,.439,.726,.245,m.art,1.234,5)
  for(const [mat,r,z] of [[m.brass,.486,.026],[m.mirror,.459,.049]])
    cyl(bureau,mat,0,1.613,z,r,.028,r,40).rotation.x=pi/2
}
function faucet(g,x,z) {
  curve(g,m.brass,[[x,.762,z],[x,1.03,z],[x,1.068,z+.035],[x,1.068,z+.16],[x,1.034,z+.182]],.014)
  cyl(g,m.brass,x+.083,.793,z,.018,.056)
  box(g,m.brass,x+.102,.823,z,.061,.009,.014)
}
export function bathroom(g) {
  const vanity=group(g,'Floating double vanity',4.593,0,-1.336,-pi/2)
  box(vanity,m.walnut,0,.499,.242,1.837,.422,.478,.013)
  box(vanity,m.stone,0,.735,.274,1.921,.074,.552,.011)
  for(const x of [-.459,.459]){
    for(const y of [.394,.601]){
      box(vanity,m.oak,x,y,.499,.907,.195,.044,.009)
      box(vanity,m.brass,x,y+.022,.529,.222,.012,.024)
    }
    const bowl=lathe(vanity,m.bone,x,.772,.319,[[0,0],[.115,0],[.176,.037],[.183,.118],
      [.17,.118],[.153,.046],[.106,.026],[0,.026]],24)
    bowl.scale.x=1.317
    cyl(vanity,m.frame,x,.8,.319,.023,.008)
    faucet(vanity,x,.092)
    for(const [mat,r,z] of [[m.brass,.391,.022],[m.mirror,.373,.039]])
      cyl(vanity,mat,x,1.562,z,r,.024,r,36).rotation.x=pi/2
    box(vanity,m.brass,x,2.098,.054,.554,.049,.087,.009)
    box(vanity,m.lamp,x,2.069,.069,.518,.014,.045)
    const pump=group(vanity,'Soap',x-.336,.772,.237)
    cyl(pump,m.art,0,.068,0,.037,.136)
    cyl(pump,m.brass,0,.149,0,.013,.026)
    box(pump,m.brass,.017,.166,0,.046,.008,.013)
  }
  const wet=group(g,'Walk-in shower',3.19,0,-4.767)
  box(wet,m.basalt,0,.018,.648,2.807,.036,1.286)
  for(let i=0;i<6;i++)
    for(let j=0;j<3;j++)
      box(wet,m.travertine,(i-2.5)*.467,.041,.204+j*.408,.463,.017,.403)
  box(wet,m.frame,0,.043,1.252,2.767,.014,.043)
  for(let i=0;i<14;i++)
    for(let j=0;j<4;j++)
      box(wet,(i+j)%5?m.stone:m.travertine,(i-6.5)*.2,.285+j*.569,.017,.196,.564,.026)
  box(wet,m.glass,-.495,1.124,1.29,1.81,2.19,.016)
  for(const x of [-1.388,.407])
    box(wet,m.frame,x,1.121,1.29,.021,2.223,.031)
  box(wet,m.frame,0,2.23,1.29,2.795,.028,.03)
  for(const y of [.919,1.888]){
    beam(wet,m.brass,[-.657,y,.023],[-.657,y,.083],.021)
    beam(wet,m.brass,[-.657,y,.022],[-.657,y,.037],.041)
  }
  beam(wet,m.brass,[-.657,.921,.083],[-.657,2.014,.083],.018)
  beam(wet,m.brass,[-.657,2.014,.083],[-.657,2.014,.578],.018)
  cyl(wet,m.brass,-.657,1.985,.578,.167,.045,.086,24)
  cyl(wet,m.basalt,-.657,1.962,.578,.151,.006,.151,24)
  for(const x of [-.763,-.568])
    cyl(wet,m.brass,x,.919,.063,.047,.092).rotation.x=pi/2
  box(wet,m.stone,.955,.287,.281,.881,.496,.501,.009)
  box(wet,m.basalt,.955,.536,.281,.904,.042,.536,.009)
  for(let i=0;i<3;i++){
    const h=.177-.03*i, x=.83+.135*i
    cyl(wet,[m.art,m.clay,m.bone][i],x,.557+h/2,.204,.048,h)
    cyl(wet,m.frame,x,.571+h,.204,.026,.028)
  }

  const wc=group(g,'Toilet',1.784,0,-2.729,pi/2)
  box(wc,m.bone,0,.462,.091,.413,.778,.18,.061)
  cyl(wc,m.brass,0,.854,.091,.034,.013)
  lathe(wc,m.bone,0,0,.369,[[0,0],[.136,0],[.117,.189],[.186,.316],
    [.192,.391],[0,.391]],24).scale.z=1.367
  box(wc,m.bone,0,.421,.413,.393,.055,.46,.027)
  const towels=group(g,'Towels',4.585,0,-2.884,-pi/2)
  for(const s of [-1,1])box(towels,m.brass,s*.356,1.284,.061,.019,.019,.12)
  beam(towels,m.brass,[-.37,1.284,.119],[.37,1.284,.119],.014)
  box(towels,m.wool,0,.992,.119,.585,.645,.076,.036)
  box(towels,m.moss,0,.938,.168,.417,.567,.042,.021)
  box(towels,m.wool,0,.71,.19,.404,.024,.009)
  box(g,m.canvas,3.56,.009,-1.335,.644,.018,1.653,.009)
}

export function study(g) {
  const desk=group(g,'Writing desk',5.932,0,-4.311)
  box(desk,m.oak,0,.725,0,1.862,.052,.767,.017)
  for(const s of [-1,1]){
    box(desk,m.walnut,s*.825,.357,0,.061,.714,.635,.009)
    box(desk,m.walnut,s*.431,.645,-.094,.735,.108,.474)
    box(desk,m.timber,s*.431,.637,.151,.722,.093,.028,.004)
    box(desk,m.brass,s*.431,.639,.175,.108,.017,.023)
  }
  const laptop=group(desk,'Notebook computer',-.094,.751,.074,-.102)
  box(laptop,m.mirror,0,.009,0,.381,.018,.264,.006)
  box(laptop,m.dark,0,.021,-.035,.342,.007,.134)
  box(laptop,m.basalt,0,.019,.079,.134,.004,.069)
  for(let j=0;j<5;j++)for(let i=0;i<13;i++){
    if(j===0&&i>3&&i<10)continue
    box(laptop,m.frame,(i-6)*.025,.025,.012-j*.024,.022,.004,.021)
  }
  box(laptop,m.frame,0,.024,.012,.146,.004,.021)
  const screen=group(laptop,'Screen',0,.017,-.128)
  screen.rotation.x=-.214
  box(screen,m.frame,0,.118,0,.383,.236,.013,.006)
  box(screen,m.art,0,.118,.008,.367,.211,.006)
  for(const s of [-1,1]){
    box(screen,m.mirror,.071*s,.123,.012,.124,.151,.002)
    for(let i=0;i<6;i++)
      box(screen,i%2?m.art:m.basalt,.071*s-.009,.163-i*.017,.014,.075+.02*Math.sin(i),.005,.003)
  }
  books(desk,.596,.751,.016,2,.14)
  // Jointed task light with brass hinge pins.
  const lamp=group(desk,'Desk lamp',-.65,.751,-.116,.31)
  cyl(lamp,m.frame,0,.016,0,.137,.032,.127)
  const joints=[[0,.03,0],[-.085,.354,0],[.209,.519,0]]
  for(let i=0;i<2;i++)beam(lamp,m.frame,joints[i],joints[i+1],.015)
  for(const point of joints)cyl(lamp,m.brass,...point,.025,.059).rotation.x=pi/2
  cyl(lamp,m.frame,.209,.467,0,.097,.111,.044)
  globe(lamp,.209,.409,0,.041)
  const chair=group(g,'Swivel chair',5.903,0,-3.364,pi+.175)
  for(let j=0;j<5;j++){
    const leg=group(chair,'Caster',0,0,0,2*pi*j/5)
    beam(leg,m.frame,[0,.133,0],[0,.068,.309],.026)
    cyl(leg,m.dark,0,.035,.309,.035,.046,.035,10).rotation.z=pi/2
  }
  cyl(chair,m.frame,0,.238,0,.044,.301)
  box(chair,m.blue,0,.419,0,.529,.111,.501,.051)
  box(chair,m.blue,0,.657,-.238,.526,.534,.128,.061).rotation.x=-.137
  for(const s of [-1,1]){
    box(chair,m.frame,.266*s,.497,-.046,.028,.267,.048)
    box(chair,m.oak,.266*s,.637,-.029,.065,.036,.341,.017)
  }
  const shelf=group(g,'Library',7.084,0,-1.568,-pi/2)
  box(shelf,m.walnut,0,1.241,.018,2.367,2.482,.036)
  for(const x of [-1.164,0,1.164])
    box(shelf,m.oak,x,1.241,.189,.036,2.482,.375)
  for(let i=0;i<5;i++)
    box(shelf,m.timber,0,.766+i*.425,.189,2.369,.036,.378)
  for(let j=0;j<4;j++) {
    const y=.784+j*.425
    for(let i=0;i<9;i++){
      const h=.197+.034*((i+3*j)%5), x=(.286+i*.078)*(j%2?1:-1)
      box(shelf,[m.clay,m.stone,m.walnut,m.moss,m.blue][(i+j)%5],x,y+h/2,.181,.071,h,.226)
      box(shelf,m.brass,x,y+.053,.296,.062,.017,.005)
    }
    if(j%2)vase(shelf,-.596,y,.194,j===3?m.clay:m.bone,.987)
    else books(shelf,.514,y,.194,j+3,.154)
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.581
    box(shelf,m.oak,x,.386,.372,.571,.722,.045,.008)
    box(shelf,m.brass,x,.576,.408,.164,.014,.031)
  }
}
