import * as T from 'three'
import {m,pi,group,mesh,box,cyl,lathe,beam,curve,soft,books,vase,globe} from './villa-kit.mjs'

function rug(g,x,z,w,d) {
  box(g,m.canvas,x,.009,z,w,.018,d,.009)
  box(g,m.wool,x,.019,z,w-.08,.005,d-.08)
  for(const s of [-1,1]){
    for(let j=0;j<3;j++) {
      box(g,j===1?m.clay:m.canvas,x+s*(w/2-.125-j*.054),.022,z,.028,.003,d-.12)
      box(g,m.canvas,x,.022,z+s*(d/2-.12-j*.043),w-.55,.003,.019)
    }
  }
}

function strelitzia(g,x,z) {
  const pot=group(g,'Bird of paradise',x,0,z)
  lathe(pot,m.stone,0,0,0,[[0,0],[.165,0],[.216,.046],[.253,.398],
    [.25,.432],[.219,.432],[.217,.389],[0,.389]],24)
  cyl(pot,m.walnut,0,.397,0,.215,.014)
  // Curved blades with a raised midrib, arching out from the rhizome.
  for(let i=0;i<13;i++){
    const leaf=group(pot,'Leaf',0,.399,0,i*2.4)
    const h=.32+.054*i, r=.23-.012*i
    beam(leaf,m.olive,[.067,0,0],[r,h,0],.01,.007,6)
    const geo=new T.PlaneGeometry(1,1,3,8)
    const p=geo.attributes.position
    for(let j=0;j<=8;j++)for(let k=0;k<4;k++) {
      const u=j/8, v=k-1.5
      const w=.006+.091*Math.sin(pi*u)**.67
      const x=r+(.289-.011*i)*u+.094*u*u
      const y=h+.489*u-(.526-.032*i)*u*u+.19*w*Math.abs(v)
      p.setXYZ(j*4+k,x,y,v*w+.028*Math.sin(7*u))
    }
    geo.computeVertexNormals()
    mesh(leaf,i%4?m.sage:m.olive,geo,0,0,0)
  }
}

export function lounge(g) {
  rug(g,0,.15,3.87,2.8)
  const sofa=group(g,'Deep sofa',0,0,-1.146)
  for(const x of [-1.35,0,1.35])
    for(const z of [-.32,.32])
      cyl(sofa,m.frame,x,.062,z,.032,.124,.044,8)
  box(sofa,m.walnut,0,.148,0,3.33,.09,.923,.032)
  box(sofa,m.wool,0,.224,0,3.37,.138,.948,.055)
  box(sofa,m.wool,0,.471,-.371,3.31,.55,.217,.104)
  for(const s of [-1,1])
    box(sofa,m.wool,s*1.571,.43,.028,.25,.453,.948,.102)
  for(const x of [-.952,0,.952]){
    box(sofa,m.linen,x,.365,.097,.943,.184,.803,.087)
    box(sofa,m.linen,x,.636,-.218,.952,.5,.2,.09).rotation.x=-.19
    curve(sofa,m.canvas,[[x-.46,.342,.44],[x-.42,.344,.495],[x,.344,.499],
      [x+.42,.344,.495],[x+.46,.342,.44]],.004,10)
  }
  for(const [x,mat,angle] of [[-1.163,m.rust,-.19],[-.773,m.moss,.17],[1.175,m.blue,.21]]) {
    const o=soft(sofa,mat,x,.67,.047,.496,.471,.237)
    o.rotation.set(-.23,angle,angle)
  }
  // Oval stone table, ribbed plinth and turned side stool.
  const table=group(g,'Limestone table',-.18,.021,.172,.048)
  for(const x of [-.41,.41]){
    cyl(table,m.walnut,x,.138,0,.172,.276,.172,24)
    for(let i=0;i<16;i++){
      const a=i*pi/8
      box(table,m.oak,x+.174*Math.sin(a),.138,.174*Math.cos(a),.039,.273,.013).rotation.y=a
    }
  }
  const top=lathe(table,m.stone,0,.273,0,[[0,0],[.43,0],[.454,.016],[.454,.065],[.443,.076],[0,.076]],36)
  top.scale.x=1.826
  vase(table,-.279,.349,-.056,m.clay,.79,3)
  books(table,.338,.349,.04,2,.21)
  lathe(g,m.moss,1.222,.022,.742,[[0,0],[.303,0],[.361,.051],[.369,.29],
    [.374,.341],[.343,.397],[.209,.414],[0,.415]],24)
  cyl(g,m.brass,1.222,.334,.742,.372,.012,.373,24)
  // Offset reading lamp on a weighted plinth.
  const lamp=group(g,'Reading light',-1.848,0,-.633)
  cyl(lamp,m.basalt,0,.037,0,.174,.074,.141,20)
  curve(lamp,m.brass,[[0,.066,0],[0,1.35,0],[0,1.52,.04],[0,1.541,.16],[0,1.493,.388]],.015)
  cyl(lamp,m.frame,0,1.479,.38,.069,.08,.032)
  cyl(lamp,m.rust,0,1.4,.38,.173,.128,.079)
  globe(lamp,0,1.336,.38,.073)
  strelitzia(g,1.989,1.729)
  const console=group(g,'Sofa console',0,0,-1.863)
  for(const x of [-1.176,1.176])for(const z of [-.123,.123])
    cyl(console,m.frame,x,.359,z,.019,.718,.019,8)
  box(console,m.walnut,0,.192,0,2.482,.045,.336,.01)
  box(console,m.oak,0,.628,0,2.495,.133,.339,.012)
  box(console,m.stone,0,.714,0,2.531,.042,.372,.009)
  for(const x of [-.818,0,.818]){
    box(console,m.walnut,x,.631,-.172,.804,.112,.017,.006)
    box(console,m.brass,x,.631,-.189,.161,.013,.021)
  }
  books(console,-.629,.215,.006,4,.12)
  books(console,-.242,.215,-.023,3,-.05)
  books(console,.517,.735,.007,2,.13)
  vase(console,-.834,.735,0,m.art,.921,4)
  vase(console,-.549,.735,.039,m.bone,.695)
}

// Bentwood armchair with four raked feet and a steam-bent back rail.
function chair(g,x,z,yaw=0) {
  const seat=group(g,'Bentwood chair',x,0,z,yaw)
  for(const s of [-1,1]){
    for(const p of [-1,1])
      beam(seat,m.walnut,[s*.197,.002676,p*.209],[s*.154,.411,p*.154],.016,.026)
    beam(seat,m.walnut,[s*.154,.38,-.172],[s*.19,.744,-.203],.023,.017)
    box(seat,m.oak,s*.166,.366,0,.034,.041,.36)
  }
  box(seat,m.oak,0,.393,0,.44,.046,.442,.022)
  box(seat,m.moss,0,.437,.004,.439,.057,.44,.026)
  const rail=[[-.244,.729,-.093],[-.193,.752,-.205],[0,.765,-.257],
    [.193,.752,-.205],[.244,.729,-.093]]
  for(const dy of [-.057,0,.057]){
    curve(seat,m.oak,rail.map(([x,y,z])=>[x,y+dy,z]),.029,14)
    for(const s of [-1,1])
      beam(seat,m.oak,[s*.244,.729+dy,-.093],[s*.245,.728+dy,-.091],.029,.028,6)
  }
}
export function dining(g) {
  lathe(g,m.walnut,0,0,0,[[0,0],[.309,0],[.309,.053],[.184,.231],
    [.135,.584],[.264,.693],[0,.693]],24)
  cyl(g,m.brass,0,.055,0,.308,.017,.299,24)
  lathe(g,m.timber,0,.686,0,[[0,0],[.649,0],[.707,.039],[.71,.061],[.699,.074],[0,.074]],40)
  for(let i=0;i<4;i++){
    const a=pi*(.25+.5*i)
    const person=group(g,'Place setting',0,0,0,a)
    chair(person,0,.849,pi)
    lathe(person,m.bone,0,.76,.49,[[0,0],[.083,0],[.137,.018],[.137,.025],[.073,.012],[0,.012]],16)
    box(person,m.blue,.007,.787,.491,.083,.015,.17,.006)
    for(const s of [-1,1]){
      box(person,m.brass,s*.165,.766,.535,.014,.01,.143)
      box(person,m.brass,s*.165,.766,.43,.023,.007,.078)
    }
    cyl(person,m.glass,.177,.821,.328,.037,.12,.042,12)
    cyl(person,m.mirror,.177,.819,.328,.04,.01,.04,12)
  }
  vase(g,0,.76,-.031,m.bone,.963,5)
}
function oven(g,x,y,z) {
  box(g,m.frame,x,y,z,.596,.595,.059,.009)
  box(g,m.dark,x,y-.024,z+.033,.522,.377,.018,.008)
  box(g,m.mirror,x,y-.032,z+.044,.439,.27,.006)
  box(g,m.frame,x,y+.087,z+.093,.505,.03,.036,.007)
  for(const s of [-1,1]) {
    box(g,m.frame,x+s*.22,y+.087,z+.067,.029,.029,.038)
    cyl(g,m.brass,x+s*.205,y+.224,z+.046,.036,.032).rotation.x=pi/2
  }
  box(g,m.lamp,x,y+.222,z+.031,.092,.028,.006)
}
export function kitchen(g) {
  // Built-in fridge, tower oven, pantry, and eight lower drawer units.
  const rear=group(g,'Kitchen run',-7.01,0,-4.753)
  box(rear,m.dark,2.997,.429,.279,5.994,.858,.558)
  box(rear,m.oak,.65,1.311,.291,1.3,2.59,.582)
  for(const [y,h] of [[.43,.798],[1.463,1.252],[2.356,.515]])
    box(rear,m.walnut,.348,y,.606,.682,h,.044,.007)
  for(const y of [.59,1.15])box(rear,m.brass,.633,y,.652,.026,.4,.055)
  for(const [y,h] of [[.395,.726],[1.733,.721],[2.356,.515]])
    box(rear,m.oak,.995,y,.606,.592,h,.044,.007)
  oven(rear,.995,1.065,.614)
  for(let i=0;i<8;i++){
    const x=1.595+i*.586
    for(const [y,h] of [[.258,.308],[.536,.208],[.756,.18]]){
      box(rear,m.oak,x,y,.579,.577,h,.042,.004)
      box(rear,m.brass,x,y+h/2-.033,.614,.204,.014,.038)
    }
    box(rear,m.timber,x,2.174,.182,.581,.847,.353,.007)
    box(rear,m.frame,x,1.758,.354,.283,.013,.031)
  }
  box(rear,m.lamp,3.648,1.744,.288,4.606,.013,.034)
  box(rear,m.stone,3.648,.879,.319,4.696,.052,.638,.006)
  for(const i of [0,1,2]){
    const x=1.587+i*.233
    cyl(rear,i===1?m.canvas:m.bone,x,1.009,.217,.084,.208)
    cyl(rear,m.timber,x,1.122,.217,.09,.023)
    cyl(rear,m.walnut,x,1.143,.217,.018,.023)
  }
  box(rear,m.frame,3.43,.913,.311,.819,.018,.501,.008)
  for(const x of [3.23,3.63])for(const z of [.188,.436]){
    cyl(rear,m.basalt,x,.925,z,.101,.007,.101,20)
    cyl(rear,m.dark,x,.93,z,.093,.005,.093,20)
  }
  lathe(rear,m.clay,3.23,.934,.187,[[0,0],[.083,0],[.11,.124],[.101,.124],[.09,.018],[0,.018]],16)
  cyl(rear,m.dark,3.23,1.062,.187,.112,.016,.076)
  cyl(rear,m.walnut,3.23,1.085,.187,.021,.034)
  vase(rear,5.574,.905,.202,m.blue,.821,4)

  // A real opening in the waterfall island top, with an inset sink and drain.
  const island=group(g,'Waterfall island',-4.745,0,-2.59)
  box(island,m.dark,0,.325,-.132,2.735,.65,.618)
  box(island,m.walnut,0,.377,-.132,2.809,.554,.699)
  box(island,m.walnut,0,.744,.169,.791,.23,.093)
  box(island,m.walnut,0,.744,-.401,.791,.23,.172)
  for(const s of [-1,1]){
    box(island,m.stone,s*1.436,.427,0,.064,.854,1.024,.007)
    box(island,m.stone,s*.924,.876,0,1.088,.056,1.024,.005)
    box(island,m.walnut,s*.899,.752,-.132,1.012,.207,.699)
    box(island,m.frame,s*.372,.789,-.095,.016,.23,.439)
    box(island,m.frame,0,.789,-.095+s*.211,.729,.23,.016)
  }
  box(island,m.stone,0,.876,-.413,.76,.056,.198)
  box(island,m.stone,0,.876,.318,.76,.056,.388)
  box(island,m.frame,0,.665,-.095,.782,.025,.455)
  cyl(island,m.mirror,0,.682,-.095,.046,.009)
  for(let i=0;i<6;i++)cyl(island,m.dark,.025*Math.cos(i*pi/3),.687,-.095+.025*Math.sin(i*pi/3),.006,.002,.006,6)
  cyl(island,m.frame,0,.936,-.403,.033,.064)
  curve(island,m.frame,[[0,.938,-.403],[0,1.198,-.403],[0,1.24,-.35],
    [0,1.24,-.226],[0,1.179,-.173]],.017)
  for(let i=0;i<39;i++)
    box(island,m.oak,-1.357+i*.0714,.479,.219,.041,.749,.034)
  for(let j=0;j<4;j++)
    box(island,m.timber,-1.049+j*.699,.468,-.498,.692,.752,.035,.005)
  lathe(island,m.bone,.978,.904,.048,[[0,0],[.095,0],[.204,.087],[.199,.096],[.091,.012],[0,.012]],20)
  for(let i=0;i<6;i++){
    const a=2*pi*i/6
    globe(island,.978+.095*Math.cos(a),.981,.048+.095*Math.sin(a),.048).material=i%2?m.umber:m.olive
  }
  for(const x of [-.92,0,.92]){
    const stool=group(island,'Counter stool',x,0,.735)
    for(const s of [-1,1])for(const p of [-1,1])
      beam(stool,m.walnut,[s*.15,.001628,p*.15],[s*.106,.61,p*.106],.016,.026)
    for(const s of [-1,1]) {
      beam(stool,m.brass,[-.137,.186,s*.137],[.137,.186,s*.137],.012)
      beam(stool,m.brass,[s*.137,.186,-.137],[s*.137,.186,.137],.012)
    }
    cyl(stool,m.walnut,0,.619,0,.196,.036,.209,20)
    cyl(stool,m.rust,0,.657,0,.208,.049,.196,20)
  }
}
