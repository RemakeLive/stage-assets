// All objects share the shop's finished floor and glazing datum.
import * as T from 'three'
import {m,pi,group,mesh,box,cyl,lathe,curve,beam} from './villa-kit.mjs'
import {olive,green,copper,ink,steel,coffee,crust,croissant,crumb,sign} from './sol-cafe-kit.mjs'

function oval(g:T.Group,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,n=8) {
  return mesh(g,mat,new T.SphereGeometry(1,n,5),x,y,z).scale.set(w,h,d)
}
function loaf(g:T.Group,x:number,y:number,z:number,compact:boolean,i:number) {
  const dough=group(g,'Batard',x,y+.067,z,.39-.241*(i%4))
  oval(dough,i%2?crust:croissant,0,0,0,.157,.085,.093,compact?5:10)
  if(compact)return
  for(let j=-1;j<=1;j++){
    const score=group(dough,'Score',j*.066,.077-.009*Math.abs(j),0,.45)
    oval(score,crumb,0,0,0,.014,.009,.049,6)
  }
}
// Swept pastry with a tapered rising centre and folded butter layers.
function crescent(g:T.Group,x:number,y:number,z:number,yaw:number){
  const roll=group(g,'Croissant',x,y,z,yaw)
  const positions:number[]=[],indices:number[]=[],n=7
  const layers=[.003,.017,.014,.031,.025,.045,.041,.052,.041,.045,.025,.031,.014,.017,.003]
  layers.forEach((r,i)=>{
    const a=(i-7)*.163
    for(let j=0;j<n;j++){
      const t=2*pi*j/n
      const s=.115+r*Math.cos(t)
      positions.push(Math.sin(a)*s,.04+Math.sin(t)*r*.807,.09-Math.cos(a)*s)
      const k=i*n+j,l=i*n+(j+1)%n
      if(i)indices.push(k-n,l-n,k,l,k,l-n)
    }
  })
  const tail=(layers.length-1)*n
  for(let i=1;i<n-1;i++)indices.push(0,i,i+1,tail,tail+i+1,tail+i)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(roll,croissant,geo,0,0,0)
}
function vitrine(g:T.Group,compact:boolean,far:boolean){
  // Four trays under a low glass top, pastries spilling toward the viewer.
  const stand=group(g,'Bread case',-2.4,0,-1.022)
  box(stand,m.walnut,0,.718,0,2.81,.056,.869)
  box(stand,m.glass,0,.998,.411,2.78,.534,.012)
  box(stand,m.glass,0,1.266,0,2.799,.011,.847)
  for(const x of [-1.393,1.393]){
    box(stand,m.glass,x,1,0,.011,.527,.819)
    for(const z of [-.409,.409])box(stand,copper,x,1,z,.027,.551,.028)
  }
  for(const z of [-.408,.408])box(stand,copper,0,1.267,z,2.827,.023,.028)
  if(!compact)box(stand,m.lamp,0,1.249,.39,2.752,.012,.011)
  for(let j=0;j<4;j++){
    const tray=group(stand,'Serving board',(j-1.5)*.683,0,0)
    box(tray,m.timber,0,.767,0,.662,.042,.752)
    if(!far){
      for(const x of [-.312,.312])box(tray,m.oak,x,.824,-.018,.029,.095,.702)
      box(tray,m.bone,0,.835,.346,.137,.091,.009).rotation.x=-.38
      for(let i=0;i<3;i++)box(tray,ink,0,.856-i*.017,.346+i*.007,i?.076:.103,.006,.005)
    }
    if(far||j===0||j===2) {
      for(let k=0;k<(far?2:6);k++){
        const dz=.217*(Math.floor(k/2)-1)
        loaf(tray,(k%2-.5)*.296,.789,dz,compact,k+j)
      }
    } else if(j===1) {
      for(let k=0;k<8;k++)crescent(tray,(k%2-.5)*.267,.79,.163*(Math.floor(k/2)-1.5),.221*Math.sin(k*7))
    } else {
      for(let k=0;k<6;k++){
        const x=(k%2-.5)*.261,z=.213*(Math.floor(k/2)-1)
        cyl(tray,crumb,x,.822,z,.083,.067,.094,10)
        cyl(tray,coffee,x,.861,z,.079,.013,.077,10)
        oval(tray,m.bone,x,.876,z,.033,.021,.033,6)
        oval(tray,m.clay,x,.894,z,.012,.012,.012,5)
      }
    }
  }
}
function espresso(g:T.Group) {
  // Two-group lever machine, portafilters and two steam wands.
  box(g,ink,0,.037,0,.87,.074,.524,.022)
  box(g,steel,0,.079,.122,.801,.017,.259)
  box(g,steel,0,.244,-.137,.808,.379,.195,.023)
  box(g,green,0,.444,0,.894,.213,.495,.046)
  box(g,copper,0,.555,0,.836,.018,.447)
  for(const s of [-1,1]){
    const x=.182*s
    for(const [r,h,y] of [[.079,.044,.329],[.055,.056,.286],[.016,.041,.244]])
      cyl(g,steel,x,y,.118,r,h,r,10)
    beam(g,ink,[x,.285,.145],[x+s*.097,.259,.365],.014,.019)
    for(let k=-1;k<=1;k++)cyl(g,m.lamp,x+.048*k,.424,.249,.011,.019,.011,8).rotation.x=pi/2
    curve(g,steel,[[s*.34,.363,.154],[s*.397,.302,.241],[s*.332,.153,.202]],.008,6)
    for(let k=0;k<3;k++)cyl(g,m.bone,x,.594+.042*k,.067,.042,.061,.031,10)
  }
  for(let k=0;k<14;k++)box(g,ink,0,.089,.017+.016*k,.782,.003,.007)
  // Customer-facing pressed copper vents and rotary badge.
  for(let j=-5;j<=5;j++)box(g,copper,j*.058,.218,-.238,.03,.152,.014)
  for(const [mat,r,z] of [[copper,.086,-.25],[green,.071,-.261]] as const)
    cyl(g,mat,0,.436,z,r,.016,r,20).rotation.x=pi/2
  box(g,m.bone,0,.436,-.271,.007,.096,.006)
  for(const s of [-1,1])for(let j=0;j<3;j++)
    box(g,m.bone,s*.016,.414+.022*j,-.272,.012,.032,.006).rotation.z=-.751*s
  const grinder=group(g,'Coffee grinder',.649,0,0)
  box(grinder,ink,0,.211,0,.227,.422,.288,.024)
  cyl(grinder,coffee,0,.528,0,.069,.207,.131)
  cyl(grinder,steel,0,.644,0,.14,.021)
  cyl(grinder,copper,0,.262,.164,.026,.092,.047)
}
function counter(g:T.Group,compact:boolean,far:boolean){
  box(g,ink,-1.05,.344,-1.046,5.422,.688,.757)
  box(g,green,-1.05,.388,-1.038,5.551,.616,.886)
  if(!far)for(let i=0;i<38;i++)for(let j=0;j<2;j++)
    box(g,i%4===j?green:olive,-1.05+(i-18.5)*.145,.246+j*.29,-.584,.139,.283,.032)
  for(const y of [.104,.676])box(g,copper,-1.05,y,-.588,5.579,.042,.069)
  box(g,m.walnut,.406,.791,-1.026,2.616,.215,.884)
  box(g,m.tile,.406,.915,-1.026,2.684,.069,.95,compact?0:.021)
  vitrine(g,compact,far)
  box(g,ink,-.373,1.035,-1.013,.123,.182,.135)
  box(g,ink,-.373,1.171,-1.013,.405,.27,.047,compact?0:.018).rotation.x=.34
  if(compact){
    box(g,green,1.12,1.223,-1.047,.894,.545,.495)
    box(g,copper,1.12,1.505,-1.047,.836,.018,.447)
    return
  }
  box(g,m.art,-.373,1.176,-1.041,.37,.238,.009).rotation.x=.34
  espresso(group(g,'Espresso machine',1.12,.95,-1.047,pi))
  sign(g,.403,.797,-.565,0,.115,true)
  // Integrated drip tray and cash drawers.
  for(let i=0;i<6;i++){
    const x=-1.05+(i-2.5)*.907
    box(g,m.oak,x,.382,-1.49,.897,.543,.035)
    box(g,copper,x,.591,-1.525,.219,.018,.044)
  }
}
function bakehouse(g:T.Group,compact:boolean){
  box(g,m.walnut,-1.053,1.312,-3.751,5.55,2.624,.125)
  box(g,green,-1.05,.431,-3.417,5.541,.862,.747)
  box(g,m.stone,-1.05,.862,-3.413,5.593,.083,.801)
  const ovens=group(g,'Deck ovens',-3.146,0,-3.382)
  box(ovens,steel,0,1.536,0,1.341,1.265,.719)
  for(const y of [1.204,1.819]){
    box(ovens,ink,-.087,y,.368,1.059,.521,.044)
    box(ovens,coffee,-.087,y,.391,.948,.333,.013)
    box(ovens,steel,-.087,y+.204,.446,.918,.035,.126)
    if(!compact){
      box(ovens,copper,-.086,y-.107,.402,.908,.019,.011)
      box(ovens,m.glass,-.086,y,.424,.956,.331,.007)
      for(let j=0;j<5;j++)oval(ovens,croissant,-.081+(j-2)*.174,y-.046,.399,.079,.054,.008,6)
      box(ovens,m.lamp,-.086,y+.133,.399,.889,.014,.003)
      box(ovens,green,.554,y,.381,.142,.52,.048)
      for(const dy of [-.103,.064])cyl(ovens,copper,.554,y+dy,.433,.041,.067,.041,10).rotation.x=pi/2
    }
  }
  for(let j=0;j<3;j++){
    const y=.967+.452*j
    box(g,m.timber,-1.444,y,-3.422,1.897,.056,.526)
    if(compact){
      for(let k=-1;k<=1;k++)loaf(g,-1.44+k*.533,y+.03,-3.388,true,k+j)
    }else{
      for(let i=0;i<5;i++)loaf(g,-1.44+(i-2)*.363,y+.03,-3.388,false,i+j)
      box(g,m.lamp,-1.44,y-.034,-3.189,1.866,.016,.013)
      box(g,copper,-1.44,y+.081,-3.191,1.897,.018,.018)
    }
  }
  for(let j=0;j<2;j++){
    const board=group(g,'Chalkboard',.073+j*1.083,1.946,-3.639)
    box(board,copper,0,0,0,1.009,1.104,.07)
    box(board,green,0,0,.04,.962,1.054,.033)
    if(compact)continue
    if(!j)sign(board,0,.331,.066,0,.124,true)
    else {
      // Coffee cup relief and a pair of rising curls of steam.
      box(board,m.bone,0,.229,.071,.412,.021,.018)
      box(board,m.bone,0,.317,.071,.212,.147,.015,.004)
      curve(board,m.bone,[[.092,.371,.071],[.166,.364,.071],[.153,.299,.071],[.093,.282,.071]],.011,8)
      for(const x of [-.04,.04]){
        curve(board,m.bone,[[x,.409,.071],[x+.013,.438,.071],[x-.013,.466,.071],[x,.495,.071]],.007,6)
      }
    }
    for(let k=0;k<5;k++){
      const y=.093-.105*k
      const w=.242+.091*Math.sin(2*k+j)
      box(board,m.bone,-.417+w*.5,y,.058,w,.024,.005)
      box(board,m.bone,-.393+w+.055,y,.058,.11,.024,.005)
      for(let i=0;i<3;i++)box(board,m.bone,.266+.036*i,y,.058,.022,.031,.005)
      for(let i=0;i<4;i++)box(board,copper,.078+.041*i,y-.011,.058,.014,.009,.005)
    }
  }
  box(g,m.timber,-1.053,2.619,-3.435,5.582,.092,.724)
  if(compact)return
  for(const x of [-2.385,-.519])box(g,copper,x,1.761,-3.197,.027,1.638,.029)
  for(let j=0;j<3;j++){
    const bin=group(g,'Baguettes',-.084+.475*j,.905,-3.273)
    cyl(bin,j%2?olive:m.bone,0,.143,0,.127,.286,.168,12)
    for(let k=0;k<4;k++){
      const baguette=group(bin,'Baguette',-.103+.069*k,.349-.051*Math.sin(j+k*3),k%2?.042:-.034)
      baguette.rotation.z=.2-.153*k
      baguette.rotation.x=.081*Math.cos(k*3)
      oval(baguette,k%2?crust:croissant,0,0,0,.048,.323,.044)
      for(let i=0;i<3;i++)box(baguette,crumb,0,.057+i*.072,.044-.006*i,.039,.011,.006).rotation.z=.44
    }
  }
  for(let i=0;i<7;i++){
    const x=(i-3)*.792-1.054
    box(g,m.oak,x,.462,-3.03,.78,.745,.035)
    box(g,copper,x,.772,-2.999,.262,.017,.051)
  }
  box(g,m.lamp,-1.05,2.564,-3.116,5.466,.02,.023)
}

function pendant(g:T.Group,x:number,y:number,z:number,compact:boolean) {
  const shade=group(g,'Spun copper shade',x,y,z)
  box(shade,ink,0,(3.54-y)/2,0,.012,3.54-y,.012)
  if(compact){
    cyl(shade,copper,0,.102,0,.242,.204,.061,8)
    cyl(shade,m.lamp,0,-.031,0,.114,.062,.168,8)
    return
  }
  cyl(shade,ink,0,3.51-y,0,.063,.06,.069,10)
  cyl(shade,green,0,.223,0,.063,.144,.057,10)
  lathe(shade,copper,0,0,0,[[.051,.17],[.247,.013],[.248,0],[.235,.018],[.093,.161],[.047,.208]],16)
  oval(shade,m.lamp,0,0,0,.124,.082,.124,10)
}
function chair(g:T.Group,x:number,z:number,yaw:number,compact:boolean){
  const h=group(g,'Oak café chair',x,0,z,yaw)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    if(compact)box(h,m.oak,sx*.157,.215,sz*.159,.043,.43,.043)
    else beam(h,m.oak,[sx*.184,.004,sz*.185],[sx*.154,.447,sz*.151],.018,.024,6)
  }
  cyl(h,m.moss,0,.446,0,.23,.084,.235,compact?8:16)
  if(compact){
    box(h,m.oak,0,.629,-.192,.414,.372,.049)
    return
  }
  cyl(h,m.oak,0,.407,0,.235,.042,.237,16)
  for(const s of [-1,1])
    beam(h,m.oak,[s*.162,.411,-.137],[s*.172,.829,-.202],.019,.02)
  // The curved backrest follows the same radius as the seat.
  const profile=[]
  for(const r of [.244,.207]){
    for(let i=-6;i<=6;i++){
      const t=i*.193*(r===.244?1:-1)
      profile.push([r*Math.sin(t),r*Math.cos(t)])
    }
  }
  const geo=new T.ExtrudeGeometry(new T.Shape(profile.map(p=>new T.Vector2(...p))),{depth:.128,bevelEnabled:false})
  mesh(h,m.timber,geo.rotateX(-pi/2),0,.696,-.026).rotation.x=-.094
  for(const s of [-1,1])cyl(h,copper,.172*s,.834,-.202,.022,.017,.022,8)
}
function china(g:T.Group,x:number,y:number,z:number){
  cyl(g,m.bone,x,y+.009,z,.083,.018,.093,12)
  cyl(g,m.bone,x,y+.058,z,.036,.079,.052,12)
  cyl(g,coffee,x,y+.098,z,.045,.003,.045,12)
  curve(g,m.bone,[[x+.043,y+.086,z],[x+.079,y+.071,z],[x+.069,y+.046,z],[x+.037,y+.044,z]],.007,6)
}
function seating(g:T.Group,compact:boolean){
  // Continuous rear banquette with a ribbed upholstered back.
  const bank=group(g,'Banquette',3.988,0,-3.384)
  box(bank,m.walnut,0,.187,0,3.446,.374,.687)
  box(bank,m.rust,0,.416,0,3.472,.116,.731,compact?0:.032)
  box(bank,green,0,.744,-.336,3.46,.832,.131)
  box(bank,copper,0,1.155,-.337,3.494,.049,.153)
  if(!compact){
    for(let i=-9;i<=9;i++)box(bank,m.rust,i*.18,.768,-.247,.171,.643,.113,.024)
    // A local bas-relief of a sun rising above three hills.
    box(bank,m.timber,0,2.196,-.381,2.712,1.566,.077)
    box(bank,m.wall,0,2.196,-.327,2.651,1.482,.039)
    cyl(bank,m.clay,-.516,2.42,-.291,.38,.035,.38,32).rotation.x=pi/2
    for(let i=0;i<3;i++){
      const h=[.481,.649,.334][i]
      const centre=[-.61,.434,-.209][i]
      const p=[]
      for(let j=0;j<=24;j++){
        const x=(j-12)*.105
        p.push(new T.Vector2(x,.078+h*Math.exp(-3.1*(x-centre)**2)))
      }
      p.push(new T.Vector2(1.26,0),new T.Vector2(-1.26,0))
      mesh(bank,[m.umber,olive,green][i],new T.ExtrudeGeometry(new T.Shape(p),{depth:.023,bevelEnabled:false}),0,1.506,-.283+i*.022)
    }
  }
  for(const [x,z,yaw,wall] of [[3.026,-2.563,0,true],[4.887,-2.563,0,true],[4.526,-.123,1.45],[4.374,2.134,1.196],[-2.837,1.886,.46]] as const){
    const bistro=group(g,'Bistro table',x,0,z,yaw)
    const n=compact?8:16
    cyl(bistro,green,0,.027,0,.289,.054,.242,n)
    cyl(bistro,copper,0,.384,0,.068,.663,.047,n)
    cyl(bistro,m.tile,0,.727,0,.442,.055,.442,compact?10:24)
    if(!compact){
      cyl(bistro,copper,0,.701,0,.444,.017,.444,24)
      china(bistro,-.133,.755,.185)
      china(bistro,.115,.755,-.201)
      cyl(bistro,olive,.207,.823,.091,.049,.136,.024,8)
      for(const s of [-1,1]){
        beam(bistro,m.sage,[.207,.882,.091],[.207+.046*s,1.013,.091],.004,.002,5)
        oval(bistro,m.umber,.207+.045*s,1.008,.091,.023,.033,.022,6)
      }
    }
    chair(bistro,0,.636,pi-.114,compact)
    if(!wall)chair(bistro,0,-.673,-.079,compact)
  }
}
export function bakery(g:T.Group,compact=false,far=false) {
  counter(group(g,'Pastry case and bar'),compact,far)
  bakehouse(group(g,'Bakehouse'),compact)
  seating(group(g,'Bistro'),compact)
  const pots=group(g,'Clay planters')
  plant(pots,-3.425,.59,compact)
  plant(pots,5.261,1.126,compact)
  const fixtures=group(g,'Pendants')
  for(const x of [-3.121,-1.036,1.079])pendant(fixtures,x,2.144,-.919,compact)
  for(const [x,z] of [[3.026,-2.563],[4.887,-2.563],[4.526,-.123],[4.374,2.134],[-2.837,1.886]])
    pendant(fixtures,x,2.063,z,compact)
}

// Folded leaves on staggered stems rather than intersecting foliage cards.
function plant(g:T.Group,x:number,z:number,compact:boolean) {
  const pot=group(g,'Bay planter',x,0,z)
  if(compact)cyl(pot,m.clay,0,.261,0,.19,.522,.244,8)
  else{
    lathe(pot,m.clay,0,0,0,[[0,0],[.168,0],[.219,.128],[.241,.448],[.233,.517],[.214,.517],[.214,.421]],20)
    cyl(pot,coffee,0,.475,0,.217,.024)
    cyl(pot,copper,0,.492,0,.239,.024,.238)
  }
  for(let i=0;i<(compact?8:21);i++){
    const h=.58+.47*(1+Math.cos(i*.74))
    const w=.231+.151*Math.sin(1.21*i)
    const leaf=group(pot,'Sprig',0,.425,0,2.401*i)
    if(compact)box(leaf,m.sage,w*.14,h*.235,0,.012,h*.522,.014).rotation.z=-.49*w/h
    else beam(leaf,m.sage,[0,0,0],[w*.27,h*.493,0],.006,.004,5)
    const vert=[],idx=[]
    for(let j=0;j<=6;j++){
      const q=j/6, r=.006+.073*Math.sin(q*pi)
      const u=w*(.261+q*.739)
      const y=h*(.483+.514*Math.sin(q*pi*.618))
      vert.push(u,y-.33*r,-r,u,y,0,u,y-.33*r,r)
      if(j)for(const k of [3*j,3*j+1])idx.push(k-3,k-2,k,k,k-2,k+1)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vert,3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    mesh(leaf,i%3?m.sage:m.olive,geo,0,0,0)
  }
}
