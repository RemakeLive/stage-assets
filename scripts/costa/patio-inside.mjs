import {m,group,box,beam,cyl,pi,globe,books,vase,artwork,lathe} from './villa-kit.mjs'
import {stone,teal,terracotta} from './patio-upper-kit.mjs'

function lantern(g,x,z,h,r,lite){
  cyl(g,m.frame,x,(3.79+h)/2,z,.008,3.79-h)
  cyl(g,m.brass,x,3.762,z,.061,.056)
  cyl(g,m.brass,x,h+.051,z,r*.83,.026)
  if(lite)return cyl(g,m.lamp,x,h-.082,z,r,.24)
  lathe(g,m.lamp,x,h,z,[[0,.05],[r*.74,.05],[r,.014],[r,-.14],[r*.74,-.167],[0,-.167]],24)
  for(let i=0;i<12;i++){
    const a=i*pi/6
    beam(g,m.oak,[x+.74*r*Math.cos(a),h+.056,z+.74*r*Math.sin(a)],
      [x+r*1.04*Math.cos(a),h-.14,z+r*1.04*Math.sin(a)],.007)
  }
}
// A key cabinet, bench and hanging opal cluster share the foyer centreline.
function concierge(root,lite){
  const g=group(root,'Foyer')
  const post=group(g,'Mail room',-3.89,0,-5.09,pi/2)
  box(post,m.walnut,0,1.895,.054,4.18,3.79,.112)
  if(!lite)for(let i=0;i<48;i++)box(post,m.oak,-2.06+i*.087,1.895,.13,.038,3.79,.056)
  box(post,teal,0,1.42,.217,3.45,1.29,.16)
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    const x=(i-3.5)*.421,y=.98+j*.298
    box(post,i%3===j%4?m.timber:m.oak,x,y,.299,.412,.29,.04)
    box(post,m.dark,x,y+.051,.321,.326,.036,.008)
    if(lite)continue
    box(post,m.brass,x,y+.077,.336,.341,.008,.031)
    box(post,m.bone,x-.072,y-.058,.323,.14,.04,.006)
    cyl(post,m.brass,x+.123,y-.057,.331,.022,.026,.022,10).rotation.x=pi/2
  }
  box(post,m.lamp,0,2.051,.307,3.402,.02,.02)
  box(post,stone,0,.689,.313,3.611,.078,.51)
  const seat=group(g,'Waiting alcove',3.894,0,-4.35,-pi/2)
  box(seat,m.art,0,1.895,.021,3.648,3.79,.041)
  for(const x of [-1.31,1.31])box(seat,m.walnut,x,.186,.354,.148,.372,.59)
  box(seat,m.timber,0,.337,.327,3.05,.071,.695)
  for(const x of [-.997,0,.997]){
    box(seat,m.rust,x,.423,.378,.989,.144,.592,lite?0:.065)
    box(seat,m.canvas,x,.701,.152,.981,.439,.147,lite?0:.06).rotation.x=-.12
    if(!lite)artwork(seat,x,1.801,.065,.835,1.289,Number(x!==0))
  }
  for(let i=0;i<7;i++){
    const a=i*2.4
    lantern(g,.84*Math.sin(a),-5.035+.84*Math.cos(a),2.682+i*.131,.189,lite)
  }
  if(!lite){
    for(const z of [-2.83,-5.88]){
      globe(g,3.581,2.57,z,.144)
      beam(g,m.brass,[3.89,2.57,z],[3.581,2.57,z],.024)
    }
    vase(g,3.221,0,-3.005,terracotta,1.94,7)
  }
}

function library(root,lite){
  const g=group(root,'Biblioteca')
  const shelf=(x,z,n,yaw)=>{
    const s=group(g,'Bookcase',x,0,z,yaw)
    box(s,m.walnut,0,1.417,0,n*1.12,2.834,.075)
    for(let i=0;i<=n;i++)box(s,m.oak,(i-n/2)*1.12,1.417,.174,.048,2.834,.364)
    for(let j=0;j<=6;j++){
      const y=.41*j+.287
      box(s,m.timber,0,y,.182,n*1.12,.043,.391)
      if(j===6)break
      for(let i=0;i<n;i++){
        const col=(i+.5-n/2)*1.12
        const tones=[m.blue,terracotta,m.umber,m.linen,m.moss,teal,m.canvas]
        const phase=j*71+i*19
        if(lite){box(s,tones[phase%7],col,y+.18,.178,.957,.32,.234);continue}
        if((i+5*j)%7===0){
          books(s,col-.242,y+.022,.224,4)
          vase(s,col+.216,y+.022,.232,m.bone,.848)
          continue
        }
        for(let k=0;k<12;k++){
          const a=phase+41*k,h=.24+.095*Math.cos(a)**2
          const px=col+(k-5.5)*.074,pz=.307+.021*Math.sin(a)
          box(s,tones[a%7],px,y+.022+h/2,pz-.117,.071,h,.234)
          if(k%3)box(s,m.brass,px,y+.085,pz+.002,.059,.009,.005)
        }
      }
    }
    box(s,m.lamp,0,2.805,.364,n*1.12,.029,.028)
  }
  shelf(-11.746,-9.342,7,pi/2)
  shelf(-7.75,-13.723,6,0)
  const reading=group(g,'Reading wall',-4.133,0,-9.856,-pi/2)
  box(reading,teal,0,1.4,.019,6.408,2.8,.034)
  for(let j=-1;j<=1;j++){
    if(!lite)artwork(reading,j*1.605,1.72,.047,1.258,1.47,j===0)
    box(reading,m.walnut,j*1.605,.193,.428,1.609,.386,.827)
    box(reading,m.canvas,j*1.605,.433,.452,1.583,.152,.769,lite?0:.055)
    box(reading,m.moss,j*1.605,.764,.172,1.583,.689,.202,lite?0:.093)
    const x=-5.69,z=-9.856+1.605*j
    cyl(g,m.frame,x,.376,z,.037,.749)
    cyl(g,m.frame,x,.027,z,.231,.054)
    cyl(g,stone,x,.742,z,.419,.045,.419,24)
    if(!lite)books(g,x,.764,z,2,.2)
    lantern(g,x,z,1.892,.232,lite)
  }
  const table=group(g,'Display table',-8.706,0,-7.894)
  box(table,m.walnut,0,.358,0,.851,.716,2.767)
  box(table,stone,0,.75,0,1.198,.068,3.08,lite?0:.025)
  for(const j of [-1,0,1]){
    lantern(g,-8.706,-7.894+j,2.226,.246,lite)
    if(!lite)for(const s of [-1,1])books(table,s*.261,.784,j*.827,3+j,s*.209)
  }
}
export const patioInside=[
  ['costa-patio-post','Patio Sur · concierge and lanterns','Furniture',concierge,{height:0}],
  ['costa-patio-library','Patio Sur · reading salon','Furniture',library,{height:0}],
]
