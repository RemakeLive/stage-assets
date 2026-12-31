// Alto's terrace fits the 18 × 6 m structural bay. All modules share the
// villa datum (finished deck Y = 0), with the view downhill along +Z.
import * as T from 'three'
import {group,mesh,box,cyl,beam,curve,m,pi} from './villa-kit.mjs'
import {finish,seed} from './street-kit.mjs'
import {chaises,grill} from './alto-deck-furniture.mjs'

const stone=finish('Sandblasted shell limestone',0xe2cfae,.73,0,'stone')
const wood=finish('Waxed cumaru',0xb5784e,.56,0,'oak')
const foil=finish('Shadow channel',0x262d30,.45,.49)
const steel=finish('Marine grade satin',0xbfc6c1,.29,.66)
const edge=finish('Float glass edge',0x78a8a0,.22,.34)
const panes=finish('Laminated low iron',0x91c5bb,.12,.12,null,
  {transparent:true,side:T.DoubleSide,opacity:.115,depthWrite:false})

function terrace(root,lite=false) {
  const g=group(root,'Slab, drainage and finishes')
  const rng=seed(20261231)
  // Split the shell around the pool vault. The timber field is recessed
  // into the stone on battens, with a 6 mm expansion joint on every side.
  function field(x,z,w,d,n,h,boards=false) {
    const materials=boards?[wood,m.timber,wood,m.oak]:[stone,m.stone,stone,stone]
    // Set the fascia into a rebate, under the 30 mm projecting nosing.
    const trim=Math.abs(x)+w/2>8.99?.057:0
    const front=z+d/2>9.99?.057:0
    const X=x-Math.sign(x)*trim/2,Z=z-front/2
    box(g,m.shell,X,-.154,Z,w-trim,.192,d-front)
    box(g,m.basalt,X,-.044,Z,w-trim-.004,.028,d-front-.004)
    const nx=lite?1:n,nz=lite?(boards?4:1):h
    for(let j=0;j<nz;j++){
      let a=x-w/2
      for(let i=0;i<nx;i++) {
        const b=i===nx-1?x+w/2:a+(boards&&nx>1?1.56+1.8*rng():w/nx)
        const t=materials[lite?0:Math.floor(rng()*materials.length)]
        box(g,t,(a+b)/2,-.015,z+d*((j+.5)/nz-.5),b-a-.006,.03,d/nz-.006)
        a=b
      }
    }
  }
  field(-6.6,7,4.8,6,4,8)
  field(-1.75,7,4.9,6,2,40,true)
  for(const z of [4.75,9.25])field(4.2,z,7,1.5,6,2)
  field(8.35,7,1.3,6,1,8)
  // Continuous bronze shoe holds individually replaceable glass panes.
  const guards=group(root,'Cantilever glass and barrier lighting')
  function rail(x,z,yaw,l,n) {
    const f=group(guards,'Edge',x,0,z,yaw)
    if(yaw!==pi) {
      const length=l+(yaw===0?.156:.078)
      box(f,foil,0,-.234,.069,length,.028,.018)
      box(f,foil,0,-.14,.041,length,.219,.044)
      box(f,wood,0,-.143,.065,length,.15,.016)
      box(f,m.lamp,0,-.046,.066,l-.1,.009,.01)
    }
    box(f,m.frame,0,.037,0,l,.074,.066)
    box(f,foil,0,.078,0,l,.008,.032)
    box(f,m.frame,0,1.048,0,l,.024,.038)
    if(lite)n=1
    const pitch=l/n
    for(let j=0;j<n;j++){
      const u=(j-(n-1)/2)*pitch
      mesh(f,panes,new T.PlaneGeometry(pitch-.016,.956),u,.56,0)
      if(lite)continue
      for(const s of [-1,1]){
        box(f,edge,u+s*(pitch/2-.01),.56,0,.004,.956,.016)
        const t=u+s*(pitch/2-.14)
        box(f,m.frame,t,.135,-.018,.08,.116,.026,.006)
        cyl(f,steel,t,.153,-.033,.013,.009,.013,10).rotation.x=pi/2
      }
    }
  }
  rail(0,9.922,0,17.844,12)
  for(const s of [-1,1]){
    rail(s*8.922,7,s*pi/2,5.844,4)
    rail(s*7.97,4.078,pi,1.904,2)
  }
}

const jade=finish('Glazed jade mosaic',0x0c7282,.32,0,'fired')
const shallows=finish('Sea glass',0x54bbbe,.33,0,'water')
const aqua=finish('Caustics on the pool bed',0x2d99a2,.38,0,'water')
const water=finish('Rippled surface',0x48c8da,.115,.16,'water',
  {transparent:true,opacity:.59,depthWrite:false,side:T.DoubleSide})

// Indexed water surface. Non-aligned short crests pick up different slices
// of the sky. Underlying steps and the depth stripe remain visible.
function ripple(g,lite) {
  const geo=new T.PlaneGeometry(6.68,2.674,lite?19:65,lite?8:27)
  geo.rotateX(-pi/2)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i)
    const k=Math.cos(12*x+17*z)+Math.sin(6*z+4*x+2*Math.sin(9*x-2*z))
    const fade=Math.max(0,Math.min(1,(1.337-Math.abs(z))*6,(3.34-Math.abs(x))*6))
    pos.setY(i,.008*k*fade)
  }
  geo.computeVertexNormals()
  mesh(g,water,geo,0,-.04,0)
}

function plunge(root,lite=false){
  const g=group(root,'Reinforced pool and submerged steps',4.2,0,7)
  box(g,m.basalt,0,-1.71,0,7,.18,3)
  box(g,aqua,0,-1.59,0,6.68,.06,2.68)
  for(const s of [-1,1]){
    box(g,m.shell,3.42*s,-.82,0,.16,1.6,2.68)
    box(g,jade,3.334*s,-.815,0,.012,1.59,2.68)
    // Formwork joints below the terrace. Reserve extra depth for the slot.
    const lip=s===1?.067:.02
    box(g,m.shell,0,-(1.62+lip)/2,1.41*s,7,1.62-lip,.14)
    const count=lite?1:7
    for(let j=0;j<count;j++){
      const cx=7*((j+.5)/count-.5)
      box(g,m.travertine,cx,-(1.62+lip)/2,1.4885*s,7/count-.008,1.62-lip,.017)
      if(!lite)for(const u of [-.312,.312])for(const y of [-.46,-1.41])
        cyl(g,m.basalt,cx+u,y,1.497*s,.022,.006,.022,8).rotation.x=pi/2
    }
    box(g,aqua,0,-.83,1.334*s,6.67,1.56,.012)
    box(g,m.lamp,0,-.108,1.322*s,6.58,.014,.014)
    if(!lite)for(let j=0;j<7;j++){
      box(g,stone,3.42*s,-.01,(j-3)*2.68/7,.16,.02,2.68/7-.004)
    }
    else box(g,stone,3.42*s,-.01,0,.16,.02,2.68)
  }
  // Deck-level overflow on the valley side. A glazed weir feeds a
  // continuous black slot and bronze grating below the coping.
  box(g,stone,0,-.01,-1.42,7,.02,.16)
  box(g,jade,0,-.054,1.35,7,.028,.056)
  box(g,foil,0,-.054,1.413,7,.028,.07)
  box(g,stone,0,-.034,1.474,7,.068,.052)
  if(!lite)for(let i=0;i<140;i++)
    box(g,m.brass,(i-69.5)*.05,-.021,1.403,.013,.042,.092)
  const n=lite?1:36
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*6.64
    box(g,i%3?shallows:jade,x,-.037,-1.325,6.64/n-.004,.074,.022)
  }
  // Eight 195 mm risers and seven 300 mm treads along the east wall.
  for(let i=0;i<7;i++){
    const top=-(i+1)*.195-.01,x=3.178-i*.3,h=top+1.56
    box(g,aqua,x,h/2-1.56,-.713,.3,h,1.23)
    box(g,shallows,x,top+.005,-.713,.3,.01,1.23)
    if(!lite)box(g,jade,x-.127,top+.011,-.713,.026,.003,1.23)
  }
  if(!lite) {
    for(let i=0;i<18;i++)
      box(g,jade,-3.32+(i+.5)*6.64/18,-1.555,0,.002,.012,2.665)
    for(let i=1;i<8;i++)
      box(g,jade,0,-1.555,-1.332+i*2.664/8,6.657,.012,.002)
    for(const x of [-2.3,-.8,.7,2.2]){
      cyl(g,steel,x,-.43,1.323,.081,.018,.081,20).rotation.x=pi/2
      cyl(g,m.lamp,x,-.43,1.311,.059,.011,.059,20).rotation.x=pi/2
    }
  }
  const rail=group(root,'Stair rail and ripples',4.2,0,7)
  curve(rail,steel,[[3.415,0,-.162],[3.415,.57,-.162],[3.34,.654,-.162],
    [3.14,.654,-.162],[2.91,.556,-.162],[1.67,-.245,-.162],
    [1.578,-.362,-.162],[1.578,-1.171,-.162]],.024,lite?11:32)
  cyl(rail,steel,3.415,.014,-.162,.066,.028,.051,lite?8:20)
  ripple(rail,lite)
}

export const altoDeck=[
  ['costa-alto-deck','Alto · timber and stone terrace','Buildings',terrace,{height:0}],
  ['costa-alto-pool','Alto · overflow plunge pool','Buildings',plunge,{height:0}],
  ['costa-alto-grill','Alto · outdoor kitchen and bar','Furniture',grill,{height:0}],
  ['costa-alto-chaises','Alto · poolside loungers','Furniture',chaises,{height:0}],
]
