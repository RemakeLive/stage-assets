import * as T from 'three'
import {m,pi,group,mesh,box,cyl,lathe,beam,curve} from './villa-kit.mjs'
import {clear,enamel,steel,screw} from './modules-kit.mjs'

const copper=new T.MeshStandardMaterial({
  name:'Satin hammered copper',color:0xd88c5d,roughness:.36,metalness:.64,
})

// The return is a true half-circle with an eased edge, tangent to the two
// straight edges of the stone top. The fluted cabinet follows the same centre.
function top(g) {
  const outline=new T.Shape()
  outline.moveTo(-1.195,-.545)
  outline.lineTo(.65,-.545)
  outline.absarc(.65,0,.545,-pi/2,pi/2,false)
  outline.lineTo(-1.195,.545)
  outline.closePath()
  const geo=new T.ExtrudeGeometry(outline,{
    depth:.033,curveSegments:24,bevelThickness:.005,bevelSize:.005,bevelSegments:2,
  })
  geo.rotateX(-pi/2)
  mesh(g,m.stone,geo,0,.862,0)
  box(g,m.stone,-1.178,.429,0,.044,.858,1.1,.004)
  box(g,m.brass,-1.153,.436,.486,.007,.845,.012)
  for(const [x,y,z,w,h,d,mat] of [
    [-.19,.058,0,1.73,.116,.784,m.frame],
    [-.19,.117,0,1.739,.019,.805,m.brass],
    [-.226,.493,-.25,1.853,.736,.407,m.walnut],
  ])box(g,mat,x,y,z,w,h,d)
  cyl(g,m.frame,.65,.058,0,.392,.116,.392,44)
  cyl(g,m.brass,.65,.117,0,.399,.019,.399,44)
  cyl(g,m.walnut,.65,.49,0,.446,.734,.446,48)
  box(g,m.walnut,.568,.49,.197,.214,.733,.494)
  for(let i=0;i<=35;i++){
    const a=i*pi/35
    box(g,i%5?m.oak:m.timber,.65+.451*Math.sin(a),.485,.451*Math.cos(a),
      .027,.708,.029).rotation.y=a
  }
  for(let i=0;i<5;i++)
    box(g,m.oak,-.936+.354*i,.49,-.462,.347,.717,.031,.005)
}

function drawers(g,x) {
  box(g,m.walnut,x,.49,.193,.473,.738,.481)
  for(const [y,h] of [[.237,.211],[.484,.262],[.738,.221]]) {
    box(g,m.timber,x,y,.451,.461,h,.037,.006)
    for(const d of [-1,1])
      box(g,m.brass,x+.119*d,y+h/2-.047,.483,.021,.015,.03)
    box(g,m.brass,x,y+h/2-.048,.502,.271,.02,.013,.006)
  }
}

// The low independent hinge lets the door lay flat clear of the fascia.
function oven(g,x) {
  const casework=group(g,'ConvectionOven',x,0,0)
  box(casework,enamel,0,.47,-.039,.656,.693,.025)
  for(const s of [-1,1]){
    box(casework,m.frame,s*.314,.49,.198,.045,.733,.502)
    box(casework,m.frame,0,.433+s*.276,.616/3,.619,.056,.501)
  }
  box(casework,m.frame,0,.776,.426,.668,.154,.072,.007)
  box(casework,enamel,0,.777,.463,.618,.124,.009)
  for(const s of [-1,1]){
    cyl(casework,steel,s*.237,.791,.482,.033,.034).rotation.x=pi/2
    cyl(casework,m.dark,s*.237,.791,.501,.027,.005).rotation.x=pi/2
    box(casework,m.bone,s*.237,.807,.505,.003,.017,.003)
    for(let j=0;j<6;j++){
      const a=.61*j
      box(casework,steel,s*.237+.044*Math.cos(a),.791+.044*Math.sin(a),.471,.004,.004,.003)
    }
    box(casework,m.frame,s*.281,.186,.463,.048,.056,.047)
    screw(casework,s*.281,.186,.487)
  }
  for(let j=0;j<15;j++)
    box(casework,m.dark,(j-7)*.023,.737,.472,.015,.009,.006)
  box(casework,m.lamp,0,.797,.471,.078,.018,.004)
  // Bright enamel cavity with two wire racks and an embossed fan grille.
  for(const y of [.287,.463]){
    for(const z of [.033,.4])
      beam(casework,steel,[-.286,y,z],[.286,y,z],.006,.006,6)
    for(let i=0;i<13;i++)
      beam(casework,steel,[(i-6)*.045,y,.026],[(i-6)*.045,y,.408],.004,.004,6)
    for(const s of [-1,1])
      box(casework,steel,.282*s,y-.009,.188,.029,.018,.456)
  }
  cyl(casework,m.frame,0,.438,-.023,.131,.023,.131,36).rotation.x=pi/2
  for(let i=0;i<12;i++){
    const a=i*pi/6
    box(casework,enamel,.076*Math.cos(a),.438+.076*Math.sin(a),-.011,.083,.017,.006).rotation.z=a
  }
  const door=group(g,'OvenDoor',x,.19,.464)
  for(const s of [-1,1]){
    box(door,enamel,s*.291,.251,0,.069,.494,.037,.005)
    box(door,enamel,0,.25+s*.209,0,.516,.079,.037,.005)
  }
  box(door,clear,0,.25,0,.518,.342,.018)
  for(const s of [-1,1]){
    box(door,steel,s*.235,.442,.044,.026,.019,.052)
    screw(door,s*.235,.442,.081,.006)
  }
  box(door,steel,0,.442,.073,.534,.03,.023,.009)
}

function hob(g) {
  const plate=group(g,'Induction',-.33,.9,.054)
  box(plate,steel,0,.003,0,.889,.006,.551,.004)
  box(plate,enamel,0,.008,0,.877,.007,.539,.004)
  for(const x of [-.239,.239])for(const z of [-.132,.091]){
    for(const r of [.076,.095])
      mesh(plate,m.basalt,new T.TorusGeometry(r,.0019,4,32),x,.013,z).rotation.x=pi/2
    for(const angle of [0,pi/2])
      box(plate,m.basalt,x,.014,z,.062,.002,.004).rotation.y=angle
  }
  // Flush downdraft slot, ribs and control sliders.
  box(plate,m.frame,0,.014,-.022,.091,.008,.417,.004)
  for(let i=0;i<7;i++)box(plate,enamel,(i-3)*.011,.019,-.022,.007,.003,.397)
  for(let i=0;i<5;i++){
    box(plate,m.basalt,(i-2)*.142,.013,.227,.101,.003,.009)
    box(plate,m.clay,(i-2)*.142-.027,.015,.227,.047,.003,.009)
    cyl(plate,m.lamp,(i-2)*.142+.062,.014,.227,.003,.004,.003,8)
  }
  const pot=group(g,'Braiser',-.569,.912,-.078,.24)
  lathe(pot,copper,0,0,0,[[0,0],[.096,0],[.119,.014],[.125,.071],[.124,.093],
    [.117,.094],[.111,.033],[0,.023]],28)
  lathe(pot,steel,0,.09,0,[[0,0],[.132,0],[.132,.006],[.127,.011],[.114,.013],
    [.076,.023],[.032,.029],[0,.029]],28)
  cyl(pot,enamel,0,.133,0,.019,.028,.03,16)
  for(const s of [-1,1]){
    curve(pot,steel,[[.119*s,.069,-.048],[.156*s,.079,-.04],[.161*s,.079,0],
      [.156*s,.079,.04],[.119*s,.069,.048]],.008)
  }
}

function prep(g) {
  const board=group(g,'ServingBoard',.551,.9,.093,.134)
  box(board,m.oak,0,.02,0,.626,.041,.413,.019)
  box(board,m.oak,.373,.02,0,.172,.04,.098,.018)
  for(const s of [-1,1])
    box(board,m.walnut,s*.241,.041,0,.014,.002,.387)
  cyl(board,m.brass,.412,.042,0,.023,.004)
  cyl(board,m.dark,.412,.044,0,.016,.003)
  // Shallow ceramic dish, citrus fruit and leaves.
  lathe(board,m.art,-.051,.041,.003,[[0,0],[.073,0],[.129,.019],[.163,.061],
    [.159,.068],[.121,.026],[.071,.011],[0,.012]],24)
  for(let j=0;j<6;j++){
    const a=2*pi*j/6
    const fruit=group(board,'Citrus',-.051+.087*Math.cos(a),.101,.003+.087*Math.sin(a),a)
    const sphere=mesh(fruit,j%3?m.umber:m.olive,new T.SphereGeometry(.041,12,8),0,0,0)
    sphere.scale.set(.976,1.109,.968)
    beam(fruit,m.walnut,[0,.041,0],[0,.051,0],.003,.003,6)
    if(j%2){
      const leaf=mesh(fruit,m.sage,new T.SphereGeometry(1,10,6),.031,.053,0)
      leaf.scale.set(.033,.004,.012)
      leaf.rotation.z=.265
    }
  }
  for(const [x,z,mat,h] of [[.298,-.224,m.olive,.203],[.461,-.239,m.bone,.12]]){
    const bottle=group(g,'Cruet',x,.9,z)
    lathe(bottle,mat,0,0,0,[[0,0],[.051,0],[.061,.019],[.061,h-.02],
      [.024,h],[.018,h+.068],[0,h+.068]],20)
    cyl(bottle,m.timber,0,h+.07,0,.019,.027,.021)
    cyl(bottle,m.brass,0,h+.039,0,.022,.008)
  }
  const towel=m.blue.clone()
  towel.name='Indigo tea towel'
  towel.side=T.DoubleSide
  const geo=new T.PlaneGeometry(.188,.568,24,14)
  const p=geo.attributes.position
  for(let j=0;j<=14;j++)for(let i=0;i<=24;i++){
    const ix=25*j+i, x=p.getX(ix), t=j/14
    const y=t<.43 ? .623+.413*t : t>.57 ? .8-.709*(t-.57) : .822
    const z=.502+.02*Math.max(-1,Math.min(1,(t-.5)*14))+.005*Math.sin(84*x+.95*t)
    p.setXYZ(ix,-.907+x,y,z)
  }
  geo.computeVertexNormals()
  mesh(g,towel,geo,0,0,0)
}

export function island(g) {
  const carcass=group(g,'TambourCabinet')
  top(carcass)
  for(const x of [-.907,.252])drawers(carcass,x)
  oven(g,-.33)
  hob(g)
  prep(g)
}
