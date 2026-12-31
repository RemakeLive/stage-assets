// Grill station and recliners for Alto, in the villa coordinate system.
import * as T from 'three'
import {group,mesh,beam,curve,lathe,box,cyl,books,soft,m,pi} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'

const steel=finish('Brushed cooker steel',0xbbbbb3,.31,.61)
const graphite=finish('Vitreous graphite',0x263132,.28,.33)
const teak=finish('Thermally treated teak',0xb87945,.47,0,'oak')
const ash=finish('Pale ash',0xdeae75,.57,0,'oak')
const pearl=finish('Pearl quartzite',0xf3e5ca,.45,0,'onyx')
const dark=finish('Anthracite quartzite',0x444541,.57,0,'stone')
const enamel=finish('Reef blue',0x0e575e,.32,.16,'fired')
const grape=finish('Emerald glass',0x204941,.16,.07)
const stripe=finish('Gold ochre',0xf8b354,.69,0,'linen')
const glass=finish('Beverage cooler door',0x78bdcc,.12,.19,null,
  {transparent:true,opacity:.22,depthWrite:false})
const rum=finish('Clouded glass',0xdfdcc8,.15,.11,null,
  {transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide})
const charcoal=finish('Blackened iron',0x1e2424,.6,.26)

function burner(parent,lite) {
  const g=group(parent,'Searing grill',-.58,0,0)
  box(g,graphite,0,.881,0,1.15,.194,.72)
  box(g,steel,0,.908,.374,1.152,.151,.056,lite?0:.012)
  box(g,graphite,0,.926,.404,1.1,.084,.012)
  box(g,m.clay,0,.983,-.019,1.03,.023,.593)
  for(const s of [-1,1]){
    box(g,steel,s*.534,.99,0,.069,.044,.716)
    box(g,steel,0,.99,.323*s,1.025,.044,.066)
  }
  // Two removable grate panels and their separate lifting slots.
  const n=lite?9:20
  for(const sign of [-1,1])for(let j=0;j<n;j++) {
    const x=sign*(.015+j*(.47/(n-1)))
    box(g,charcoal,x,1.005,0,.012,.018,.58)
  }
  if(!lite)for(const z of [-.23,.23])box(g,graphite,0,.998,z,1,.023,.014)
  for(let j=0;j<5;j++){
    const x=(j-2)*.208
    cyl(g,steel,x,.924,.422,.045,.033,.045,lite?8:20).rotation.x=pi/2
    cyl(g,graphite,x,.924,.449,.034,.036,.032,lite?8:16).rotation.x=pi/2
    box(g,m.brass,x,.944,.468,.004,.016,.003)
    if(!lite)for(let i=0;i<7;i++){
      const a=(i-3)*.48
      box(g,m.bone,x+.056*Math.sin(a),.924+.056*Math.cos(a),.405,.003,.012,.004).rotation.z=-a
    }
  }
  // Hinged hood. Curved double wall closed by rolled seams and end cheeks.
  const h=group(parent,'Grill_lid',-.58,1.02,-.274)
  h.rotation.x=-1.22
  function profile(hollow) {
    const shape=new T.Shape()
    shape.moveTo(0,0)
    shape.lineTo(.112,0)
    shape.bezierCurveTo(.34,.046,.305,.429,.234,.529)
    shape.quadraticCurveTo(.198,.603,.069,.603)
    shape.lineTo(0,.603)
    if(hollow){
      shape.lineTo(0,.583)
      shape.lineTo(.066,.583)
      shape.quadraticCurveTo(.194,.583,.216,.514)
      shape.bezierCurveTo(.282,.429,.314,.066,.112,.021)
      shape.lineTo(0,.021)
    }
    shape.closePath()
    return shape
  }
  const section=(hollow,width,x,mat)=>{
    const geo=new T.ExtrudeGeometry(profile(hollow),{depth:width,bevelEnabled:false,curveSegments:lite?3:9})
    // Profile coordinates follow +Y, then +Z. Extrusion runs along +X.
    mesh(h,mat,geo,x,0,0).quaternion.set(.5,.5,.5,.5)
  }
  section(true,1.042,-.521,graphite)
  for(const s of [-1,1]){
    section(false,.033,s*.538-.0165,steel)
    box(h,steel,s*.536,.023,.285,.054,.046,.63)
    cyl(h,graphite,s*.531,0,0,.049,.108,.049,12).rotation.z=pi/2
    box(h,steel,s*.407,.091,.639,.042,.044,.104,lite?0:.01)
  }
  cyl(h,steel,0,.091,.697,.024,.941,.024,lite?8:20).rotation.z=pi/2
  cyl(h,graphite,0,.091,.697,.027,.738,.027,lite?8:18).rotation.z=pi/2
  if(!lite){
    for(let i=0;i<9;i++)box(h,steel,0,.01,.048+i*.019,.998,.01,.009)
    for(const x of [-.478,.478])box(h,steel,x,.01,.125,.009,.012,.184)
  }
}

function basin(g,lite){
  const sink=group(g,'Honed sink and swan neck mixer',.958,0,-.015)
  // The work surface wraps a real aperture with the basin recessed beneath.
  box(sink,steel,0,.768,0,.53,.023,.41)
  for(const s of [-1,1]){
    box(sink,steel,.267*s,.85,0,.012,.178,.43)
    box(sink,steel,0,.85,.208*s,.53,.178,.013)
    box(sink,steel,.269*s,.94,0,.026,.008,.45)
    box(sink,steel,0,.94,.212*s,.514,.008,.026)
  }
  cyl(sink,graphite,0,.785,0,.058,.012,.058,12)
  cyl(sink,steel,0,.792,0,.039,.006,.039,12)
  cyl(sink,m.brass,0,.965,-.307,.031,.055,.025,12)
  curve(sink,m.brass,[[0,.97,-.307],[0,1.217,-.307],[0,1.316,-.267],
    [0,1.341,-.171],[0,1.298,-.078],[0,1.204,-.064]],.014,lite?10:20)
  cyl(sink,graphite,0,1.203,-.064,.019,.042,.019,12)
  cyl(sink,m.brass,.092,.957,-.307,.019,.039,.017,10)
  beam(sink,m.brass,[.092,.97,-.307],[.176,.991,-.307],.009)
}

function coating(g,lite){
  box(g,dark,0,.04,0,3.082,.08,.613)
  box(g,graphite,0,.405,-.146,3.15,.65,.397)
  for(const s of [-1,1])box(g,dark,1.56*s,.484,0,.071,.808,.734)
  // Two drawers under the burners, a vented gas cabinet and wash cupboard.
  for(const [x,w,h,y] of [[-1.34,.348,.748,.465],[-.58,1.141,.311,.616],
    [-.58,1.141,.358,.27],[.25,.50,.748,.465],[.77,.511,.748,.465],[1.279,.49,.748,.465]]){
    const panel=x===-.58?steel:teak
    box(g,panel,x,y,.331,w,h,.044,lite?0:.007)
    const dy=y+h/2-.058
    box(g,graphite,x,dy,.36,w*.57,.023,.024)
    box(g,m.brass,x,dy,.378,w*.61,.029,.013)
    if(!lite&&x!==-.58)for(let j=-2;j<=2;j++)
      box(g,m.walnut,x+j*w/5,y-.043,.354,.004,h-.11,.004)
    if(!lite&&x===-1.34)for(let j=0;j<5;j++)
      box(g,graphite,x,y-.292+j*.031,.355,.277,.016,.006)
  }
  box(g,dark,0,.461,-.354,3.064,.766,.029)
  for(const [x,w,z,d] of [[-1.378,.446,0,.78],[.34,.686,0,.78],[1.417,.368,0,.78],
    [.958,.55,-.31,.16],[.958,.55,.295,.19]]){
    box(g,pearl,x,.889,z,w,.094,d,lite?0:.006)
  }
  box(g,teak,.3,.951,.057,.4,.03,.324,lite?0:.016)
  if(!lite) {
    const gourd=group(g,'Citrus',.266,.966,.069)
    for(const [x,z,r] of [[0,.04,.046],[.086,.002,.054],[-.066,-.047,.051]]){
      mesh(gourd,x>0?m.olive:m.umber,new T.SphereGeometry(r,12,8),x,r,z)
      beam(gourd,m.sage,[x,r*2,z],[x+.038,r*2+.01,z],.009,.002,5)
    }
  }
}

function bar(g,lite){
  const unit=group(g,'Bar and chilled drinks',0,0,2.12)
  serving(unit,lite)
  box(unit,dark,0,.049,-.087,2.11,.098,.503)
  box(unit,graphite,0,.51,.098,2.257,.84,.28)
  box(unit,m.walnut,0,.508,.247,2.26,.828,.036)
  const n=lite?15:39
  for(let i=0;i<n;i++)box(unit,teak,((i+.5)/n-.5)*2.246,.502,.274,2.246/n-.01,.811,.022)
  box(unit,pearl,0,.958,0,2.396,.081,.922,lite?0:.014)
  for(const s of [-1,1]){
    box(unit,pearl,s*1.153,.459,0,.082,.918,.922,lite?0:.008)
    box(unit,teak,s*.739,.505,-.242,.725,.808,.366)
    box(unit,m.brass,s*.739,.814,-.442,.377,.028,.052)
  }
  box(unit,graphite,0,.121,-.239,.74,.058,.381)
  box(unit,graphite,0,.874,-.239,.74,.073,.381)
  for(const y of [.181,.484]){
    box(unit,steel,0,y,-.239,.737,.022,.381)
    if(!lite)for(let j=-2;j<=2;j++){
      const keg=group(unit,'Sparkling water',j*.122,y+.011,-.32)
      lathe(keg,j%2===0?grape:m.clay,0,0,0,[[0,0],[.044,0],[.044,.137],
        [.019,.174],[.017,.228],[0,.228]],10)
      cyl(keg,m.linen,0,.08,0,.045,.078,.045,10)
      cyl(keg,m.brass,0,.227,0,.021,.017,.021,10)
    }
  }
  box(unit,glass,0,.501,-.436,.732,.668,.013)
  box(unit,steel,-.306,.562,-.458,.016,.355,.037)
  for(const side of [-1,1]){
    const seat=group(g,'Rattan stool',side*.54,0,2.874)
    const n=lite?10:24
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const leg=[sx*.201,.014,sz*.201]
      beam(seat,teak,leg,[sx*.128,.637,sz*.128],.017,.026,lite?6:10)
      cyl(seat,graphite,leg[0],.011,leg[2],.022,.022,.023,8)
    }
    mesh(seat,m.brass,new T.TorusGeometry(.254,.013,6,n),0,.224,0).rotation.x=pi/2
    cyl(seat,graphite,0,.633,0,.204,.064,.241,n)
    cyl(seat,ash,0,.665,0,.249,.019,.249,n)
    if(lite)cyl(seat,m.moss,0,.706,0,.224,.064,.224,n)
    else {
      lathe(seat,m.moss,0,.675,0,[[0,0],[.208,0],[.234,.016],[.236,.054],
        [.216,.073],[.159,.077],[0,.075]],24)
      mesh(seat,m.linen,new T.TorusGeometry(.235,.004,5,24),0,.701,0).rotation.x=pi/2
    }
  }
}

export function grill(root,lite=false){
  const g=group(root,'Island and preparation counter',-8.224,0,7,pi/2)
  coating(g,lite)
  basin(g,lite)
  bar(g,lite)
  const stove=group(root,'Grill',-8.224,0,7,pi/2)
  burner(stove,lite)
}

const cotton=finish('Cream towelling',0xf2ebe0,.86,0,'linen',{side:T.DoubleSide})
const hem=finish('Tangerine ticking',0xba4f33,.88,0,'linen',{side:T.DoubleSide})

function towel(g) {
  // Roll over the cushion on one side, with the lower hem blowing outward.
  const cross=[[-.27,.406],[.1,.406],[.32,.405],[.36,.399],[.39,.383],
    [.417,.33],[.443,.287],[.47,.19],[.48,.13],[.509,.078]]
  const widths=[0,.018,.028,.052,.069,.085,.134,.202,.277,.321,.338,.355,.379,.389,.407]
  const warp=(i,j)=>{
    const [u,v]=cross[i],s=i/9
    const w=widths[j],r=.007*Math.sin(w*52+3*s)+.012*Math.sin(w*30-4*s)
    return [u+s*s*r,v+.012+Math.abs(r)-.006*s,.47+w+.03*s]
  }
  for(let j=0;j<widths.length-1;j++){
    const vertices=[]
    for(let i=0;i<cross.length-1;i++){
      vertices.push(...warp(i,j),...warp(i,j+1),...warp(i+1,j+1),
        ...warp(i,j),...warp(i+1,j+1),...warp(i+1,j))
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.computeVertexNormals()
    mesh(g,[1,3,10,12].includes(j)?hem:cotton,geo,0,0,0)
  }
  for(let j=0;j<widths.length;j++) {
    const [x,y,z]=warp(cross.length-1,j)
    beam(g,cotton,[x,y,z],[x+.013,y-.045+.01*Math.sin(j),z],.004,.001,5)
  }
}

function chaise(g,angle,lite){
  const k=lite?8:18
  for(const s of [-1,1]){
    box(g,teak,s*.38,.231,0,.077,.094,2,lite?0:.013)
    box(g,teak,s*.382,.107,.83,.069,.205,.093,lite?0:.011)
    box(g,graphite,s*.382,.009,.83,.076,.018,.095)
    box(g,graphite,s*.38,.146,-.792,.036,.139,.064)
    cyl(g,graphite,s*.402,.112,-.792,.112,.05,.112,k).rotation.z=pi/2
    cyl(g,teak,s*.402,.112,-.792,.082,.06,.082,k).rotation.z=pi/2
    cyl(g,m.brass,s*.402,.112,-.792,.025,.071,.025,k).rotation.z=pi/2
    if(!lite) {
      for(let j=0;j<5;j++)box(g,graphite,s*.329,.264,-.94+.066*j,.023,.032,.038)
      cyl(g,m.brass,s*.407,.239,-.22,.031,.042,.031,16).rotation.z=pi/2
      box(g,m.brass,s*.38,.231,1.001,.054,.011,.009)
      box(g,ash,s*.382,.439,.119,.088,.038,.692,.013)
      for(const z of [-.17,.41])box(g,graphite,s*.382,.349,z,.04,.152,.042)
    }
  }
  box(g,teak,0,.232,-.946,.694,.079,.087)
  box(g,teak,0,.232,.953,.694,.079,.087)
  const n=lite?1:12
  for(let j=0;j<n;j++)
    box(g,ash,0,.253,-.202+(j+.5)*1.128/n,.701,.031,1.128/n-.022)
  const back=group(g,'Inclined back',0,.247,-.202)
  back.rotation.x=angle
  for(const s of [-1,1]) {
    box(back,teak,s*.318,0,-.37,.041,.058,.74)
    beam(g,graphite,[s*.314,.27,-.841],
      [s*.314,.247+.589*Math.sin(angle),-.202-.589*Math.cos(angle)],.017,.017,lite?6:10)
  }
  for(let j=0;j<(lite?1:7);j++)
    box(back,ash,0,.006,-(j+.5)*.74/(lite?1:7),.619,.031,.74/(lite?1:7)-.012)
  box(back,m.linen,0,.102,-.386,.721,.139,.691,lite?0:.048)
  box(g,m.linen,0,.34,.411,.724,.128,1.114,lite?0:.047)
  if(lite)box(back,stripe,0,.209,-.598,.52,.093,.202)
  else {
    soft(back,stripe,0,.21,-.589,.54,.125,.193,.47)
    for(const s of [-1,1]){
      box(back,m.rust,s*.189,.165,-.589,.041,.026,.204)
      box(back,m.blue,s*.189,.078,-.733,.041,.176,.014)
      box(g,m.canvas,s*.364,.34,.41,.005,.008,1.045)
      box(back,m.canvas,s*.362,.094,-.387,.005,.008,.624)
    }
  }
}

function sideTable(g,lite){
  const n=lite?10:28
  // Paired enamelled cones taper to a bronze collar.
  cyl(g,enamel,0,.122,0,.246,.244,.089,n)
  cyl(g,m.brass,0,.246,0,.095,.044,.095,n)
  cyl(g,enamel,0,.336,0,.086,.144,.23,n)
  cyl(g,m.walnut,0,.409,0,.234,.022,.248,n)
  cyl(g,pearl,0,.429,0,.309,.032,.309,n)
  if(lite)return
  books(g,-.094,.445,-.013,2,-.28)
  for(const k of [-1,1]){
    const cup=group(g,'Lime cordial',.148,.445,k*.102)
    cyl(cup,teak,0,.006,0,.075,.012,.075,20)
    lathe(cup,rum,0,.012,0,[[0,0],[.035,0],[.048,.161],[.045,.161],[.032,.016],[0,.016]],16)
    cyl(cup,m.umber,0,.084,0,.032,.113,.041,16)
    cyl(cup,m.olive,-.029,.17,0,.028,.009,.028,16).rotation.x=pi/2
    beam(cup,graphite,[0,.115,0],[.039,.233,.022],.003)
  }
}

export function chaises(root,lite=false){
  const left=group(root,'Reading lounger',-3.178,0,7.384)
  const right=group(root,'Sun lounger',-1.404,0,7.421,-.084)
  chaise(left,.827,lite)
  chaise(right,.438,lite)
  if(!lite)towel(right)
  sideTable(group(root,'Lacquered side table',-2.296,0,7.426),lite)
}

// The brass inset is part of the bowl. Each lime rests on the dish rather
// than intersecting a hemispherical solid.
function serving(unit,lite) {
  const top=.9985
  const bowl=group(unit,'Stoneware fruit bowl',-.673,top,.047)
  const count=lite?12:28
  lathe(bowl,enamel,0,0,0,[[0,0],[.106,0],[.109,.022],[.191,.049],[.23,.107],
    [.219,.116],[.183,.067],[.105,.047],[0,.045]],count)
  mesh(bowl,m.brass,new T.TorusGeometry(.224,.005,5,count),0,.111,0).rotation.x=pi/2
  for(let i=0;i<8;i++){
    const a=i*pi/3,r=i<6?.116:0
    const x=r*Math.sin(a),z=r*Math.cos(a),y=i<7?.104:.189
    const fruit=mesh(bowl,[m.clay,m.olive,m.umber,m.umber,m.olive,m.olive,m.umber,m.umber][i],
      new T.SphereGeometry(.052,lite?6:12,lite?4:8),x,y,z)
    fruit.scale.y=i===7?.772:.913
    if(!lite) {
      beam(bowl,m.walnut,[x,y+.043,z],[x+.007,y+.06,z],.003,.003,5)
      const leaf=mesh(bowl,m.sage,new T.SphereGeometry(1,8,4),x+.021,y+.055,z)
      leaf.scale.set(.029,.003,.013)
      leaf.rotation.set(.26,.78*i,.43)
    }
  }
  const tray=group(unit,'Refreshments',.687,top,-.057,.081)
  box(tray,teak,0,.011,0,.572,.022,.353,lite?0:.008)
  for(const s of [-1,1]) {
    box(tray,ash,s*.28,.031,0,.016,.032,.354)
    box(tray,ash,0,.031,s*.17,.542,.032,.015)
  }
  lathe(tray,grape,.149,.023,.007,[[0,0],[.053,0],[.064,.01],[.064,.168],
    [.056,.193],[.027,.223],[.027,.306],[.033,.309],[.033,.321],[0,.321]],count)
  cyl(tray,ash,.149,.359,.007,.023,.029,.026,count)
  cyl(tray,m.linen,.149,.112,.007,.065,.077,.065,count)
  if(lite)return
  for(const s of [-1,1]) {
    const glass=group(tray,'Tumbler',-.094,.022,.081*s)
    lathe(glass,rum,0,0,0,[[0,0],[.046,0],[.05,.121],[.046,.121],[.042,.018],[0,.018]],20)
    mesh(glass,m.brass,new T.TorusGeometry(.049,.002,5,20),0,.117,0).rotation.x=pi/2
    cyl(glass,enamel,0,.012,0,.047,.008,.047,16)
  }
}
