import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Group as CostaGroup,Material as CostaMaterial} from 'three'
// Garden in a ring of rooms. Dimensions in metres.
import * as T from 'three'
import {m,box,mesh,group,cyl,lathe} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'
export const cedar=finish('Oiled cryptomeria',0xb06d3b,.54,0,'oak')
export const ash=finish('Pale cypress',0xe1b580,.52,0,'oak')
export const black=finish('Brushed charred cedar',0x423932,.78,0,'sumi')
const paper=finish('Kozo fibres',0xffedcd,.86,0,'washi',{emissive:0x835525,emissiveIntensity:.38})
const wash=finish('Shell plaster',0xe4d3b9,.83,0,'concrete')

// True circular aperture with a built-up reveal and brass fillet.
export function moon(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Marumado • aperture')
  const shape=new T.Shape()
  shape.moveTo(-2,0)
  for(const [x,y] of [[2,0],[2,2.8],[-2,2.8],[-2,0]] as const)shape.lineTo(x,y)
  const circle=new T.Path(),n=lite?24:48
  circle.absarc(0,1.41,1.166,0,Math.PI*2,true)
  shape.holes.push(circle)
  mesh(g,wash,new T.ExtrudeGeometry(shape,{depth:.131,bevelEnabled:false,curveSegments:n}),0,0,-.0655)
  const rim=group(root,'Steam bent ring and brass lips',0,1.41,0)
  const ring=(r:number,t:number,z:number,mat:CostaMaterial)=>mesh(rim,mat,new T.TorusGeometry(r,t,lite?4:8,n*2),0,0,z)
  ring(1.157,.049,.056,cedar)
  ring(1.157,.046,-.053,cedar)
  if(!lite)ring(1.122,.006,.091,m.brass)
  mesh(rim,m.glass,new T.CircleGeometry(1.13,n*2),0,0,.003)
  for(const y of [-.79,-.735,.805])box(rim,black,0,y,.046,2*Math.sqrt(1.124**2-y*y),.019,.023)
  if(!lite)for(let i=-7;i<=7;i++){
    const x=i*.104,y=Math.sqrt(1.125**2-x*x)
    box(rim,black,x,(-.797-y)/2,.046,.011,y-.797,.017)
  }
  for(const s of [-1,1]){
    box(g,black,s*1.961,1.4,0,.078,2.8,.161)
    box(g,cedar,s*1.338,1.4,.071,.022,2.8,.011)
  }
  box(g,black,0,.05,0,3.84,.1,.157)
  box(g,cedar,0,.168,.113,2.76,.058,.236,lite?0:.009)
  box(g,m.lamp,0,.136,.174,2.49,.006,.013)
}
export function leaf(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Sliding frame • 1.00 × 2.42')
  box(g,paper,0,1.312,-.018,.935,2.102,.005)
  for(const s of [-1,1]){
    box(g,black,s*.481,1.21,0,.038,2.42,.056,lite?0:.002)
    if(!lite)box(g,m.brass,s*.479,1.09,.03,.012,.23,.006,.002)
  }
  box(g,cedar,0,2.39,0,.924,.06,.055)
  box(g,black,0,.1365,0,.925,.273,.055)
  if(!lite)for(let i=0;i<3;i++)box(g,cedar,0,.056+i*.08,.028,.92,.077,.005)
  const p=group(root,'Paper lattice and folded leaves')
  const n=lite?4:8
  for(let i=1;i<n;i++)box(p,cedar,(i/n-.5)*.928,1.317,.004,.012,2.088,.038)
  for(let i=1;i<9;i++)box(p,cedar,0,.273+i*.232,.004,.928,.014,.038)
  if(lite)return
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){
    const x=(i-3.5)*.116,y=.389+j*.232
    for(const u of [-1,1])for(const v of [-1,1])
      box(p,ash,x+u*.029,y+v*.058,.009,.008,.122,.02).rotation.z=-u*v*Math.atan(.5)
  }
}
export function lantern(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Cocoon and hoops')
  const profile=[[.024,1.902],[.109,1.923],[.24,2.002],[.286,2.108],[.278,2.243],
    [.207,2.343],[.089,2.397],[.023,2.401]]
  lathe(g,paper,0,0,0,profile,lite?12:28)
  const hoops=group(root,'Split bamboo')
  if(!lite)for(let j=1;j<6;j++)for(const p of [0,.333,.666]){
    const [r,y]=profile[j], [s,h]=profile[j+1]
    mesh(hoops,cedar,new T.TorusGeometry(r+(s-r)*p,.0028,5,28),0,y+(h-y)*p,0).rotation.x=Math.PI/2
  }
  cyl(g,m.lamp,0,1.9,0,.029,.024)
  cyl(g,black,0,2.41,0,.04,.051)
  cyl(g,m.frame,0,2.614,0,.005,.36)
  cyl(g,black,0,2.781,0,.074,.038)
}

export function track(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Twin bronze head channels')
  box(g,black,0,2.619,0,4.06,.362,.16)
  for(const s of [-1,1]){
    box(g,cedar,2.015*s,1.219,0,.03,2.438,.17)
    box(g,m.brass,0,.002,s*.04,4,.004,.016)
    box(g,cedar,0,2.432,s*.04,4,.012,.067)
  }
  box(g,paper,0,2.633,.084,3.93,.214,.01)
  if(!lite)for(let j=-22;j<=22;j++)box(g,black,j*.086,2.633,.092,.014,.218,.018)
}

export function partition(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Private rooms',3.15,0,0,-Math.PI/2)
  for(const [a,b] of [[-5.34,-3.38],[-2.08,1.47],[2.77,5.34]] as const){
    box(g,m.wall,(a+b)/2,1.4,0,b-a,2.8,.15)
    box(g,black,(a+b)/2,.04,0,b-a,.08,.158)
  }
  for(const z of [-2.73,2.12]){
    box(g,cedar,z,2.599,0,1.30,.402,.15)
    for(const s of [-1,1]){
      box(g,black,z+.627*s,1.199,0,.046,2.398,.151)
      box(g,m.brass,z,.0025,s*.032,1.21,.005,.012)
    }
    const p=group(g,'Retracted reed panel',z+1.107,0,0)
    box(p,m.walnut,0,1.19,.087,1.175,2.38,.018)
    for(let i=0;i<(lite?6:23);i++)box(p,cedar,-.566+i*(lite?.225:.0515),1.19,.105,.032,2.38,.022)
    box(p,black,-.577,1.19,.105,.06,2.38,.038)
    box(p,m.brass,-.577,1.088,.13,.025,.261,.02)
  }
  box(root,m.wall,5.2825,1.4,0,4.115,2.8,.16)
  box(root,black,5.2825,.04,0,4.115,.08,.166)
}
