import {landscape} from './garden.mjs'
// 12 m repeat. X runs along the street. Vehicles sit on y=.10, pedestrians
// and buildings at .25. Each sidewalk includes the drainage channel.
import * as T from 'three'
import {m,group,mesh,box,cyl,beam} from './street-kit.mjs'

function drain(g,x,z) {
  box(g,m.iron,x,.105,z,.59,.01,.192,.004)
  box(g,m.dark,x,.111,z,.54,.004,.153)
  for(let i=-5;i<=5;i++) box(g,m.iron,x+i*.048,.113,z,.018,.006,.16)
  for(const dx of [-.28,.28]) cyl(g,m.steel,x+dx,.112,z,.009,.004,.009,6)
}
function crossingRamp(g) {
  // Triangulate the dropped curb as four planes and a pair of side flares.
  const vertices=[]
  const tri=(...pts)=>vertices.push(...pts.flat())
  const a=[-1.5,.112,3.6], b=[1.5,.112,3.6]
  const c=[1.5,.25,5.2], d=[-1.5,.25,5.2]
  tri(a,d,b);tri(d,c,b)
  for(const sign of [-1,1]){
    const corner=[2.1*sign,.25,3.6],back=[2.1*sign,.25,5.2]
    const low=sign<0?a:b, high=sign<0?d:c
    if(sign<0){tri(corner,back,high);tri(corner,high,low)}
    else{tri(corner,high,back);tri(corner,low,high)}
    const toe=[2.1*sign,.1,3.6]
    if(sign<0)tri(toe,low,corner)
    else tri(toe,corner,low)
  }
  tri([ -2.1,.1,3.6],[2.1,.1,3.6],a);tri(a,[2.1,.1,3.6],b)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.computeVertexNormals()
  mesh(g,m.stone,geo)
  const studs=group(g,'Tactile warning',0,.139,3.91)
  studs.rotation.x=-Math.atan(.138/1.6)
  for(let i=-2;i<=2;i++) box(studs,m.yellow,i*.566,.003,0,.559,.008,.436)
  for(let i=-19;i<=19;i++)for(let j=-2;j<=2;j++)
    cyl(studs,m.yellow,i*.071,.011,j*.081,.019,.01,.013,6)
}
function streetTile(g,crossing=false) {
  const road=group(g,'Carriageway')
  box(road,m.road,0,.05,0,12,.1,7.2)
  for(const sign of [-1,1]){
    const walk=group(g,sign<0?'North walk':'South walk',0,0,0,sign<0?Math.PI:0)
    box(road,m.stripe,sign*(crossing?4.6:3),.101,0,crossing?2.3:3,.002,.105)
    box(walk,m.stone,0,.051,3.475,12,.102,.25)
    for(const x of [-4.5,4.5]) drain(walk,x,3.477)
    box(walk,m.grout,0,.05,4.8,12,.1,2.4)
    if(crossing) {
      crossingRamp(walk)
      box(walk,m.grout,0,.17,5.6,4.2,.14,.8)
      for(let i=-2;i<=2;i++)box(walk,m.edge,i*.84,.232,5.6,.834,.036,.794)
    }
    for(const side of [-1,1]){
      const start=crossing?2.1:0, count=crossing?4:6, pitch=(6-start)/count
      box(walk,m.grout,side*(start+6)/2,.165,4.81,6-start,.13,2.38)
      for(let i=0;i<count;i++){
        const x=side*(start+(i+.5)*pitch)
        box(walk,m.edge,x,.175,3.69,pitch-.006,.15,.18,.009)
        for(let j=0;j<3;j++){
          box(walk,(i+2*j)%5?m.stone:m.edge,x,.237,4.15+.74*j,pitch-.006,.026,.734)
        }
      }
    }
  }
  if(crossing){
    for(let i=-4;i<=4;i++) box(road,m.stripe,0,.1015,i*.75,2.87,.003,.4)
    for(const s of [-1,1])box(road,m.stripe,2.66*s,.1015,-1.71*s,.3,.003,3.017)
  } else {
    const cover=group(g,'Utility cover',1.4,.102,-2.41)
    cyl(cover,m.iron,0,0,0,.358,.004,.358,32)
    cyl(cover,m.dark,0,.001,0,.335,.004,.335,32)
    for(let i=-5;i<=5;i++)
      box(cover,m.iron,.056*i,.004,0,.021,.003,2*Math.sqrt(.32**2-(.056*i)**2))
    for(const x of [-.2,.2])box(cover,m.dark,x,.006,0,.043,.004,.089)
  }
}
function bench(g) {
  const legs=group(g,'Folded steel runners')
  for(const x of [-.718,.718]){
    for(const z of [-.17,.17]){
      box(legs,m.dark,x,.207,z,.072,.387,.049,.009)
      box(legs,m.iron,x,.012,z,.143,.024,.112,.007)
      for(const dx of [-.053,.053])cyl(legs,m.steel,x+dx,.026,z,.01,.01,.01,6)
    }
    box(legs,m.dark,x,.39,0,.072,.045,.51,.008)
    box(legs,m.dark,x,.619,-.247,.066,.52,.04,.006).rotation.x=-.167
    for(const z of [-.117,.198])box(legs,m.dark,x,.523,z,.038,.245,.035,.005)
    box(legs,m.dark,x,.643,.043,.045,.037,.352,.009)
    box(legs,m.wood,x,.667,.043,.053,.027,.357,.008)
  }
  const seat=group(g,'Iroko seat')
  for(let i=-3;i<=3;i++){
    const z=i*.075
    box(seat,i%3?m.wood:m.end,0,.433,z,1.966,.042,.064,.006)
    for(const x of [-.718,.718])cyl(seat,m.steel,x,.454,z,.005,.002,.005,8)
  }
  const back=group(g,'Reclined back',0,.482,-.197)
  back.rotation.x=-.167
  for(let i=0;i<5;i++){
    const y=.054+i*.076
    box(back,i===2?m.end:m.wood,0,y,0,1.966,.065,.034,.006)
    for(const x of [-.718,.718])cyl(back,m.steel,x,y,.018,.005,.002,.005,8).rotation.x=Math.PI/2
  }
}
function lamp(g) {
  const pole=group(g,'Mast and foundation')
  cyl(pole,m.iron,0,.022,0,.199,.044,.186,24)
  cyl(pole,m.dark,0,.195,0,.123,.363,.093,24)
  cyl(pole,m.brass,0,.378,0,.094,.02,.094,24)
  cyl(pole,m.dark,0,2.854,0,.093,4.944,.056,24)
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3
    cyl(pole,m.steel,Math.sin(angle)*.153,.05,Math.cos(angle)*.153,.013,.016,.013,6)
  }
  box(pole,m.iron,0,.74,.088,.078,.324,.012,.005)
  for(const y of [.602,.88])cyl(pole,m.steel,0,y,.095,.006,.004,.006,6).rotation.x=Math.PI/2
  const head=group(g,'Cantilever luminaire',0,5.25,0)
  box(head,m.dark,0,.026,.446,.121,.096,1.044,.02)
  box(head,m.brass,0,.092,0,.104,.032,.115,.008)
  beam(head,m.dark,[0,-.51,0],[0,0,.656],.029,.023)
  box(head,m.dark,0,0,1.056,.34,.135,.747,.048)
  box(head,m.iron,0,-.066,1.056,.293,.018,.652,.007)
  for(const x of [-.07,.07]){
    box(head,m.diffuser,x,-.08,1.056,.101,.014,.567,.006)
    for(let i=-5;i<=5;i++)box(head,m.steel,x,-.088,1.056+i*.05,.098,.008,.007)
  }
  for(let i=-4;i<=4;i++)box(head,m.iron,i*.024,.071,1.1,.012,.014,.541)
}
function bin(g) {
  const base=group(g,'Waste liner')
  cyl(base,m.iron,0,.033,0,.199,.066,.199,24)
  cyl(base,m.dark,0,.389,0,.202,.658,.203,24)
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12
    box(base,i%4?m.wood:m.end,.207*Math.sin(a),.399,.207*Math.cos(a),.046,.61,.022,.004).rotation.y=a
  }
  const cap=group(g,'Lid')
  cyl(cap,m.dark,0,.706,0,.228,.062,.228,32)
  cyl(cap,m.iron,0,.739,0,.157,.008,.157,32)
  for(const x of [-.191,.191])box(cap,m.dark,x,.792,0,.032,.116,.076,.005)
  cyl(cap,m.dark,0,.852,0,.235,.04,.232,32)
  cyl(cap,m.dark,0,.887,0,.232,.03,.122,32)
}
export const street=[
  ...landscape,
  ['costa-avenue','Avenue · 12 m','Streets',g=>streetTile(g)],
  ['costa-crossing','Pedestrian crossing','Streets',g=>streetTile(g,true)],
  ['costa-bench','Iroko bench','Streets',bench],
  ['costa-lamp','Avenue light','Streets',lamp],
  ['costa-bin','Slatted litter bin','Streets',bin],
]

// Fits either side of the Mirador lot. Recessed joint bed, staggered courses.
function plaza(g) {
  const base=group(g,'Paved court')
  box(base,m.grout,0,.116,0,20,.232,18)
  for(let row=0;row<12;row++){
    for(let i=0;i<10+row%2;i++){
      const x=2*i-9-row%2, half=Math.abs(x)===10
      box(base,(i*11+row)%5?m.sand:m.edge,half?.95*x:x,.241,1.5*row-8.25,
        half?.993:1.993,.018,1.493)
    }
  }
}
street.push(['costa-plaza','Plaza paving','Streets',plaza])
