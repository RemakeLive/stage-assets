import type {SolDefinition} from "./sol-plan.mjs"
import * as T from 'three'
import {m,pi,group,mesh,box,cyl} from './villa-kit.mjs'
import {olive,green,copper,ink,outline,sign} from './sol-cafe-kit.mjs'
import {bakery} from './sol-cafe-bakery.mjs'

// The centre of the curved corner is invariant across the roof, canopy,
// arcades, slab edges and balustrades.
function plate(g:T.Group,mat:T.Material,top:number,thick:number,extra:number,compact:boolean,stairwell=false,canopy=false) {
  const shape=new T.Shape()
  shape.moveTo(-6-extra,4+extra)
  shape.lineTo(6+extra,4+extra)
  shape.lineTo(6+extra,-2.5)
  shape.absarc(4.5,-2.5,1.5+extra,0,-pi/2,true)
  shape.lineTo(-6-extra,-4-extra)
  shape.closePath()
  if(canopy){
    const inner=new T.Path()
    inner.moveTo(-5.942,-3.942)
    inner.lineTo(4.5,-3.942)
    inner.absarc(4.5,-2.5,1.442,-pi/2,0,false)
    inner.lineTo(5.942,3.942)
    inner.lineTo(-5.942,3.942)
    inner.closePath()
    shape.holes.push(inner)
  }
  if(stairwell){
    const hole=new T.Path()
    hole.moveTo(-5.862,-2.7)
    hole.lineTo(-4.604,-2.7)
    hole.lineTo(-4.604,2.7)
    hole.lineTo(-5.862,2.7)
    hole.closePath()
    shape.holes.push(hole)
  }
  if(top>6&&!compact)for(const dz of [-2.072,0,2.072]){
    const cut=new T.Path()
    cut.moveTo(-4.445,-dz-.674)
    cut.lineTo(3.869,-dz-.674)
    cut.lineTo(3.869,-dz+.764)
    cut.lineTo(-4.445,-dz+.764)
    cut.closePath()
    shape.holes.push(cut)
  }
  const geo=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false,curveSegments:compact?4:10})
  mesh(g,mat,geo.rotateX(-pi/2),0,top-thick,0)
}
// A path around the two street fronts, returning a tangent-aligned bay.
function corner(g:T.Group,r:number,angle:number) {
  return group(g,'Corner radius',4.5+r*Math.sin(angle),0,2.5+r*Math.cos(angle),angle)
}
function glazing(g:T.Group,w:number,n:number,h:number,compact:boolean) {
  const sill=compact?.376:.392
  box(g,green,0,sill/2,0,w,sill,.136)
  box(g,copper,0,sill,0,w,.028,.172)
  box(g,ink,0,h-.044,0,w,.088,.145)
  for(let j=0;j<=n;j++) {
    const x=-w/2+j*w/n
    box(g,ink,x,h/2,0,.056,h,.121)
    if(j<n)box(g,m.glass,x+w/n/2,(h+sill)/2,0,w/n-.055,h-sill-.058,.013)
    if(!compact)box(g,copper,x,h/2,.068,.021,h-.044,.016)
  }
  if(compact){
    if(w>1)for(let i=0;i<Math.round(w/.9);i++)
      box(g,olive,-w/2+.448+i*.9,.197,.075,.614,.329,.021)
    return
  }
  box(g,ink,0,h-.429,0,w,.037,.087)
  const tiles=Math.round(w/.222)
  for(let i=0;i<tiles;i++)
    box(g,i%4?olive:green,(i+.5)*w/tiles-w/2,.197,.075,w/tiles-.008,.329,.021)
}
function ground(g:T.Group,compact:boolean) {
  plate(g,m.tile,0,.15,0,compact)
  box(g,m.wall,0,1.77,-3.91,12,3.54,.18)
  box(g,m.wall,-5.91,1.77,0,.18,3.54,7.84)
  glazing(group(g,'West window',-3.489,0,3.922),4.902,3,3.54,compact)
  glazing(group(g,'East window',2.77,0,3.922),3.46,2,3.54,compact)
  glazing(group(g,'East return',5.922,0,-.68,pi/2),6.36,4,3.54,compact)
  const n=compact?3:6
  for(let j=0;j<n;j++){
    const angle=pi/2/n
    glazing(corner(g,1.422*Math.cos(angle/2),(j+.5)*angle),2*1.422*Math.sin(angle/2),1,3.54,true)
  }
  // A pair of doors held open, 1.60 m of clear passage between the pulls.
  box(g,m.walnut,0,2.775,3.924,2.11,.121,.21)
  box(g,m.glass,0,3.13,3.924,2.038,.651,.013)
  for(const s of [-1,1]){
    box(g,m.stone,s*.988,1.77,3.881,.173,3.54,.236)
    box(g,green,s*.885,1.344,3.908,.054,2.69,.153)
    const leaf=group(g,'Open glazed door',s*.852,0,3.944,pi/2)
    box(leaf,m.glass,.427,1.379,0,.767,2.442,.015)
    for(const x of [.022,.832])box(leaf,m.oak,x,1.354,0,.053,2.676,.058)
    for(const y of [.1,2.608])box(leaf,m.oak,.426,y,0,.842,.166,.06)
    box(leaf,copper,.748,1.16,s*.065,.026,.466,.026)
    for(const y of [.954,1.366])box(leaf,copper,.748,y,s*.038,.022,.016,.064)
  }
  if(!compact){
    // Warm recessed fittings centred in a rhythm of timber battens.
    for(let i=0;i<13;i++){
      const x=-4.218+i*.79
      box(g,m.oak,x,3.532,-.267,.032,.016,7.09)
      if(i%3===0){
        for(const z of [-2.731,1.138,2.582]){
          cyl(g,ink,x,3.514,z,.091,.028,.091,10)
          cyl(g,m.lamp,x,3.492,z,.068,.019,.068,10)
        }
      }
    }
    for(const x of [-5.011,-3.743,-2.476,-1.21,1.21,2.476,3.743,5.011])
      box(g,veneer,x,.0007,-.153,.005,.0017,7.174)
    for(let i=0;i<7;i++)box(g,veneer,-.296,.0007,.978*(i-3),10.979,.0017,.006)
    for(const x of [-1.096,1.096])
      box(g,copper,x,.001,1.691,.027,.002,4.218)
    box(g,copper,0,.001,-.409,2.205,.002,.028)
    for(let i=0;i<9;i++)
      box(g,i%3?green:olive,-.031,.002,2.958+.081*i,1.668,.003,.071)
    for(const s of [-1,1]){
      box(g,m.frame,s*5.743,1.762,-4.013,.089,3.524,.081)
      box(g,green,s*3,.198,-4.006,5.994,.396,.055)
    }
    for(let i=0;i<10;i++)box(g,m.travertine,-6.013,1.75,-3.587+.796*i,.036,3.481,.783)
  }
}
const veneer=m.travertine

function arch(g:T.Group,w:number,compact:boolean,j:number) {
  const n=compact?9:18, r=w/2-.155
  const arc=(radius:number)=>Array.from({length:n+1},(_,k)=>[
    -radius*Math.cos(pi*k/n),1.824+radius*Math.sin(pi*k/n),
  ])
  outline(g,m.stone,[[-w/2,0],[-r,0],...arc(r),[r,0],[w/2,0],[w/2,3.024],[-w/2,3.024]],.313,0)
  // Deep-set glass leaves the thickness of each vaulted opening visible.
  box(g,m.glass,0,1.48,-.258,w,2.964,.016)
  box(g,ink,0,1.46,-.25,.048,2.919,.064)
  for(const y of [.093,1.016])box(g,copper,0,y,-.053,w,.047,.052)
  for(let i=0;i<6;i++)
    box(g,green,(i-2.5)*w/7,.536,-.047,.026,.9,.031)
  if(compact){
    if(j%3!==1)for(let i=0;i<4;i++)
      box(g,m.oak,(i-1.5)*.227+(j%2?.34:-.34),1.435,-.166,.087,2.813,.121).rotation.y=.491
    return
  }
  outline(g,veneer,[...arc(r+.015),...arc(r+.094).reverse()],.047,.157)
  for(const s of [-1,1]){
    box(g,veneer,s*(r+.056),.912,.155,.077,1.827,.052)
    box(g,copper,s*(r+.067),.082,0,.149,.164,.344)
    box(g,copper,s*(r+.062),1.822,0,.164,.053,.364)
  }
  if(j%3!==1){
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.176+(j%2?.34:-.34)
      box(g,i%3?m.oak:m.timber,x,1.435,-.166,.062,2.813,.116).rotation.y=.491
    }
  }
}
function arcade(g:T.Group,mat:T.Material,x:number,z:number,yaw:number,w:number,n:number,compact:boolean) {
  const bays=group(g,'Vaults',x,0,z,yaw)
  for(let j=0;j<n;j++) {
    const unit=group(bays,'Bay',(j+.5)*w/n-w/2,0,0)
    arch(unit,w/n,compact,j)
  }
  box(bays,mat,0,.072,.145,w,.138,.069)
}
const tables=[[-2.524,2.547],[-.453,2.547],[1.618,2.547],[3.689,2.547],[4.49,1.287],[4.49,-.458],[4.49,-2.203]]
function upper(g:T.Group,compact:boolean,far:boolean) {
  plate(g,m.timber,0,.2,.067,compact,true)
  box(g,m.wall,-5.92,1.51,0,.16,3.02,7.84)
  if(compact)box(g,m.wall,0,1.51,-3.92,12,3.02,.16)
  arcade(g,green,-.75,3.865,0,10.5,5,compact)
  arcade(g,green,5.865,-.75,pi/2,6.5,3,compact)
  const n=compact?8:17
  for(let i=0;i<n;i++){
    const a=pi/2/n
    const q=corner(g,1.351,(i+.5)*a)
    box(q,i%3?m.oak:m.timber,0,1.51,0,.064,3.02,.258).rotation.y=.354
    box(q,m.glass,0,1.51,-.19,2.34*Math.tan(a/2),3.02,.018)
  }
  if(compact){
    box(g,m.walnut,.51,.284,3.286,7.833,.568,.52)
    box(g,m.moss,.51,.713,3.521,7.833,.526,.108)
    if(!far){
      box(g,m.walnut,5.322,.284,-.372,.52,.568,5.372)
      box(g,m.moss,5.584,.713,-.372,.108,.526,5.372)
      for(const [x,z] of tables){
        cyl(g,green,x,.049,z,.206,.098,.148,8)
        cyl(g,copper,x,.375,z,.051,.688,.036,6)
        cyl(g,m.stone,x,.73,z,.429,.061,.429,12)
      }
      for(const x of [-3.41,-.41,2.59]){
        box(g,m.walnut,x,1.55,-2.548,.154,3.1,.157)
        box(g,m.walnut,x,2.922,0,.143,.213,7.609)
        for(const z of [-2.04,.03,2.11])cyl(g,m.lamp,x,2.773,z,.136,.098,.136,8)
      }
    }
    return
  }
  // True window openings on the back wall.
  box(g,m.wall,0,.408,-3.92,12,.816,.16)
  box(g,m.wall,0,2.76,-3.92,12,.52,.16)
  for(const s of [-1,1]){
    box(g,m.wall,s*5.8575,1.658,-3.92,.285,1.684,.16)
    box(g,m.wall,s*2.775,1.658,-3.92,1.14,1.684,.16)
  }
  for(const [x,w] of [[-4.53,2.37],[0,4.41],[4.53,2.37]]){
    const bank=group(g,'Rear workshop window',x,0,-4.005,pi)
    for(const y of [.843,2.468])box(bank,green,0,y,-.074,w,.064,.141)
    for(let j=0;j<=4;j++){
      box(bank,green,(j-2)*w/4,1.658,-.081,.049,1.637,.126)
      if(j<4)box(bank,m.glass,(j-1.5)*w/4,1.654,-.068,w/4-.048,1.569,.017)
    }
    box(bank,m.stone,0,.791,.077,w+.118,.086,.211)
    box(bank,m.walnut,0,2.534,.141,w+.088,.077,.359)
  }
  for(let i=0;i<23;i++)box(g,m.timber,-6.032,1.51,-3.723+.339*i,.132,2.96,.081)
  // Built-in banquettes behind the arcaded upper gallery.
  for(const [x,z,yaw,w] of [[.51,3.286,0,7.833],[5.322,-.372,pi/2,5.372]]){
    const banquette=group(g,'Window seat',x,0,z,yaw)
    box(banquette,m.walnut,0,.211,0,w,.422,.52)
    box(banquette,m.moss,0,.452,0,w,.081,.603,.027)
    box(banquette,m.moss,0,.713,.262,w,.526,.108,.027)
  }
  // Fixed café tables share the two window benches.
  for(const [x,z] of tables){
    cyl(g,green,x,.049,z,.206,.098,.148)
    cyl(g,copper,x,.375,z,.051,.688,.036)
    cyl(g,m.stone,x,.73,z,.429,.061,.429,28)
    cyl(g,green,x,.696,z,.409,.027,.412,24)
  }
  for(const x of [-3.41,-.41,2.59]){
    box(g,m.walnut,x,1.55,-2.548,.154,3.1,.157)
    box(g,m.walnut,x,2.922,0,.143,.213,7.609)
    for(const z of [-2.04,.03,2.11]){
      cyl(g,ink,x,2.773,z,.136,.098,.136)
      cyl(g,m.lamp,x,2.719,z,.112,.026,.112)
    }
  }
}
function stairs(g:T.Group,compact:boolean) {
  // Twenty treads terminate flush with the floor of the gallery at 3.74.
  const run=group(g,'West stair',-5.219,0,0,pi/2)
  const pitch=3.74/5.4, centre=1.87
  for(let i=0;i<20;i++){
    const x=-2.565+.27*i,y=.187*(i+1)
    box(run,m.oak,x,y-.037,0,.27,.074,1.144)
    box(run,green,x-.109,y-.122,0,.037,.138,1.11)
    if(!compact)box(run,copper,x-.106,y-.003,0,.012,.007,1.064)
  }
  for(const z of [-.459,.459])
    outline(run,ink,[[-2.578,0],[-2.247,0],[2.7,3.425],[2.7,3.689]],.074,z)
  const rail=box(run,m.oak,0,centre+1.009,.522,6.571,.058,.063,compact?0:.013)
  rail.rotation.z=Math.atan(pitch)
  for(let i=0;i<20;i++)
    box(run,ink,-2.565+.27*i,.187*(1+i)+.449,.523,.034,.941,.034)
  const h=3.74
  box(g,m.walnut,-4.522,h+1.009,0,.073,.067,5.601,compact?0:.014)
  box(g,m.walnut,-5.155,h+1.009,2.771,1.316,.067,.065,compact?0:.014)
  box(g,m.glass,-4.522,h+.538,0,.021,.939,5.548)
  box(g,m.glass,-5.155,h+.538,2.771,1.267,.939,.022)
  box(g,copper,-4.522,h+.064,0,.075,.128,5.593)
  box(g,copper,-5.155,h+.064,2.771,1.343,.128,.083)
  for(let k=0;k<6;k++)
    box(g,ink,-4.522,h+.526,(k-2.5)*1.09,.037,.973,.039)
  if(compact)return
  // Fixed service cabinet below the flight, just inside the stringer line.
  const cabinet=group(g,'Stair millwork',-5.396,0,-1.827,pi/2)
  box(cabinet,m.walnut,0,.439,0,2.81,.878,.79)
  for(let k=0;k<4;k++){
    const x=.693*(k-1.5)
    box(cabinet,green,x,.453,.408,.683,.796,.045)
    box(cabinet,copper,x,.761,.453,.242,.027,.028)
  }
  box(cabinet,m.stone,0,.892,0,2.914,.067,.843)
  for(let k=0;k<11;k++)box(cabinet,m.timber,-1.248+.239*k,1.34,-.388,.223,.904,.054)
  box(cabinet,m.walnut,0,1.778,-.218,2.776,.062,.405)
  box(cabinet,m.lamp,0,1.739,-.063,2.631,.023,.018)
  for(let j=0;j<3;j++){
    const panel=group(g,'Stair bracket',-5.779,.942+1.114*j,1.9-1.621*j,pi/2)
    box(panel,copper,0,.483,0,.118,.257,.079)
    box(panel,m.lamp,0,.483,.038,.081,.195,.047)
  }
}
function awning(g:T.Group,compact:boolean) {
  // Warm serif-free channel letters face both streets.
  plate(g,green,3.796,.825,.731,compact,false,true)
  plate(g,copper,3.813,.048,.764,compact,false,true)
  plate(g,copper,3.013,.065,.752,compact,false,true)
  plate(g,m.oak,2.966,.045,.697,compact,false,true)
  sign(g,0,3.392,4.786,0,.577,compact)
  sign(g,6.788,3.392,-.725,pi/2,.52,compact)
  const roundel=corner(g,2.269,pi/4)
  for(const [mat,r,z] of [[copper,.377,.01],[green,.329,.036]] as const)
    cyl(roundel,mat,0,3.386,z,r,.061,r,compact?14:40).rotation.x=pi/2
  box(roundel,m.lamp,0,3.335,.08,.018,.384,.024)
  for(const s of [-1,1])for(let i=0;i<3;i++){
    if(compact){
      box(roundel,m.lamp,.063*s,3.296+.099*i,.083,.053,.127,.029).rotation.z=-.61*s
      continue
    }
    const grain=mesh(roundel,m.lamp,new T.SphereGeometry(1,8,6),.063*s,3.296+.099*i,.083)
    grain.scale.set(.033,.082,.018)
    grain.rotation.z=-.61*s
  }
  box(roundel,m.lamp,0,3.572,.079,.036,.107,.026,compact?0:.012)
  if(compact)return
  for(let i=0;i<30;i++)
    box(g,i%4?m.oak:m.timber,-5.875+.349*i,2.898,4.31,.34,.045,.662)
  for(let i=0;i<18;i++)
    box(g,i%4?m.oak:m.timber,6.308,2.901,-3.738+.34*i,.666,.044,.332)
  for(const x of [-4.894,-2.495,.021,2.56,4.269]){
    cyl(g,ink,x,2.866,4.357,.097,.036)
    cyl(g,m.lamp,x,2.843,4.357,.071,.018)
  }

}
function roof(g:T.Group,compact:boolean) {
  plate(g,m.stone,6.971,.223,.451,compact)
  plate(g,copper,7.003,.038,.49,compact)
  plate(g,green,7.117,.114,.417,compact)
  // Three folded north-light monitors share the pitch of the copper seam roof.
  for(let i=0;i<3;i++){
    const shed=group(g,'Roof monitor',-.288,7.116,(i-1)*2.072)
    for(const s of [-1,1]){
      const end=group(shed,'Gable',s*4.287,0,0,-pi/2)
      outline(end,olive,[[-.943,0],[-.943,.87],[.951,.041],[.951,0]],.102,0)
    }
    box(shed,compact?m.mirror:m.glass,0,.455,-.943,8.489,.911,.034)
    box(shed,copper,0,.48,0,8.811,.079,2.118).rotation.x=.4125
    if(compact){
      for(let k=-4;k<=4;k++)
        box(shed,green,k*.954,.536,.017,.031,.047,2.137).rotation.x=.4125
      continue
    }
    for(const z of [-.769,.679])box(shed,m.oak,0,-.371,z,8.353,.083,.094)
    for(const y of [.031,.861])box(shed,green,0,y,-.946,8.555,.065,.046)
    for(let k=0;k<=18;k++){
      const x=(k-9)*.477
      box(shed,green,x,.536,.017,.029,.047,2.137).rotation.x=.4125
      if(k%2===0)box(shed,ink,x,.426,-.969,.057,.861,.08)
    }
  }
}
function building(g:T.Group,compact:boolean,far=false) {
  ground(group(g,'Miga shopfront'),compact)
  stairs(group(g,'Gallery stair'),compact)
  awning(group(g,'Miga signage'),compact)
  upper(group(g,'Limestone arcade',0,3.74),compact,far)
  roof(group(g,'Copper roof'),compact)
}
export function lightCafe(g:T.Group,far:boolean) {
  building(g,true,far)
  bakery(g,true,far)
}
export const solCafe:SolDefinition[]=[
  ['costa-miga','MIGA · corner café','Buildings',g=>building(g,false)],
  ['costa-miga-bakery','MIGA · bakery and coffee bar','Furniture',g=>bakery(g,false)],
]
