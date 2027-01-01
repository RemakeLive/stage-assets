import type {Object3D as CostaObject3D} from 'three'
import {T,m,sides,PI,sin,cos,group,mesh,box,cyl,lathe,beam,curve,soft,books,vase,globe,torus,disc,arc} from './lumbre-day-kit.mjs'

function stereo(g:CostaObject3D) {
  const hifi=group(g,'Phono deck',-.643,.601,.026,-.048)
  box(hifi,m.frame,0,.019,0,.42,.038,.314,.012)
  box(hifi,m.oak,0,.059,0,.498,.059,.376,.013)
  cyl(hifi,m.stain,-.053,.098,.001,.158,.024,.158,40)
  cyl(hifi,m.lacquer,-.053,.112,.001,.151,.005,.151,40)
  for(const r of [.072,.099,.133])
    torus(hifi,m.grille,-.053,.1146,.001,r,.00065,36).rotation.x=PI/2
  cyl(hifi,m.clay,-.053,.115,.001,.045,.002,.045,24)
  cyl(hifi,m.stain,-.053,.12,.001,.004,.012,.004,8)
  cyl(hifi,m.frame,.168,.114,-.117,.029,.054,.029,12)
  beam(hifi,m.stain,[.18,.143,-.141],[.049,.142,.072],.004)
  box(hifi,m.lacquer,.043,.13,.077,.021,.026,.04,.003).rotation.y=-.48
  for(const z of [.128,.084]) cyl(hifi,m.brass,.194,.095,z,.014,.018,.014,10)
  const amp=group(g,'Amplifier',.239,.601,.016)
  box(amp,m.frame,0,.063,0,.509,.116,.341,.012)
  box(amp,m.stain,0,.067,.171,.513,.121,.014)
  box(amp,m.lacquer,-.048,.077,.18,.218,.063,.005)
  for(const x of [-.095,0]){
    box(amp,m.dial,x,.077,.184,.081,.042,.003)
    box(amp,m.dark,x,.075,.187,.002,.035,.002).rotation.z=.32+x*6
  }
  for(const x of [-.205,.114,.196]) disc(amp,m.frame,x,.067,.197,x===.196?.038:.026,.033,16)
  for(let i=-6;i<=6;i++) box(amp,m.dark,.024*i,.122,-.01,.011,.003,.203)
}

function vinyl(g:CostaObject3D,x:number,z:number,n:number) {
  const covers=[m.clay,m.art,m.walnut,m.canvas,m.umber,m.trim]
  for(let i=0;i<n;i++){
    const a=x+.018*i
    box(g,covers[(i*7+Math.floor(i/7))%covers.length],a,.35,z,.016,.311,.31)
    if(i%4!==2)box(g,m.bone,a,.44,z+.156,.009,.049,.003)
  }
}

function media(parent:CostaObject3D){
  const g=group(parent,'Walnut sound cabinet',-5.564,0,0,PI/2)
  for(const x of [-1.42,-.519,.519,1.42])for(const z of [-.163,.163]){
    cyl(g,m.frame,x,.08,z,.021,.16,.027,8)
  }
  box(g,m.trim,0,.358,-.207,3.437,.439,.035)
  for(const x of [-1.699,-.913,-.302,.302,.913,1.699])box(g,m.walnut,x,.366,0,.038,.428,.458)
  box(g,m.walnut,0,.166,0,3.437,.052,.464,.009)
  box(g,m.walnut,0,.574,0,3.491,.054,.493,.013)
  for(const s of sides) {
    box(g,m.trim,1.302*s,.369,.218,.738,.349,.021)
    for(let i=-9;i<=9;i++)
      box(g,m.oak,1.302*s+i*.038,.369,.236,.026,.344,.026)
    box(g,m.brass,1.037*s,.38,.256,.016,.131,.019)
  }
  vinyl(g,-.873,.055,21)
  vinyl(g,.338,.047,27)
  books(g,.016,.192,.03,5)
  stereo(g)
  for(const s of sides){
    const tower=group(g,'Two-way speaker',1.331*s,.601,0,-s*.108)
    box(tower,m.trim,0,.382,0,.385,.764,.392,.028)
    box(tower,m.grille,0,.393,.194,.356,.704,.014,.006)
    for(const [y,r] of [[.28,.138],[.582,.07]] as const) {
      disc(tower,m.lacquer,0,y,.206,r,.018,24)
      torus(tower,m.frame,0,y,.217,r*.88,.009)
      const cone=lathe(tower,m.grille,0,y,.198,[[0,0],[r*.419,.003],[r*.76,.024],[r*.802,.021]],18)
      cone.rotation.x=PI/2
      disc(tower,m.brass,0,y,.224,r*.28,.018,14)
    }
    for(const x of [-.144,.144]) for(const y of [.087,.691])disc(tower,m.stain,x,y,.204,.006,.004,6)
  }
  vase(g,.814,.601,-.028,m.clay,.853,3)
}

// A pair of geometric reliefs with mirrored, stepped half-circle motifs.
function prints(parent:CostaObject3D) {
  const g=group(parent,'Relief diptych',-5.875,1.799,0,PI/2)
  for(const s of sides){
    const panel=group(g,'Print',s*.481,0,0)
    box(panel,m.trim,0,0,0,.886,1.213,.049,.006)
    box(panel,m.linen,0,0,.027,.848,1.171,.012)
    disc(panel,s===1?m.clay:m.umber,.152*s,.256,.038,.146,.007,32)
    for(let i=0;i<4;i++){
      const r=.297-i*.061
      const shape=new T.Shape()
      shape.moveTo(-r,-.461)
      for(let j=0;j<=24;j++)shape.lineTo(-r*cos(j*PI/24),r*sin(j*PI/24))
      shape.lineTo(r,-.461)
      shape.lineTo(r-.033,-.461)
      for(let j=0;j<=24;j++)shape.lineTo((r-.033)*cos(j*PI/24),(r-.033)*sin(j*PI/24))
      shape.lineTo(-r+.033,-.461)
      shape.closePath()
      const o=mesh(panel,[m.art,m.clay,m.canvas,m.trim][(i+(s+1))%4],new T.ShapeGeometry(shape,12),0,.04,.048)
      if(s===1)o.rotation.z=PI
    }
    box(panel,m.frame,0,.713,.076,.024,.029,.201)
    box(panel,m.brass,0,.697,.185,.553,.048,.059,.012)
    box(panel,m.lamp,0,.671,.185,.512,.009,.029)
  }
}

// Swept walnut plinth and continuous bouclé back, turning down at the arms.
function sofa(parent:CostaObject3D){
  const g=group(parent,'Crescent sofa',-2.538,0,.236,-PI/2)
  for(const x of [-1.073,0,1.073])for(const z of [-.213,.303])
    cyl(g,m.trim,x,.077,z,.047,.144,.053,10)
  soft(g,m.walnut,0,.151,.061,2.523,.103,.827,.33)
  soft(g,m.wool,0,.239,.053,2.67,.14,.957,.43)
  const at=(t:number,r:number,h:number):T.Vector3Tuple=>{
    const x=1.249*sin(PI*t/2),z=-.331+.724*t**4+.083*t*t
    const dx=1.249*PI/2*cos(PI*t/2),dz=2.896*t**3+.166*t,d=Math.hypot(dx,dz)
    return [x-r*dz/d,.214+h*(.703-.311*t**4),z+r*dx/d]
  }
  arc(g,m.wool,-1,1,40,[[-.116,.04],[.094,.04],[.139,.121],[.137,.826],[.111,.948],[.047,1],[-.051,1],
    [-.113,.935],[-.147,.817],[-.148,.141]],at)
  for(const s of sides){
    soft(g,m.linen,s*.556,.362,.138,1.119,.206,.772,.435)
    soft(g,m.linen,s*.532,.624,-.101,1.059,.527,.242,.472).rotation.set(-.214,-.088*s,0)
    const pad=soft(g,s===1?m.rust:m.moss,s*.91,.634,.165,.432,.438,.197,.625)
    pad.rotation.set(-.259,-.311*s,-.218*s)
    curve(g,m.canvas,[[s*.037,.365,.478],[s*.119,.37,.518],[s*.56,.37,.526],
      [s*1.009,.37,.51],[s*1.095,.37,.461]],.005,12)
  }
  throwBlanket(g,at)
  const pillow=soft(g,m.canvas,.571,.526,.177,.511,.259,.193,.67)
  pillow.rotation.set(-.286,.141,-.089)
}

// A knitted throw folded across the high arm of the sofa. Coordinates follow
// the back sweep above, then fall vertically beyond the outer upholstery.
function throwBlanket(g:CostaObject3D,at:(t:number,r:number,h:number)=>T.Vector3Tuple){
  const mat=m.moss.clone()
  mat.name='Juniper knit'
  mat.side=T.DoubleSide
  const path=[[.156,.488],[.157,.76],[.156,.884],[.123,.97],[.051,1.033],
    [-.058,1.034],[-.131,.96],[-.171,.818],[-.173,.583],[-.181,.405],[-.189,.189],[-.193,.006]]
  const point=(i:number,j:number)=>{
    const p=j/20,t=.769+.159*p
    const fold=.009*sin(p*PI*7)+.006*cos(p*PI*11)
    const [r,h]=path[i]
    return at(t,r+(i<6?fold:-fold),h+(i<7?fold:0))
  }
  const geo=new T.PlaneGeometry(1,1,20,path.length-1)
  for(let i=0;i<path.length;i++)for(let j=0;j<=20;j++)
    geo.attributes.position.setXYZ(i*21+j,...point(i,j))
  geo.computeVertexNormals()
  mesh(g,mat,geo,0,0,0)
  for(let j=0;j<=20;j++){
    const [x,y,z]=point(path.length-1,j)
    beam(g,m.moss,[x,y,z],[x+.004,y-.046-.011*sin(j),z],.003,.002,4)
  }
  for(const i of [9,10]){
    curve(g,m.canvas,Array.from({length:21},(_,j)=>{
      const [x,y,z]=point(i,j)
      return [x+.002,y,z-.001]
    }),.005,22)
  }
}

function lowTables(parent:CostaObject3D){
  const g=group(parent,'Nesting tables and rug',-3.762,0,.137)
  const carpet=lathe(g,m.rug,0,0,0,[[0,0],[1.438,0],[1.451,.013],[1.442,.02],[0,.02]],48)
  carpet.scale.z=1.307
  for(const [i,mat] of [m.linen,m.rust,m.linen].entries()){
    const r=1.277+i*.043
    const border=lathe(g,mat,0,.019,0,[[r,0],[r,.003],[r-.022,.003],[r-.022,0]],44)
    border.scale.z=1.307
  }
  const t=group(g,'Tapered stone table',-.08,.021,-.232,.174)
  lathe(t,m.walnut,0,0,0,[[0,0],[.252,0],[.246,.046],[.163,.279],[.24,.31],[0,.31]],24).scale.z=1.373
  lathe(t,m.stone,0,.309,0,[[0,0],[.341,0],[.428,.027],[.433,.063],[.416,.079],[0,.079]],36).scale.z=1.44
  vase(t,.064,.388,-.216,m.art,.736,4)
  books(t,-.03,.388,.183,2,.186)
  const b=group(g,'Walnut drum',.077,.02,.529)
  lathe(b,m.oak,0,0,0,[[0,0],[.249,0],[.281,.046],[.29,.238],[.277,.289],[.234,.298],[0,.298]],24)
  cyl(b,m.brass,0,.256,0,.288,.011,.288,24)
  lathe(b,m.bone,0,.299,0,[[0,0],[.064,0],[.121,.069],[.111,.074],[.053,.012],[0,.012]],16)
}

function reading(parent:CostaObject3D){
  const g=group(parent,'Fireside chair and lamp',-4.43,0,2.689,2.734)
  for(const s of sides){
    for(const k of sides) beam(g,m.walnut,[s*.347,.009,k*.324],[s*.292,.301,k*.238],.025,.035)
    beam(g,m.walnut,[s*.32,.174,-.287],[s*.32,.169,.289],.017)
    beam(g,m.walnut,[s*.31,.278,.261],[s*.345,.574,.214],.023)
    beam(g,m.walnut,[s*.314,.236,-.281],[s*.343,.61,-.301],.022)
    box(g,m.oak,s*.346,.598,-.057,.077,.051,.617,.024).rotation.x=.063
  }
  box(g,m.trim,0,.294,-.013,.671,.073,.662,.032)
  soft(g,m.leather,0,.385,.045,.669,.169,.659,.519)
  soft(g,m.leather,0,.581,-.28,.663,.611,.189,.523).rotation.x=-.239
  soft(g,m.moss,0,.549,-.084,.473,.272,.166,.643).rotation.x=-.143
  const lamp=group(g,'Brass standard',.924,0,.028)
  lathe(lamp,m.basalt,0,0,0,[[0,0],[.178,0],[.169,.037],[.154,.052],[0,.052]],18)
  curve(lamp,m.brass,[[0,.045,0],[0,1.481,0],[-.039,1.688,0],[-.283,1.761,0],[-.487,1.732,.047],[-.49,1.642,.064]],.013,24)
  lathe(lamp,m.clay,-.49,1.471,.064,[[.189,0],[.214,0],[.138,.142],[.048,.184],[0,.184]],24)
  globe(lamp,-.49,1.478,.064,.069)
  const side=group(g,'Hourglass stool',-.697,0,.123)
  lathe(side,m.stone,0,0,0,[[0,0],[.16,0],[.187,.019],[.082,.277],[.21,.491],[.205,.521],[0,.521]],26)
  books(side,0,.521,0,2,.12)
}

function keys(parent:CostaObject3D){
  const g=group(parent,'Studio piano',-3.57,0,-3.916)
  for(const s of sides){
    box(g,m.trim,s*.699,.429,-.021,.062,.858,.489,.021)
    box(g,m.frame,s*.699,.055,.131,.074,.092,.101,.014)
    box(g,m.walnut,s*.699,.457,.172,.063,.715,.119,.02)
  }
  box(g,m.walnut,0,.542,-.151,1.39,.913,.188,.031)
  box(g,m.trim,0,.927,-.052,1.461,.183,.381,.018)
  box(g,m.walnut,0,1.036,-.031,1.478,.051,.433,.013)
  box(g,m.grille,0,.935,.139,1.346,.128,.022)
  for(let i=-26;i<=26;i++) box(g,m.oak,i*.025,.936,.151,.009,.124,.018)
  box(g,m.lacquer,0,.717,.091,1.355,.061,.368,.009)
  box(g,m.frame,0,.749,.099,1.331,.016,.333)
  const pitch=.0226
  for(let i=0;i<57;i++){
    const x=(i-28)*pitch
    box(g,m.bone,x,.764,.158,pitch-.001,.022,.192)
    if(i<56 && ![2,6].includes(i%7))box(g,m.lacquer,x+pitch/2,.786,.122,.012,.023,.121)
  }
  box(g,m.trim,0,.148,-.034,.417,.122,.065,.009)
  for(const x of [-.081,0,.081])box(g,m.brass,x,.105,.051,.039,.032,.178,.012).rotation.x=.128
  box(g,m.brass,0,.831,.159,.516,.017,.041,.006)
  // Goose-neck piano lamp and a small stack of blank music folios.
  cyl(g,m.frame,0,1.073,-.066,.097,.024,.091,16)
  curve(g,m.brass,[[0,1.082,-.073],[0,1.257,-.077],[0,1.328,-.032],
    [0,1.333,.142],[0,1.311,.207]],.012,13)
  box(g,m.frame,0,1.305,.218,.495,.054,.073,.017)
  box(g,m.lamp,0,1.279,.216,.449,.011,.047,.003)
  books(g,-.438,1.062,-.017,2,-.148)
  for (const s of sides) {
    const binding=group(g,'Folio',s*.118,.952,.167,-s*.049)
    binding.rotation.x=-.163
    box(binding,m.trim,0,0,0,.232,.23,.011)
    box(binding,m.linen,0,.003,.009,.223,.214,.012)
  }
  const bench=group(g,'Duet bench',0,0,.785,-.042)
  for(const x of [-.322,.322])for(const z of [-.119,.119])
    box(bench,m.trim,x,.209,z,.039,.418,.039)
  box(bench,m.walnut,0,.415,0,.796,.061,.342,.019)
  soft(bench,m.leather,0,.477,0,.797,.092,.359)
}

export function buildLeft(g:CostaObject3D){
  const sound=group(g,'Stereo and prints')
  media(sound)
  prints(sound)
  const lounge=group(g,'Crescent sofa and tables')
  sofa(lounge)
  lowTables(lounge)
  reading(g)
  const music=group(g,'Piano and window garden')
  keys(music)
  const foliage=group(music,'Glazed floor urn',-5.206,0,-3.262)
  vase(foliage,0,0,0,m.jade,2.025,8)
  const window=group(music,'Window foliage',-5.284,0,3.647)
  lathe(window,m.clay,0,0,0,[[0,0],[.169,0],[.209,.046],[.231,.357],[.208,.381],[.192,.381],[.189,.339],[0,.339]],18)
  cyl(window,m.trim,0,.349,0,.187,.01,.187,16)
  for(let i=0;i<15;i++) {
    const leaf=group(window,'Blade',0,.349,0,i*2.4)
    const h=.363+i*.046,r=.243-.009*i
    beam(leaf,m.olive,[.044,0,0],[r,h,0],.007,.004,5)
    const geo=new T.PlaneGeometry(1,1,4,7)
    for(let j=0;j<8;j++)for(let k=0;k<5;k++) {
      const f=j/7,t=k/2-1
      const w=.007+.086*sin(PI*f)**.71
      geo.attributes.position.setXYZ(j*5+k,r+f*(.303+.064*sin(i)),h+f*.635-f*f*(.354+.231*cos(i))+Math.abs(t)*w*.471,w*t)
    }
    geo.computeVertexNormals()
    mesh(leaf,i%4?m.sage:m.olive,geo,0,0,0)
  }
}
