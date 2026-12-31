import * as T from 'three'
import {m,pi,group,mesh,box,cyl,beam,artwork,globe,vase} from './villa-kit.mjs'

// Glass stops at each stile; the openings are voids in the shell.
function windowBay(g,x,z,span,y0,y1,count,yaw=0,sliding=false) {
  const bay=group(g,'Glazing',x,y0,z,yaw)
  const h=y1-y0, pitch=span/count
  for(let i=0;i<=count;i++)
    box(bay,m.frame,i*pitch-span/2,h/2,0,.047,h,.082)
  for(const y of [.031,h-.031])
    box(bay,m.frame,0,y,0,span,.062,.09)
  for(let i=0;i<count;i++){
    const cx=(i+.5)*pitch-span/2
    box(bay,m.glass,cx,h/2,0,pitch-.046,h-.12,.012)
    if(sliding) {
      for(const d of [-1,1])
        box(bay,m.frame,cx+d*(pitch/2-.038),h/2,.024,.025,h-.127,.052)
      const xp=cx+pitch/2-.085
      for(const y of [.86,1.13])box(bay,m.brass,xp,y,.064,.022,.022,.065)
      box(bay,m.brass,xp,.995,.099,.024,.30,.027)
    }
  }
}
function plinth(g) {
  // Undercut foundation, exposed limestone arris and two 165 mm risers.
  box(g,m.basalt,0,.085,-.28,14.7,.17,10.24)
  box(g,m.shell,0,.215,-.192,15.34,.112,10.704,.016)
  box(g,m.travertine,0,.296,-.192,15.30,.05,10.664)
  for(let i=0;i<12;i++) {
    box(g,m.stone,(i-5.5)*1.274,.326,4.76,1.269,.008,.708)
    box(g,m.stone,(i-5.5)*1.274,.326,-5.243,1.269,.008,.554)
  }
  box(g,m.basalt,.66,.042,5.43,3.06,.084,.55)
  box(g,m.stone,.66,.122,5.48,3.32,.086,.84,.012)
  box(g,m.basalt,.66,.214,5.228,2.983,.098,.126)
  box(g,m.stone,.66,.297,5.25,3.16,.066,.42,.009)
  box(g,m.lamp,.66,.259,5.294,2.952,.012,.022)
  box(g,m.lamp,.66,.078,5.714,3.011,.011,.022)
  box(g,m.basalt,.31,.058,-5.535,2.442,.116,.339)
  box(g,m.stone,.31,.132,-5.634,2.739,.065,.529,.009)
}
function floor(g) {
  // Bake a soft falloff near fixed walls into vertex colour. Freestanding
  // furnishings can move without leaving a dark silhouette on the floor.
  const walls=[]
  g.parent.updateMatrixWorld(true)
  g.parent.traverse(o=>{
    if(!o.isMesh || o.material.transparent)return
    const b=new T.Box3().setFromObject(o,true)
    if(b.min.y<.43 && b.max.y>1.3)
      walls.push([b.min.x,b.min.z,b.max.x,b.max.z])
  })
  const mat=m.tile.clone()
  mat.vertexColors=true
  for(let i=0;i<12;i++)for(let j=0;j<8;j++) {
    const cx=(i-5.5)*1.274, cz=-4.374+j*1.17
    const geo=new T.PlaneGeometry(1.27,1.166,7,6).rotateX(-pi/2)
    const p=geo.attributes.position, color=[]
    for(let k=0;k<p.count;k++){
      const x=cx+p.getX(k),z=cz+p.getZ(k)
      let distance=1
      for(const [x0,z0,x1,z1] of walls)
        distance=Math.min(distance,Math.max(x0-x,x-x1,z0-z,z-z1,0))
      const tone=.99-.45*Math.exp(-distance*6)
      color.push(tone,tone,tone)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
    mesh(g,mat,geo,cx,.33,cz)
  }
}

function exterior(g) {
  // The projecting front screen folds around the southwest corner. Slats
  // stand off the glass, leaving the upper lights clear.
  for(const y of [.411,3.507]){
    box(g,m.frame,-6.591,y,4.345,1.942,.076,.163)
    box(g,m.frame,-7.479,y,3.449,.162,.076,1.659)
    for(const x of [-7.48,-5.685])
      box(g,m.frame,x,y,4.078,.063,.066,.482)
    box(g,m.frame,-7.332,y,2.679,.307,.065,.069)
  }
  for(let i=0;i<10;i++) {
    const slat=box(g,i%3?m.oak:m.timber,-7.425+.188*i,1.957,4.348,.054,3.03,.177,.006)
    slat.rotation.y=.61
  }
  for(let i=0;i<8;i++) {
    const slat=box(g,i%3?m.oak:m.timber,-7.48,1.957,2.756+.189*i,.175,3.03,.054,.006)
    slat.rotation.y=-.42
  }
  // Jointed stone rainscreen and a recessed band of ribbed timber.
  const side=group(g,'East stone rainscreen',7.281,.33,-.448,pi/2)
  box(side,m.basalt,0,1.61,.017,5.279,3.217,.033)
  for(let i=0;i<5;i++)for(let j=0;j<5;j++) {
    if(i===3)continue
    box(side,(3*i+j)%5?m.stone:m.travertine,(i-2)*1.056,.322+j*.644,.046,1.046,.635,.045)
  }
  for(let i=0;i<11;i++)
    box(side,m.oak,1.056+.095*(i-5),1.609,.078,.052,3.21,.094)
  for(const x of [-1.59,1.59]){
    box(side,m.frame,x,1.605,.112,.127,.396,.109,.011)
    for(const y of [1.403,1.807])box(side,m.lamp,x,y,.114,.113,.018,.084)
  }
  // Ceramic breeze blocks at the clerestory shield the shower from view.
  const privacy=group(g,'Garden privacy grille',3.19,2.592,-5.067,pi)
  box(privacy,m.frame,0,-.034,0,2.876,.067,.297)
  for(const y of [.003,.415,.827])box(privacy,m.shell,0,y,0,2.82,.015,.175)
  for(let i=0;i<8;i++)for(let j=0;j<2;j++) {
    const cell=group(privacy,'Fretwork',(i-3.5)*.353,.207+j*.416,0)
    for(const s of [-1,1]){
      box(cell,m.travertine,s*.152,0,0,.041,.315,.19)
      box(cell,m.travertine,0,s*.179,0,.346,.046,.19)
    }
    box(cell,m.travertine,0,0,0,.036,.402,.187).rotation.z=(i+j)%2?.69:-.69
  }
  // Drip sill and recessed shadow line at the kitchen ribbon window.
  box(g,m.stone,-3.4,1.277,-5.021,4.933,.073,.242,.007)
  box(g,m.frame,-3.4,2.044,-5.039,4.943,.044,.274)
}
function entry(g) {
  const portal=group(g,'Pivot entrance',.7,.33,3.82)
  for(const s of [-1,1]){
    box(portal,m.travertine,s*.888,1.61,0,.324,3.22,.35)
    box(portal,m.frame,s*.7,1.33,0,.06,2.66,.18)
  }
  windowBay(portal,0,0,1.4,2.64,3.22,1)
  const leaf=group(portal,'Oak leaf',.635,0,0,-pi/2)
  box(leaf,m.walnut,-.615,1.324,0,1.34,2.632,.083,.009)
  for(let j=0;j<10;j++)
    for(const s of [-1,1])
      box(leaf,j%4?m.oak:m.timber,-1.218+j*.134,1.324,s*.046,.128,2.615,.014)
  for(const s of [-1,1]){
    for(const y of [.64,1.58])box(leaf,m.brass,-1.15,y,s*.096,.028,.032,.09)
    box(leaf,m.brass,-1.15,1.11,s*.145,.036,1.08,.04,.006)
  }
  for(const x of [-.89,.89]) {
    box(portal,m.frame,x,1.57,.201,.135,.43,.075,.008)
    box(portal,m.lamp,x,1.57,.247,.065,.335,.026)
  }
  vase(portal,-1.52,0,.57,m.clay,1.84,6)
  vase(portal,-1.13,0,.8,m.basalt,1.18)
}
function greatRoom(g) {
  windowBay(g,-3.8,3.82,6.9,.33,3.55,4,0,true)
  windowBay(g,-7.18,3.035,1.57,.33,3.55,1,-pi/2)
  windowBay(g,-7.18,-2.275,2.85,.33,3.55,2,-pi/2)
  box(g,m.wall,-7.18,1.94,-4.28,.18,3.22,1.16)
  // A floating hearth inset in an exterior stone chimney.
  const chimney=group(g,'Chimney',-7.19,0,.7,pi/2)
  box(chimney,m.basalt,0,2.67,-.12,3.10,4.7,.36)
  for(let j=0;j<8;j++)
    for(let i=0;i<4;i++)
      box(chimney,(i+j)%3?m.travertine:m.stone,(i-1.5)*.775,.626+j*.585,-.328,.768,.578,.064)
  box(chimney,m.basalt,0,5.05,-.048,3.18,.08,.69,.014)
  box(chimney,m.travertine,0,2.76,.145,3.09,3.46,.22)
  box(chimney,m.stone,0,.557,.266,3.1,.125,.54,.018)
  for(const x of [-1.31,1.31])box(chimney,m.travertine,x,.826,.14,.478,.412,.22)
  box(chimney,m.dark,0,.824,.069,2.15,.413,.046)
  box(chimney,m.frame,0,.63,.19,2.1,.024,.29)
  for(let i=0;i<7;i++)
    beam(chimney,i%2?m.walnut:m.oak,[-1+i*.266,.679,.147],[-.71+i*.266,.697,.264],.043,.057)
  artwork(chimney,0,2.393,.28,1.45,1.88,1)

  // Rear splashback, ribbon window and exit to the garden.
  box(g,m.wall,-4.095,.815,-4.865,6.19,.97,.17)
  box(g,m.wall,-4.095,2.775,-4.865,6.19,1.55,.17)
  box(g,m.wall,-6.495,1.65,-4.865,1.39,.7,.17)
  windowBay(g,-3.4,-4.86,4.8,1.30,2,4,pi)
  windowBay(g,.31,-4.86,2.62,.33,3.55,2,pi,true)
  for(const x of [-7.18,-.35])
    box(g,m.frame,x,1.94,3.82,.126,3.22,.126)
}
// Surface-mounted sliding doors open clear of the fitted furniture.
function slidingDoor(g,x,z,yaw,park,face) {
  const wall=group(g,'Sliding door',x,.33,z,yaw)
  for(const s of [-1,1])box(wall,m.oak,s*.55,1.18,0,.055,2.36,.194)
  box(wall,m.wall,0,2.79,0,1.15,.86,.16)
  box(wall,m.oak,0,2.345,0,1.16,.067,.19)
  box(wall,m.walnut,park*.48,2.29,face*.125,2.11,.033,.041)
  box(wall,m.timber,park*.965,1.144,face*.121,1.11,2.26,.045,.008)
  for(const s of [-1,1]){
    box(wall,m.brass,park*.48,1,face*.121+s*.025,.055,.218,.009)
    box(wall,m.frame,park*.48,1,face*.121+s*.031,.034,.195,.009)
  }
}
// Ribbed curtains with continuous folds, tucked clear of the glazed opening.
function curtain(g,x,z) {
  const linen=m.linen.clone()
  linen.name='Sheer drapery'
  linen.side=T.DoubleSide
  const folds=new T.PlaneGeometry(.608,3.052,56,6)
  const p=folds.attributes.position
  for(let i=0;i<p.count;i++){
    const a=p.getX(i)*pi*16/.608, f=.5-p.getY(i)/3.052
    p.setXYZ(i,p.getX(i)*(1+.16*f),p.getY(i)-.014*f*Math.cos(a),
      (.042+.024*f)*Math.sin(a+.08*f))
  }
  folds.computeVertexNormals()
  mesh(g,linen,folds,x,1.581,z)
  beam(g,m.brass,[x-.344,3.127,z],[x+.344,3.127,z],.013)
}

function privateWing(g) {
  const fitted=group(g,'Fixed finishes',0,.33,0)
  for(const x of [2.766,6.724])curtain(fitted,x,4.146)
  const wall=group(fitted,'Prints',4.79,0,-1.872,pi/2)
  for(const s of [-1,1])artwork(wall,.502*s,1.612,0,.814,1.117,s>0?1:0)

  // Openings in the hall lead to bath and bedroom, joined in turn to the study.
  for(const [z0,z1] of [[-4.95,-1.895],[-.745,.405],[1.555,4.85]])
    box(g,m.wall,1.7,1.94,(z1+z0)/2,.16,3.22,z1-z0)
  slidingDoor(g,1.7,-1.32,pi/2,1,-1)
  slidingDoor(g,1.7,.98,-pi/2,1,1)
  box(g,m.wall,3.8025,1.94,0,4.045,3.22,.16)
  slidingDoor(g,6.4,0,0,-1,-1)
  box(g,m.wall,7.095,1.94,0,.24,3.22,.16)
  box(g,m.wall,4.68,1.94,-2.515,.16,3.22,4.87)
  box(g,m.wall,3.19,1.47,-4.865,2.82,2.28,.17)
  windowBay(g,3.19,-4.865,2.82,2.61,3.55,3,pi)
  windowBay(g,5.96,-4.865,2.44,.33,3.55,2,pi)
  windowBay(g,7.18,-3.98,1.77,.33,3.55,1,pi/2)
  box(g,m.wall,7.19,1.94,-.448,.18,3.22,5.294)
  windowBay(g,7.18,3.295,2.19,.33,3.55,2,pi/2)
  windowBay(g,4.48,4.39,5.4,.33,3.55,4,0,true)
  for(const x of [1.797,7.19])
    box(g,m.shell,x,1.94,4.605,.204,3.22,1.03)
  // Louver screens slide on bronze tracks beside the bedroom terrace.
  for(const y of [.385,3.495])
    box(g,m.frame,4.49,y,4.83,5.21,.078,.212)
  for(const [x,n] of [[1.995,11],[5.7,9]]){
    for(let i=0;i<n;i++) {
      const fin=box(g,i%4?m.oak:m.timber,x+.16*i,1.94,4.83,.071,3.04,.207,.005)
      fin.rotation.y=-.44
    }
  }
}
function roofs(g) {
  windowBay(g,-3.765,3.82,6.83,3.55,4.45,5)
  windowBay(g,-3.765,-4.86,6.83,3.55,4.45,5,pi)
  windowBay(g,-7.18,3.035,1.57,3.55,4.45,1,-pi/2)
  windowBay(g,-7.18,-2.855,4.01,3.55,4.45,3,-pi/2)
  windowBay(g,-.35,-.52,8.68,3.55,4.45,6,pi/2)
  // Warm soffits below two thin floating concrete roof planes.
  for(const [x,y,z,w,d] of [[-4,4.45,-.47,7.8,10.86],[3.775,3.55,-.18,8.25,10.84]]) {
    box(g,m.shell,x,y+.166,z,w,.252,d,.022)
    box(g,m.basalt,x,y+.305,z,w-.096,.027,d-.096,.01)
    box(g,m.walnut,x,y+.022,z,w-.073,.037,d-.073)
    box(g,m.wall,x,y+.009,z,w-.21,.018,d-.21)
    for(const s of [-1,1]){
      box(g,m.stone,x,y+.37,z+s*(d/2-.112),w-.144,.128,.091)
      box(g,m.stone,x+s*(w/2-.118),y+.37,z,.091,.128,d-.3)
      box(g,m.frame,x,y+.332,z+s*(d/2-.25),w-.45,.032,.048)
    }
    for(let i=0;i<42;i++) {
      const px=x+(i-20.5)*(w-.24)/42
      for(const s of [-1,1])
        box(g,m.oak,px,y-.009,z+s*(d/2-.599),(w-.24)/42-.006,.028,.947)
    }
  }
  for(let i=0;i<7;i++)
    box(g,m.timber,-6.83+i*1.021,4.39,-.52,.091,.12,8.62,.005)
  for(const [x,top] of [[-7.35,4.45],[7.37,3.55]]){
    cyl(g,m.frame,x,(top+.33)/2,-4.82,.044,top-.33)
    for(const y of [.49,1.91,3.34])box(g,m.frame,x,y,-4.82,.344,.044,.102)
    cyl(g,m.frame,x,top-.051,-4.82,.054,.102,.11)
  }
  // Recessed downlights, plus a pair of brass and opal pendant fixtures.
  for(const x of [.76,2.68,4.91,6.51])
    for(const z of [-3.71,-1.37,1.81,3.39,4.68]){
      cyl(g,m.frame,x,3.524,z,.081,.023)
      cyl(g,m.lamp,x,3.51,z,.064,.012)
    }
  for(const x of [-5.67,-3.82]){
    cyl(g,m.frame,x,4.416,-2.59,.062,.072)
    cyl(g,m.frame,x,3.385,-2.59,.008,2,.008,6)
  }
  box(g,m.brass,-4.745,2.428,-2.59,2.442,.113,.095,.012)
  box(g,m.lamp,-4.745,2.367,-2.59,2.41,.018,.077)
  for(let i=0;i<3;i++){
    const x=-.4+.205*Math.cos(2*pi*i/3), z=-2.55+.205*Math.sin(2*pi*i/3)
    const y=2.305+i*.215, top=x<-.35?4.45:3.55
    cyl(g,m.frame,x,top-.048,z,.057,.096)
    cyl(g,m.frame,x,(top+y)/2,z,.006,top-y,.006,6)
    cyl(g,m.brass,x,y+.156,z,.038,.105)
    globe(g,x,y,z,.145)
  }
}
export function shell(g) {
  const foundation=group(g,'Terraces and tile')
  plinth(foundation)
  greatRoom(group(g,'Salon and stone hearth'))
  privateWing(group(g,'Bedroom and study wing'))
  exterior(group(g,'Solar screens and stonework'))
  entry(group(g,'Entry and pivot door'))
  roofs(group(g,'Roof and lighting'))
  floor(foundation)
}
