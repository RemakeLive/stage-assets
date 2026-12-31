import {m,group,box,cyl,pi,artwork} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'
import {stone,teal} from './patio-upper-kit.mjs'

const pearl=finish('Pearl oak',0xdda876,.58,0,'oak')
function shell(root,lite){
  const g=group(root,'Arcade podium')
  box(g,m.tile,0,-.1,-8,24,.2,12)
  box(g,stone,-11.9,1.895,-8.02,.2,3.79,11.56)
  box(g,stone,-4,1.895,-8.02,.2,3.79,11.56)
  box(g,stone,-1,1.895,-13.9,22,3.79,.2)
  box(g,stone,11,1.895,-13.9,2,3.79,.2)
  for(const [z,d] of [[-13.54,.52],[-6.86,9.24]])box(g,stone,11.9,1.895,z,.2,3.79,d)
  box(g,stone,11.9,.425,-12.38,.2,.85,1.8)
  box(g,stone,11.9,2.975,-12.38,.2,1.63,1.8)
  if(lite==='distant')return
  box(g,stone,4,1.895,-10.685,.18,3.79,6.23)
  box(g,stone,4,1.895,-4.335,.18,3.79,4.19)
  box(g,stone,4,3.05,-7,.18,1.48,1.14)
  for(const [x,w] of [[4.91,1.64],[8.205,2.67],[11.24,1.12]])
    box(g,m.wall,x,1.4,-8.87,w,2.8,.18)
  for(const x of [6.3,10.11])box(g,m.wall,x,2.555,-8.87,1.14,.49,.18)
  box(g,m.wall,8.1,1.4,-11.38,.18,2.8,4.84)
  box(g,m.wall,7.945,3.295,-8.02,7.71,.99,11.56)
  box(g,pearl,7.945,.002,-5.51,7.71,.004,6.54)
  box(g,pearl,9.995,.002,-11.38,3.61,.004,4.84)
  box(g,m.tile,6.05,lite?.003:.002,-11.38,3.92,lite?.006:.004,4.84)
  // Flush tile field and contrasting bands inlaid in the lobby terrazzo.
  for(const s of [-1,1]){
    box(g,m.basalt,s*1.44,.001,-5,.113,.002,5.52)
    box(g,m.brass,s*1.538,.001,-5,.024,.002,5.52)
    box(g,m.oak,8.1+s*.091,.043,-11.38,.02,.086,4.84)
  }
  if(lite)return
  for(let i=0;i<26;i++){
    box(g,m.travertine,4.211+i*.296,.004,-5.51,.004,.001,6.54)
    for(let j=0;j<3;j++)
      box(g,m.travertine,4.36+i*.296,.004,-8.68+.713*(i%3)+j*2.17,.292,.001,.005)
  }
  for(let i=0;i<9;i++)for(let j=0;j<10;j++)
    box(g,(i+j)%2?m.tile:m.stone,4.315+i*.434,.003,-13.556+j*.483,.431,.006,.48)
  // Horizontal strips above the sleeping platform catch the cove light.
  for(let j=0;j<14;j++)box(g,j%3?m.timber:pearl,8.335+j*.246,1.968,-13.773,.239,1.42,.047)
  box(g,m.lamp,9.946,2.687,-13.747,3.45,.021,.015)
  const wall=group(g,'Salon wall',4.113,0,-4.527,pi/2)
  artwork(wall,0,1.666,0,1.35,1.36,1)
  for(const s of [-1,1])artwork(wall,s*1.046,1.666,0,.63,1.36)
  for(const x of [5.2,7.93,10.55])
    for(const z of [-3.64,-6.91,-10.45,-12.21]){
      cyl(g,m.frame,x,2.789,z,.085,.022)
      cyl(g,m.lamp,x,2.776,z,.068,.01)
    }
}

function stair(root,lite){
  const g=group(root,'Return stair')
  box(g,m.stone,-2.275,1.9,-12.615,2.96,.2,2.37)
  for(const side of [-1,1]){
    const x=-2.275+side*.765
    for(let i=0;i<11;i++){
      const z=-7.965-i*.33,y=(side<0?i+1:23-i)/6
      const rise=side<0&&!i?.109:.254
      box(g,stone,x,y-.057-rise/2,z,1.43,rise,.33)
      box(g,m.tile,x,y-.028,z,1.43,.058,.33)
      if(!lite)box(g,m.brass,x,y,z+side*-.122,1.37,.006,.024)
      if(i%2===0||!lite)for(const k of [-1,1]){
        box(g,teal,x+k*.65,y+.449,z,.022,.913,.022)
      }
    }
    for(const k of [-1,1]){
      const rail=box(g,m.oak,x+k*.65,(side<0?1:3)+.91,-9.615,.06,.057,4.061)
      rail.rotation.x=-side*Math.atan(1/(6*.33))
    }
  }
  // Guard the open edge above the lower run, leaving the return unobstructed.
  for(let i=0;i<=10;i++)box(g,teal,-3.765+i*.149,4.52,-7.775,.024,1.062,.033)
  box(g,m.oak,-3.02,5.064,-7.775,1.566,.058,.064)
}
function lift(root,lite){
  const g=group(root,'Ground floor lift')
  box(g,stone,1.71,1.895,-11.97,4.4,3.79,3.66)
  box(g,teal,1.71,1.26,-10.096,1.994,2.52,.096)
  for(const s of [-1,1]){
    box(g,m.frame,1.71+s*.378,1.16,-10.041,.75,2.32,.024)
    box(g,m.brass,1.71+s*.85,1.19,-10,.085,2.38,.181)
    if(!lite)for(let i=0;i<9;i++)box(g,m.oak,1.71+s*(1.29+i*.1),1.895,-10.074,.07,3.79,.142)
  }
  box(g,m.brass,1.71,2.433,-10,1.789,.122,.181)
  box(g,m.dark,1.71,2.76,-10.104,.47,.21,.078)
  box(g,m.lamp,1.71,2.76,-10.061,.052,.119,.013)
  box(g,teal,2.794,1.12,-10.092,.157,.361,.112)
  for(const y of [1.053,1.184])cyl(g,m.brass,2.794,y,-10.028,.035,.024).rotation.x=pi/2
}
export const patioGround=[
  ['costa-patio-podium','Patio Sur · lobby and garden flat','Buildings',shell,{height:0}],
  ['costa-patio-stair','Patio Sur · brass return stair','Buildings',stair,{height:0}],
  ['costa-patio-lift','Patio Sur · lift lobby','Buildings',lift,{height:0}],
]
