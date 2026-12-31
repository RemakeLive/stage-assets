// A photovoltaic cargo-cycle rental point, with two offset locking bays.
import {T,group,mesh,box,cyl,beam,pi,m,pale,oxide,ink,amber,metal,opal,cream,
  brass,sun,mint,aqua,black,glass,signFace,disc,ring,stroke} from './patio-east-kit.mjs'
import {tube,sheet,series} from './transit-kit.mjs'

function symbol(g,x,y,z,size) {
  const p=group(g,'Cycle symbol',x,y,z)
  p.scale.setScalar(size)
  for(const s of [-1,1])ring(p,opal,s*.467,-.07,0,.319,.071,22)
  for(const [x,y,u,v] of [[-.467,-.07,-.249,.349],[-.467,-.07,-.02,-.07],
    [-.249,.349,-.02,-.07],[-.249,.349,.264,.349],[.264,.349,-.02,-.07],
    [.467,-.07,.17,.56],[.17,.56,.38,.56],[-.312,.383,-.168,.383]])
    stroke(p,opal,x,y,u,v,0,.071,.014)
}
function terminal(g,lite) {
  const panel=group(g,'Rental kiosk',-2.644,0,-.23)
  box(panel,ink,0,.052,0,1.134,.104,.578)
  box(panel,oxide,0,1.133,0,1.056,2.071,.412,lite?0:.049)
  box(panel,sun,0,1.957,.001,1.069,.418,.449,lite?0:.042)
  box(panel,ink,0,1.932,.224,.98,.342,.027)
  if(lite!=='distant')symbol(panel,0,1.918,.243,.279)
  box(panel,metal,0,1.312,.221,.91,.794,.078,lite?0:.024)
  box(panel,signFace,0,1.326,.266,.867,.738,.029)
  box(panel,ink,0,.816,.217,.894,.154,.183)
  box(panel,aqua,-.184,.818,.314,.313,.017,.012)
  if(lite==='distant')return
  // Draw the rental catchment diagram from transit paths and station nodes.
  const map=group(panel,'Route map',-.126,1.356,.283)
  box(map,pale,0,0,0,.53,.571,.01)
  const routes=[
    [[-.188,-.232],[-.188,-.011],[-.051,.127],[.188,.127],[.188,.232]],
    [[-.223,.194],[-.084,.194],[.089,.026],[.089,-.188],[.203,-.188]]]
  if(!lite)for(const s of [-1,1])for(let i=0;i<4;i++) {
    const u=s*(i+.5)*.064
    box(map,metal,u,0,.006,.004,.561,.002)
    box(map,metal,0,u,.006,.527,.004,.002)
  }
  for(const [i,path] of routes.entries()){
    for(let j=1;j<path.length;j++)
      stroke(map,i===0?oxide:m.clay,...path[j-1],...path[j],.014+i*.005,.02,.004)
    if(!lite)for(const p of path)disc(map,ink,...p,.023,.022,.008,12)
  }
  for(let i=0;i<5;i++) {
    box(panel,i===4?sun:aqua,.273,1.556-i*.1,.287,.196,i===4?.087:.016,.009)
    if(!lite)box(panel,metal,.246,1.526-i*.1,.288,.141,.008,.006)
  }
  box(panel,amber,0,.409,.211,.808,.527,.036)
  if(lite)return
  for(let i=-5;i<=5;i++)box(panel,ink,i*.068,.409,.234,.016,.487,.01)
  for(const x of [.139,.246,.353])disc(panel,x===.353?sun:metal,x,.814,.317,.036,.019)
  for(const s of [-1,1])box(panel,metal,.508*s,.771,.189,.036,1.344,.053)
  // Upper hood, drip, card slot, directional markers and tactile buttons.
  box(panel,oxide,0,1.744,.304,1.053,.064,.274)
  box(panel,aqua,0,1.708,.407,.916,.012,.016)
  box(panel,ink,-.244,1.023,.294,.284,.037,.016)
  for(let j=-1;j<=1;j++)box(panel,mint,-.244+j*.081,1.028,.305,.036,.008,.007)
}

function lockBay(parent,x,lite){
  const g=group(parent,'Charging rail',x,0,-.07)
  const far=lite==='distant'
  // Side lock and steel protection skid leave the central loading area free.
  for(const s of [-1,1]){
    const z=.716*s
    box(g,ink,0,.023,z,.241,.046,.247)
    box(g,oxide,0,.465,z,.133,.848,.173,lite?0:.018)
    box(g,sun,0,.876,z,.143,.071,.177)
    if(!lite)for(const dx of [-.091,.091])for(const dz of [-.093,.093])
      cyl(g,metal,dx,.05,z+dz,.012,.013,.013,6)
  }
  box(g,ink,0,.751,0,.083,.128,1.32)
  box(g,metal,0,.326,0,.046,.073,1.336)
  box(g,opal,0,.807,.807,.068,.072,.012)
  box(g,ink,0,.964,.614,.225,.166,.427,lite?0:.022)
  box(g,mint,0,1.047,.614,.181,.008,.367)
  if(far)return
  for(const z of [-.21,.13])box(g,metal,.095,.706,z,.16,.257,.047)
  box(g,ink,.162,.704,-.036,.103,.16,.306)
  box(g,aqua,.22,.697,-.029,.019,.043,.217)
  box(g,oxide,0,.967,.831,.161,.093,.023)
  disc(g,opal,0,.967,.849,.032,.017,10)
  if(!lite){
    tube(g,black,[[.09,.952,.432],[.238,.853,.322],[.251,.565,.295],
      [.211,.476,.144],[.165,.581,.027]],.015,12,6)
    for(let i=0;i<4;i++)box(g,ink,0,1.056,.497+i*.07,.122,.012,.023)
  }
}

export function rental(root,lite=false){
  const g=group(root,'Photovoltaic awning')
  const sky=lite==='distant'
  for(const x of [-3.211,-1.633,.896,3.199]){
    box(g,ink,x,.047,-1.27,.324,.094,.361)
    box(g,oxide,x,1.247,-1.27,.157,2.358,.186)
    box(g,amber,x,1.181,-1.156,.119,2.152,.052)
    box(g,ink,x,2.415,-.09,.121,.182,2.944)
    if(!sky){
      beam(g,oxide,[x,1.743,-1.263],[x,2.415,.106],.063,.039,lite?5:10)
      beam(g,metal,[x,2.217,-1.185],[x,2.399,.689],.019)
    }
  }
  box(g,ink,0,2.533,-.087,6.848,.104,3.039)
  box(g,sun,0,2.52,1.453,6.854,.225,.079)
  box(g,opal,0,2.384,1.337,6.682,.034,.039)
  box(g,oxide,0,2.616,-.09,6.633,.076,2.948)
  if(!sky){
    for(let i=-3;i<=3;i++)box(g,metal,i*1.091,2.656,-.09,.024,.032,2.916)
    for(let j=-1;j<=1;j++)box(g,metal,0,2.657,-.09+j*.964,6.609,.034,.023)
    if(!lite) {
      for(let i=-8;i<=8;i++)box(g,amber,0,2.314,-.098+i*.162,6.713,.031,.086)
      for(let i=-5;i<=5;i++)box(g,opal,i*.545,2.515,1.498,.276,.024,.012)
    }
    box(g,glass,0,1.341,-1.366,6.323,1.738,.021)
    box(g,amber,0,.426,-1.375,6.449,.124,.091)
    box(g,ink,0,2.213,-1.375,6.446,.064,.062)
    for(const x of [-.368,2.062]) {
      const way=group(g,'Dock availability',x,1.689,-1.297)
      box(way,oxide,0,0,0,1.021,.493,.057)
      for(const s of [-1,1])box(way,metal,.372*s,.341,-.044,.042,.355,.042)
      symbol(way,-.16,-.032,.047,.373)
      disc(way,aqua,.316,0,.045,.091,.013,12)
    }
  }
  const docks=group(root,'Checkout and key posts')
  terminal(docks,lite)
  lockBay(docks,-1.365,lite)
  lockBay(docks,1.134,lite)
}

// Electric-assist reverse trike. The front axle is mounted under a wooden
// cargo tub with an independent steering pivot and a pair of 20-inch wheels.
function wheel(g,x,r,z,lite,rear=false){
  const sky=lite==='distant'
  const n=sky?12:lite?16:32,profile=sky?3:lite?4:7
  const frame=group(g,'Wheel',x,r,z)
  mesh(frame,black,new T.TorusGeometry(r-.034,.034,profile,n),0,0,0)
  disc(frame,metal,0,0,0,.049,.092,lite?6:14)
  if(sky)return
  mesh(frame,metal,new T.TorusGeometry(r-.066,.013,lite?3:6,n),0,0,0)
  for(let i=0;i<(lite?5:16);i++){
    const a=i*2*pi/(lite?5:16)
    beam(frame,metal,[.03*Math.cos(a+.487),.03*Math.sin(a+.487),i%2?.038:-.038],
      [(r-.066)*Math.cos(a),(r-.066)*Math.sin(a),0],lite?.005:.002,undefined,lite?3:4)
  }
  if(!lite){
    for(const s of [-1,1]){
      mesh(frame,cream,new T.TorusGeometry(r-.036,.0035,4,32),0,0,.034*s)
      disc(frame,ink,0,0,.05*s,.036,.015)
      disc(frame,brass,0,0,.066*s,.015,.021,6)
    }
    // Half-shell wheel guards follow the exact local tyre profile.
    sheet(frame,oxide,series(18,.147,rear?3.192:2.968),[[-.052,.007],[-.043,.022],[.043,.022],[.052,.007]],
      (a,[dz,dr])=>[(r+dr)*Math.cos(a),(r+dr)*Math.sin(a),dz])
    for(const a of [.568,2.616]){
      beam(frame,metal,[0,0,z<0?.052:-.052],
        [r*Math.cos(a),r*Math.sin(a),z<0?.039:-.039],.006)
      box(frame,sun,.66*r*Math.cos(a),.66*r*Math.sin(a),0,.054,.018,.021).rotation.z=a
    }
  }
}

function cargo(g,lite){
  const far=lite==='distant'
  box(g,ink,.583,.253,0,1.077,.087,.71)
  box(g,amber,.584,.304,0,1.087,.04,.724)
  beam(g,ink,[.689,.261,-.452],[.689,.261,.452],.039)
  box(g,oxide,.596,.373,0,1.086,.131,.682)
  // Forward-facing reflector blade with a recessed wheel-house stripe.
  box(g,oxide,1.158,.594,0,.026,.087,.615)
  box(g,cream,1.172,.593,0,.01,.038,.576)
  box(g,sun,1.181,.593,0,.009,.045,.236)
  if(!lite){
    // Hinged drop panel. A rolled waxed cover is secured by leather ties.
    const mat=m.moss
    disc(g,mat,.157,.766,0,.071,.601,18)
    for(const s of [-1,1]){
      disc(g,m.walnut,.157,.766,.191*s,.074,.037,14)
      box(g,brass,.142,.841,.191*s,.029,.014,.044)
      for(const y of [.461,.728]){
        beam(g,brass,[1.169,y,.342*s],[1.186,y,.342*s],.015,.015,8)
      }
      disc(g,ink,1.175,.476,.125*s,.022,.115,12)
    }
    for(let i=0;i<5;i++)box(g,black,.599,.447,.116*(i-2),1.027,.014,.019)
  }
  const n=lite?1:4
  for(const s of [-1,1]){
    for(let j=0;j<n;j++){
      const y=.438+(j+.5)*.366/n
      box(g,j%2?m.timber:amber,.596,y,.346*s,1.074,.366/n-.005,.025)
      box(g,j%2?amber:m.timber,.596+.543*s,y,0,.025,.366/n-.005,.681)
    }
    box(g,oxide,.595,.821,.349*s,1.135,.047,.042)
    box(g,oxide,.596+.545*s,.821,0,.041,.047,.679)
    for(const q of [-1,1]){
      box(g,ink,.596+.545*q,.593,.34*s,.052,.459,.062)
      if(!lite)for(const y of [.447,.772])disc(g,brass,.596+.545*q,y,.373*s,.014,.008,8)
    }
    if(far)continue
    box(g,oxide,.627,.679,.363*s,.393,.191,.021)
    const mark=group(g,'Cargo emblem',.627,.68,.378*s,s>0?0:pi)
    symbol(mark,0,0,.002,.152)
    beam(g,ink,[1.153,.404,.244*s],[1.186,.404,.244*s],.056,.058,lite?6:16)
    beam(g,opal,[1.184,.404,.244*s],[1.191,.404,.244*s],.046,.048,lite?6:16)
    if(!lite){
      for(const q of [-1,1])box(g,metal,.367+q*.131,.819,.391*s,.033,.026,.058)
      box(g,ink,.367,.819,.423*s,.303,.029,.031)
    }
  }
}

function rider(g,lite){
  const a=[-.462,.286,0],b=[-.633,.831,0],c=[-.013,.747,0]
  const sky=lite==='distant'
  const n=lite?5:10
  beam(g,sun,a,b,.026,.025,n)
  beam(g,sun,a,[-.037,.446,0],.046,.039,n)
  beam(g,sun,[-.037,.446,0],c,.035,.033,n)
  beam(g,metal,b,[-.661,.902,0],.018,.018,n)
  // The steering post carries the tub via the low cross-member.
  beam(g,ink,[-.037,.446,0],[.016,.242,0],.036,.037,n)
  beam(g,ink,[.007,.242,0],[.179,.255,0],.039,.039,n)
  cyl(g,metal,.017,.26,0,.056,.041,.056,n)
  box(g,black,-.679,.932,0,.239,.063,.163,lite?0:.031)
  box(g,black,-.529,.554,0,.101,.366,.092,lite?0:.031).rotation.z=.303
  beam(g,ink,c,[-.041,.996,0],.025,.022,n)
  beam(g,ink,[-.041,.987,-.326],[-.041,.987,.326],.016,.016,n)
  for(const s of [-1,1]){
    const hub=[-.874,.34,s*.062]
    beam(g,sun,a,hub,.017,.012,n)
    beam(g,sun,b,hub,.011,.01,n)
    beam(g,black,[-.041,.987,.211*s],[-.081,1.014,.349*s],.024,.022,n)
  }
  if(sky)return
  disc(g,ink,-.462,.286,0,.091,.112,lite?8:20)
  disc(g,brass,-.462,.286,.059,.074,.009,lite?8:18)
  for(const s of [-1,1]){
    const end=[-.462+s*.124,.286-.083*s,s*.09]
    beam(g,metal,[-.462,.286,s*.064],end,.016,.012,n)
    box(g,black,end[0],end[1],s*.139,.082,.019,.101)
    beam(g,black,[-.874,.34+s*.042,.058],[-.462,.286+s*.092,.058],.006,.006,n)
  }
  if(lite)return
  for(const s of [-1,1]){
    box(g,sun,-.462+s*.124,.288-.083*s,s*.178,.024,.012,.015)
    beam(g,metal,[-.05,.994,s*.17],[.013,.992,s*.288],.009,.007)
    tube(g,black,[[.012,.984,s*.215],[.045,.811,s*.194],[-.017,.655,s*.126],[.001,.52,s*.023]],.006,10,5)
  }
  cyl(g,brass,-.037,1.029,.133,.03,.055,.028,12)
  box(g,ink,-.055,1.031,0,.094,.048,.126,.009)
  box(g,aqua,-.055,1.057,0,.078,.007,.088)
  box(g,sun,-.528,.568,.047,.058,.128,.006).rotation.z=.303
  box(g,m.clay,-1.229,.393,0,.033,.068,.058,.013)
  beam(g,metal,[-1.224,.39,0],[-1.193,.397,0],.022)
  for(const s of [-1,1]){
    const z=.093*s
    tube(g,ink,[[-.872,.351,.064*s],[-1.016,.684,z],[-.971,.733,z],[-.664,.731,z]],.009,10,6)
    beam(g,metal,[-.658,.728,z],[-.649,.756,0],.01)
  }
  for(let i=0;i<4;i++)beam(g,metal,[-.971+.093*i,.733,-.095],[-.971+.093*i,.733,.095],.007)
}

export function trike(root,lite=false){
  wheel(root,-.874,.34,0,lite,true)
  for(const s of [-1,1])wheel(root,.689,.261,.442*s,lite)
  cargo(group(root,'Cargo bed'),lite)
  rider(group(root,'Electric drivetrain'),lite)
}
