import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import {
  PI,cos,sin,group,box,beam,cyl,cloth,oak,elm,dark,brass,black,
  hide,glow,sp,grid,tube,loft,circle
} from './nido-soft-kit.mjs'

function carcass(g:CostaObject3D,low:CostaDetail) {
  box(g,dark,0,1.309,.014,2.096,2.484,.028)
  box(g,dark,0,.051,.293,2.025,.102,.551)
  for(const x of [-1.029,.071,1.029]) {
    box(g,oak,x,1.323,.311,.042,2.442,.622)
    box(g,elm,x,1.338,.622,.042,2.43,.013)
  }
  for(const y of [.117,2.549])box(g,oak,0,y,.315,2.1,.042,.63)
  for(const [x,w,levels] of [[-.479,1.057,[.518,2.113]],[.55,.915,[.802,1.245,1.686,2.113]]] as const) {
    for(const y of levels) {
      box(g,elm,x,y,.326,w,.039,.591)
      box(g,dark,x,y,.622,w,.019,.014)
      if(low)continue
      box(g,glow,x,y-.024,.555,w-.092,.012,.018)
      for(const s of [-1,1]) beam(g,brass,[x+s*w*.501,y-.031,.44],[x+s*w*.451,y-.031,.44],.012,.012,6)
    }
  }
  beam(g,brass,[-1.016,1.982,.323],[.056,1.982,.323],.016,.016,low?6:14)
  if(!low) for(const x of [-.982,.022]) {
    beam(g,brass,[x-.03,1.982,.323],[x+.03,1.982,.323],.027,.027,10)
  }
  // Three full overlay drawers with recessed leather tab pulls.
  box(g,dark,.55,.459,.269,.9,.645,.487)
  for(let i=0;i<3;i++){
    const y=.244+i*.214
    box(g,oak,.55,y,.543,.896,.204,.077,low?0:.019)
    box(g,hide,.55,y+.037,.589,.113,.113,.024,low?0:.011)
    cyl(g,brass,.55,y+.068,.607,.014,.017,.014,low?6:12).rotation.x=PI/2
  }
}

function garment(g:CostaObject3D,x:number,length:number,tint:import("three").Material,seed:number,low:CostaDetail) {
  const p=group(g,'Hanging garment',x,1.793,.323,.057*sin(seed))
  const bottom=-length,drift=.014*cos(4*seed)
  if(low) {
    cyl(p,brass,0,.114,0,.007,.158,.007,5)
  } else {
    // Brass hook loops up and over the rail. Splayed oak shoulders carry
    // the collar, and the hem stays open at the bottom.
    tube(p,brass,[[0,.036,0],[0,.148,0],[0,.178,.026],[0,.207,.019],
      [0,.214,-.015],[0,.193,-.031],[0,.163,-.018]],.004,15,4)
  }
  for(const s of [-1,1]) beam(p,oak,[0,.043,0],[0,-.065,s*.214],.017,.012,low?5:8)
  const profile=low?
    [[bottom,.046,.253],[-.107,.061,.242],[.028,.043,.085]]:
    [[bottom,.042,.231],[bottom+.029,.047,.236],[bottom+.093,.051,.23],
      [bottom*.53,.042,.213],[-.169,.056,.218],[-.082,.06,.209],
      [-.033,.057,.162],[.023,.041,.069],[.061,.038,.062]]
  const rings=profile.map(([h,w,d])=>circle(low?10:20,a=>{
    const drop=Math.max(0,-h/length)
    return [w*sp(sin(a),.661)+drop*(.012*sin(6*a+seed)*sin(a)**2+drift),
      h+.013*drop*cos(5*a+seed),d*sp(cos(a),.673)+.003*sin(a*5+seed)]
  }))
  loft(p,tint,rings,false)
  if(!low) {
    for(const s of [-1,1]) {
      const sleeveLength=seed%2?.326:length*.627
      const sleeve=[[-sleeveLength,.039,.219,.051],[-sleeveLength+.038,.041,.227,.057],
        [-.174,.045,.241,.049],[-.097,.053,.222,.05],[-.056,.047,.184,.042]]
      loft(p,tint,sleeve.map(([y,w,d,r])=>circle(10,a=>
        [w*sin(a)+.013*cos(5*y+seed),y,s*(d+.011*sin(seed+y*9))+r*cos(a)])),false)
      // Folded collar points on the front.
      grid(p,tint,2,2,(u,v)=>[.019+u*.038+.018*v,
        .061-.095*v+.028*v*u,s*(.038+.045*u+.041*v)])
    }
    if(seed===6) {
      box(p,tint,.061,-.441,0,.008,.833,.029)
      for(let i=0;i<7;i++)beam(p,brass,[.063,-.09-i*.115,0],[.071,-.09-i*.115,0],.007,.007,6)
    }
  }
}

function folded(g:CostaObject3D,x:number,y:number,z:number,n:number,w:number,low:CostaDetail) {
  const colors=[cloth.toast,cloth.cream,cloth.sage,cloth.ink,cloth.clay,cloth.teal]
  for(let j=0;j<n;j++){
    const shade=colors[Math.abs(Math.floor(29*x)+j)%colors.length]
    const p=group(g,'Folded shirt',x+.008*cos(j*11),y+.043+j*.086,z,.043*sin(j*7))
    box(p,shade,0,0,0,w,.088,.384,low?0:.039)
    if(!low)box(p,shade,0,.012,.191,w*.904,.016,.016,.007)
  }
}

function boxSet(g:CostaObject3D,x:number,y:number,z:number,w:number,h:number,low:CostaDetail) {
  box(g,cloth.toast,x,y+h*.5,z,w,h,.422,low?0:.02)
  box(g,cloth.oat,x,y+h-.013,z,w+.011,.054,.434,low?0:.016)
  box(g,hide,x,y+h*.46,z+.217,.171,.079,.021)
  box(g,brass,x,y+h*.46,z+.231,.098,.024,.016)
}

function shoes(g:CostaObject3D,low:CostaDetail) {
  for(let i=0;i<4;i++){
    const p=group(g,'Loafer',-.903+.146*i,.138,.359,.051*cos(i*4))
    box(p,dark,0,.019,0,.134,.038,.316,low?0:.018)
    const profile=[[0,.068,.151],[.048,.067,.149],[.059,.057,.133],[.091,.056,.077]]
    const rings=profile.map(([h,w,d])=>circle(low?8:14,a=>
      [w*sp(sin(a),.761),.023+h-Math.max(0,cos(a))*h*.29,
        d*sp(cos(a),.634)+d-.151]))
    loft(p,i>1?black:hide,rings)
    if(!low) {
      box(p,brass,0,.091,.028,.099,.012,.019)
      box(p,dark,0,.125,-.089,.091,.026,.092,.011)
    }
  }
}

function tote(g:CostaObject3D,low:CostaDetail) {
  const p=group(g,'Leather tote',.554,1.706,.323,.074)
  const section=[[.18,.089,0],[.234,.097,.041],[.25,.102,.196],[.222,.091,.246]]
  loft(p,hide,section.map(([w,d,h])=>circle(low?10:18,a=>
    [w*sp(sin(a),.533),h,d*sp(cos(a),.439)])))
  for(const s of [-1,1]) {
    tube(p,hide,[[-.119,.201,s*.095],[-.094,.329,s*.052],[0,.357,s*.039],
      [.102,.328,s*.044],[.119,.201,s*.095]],.012,low?7:16,low?4:6)
    for(const x of [-.119,.119]) cyl(p,brass,x,.207,s*.099,.013,.029,.013,low?5:10).rotation.x=PI/2
  }
}

export function wardrobe(root:CostaGroup,low:CostaDetail=false) {
  carcass(group(root,'Oak joinery and rail'),low)
  const clothes=group(root,'Shirts and coats')
  const colors=[cloth.ink,cloth.toast,cloth.cream,cloth.clay,cloth.sage,cloth.teal,cloth.cream]
  for(let i=0;i<7;i++) garment(clothes,-.913+i*.141,[1.098,.806,.713,.699,.932,1.142,.934][i],colors[i],i,low)
  const goods=group(root,'Shelved accessories')
  for(const [x,y,n] of [[.339,.822,3],[.772,.822,4],[.385,1.265,4],[.779,1.265,2]] as const) {
    folded(goods,x,y,.344,n,.343,low)
  }
  boxSet(goods,-.748,2.133,.331,.433,.255,low)
  boxSet(goods,-.228,2.133,.331,.453,.255,low)
  boxSet(goods,.554,2.133,.326,.711,.29,low)
  boxSet(goods,-.192,.138,.351,.339,.221,low)
  shoes(goods,low)
  tote(goods,low)
}
