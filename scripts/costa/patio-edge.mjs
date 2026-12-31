import {group,box,pi,m} from './villa-kit.mjs'
import {stone,teal,clay,ivory,sky,dusk} from './patio-upper-kit.mjs'
import {finish} from './street-kit.mjs'

// Optional city surround. The 56 × 43 m void accepts the complete district.
// Low-cost fronts are only detailed where visible from the public square.
function surround(root){
  const lots=group(root,'Perimeter paving')
  const street=finish('Asphalt surround',0x484747,.94,0,'asphalt')
  for(const s of [-1,1]){
    box(lots,stone,s*46,-.15,-2,36,.3,32)
    box(lots,street,s*46,-.22,18,36,.16,8)
    box(lots,stone,s*46,-.15,23.5,36,.3,3)
    for(const z of [14.584,21.416])box(lots,ivory,s*46,-.138,z,36,.004,.105)
    box(lots,m.umber,s*46,-.138,18,36,.004,.092)
    box(lots,stone,0,-.15,s<0?-34:41,128,.3,32)
  }
  const blocks=group(root,'Neighbouring frontages')
  const tones=[stone,clay,ivory,m.travertine]
  function block(x,z,a,n,i){
    const g=group(blocks,'Infill',x,0,z,a)
    const h=n*3.23+.32,w=12,wall=tones[i%4]
    box(g,wall,0,h/2,0,w,h,w)
    box(g,stone,0,h+.09,0,w+.362,.18,w+.362)
    box(g,ivory,.83,h+.93,.28,5.363,1.557,5.65)
    box(g,teal,.83,h+1.769,.28,5.674,.125,6.121)
    for(const r of [0,pi*.5,-pi*.5]){
      const f=group(g,'Bays',0,0,0,r)
      for(let j=0;j<n;j++){
        const y=3.23*j
        box(f,(i+j)%5?sky:dusk,0,y+1.56,6.04,11.46,2.27,.11)
        box(f,stone,0,y+2.789,6.266,w,.178,.838)
        if(r===0||i%2===0)for(let k=0;k<4;k++)
          box(f,teal,(k-1.5)*2.86,y+1.574,6.111,.083,2.26,.042)
        if(!j)box(f,tones[(i+2)%4],0,2.709,6.672,w-.1,.229,1.51)
      }
      for(let k=-1;k<=1;k++)box(f,wall,k*2.83,h/2,6.206,.23,h,.466)
    }
  }
  for(const s of [-1,1]){
    block(s*39,5,0,3,1)
    block(s*55,5,0,5,2)
    block(s*39,-10,-s*pi/2,6,0)
    for(let i=0;i<3;i++){
      block(s*(8+i*15),-29,0,[5,6,4][i],i)
      block(s*(8+i*15),37,pi,[3,4,6][i],3-i)
    }
  }
}
export const patioEdge=['costa-patio-edge','Patio Sur · connecting streets','Buildings',surround,{height:0}]
