import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
// Kiri · suspended rain cups and their carved basalt splash bowls.
// A separate rigid asset allows the roof lift to leave the chains out.
import * as T from 'three'
import {group,mesh,cyl,lathe,pi} from './villa-kit.mjs'
import {finish} from './street-kit.mjs'
import {outletX,outletZ} from './kiri-roof-frame.mjs'

const bronze=finish('Brushed fall pipe',0x71503b,.36,.69)
const copper=finish('Hand spun copper',0xaa6542,.41,.67,null,{side:T.DoubleSide})
const stone=finish('Carved basalt',0x514a43,.83,0,'stone')
const water=finish('Dark pool',0x394642,.13,.24)

function bowl(g:CostaObject3D,lite:CostaDetail){
  if(lite==='distant'){
    cyl(g,stone,0,-.188,0,.151,.144,.186,6)
    return
  }
  const n=lite?8:20
  const profile=lite?[[.146,0],[.19,.146],[.152,.146],[.144,.08]]:
    [[0,0],[.134,0],[.164,.036],[.19,.134],[.18,.16],[.154,.16],[.123,.063],[0,.044]]
  lathe(g,stone,0,-.26,0,profile,n)
  cyl(g,water,0,-.151,0,.144,.009,.144,n)
  if(!lite)for(const r of [.061,.122]){
    lathe(g,bronze,0,-.146,0,[[r+.003,0],[r,.002],[r-.003,0]],20)
  }
}

function fall(root:CostaGroup,lite:CostaDetail){
  const rise=2.988,n=12,step=rise/n
  // Tang centres align with the scupper bars. A foot chain runs from the
  // lower funnel to an anchor in the catch bowl.
  if(lite==='distant'){
    cyl(root,bronze,0,1.403,0,.022,3.096,.022,5)
    return
  }
  cyl(root,bronze,0,-.077,0,.009,.145,.009,8)
  if(lite)cyl(root,bronze,0,1.49,0,.008,2.996,.008,5)
  for(let i=0;i<n;i++){
    const y=-.006+step*i
    if(lite){
      cyl(root,copper,0,y+.041,0,.017,.082,.053,5)
      continue
    }
    // Alternating arched bales pass through the next cup's narrow foot.
    const cup=group(root,'Copper link',0,y,0,(i%2)*pi/2)
    lathe(cup,copper,0,0,0,[[.014,0],[.015,.016],[.05,.076],[.055,.081],[.051,.086]],10)
    const wire=new T.CatmullRomCurve3([
      [-.048,.079,0],[-.04,.128,0],[-.01,step+.012,0],
      [0,step+.02,0],[.01,step+.012,0],[.04,.128,0],[.048,.079,0],
    ].map(p=>new T.Vector3(...p)))
    mesh(cup,bronze,new T.TubeGeometry(wire,8,.0033,4),0,0,0)
    cyl(cup,bronze,0,.074,0,.003,.108,.003,5).rotation.z=pi/2
  }
  cyl(root,bronze,0,2.943,0,.032,.041,.048,10)
}

export function rain(root:CostaGroup,lite:CostaDetail=false){
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const g=group(root,(sx<0?'West':'East')+(sz<0?' hill':' garden')+' chain',sx*outletX,0,sz*outletZ)
    bowl(g,lite)
    fall(g,lite)
  }
}
