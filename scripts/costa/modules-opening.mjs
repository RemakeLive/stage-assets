import {m,pi,group,box,cyl,beam,curve} from './villa-kit.mjs'
import {pane,screw,steel,profile} from './modules-kit.mjs'

// The outer returns define a 320 mm wall reveal. Inserts share the same
// 110 mm jambs, 110 mm head and 30 mm threshold (all within the envelope).
function surround(g,w,h) {
  const side=w/2
  for(const s of [-1,1]){
    box(g,m.stone,s*(side-.035),(h-.073)/2,0,.07,h-.073,.32,.004)
    box(g,m.frame,s*(side-.09),(h-.07)/2,0,.04,h-.07,.19,.003)
    for(const z of [-.102,.102])
      box(g,m.brass,s*(side-.083),(h-.073)/2,z,.026,h-.073,.014)
    for(const y of [.148,h-.211])
      screw(g,s*(side-.088),y,.109)
  }
  box(g,m.stone,0,h-.035,0,w,.07,.32,.004)
  box(g,m.frame,0,h-.09,0,w-.14,.04,.19,.003)
  for(const z of [-.102,.102])
    box(g,m.brass,0,h-.083,z,w-.14,.026,.014)
  box(g,m.basalt,0,.012,0,w-.218,.024,.303,.005)
  box(g,m.frame,0,.027,0,w-.219,.006,.215)
}

export function pivotDoor(g) {
  const frame=group(g,'Portal')
  surround(frame,2.4,3)
  // 1.38 m leaf in a 1.405 m clear bay. Both bearings share the leaf axis.
  box(frame,m.frame,.345,1.318,0,.06,2.576,.132,.003)
  box(frame,m.frame,0,2.616,0,2.18,.052,.139,.003)
  pane(frame,0,2.766,0,2.18,.249)
  pane(frame,.7325,1.31,0,.713,2.56)
  for(const y of [.034,2.586]){
    cyl(frame,steel,-.938,y,0,.047,.014,.047,20)
    cyl(frame,m.brass,-.938,y,0,.026,.025,.026,16)
  }
  // A screen shields the fixed sidelight on the exterior face.
  for(const y of [.046,2.57])
    box(frame,m.frame,.732,y,.068,.72,.032,.083)
  for(let i=0;i<7;i++)
    box(frame,i%3?m.oak:m.timber,.436+.099*i,1.31,.069,.032,2.503,.069,.004).rotation.y=.45
  box(frame,m.frame,.342,1.211,.078,.072,.291,.03,.011)
  cyl(frame,m.brass,.342,1.164,.098,.023,.018).rotation.x=pi/2
  box(frame,m.lamp,.342,1.299,.098,.044,.009,.009)
  for(let i=0;i<4;i++)box(frame,m.dark,.342,1.225+.011*i,.096,.046,.004,.008)

  // Rotate PivotLeaf around local Y from 0 to +90 degrees. It opens into -Z.
  const leaf=group(g,'PivotLeaf',-.938,0,0)
  box(leaf,m.walnut,.55,1.312,0,1.38,2.53,.068,.008)
  for(const s of [-1,1]){
    const face=group(leaf,'Face',0,0,s*.035)
    // Matched oak chevrons clipped to the inset, with an unbroken brass stile.
    for(let i=0;i<11;i++){
      const y=.106+.207*i
      for(const d of [-1,1]){
        const x=.392+.458*d
        profile(face,i%3?m.oak:m.timber,[
          [x,y],[x,y+.201],[.392+d*.003,y+.327],[.392+d*.003,y+.126],
        ],s*.006,.012)
      }
    }
    box(face,m.brass,.392,1.309,s*.007,.005,2.482,.014)
    box(face,m.oak,1.051,1.312,s*.006,.341,2.465,.012)
    for(const x of [-.092,.868])
      box(face,m.brass,x,1.312,s*.008,.009,2.473,.014)
    for(const y of [.073,2.547])box(face,m.frame,.55,y,s*.006,1.375,.028,.013)
    const x=1.037
    for(const y of [.619,1.767]){
      cyl(face,m.brass,x,y,s*.022,.034,.023).rotation.x=pi/2
      beam(face,m.brass,[x,y,s*.031],[x,y,s*.096],.016)
      cyl(face,m.brass,x,y,s*.094,.023,.084)
    }
    cyl(face,m.walnut,x,1.193,s*.094,.021,1.07,.021,20)
    cyl(face,m.brass,1.166,1.015,s*.019,.033,.019).rotation.x=pi/2
    cyl(face,steel,1.166,1.015,s*.028,.019,.01).rotation.x=pi/2
    box(face,m.dark,1.166,1.015,s*.034,.005,.023,.004)
  }
}

function sash(g) {
  for(const s of [-1,1]){
    box(g,m.frame,s*.827,1.16,0,.056,2.226,.052,.004)
    box(g,m.frame,0,1.16+s*1.08,0,1.599,.066,.052,.004)
    for(const d of [-1,1]){
      box(g,m.dark,s*.797,1.16,d*.012,.007,2.089,.012)
      box(g,m.dark,0,1.16+s*1.045,d*.012,1.597,.009,.012)
    }
    box(g,m.brass,s*.84,1.16,.026,.005,2.211,.004)
    for(const y of [.089,2.233])screw(g,s*.826,y,.026,.007)
  }
  pane(g,0,1.16,0,1.598,2.095)
}
export function window(g) {
  const frame=group(g,'TwinTrack')
  surround(frame,3.6,2.4)
  for(const z of [-.042,.042]){
    box(frame,steel,0,.035,z,3.379,.012,.016,.003)
    box(frame,m.frame,0,2.281,z,3.379,.017,.014)
  }
  // Pressure cap, two drainage slots per half and an exterior drip.
  box(frame,m.frame,0,.043,.098,3.38,.028,.016)
  box(frame,m.oak,0,.033,.133,3.375,.019,.051,.004)
  for(const x of [-1.468,-.296,.296,1.468])
    box(frame,m.dark,x,.049,.107,.091,.009,.004)
  sash(group(g,'FixedLight',-.834,0,-.042))
  // Slide from +0.834 to -0.834 m on the local X axis.
  const slider=group(g,'SlidingLight',.834,0,.042)
  sash(slider)
  for(const x of [-.629,.629]){
    cyl(slider,steel,x,.059,0,.021,.026).rotation.x=pi/2
    box(slider,steel,x,.083,.029,.151,.041,.006,.003)
    for(const d of [-1,1])screw(slider,x+d*.054,.083,.032,.005)
  }
  box(slider,m.walnut,.827,1.063,.033,.049,.412,.016,.006)
  for(const y of [.892,1.232]){
    box(slider,m.brass,.827,y,.047,.044,.045,.023,.004)
    screw(slider,.827,y,.06,.006)
  }
  curve(slider,m.brass,[[.827,.943,.033],[.827,.943,.091],[.827,.962,.102],
    [.827,1.166,.102],[.827,1.186,.091],[.827,1.186,.033]],.011,20)
  box(slider,m.dark,.827,1.067,-.029,.036,.195,.009,.004)
  box(slider,m.brass,.827,1.067,-.034,.023,.154,.004,.002)
}
