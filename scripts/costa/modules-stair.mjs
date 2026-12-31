import * as T from 'three'
import {m,pi,group,box,cyl} from './villa-kit.mjs'
import {clear,edge,steel,profile} from './modules-kit.mjs'

// Handrail and glass end cuts remain vertical at the landing. Both sloping
// and level runs terminate on the same 900 mm bay and 1050 mm cap datum.
function guard(g,bays,rise=0) {
  const pitch=rise/.3, length=bays*.9
  const shear=new T.Matrix4().set(1,0,0,0,pitch,1,0,0,0,0,1,0,0,0,0,1)
  function rake(mat,x,y,z,w,h,d,radius) {
    box(g,mat,x,y+x*pitch,z,w,h,d,radius).geometry.applyMatrix4(shear)
  }
  const cap=profile(g,m.oak,[
    [-.022,-.028],[.022,-.028],[.031,-.024],[.034,-.016],
    [.034,.016],[.031,.024],[.022,.028],[-.022,.028],
    [-.031,.024],[-.034,.016],[-.034,-.016],[-.031,-.024],
  ],0,length)
  cap.geometry.translate(0,0,-length/2).rotateY(pi/2).applyMatrix4(shear)
  cap.position.set(0,1.022,0)
  rake(m.frame,0,.988,0,length,.019,.041,.004)
  for(const s of [-1,1])rake(m.brass,0,1.014,s*.034,length,.006,.003)
  const clearance=.109+rise/2
  for(let i=0;i<bays;i++){
    const x=(i-(bays-1)/2)*.9
    rake(clear,x,(.989+clearance)/2,0,.888,.989-clearance,.018)
    rake(edge,x,clearance,0,.889,.003,.019)
    for(const s of [-1,1]){
      const xp=x+s*.444
      box(g,edge,xp,(.989+clearance)/2+pitch*xp,0,.003,.989-clearance,.019)
      // Clamp shoes sit at the middle of every third tread.
      const foot=group(g,'Shoe',x+s*.3,pitch*(x+s*.3)+rise/2,0)
      box(foot,m.frame,0,.007,0,.132,.014,.095)
      box(foot,steel,0,.016,0,.124,.005,.084)
      box(foot,m.frame,0,.045,0,.067,.059,.048)
      for(const side of [-1,1]){
        box(foot,m.frame,0,.118,side*.019,.067,.135,.02)
        box(foot,m.brass,0,.18,side*.019,.067,.007,.021)
        cyl(foot,steel,0,.151,side*.031,.01,.006,.01,8).rotation.x=pi/2
        cyl(foot,steel,side*.049,.021,0,.009,.006,.009,6)
      }
    }
  }
}
export function rail(g) {
  guard(group(g,'LaminatedPanels'),2)
}
export function stair(g) {
  // 18 × 180 mm rises / 300 mm goings. Ascend from +Z towards -Z.
  const tread=group(g,'OakTreads'), stringer=group(g,'FoldedSteel',0,0,0,pi/2)
  for(const s of [-1,1]){
    guard(group(g,s<0?'LeftGuard':'RightGuard',s*.602,1.62,0,pi/2),6,.18)
    profile(stringer,m.frame,[[-2.503,.004],[-2.217,.004],[2.683,2.944],[2.683,3.116]],s*.369,.104)
    // Brass stripe follows each folded beam. Bottom plate and head fixing
    // are flush with the 5.4 m footprint.
    profile(stringer,m.brass,[[-2.35,.01],[-2.317,.01],[2.683,3.01],[2.683,3.03]],s*.422,.004)
    box(stringer,m.frame,-2.369,.013,s*.369,.591,.026,.226,.004)
    box(stringer,m.frame,2.689,3.036,s*.369,.022,.264,.213)
    for(const d of [-1,1]){
      for(const x of [-2.588,-2.185])
        cyl(stringer,steel,x,.032,s*.369+d*.085,.012,.012,.012,6)
      for(const y of [2.952,3.115])
        cyl(stringer,steel,2.67,y,s*.369+d*.083,.012,.018,.012,6).rotation.z=pi/2
    }
  }
  for(let i=0;i<18;i++){
    const y=(i+1)*.18, z=2.55-.3*i
    box(tread,m.timber,0,y-.038,z,1.35,.076,.2996,.007)
    box(tread,m.walnut,0,y-.081,z,1.33,.013,.281)
    for(const offset of [.098,.115])
      box(tread,m.brass,0,y-.001,z+offset,1.081,.004,.007)
    box(tread,m.oak,0,y-.055,z+.1485,1.318,.008,.003)
    // Concealed nosing light and steel tread saddles.
    box(tread,m.frame,0,y-.089,z+.108,1.059,.011,.031)
    box(tread,m.lamp,0,y-.096,z+.108,1.021,.005,.017)
    for(const s of [-1,1]){
      const x=s*.369
      box(stringer,m.frame,-z,y-(i ? .151 : .124),x,.075,i ? .132 : .071,.087)
      box(stringer,m.frame,-z,y-.095,x,.245,.016,.198)
      for(const d of [-1,1])
        cyl(stringer,steel,-z+d*.086,y-.107,x,.013,.009,.013,6)
    }
  }
}
