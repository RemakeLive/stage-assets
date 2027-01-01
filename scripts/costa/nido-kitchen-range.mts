import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import * as T from 'three'
import {m,pi,group,mesh,box,cyl,lathe,curve} from './villa-kit.mjs'
import {steel,enamel,profile} from './modules-kit.mjs'
import {oak,green,brass,ivory,celadon,casework,plinth,drawer,highDoor,splash,display} from './nido-kitchen-kit.mjs'

function storage(root:CostaGroup,g:CostaObject3D,compact:CostaDetail){
  plinth(g,1.2)
  casework(g,1.2,.106,.874,.617)
  box(g,oak,0,.486,.314,.022,.742,.579)
  box(g,ivory,0,.892,.33,1.2,.036,.66)
  box(g,brass,0,.869,.639,1.199,.009,.034)
  for(const s of [-1,1]){
    const x=.3*s,side=s<0?'Left':'Right'
    drawer(root,'Stockpot'+side,x,.107,.472,.6,compact,true)
    drawer(root,'Pans'+side,x,.472,.689,.6,compact)
    const tray=drawer(root,'Utensils'+side,x,.689,.866,.6,compact)
    if(compact)continue
    for(let k=-2;k<=2;k++)box(tray,oak,k*.088,.008,-.301,.009,.083,.495)
    if(s>0)continue
    for(let k=0;k<4;k++){
      const x=(k-1.5)*.088
      box(tray,steel,x,-.03,-.238,.013,.009,.179,.003)
      const spoon=mesh(tray,steel,new T.SphereGeometry(1,8,5),x,-.029,-.354)
      spoon.scale.set(.027,.007,.044)
    }
  }
}

function extractor(g:CostaObject3D,compact:CostaDetail) {
  splash(g,1.2,compact)
  box(g,celadon,0,1.846,.015,1.199,.417,.027)
  casework(g,1.2,2.042,2.52,.337)
  for(const x of [-.3,.3])highDoor(g,x,.6,2.042,2.52,compact)
  box(g,green,0,1.941,.165,.546,.217,.274)
  const hood=group(g,'Folded extractor',0,1.646,0,pi/2)
  profile(hood,green,[[-.528,.072],[-.295,.275],[-.032,.275],[-.032,.072]],0,.963)
  box(g,brass,0,1.699,.281,.991,.066,.507,compact?0:.012)
  box(g,green,0,1.694,.538,.969,.045,.024,compact?0:.007)
  box(g,enamel,0,1.659,.279,.967,.018,.462)
  for(const x of [-.405,.405]){
    cyl(g,steel,x,1.645,.394,.046,.013,.046,compact?8:16)
    cyl(g,m.lamp,x,1.638,.394,.036,.009,.036,compact?8:16)
  }
  for(let j=-2;j<=2;j++)
    cyl(g,j===1?m.lamp:brass,j*.043,1.697,.553,.011,.009,.011,compact?6:12).rotation.x=pi/2
  for(const s of [-1,1]){
    box(g,steel,s*.167,1.648,.263,.318,.012,.344)
    if(!compact){
      for(let k=0;k<14;k++)box(g,enamel,s*.167,1.641,.121+.022*k,.301,.005,.011)
      box(g,brass,s*.167,1.635,.394,.092,.011,.017)
    }
  }
  if(!compact){
    for(let k=-10;k<=10;k++)box(g,enamel,k*.021,1.978,.303,.011,.067,.006)
    for(const s of [-1,1]){
      // Deep wall returns exposed beside the central flue.
      box(g,oak,s*.453,1.945,.141,.293,.021,.224)
      box(g,brass,s*.453,1.955,.254,.293,.018,.012)
    }
  }
}

function wok(g:CostaObject3D,compact:CostaDetail){
  const burner=group(g,'Brass crown burner',-.279,.927,.319)
  const n=compact?12:28
  cyl(burner,m.frame,0,.009,0,.149,.018,.126,n)
  cyl(burner,brass,0,.021,0,.096,.024,.096,n)
  cyl(burner,enamel,0,.034,0,.084,.014,.084,n)
  for(let i=0;i<6;i++){
    const grate=group(burner,'Trivet',0,0,0,i*pi/3)
    profile(grate,enamel,[[.111,.039],[.156,.03],[.167,0],[.184,0],[.177,.055],[.111,.055]],0,.017)
  }
  if(!compact){
    for(let i=0;i<32;i++){
      const a=pi*i/16
      box(burner,enamel,.095*Math.cos(a),.027,.095*Math.sin(a),.007,.012,.007).rotation.y=-a
    }
    mesh(burner,enamel,new T.TorusGeometry(.171,.007,6,36),0,.022,0).rotation.x=pi/2
  }
  const dial=group(g,'Flame dial',-.331,.926,.551)
  cyl(dial,brass,0,.016,0,.032,.031,.033,n)
  box(dial,enamel,0,.032,0,.062,.013,.017,compact?0:.004).rotation.y=.426
}

function induction(g:CostaObject3D,compact:CostaDetail){
  box(g,steel,0,.914,.334,.946,.009,.539,compact?0:.004)
  box(g,enamel,0,.922,.334,.937,.008,.526,compact?0:.003)
  wok(g,compact)
  for(const [x,z,r] of [[.031,.21,.104],[.031,.444,.099],[.301,.296,.132]] as const){
    const ring=group(g,'Induction zone',x,.927,z)
    for(const radius of compact?[r]:[r,r-.009]){
      mesh(ring,steel,new T.RingGeometry(radius-.003,radius,compact?16:36),0,0,0).rotation.x=-pi/2
    }
    for(const a of [0,pi/2])box(ring,steel,0,0,0,.038,.002,.003).rotation.y=a
  }
  for(let i=0;i<3;i++){
    const x=.174+.091*i
    box(g,steel,x,.927,.554,.071,.003,.009)
    if(!compact){
      for(let j=0;j<4;j++)
        box(g,m.frame,x+(j-1.5)*.014,.929,.554,.003,.002,.01)
      const readout=group(g,'Power',x,.928,.51)
      readout.rotation.x=-pi/2
      display(readout,0,0,0,'0',false,.013)
    }
  }
}

function kettle(g:CostaObject3D,compact:CostaDetail) {
  const pot=group(g,'Stovetop kettle',-.279,.982,.319,.284)
  const n=compact?10:28
  lathe(pot,celadon,0,0,0,[[0,0],[.125,0],[.146,.032],[.146,.082],[.114,.133],[.071,.148],[0,.148]],n)
  cyl(pot,brass,0,.147,0,.083,.011,.082,n)
  cyl(pot,oak,0,.166,0,.021,.031,.026,n)
  for(const s of [-1,1]){
    cyl(pot,brass,.127*s,.1,0,.022,.034,.022,n).rotation.z=pi/2
    curve(pot,brass,[[.131*s,.104,0],[.131*s,.202,0],[.099*s,.263,0],[.053*s,.271,0]],.009,compact?4:10)
  }
  cyl(pot,oak,0,.271,0,.017,.142,.017,n).rotation.z=pi/2
  const spout=group(pot,'Pour',0,.076,.118)
  spout.rotation.x=.664
  cyl(spout,celadon,0,.064,0,.041,.144,.02,n)
  cyl(spout,brass,0,.135,0,.024,.013,.022,n)
  cyl(spout,enamel,0,.142,0,.017,.005,.017,n)
}

export function range(root:CostaGroup,compact:CostaDetail=false){
  const g=group(root,'HybridRange')
  storage(root,g,compact)
  extractor(g,compact)
  induction(g,compact)
  kettle(g,compact)
}
