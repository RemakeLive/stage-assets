// Communal deck, stair overrun, slatted sunshade and solar racks.
import {group,box,post,walnut,timber,bistro,verticalGarden,halfPi} from './urban-kit.mjs'
import {teal,stone,ivory,terracotta,brass,dusk,jade,sky,lamp,pane,trough} from './patio-upper-kit.mjs'

export function coping(g,w,d,lite){
  // The short wing and main block share the same wraparound cornice.
  box(g,stone,0,-.104,.727,w+.39,.207,1.462)
  for(const side of [-1,1]){
    box(g,ivory,0,.546,-d/2+side*(d/2-.109),w,1.092,.209)
    box(g,ivory,side*(w/2-.109),.546,-d/2,.209,1.092,d-.429)
    if(lite==='distant')continue
    box(g,stone,0,1.111,-d/2+side*(d/2-.109),w+.08,.062,.289)
    box(g,stone,side*(w/2-.109),1.111,-d/2,.289,.062,d-.519)
    box(g,stone,side*(w/2+.094),-.104,-d/2,.196,.207,d)
    if(!lite)box(g,teal,side*(w/2+.181),-.153,-d/2,.035,.029,d+.005)
  }
  if(!lite){
    box(g,teal,0,-.153,1.453,w+.407,.029,.037)
    box(g,brass,0,-.184,1.451,w+.399,.012,.028)
    for(let i=0;i<w/4;i++){
      box(g,teal,2+4*i-w/2,-.215,.722,2.336,.024,.083)
      box(g,lamp,2+4*i-w/2,-.232,.722,2.187,.013,.046)
    }
  }
}

function pavilion(g,lite){
  const deck=group(g,'Pergola and communal table',-7.98,0,-3.464)
  box(deck,walnut,0,.055,0,7.011,.11,4.796)
  for(const x of [-3.267,3.267])for(const z of [-2.186,2.186]){
    box(deck,teal,x,1.403,z,.127,2.806,.127)
    if(!lite)box(deck,brass,x,.327,z,.143,.457,.143)
  }
  for(const s of [-1,1]){
    box(deck,teal,0,2.783,s*2.184,7.137,.216,.132)
    box(deck,teal,s*3.266,2.783,0,.126,.216,4.243)
  }
  const n=lite==='distant'?1:lite?10:29
  for(let i=0;i<n;i++){
    const blade=box(deck,timber,-3.542+7.084*(i+.5)/n,2.952,0,4.893/n,.129,4.864)
    if(n>1)blade.rotation.z=.284
  }
  if(lite){
    box(deck,jade,0,.625,1.987,5.55,1.03,.476)
    return
  }
  for(let i=0;i<32;i++)box(deck,timber,0,.117,-2.318+.1495*i,6.986,.016,.144)
  for(const x of [-1.77,1.77]){
    bistro(deck,x,.125,0,.265)
    trough(deck,x,.125,1.944,2.764,.578,32)
  }
  verticalGarden(deck,-2.455,.125,-1.44,.565)
  verticalGarden(deck,2.702,.125,-1.426,.16)
}

export function clubhouse(root,lite=false){
  const g=group(root,'Roof terrace',0,16.8,-2)
  coping(g,24,12,lite)
  pavilion(g,lite)
  const hut=group(g,'Stair headhouse',-2.275,0,-8.425)
  box(hut,ivory,0,1.36,0,3.484,2.72,5.97)
  box(hut,terracotta,0,2.794,0,3.926,.149,6.475)
  if(lite==='distant')return
  box(hut,teal,0,1.149,3.042,1.27,2.299,.114)
  box(hut,sky,0,1.385,3.106,1.106,1.572,.017)
  box(hut,brass,.411,1.104,3.137,.041,.582,.069)
  if(!lite){
    box(hut,lamp,0,2.383,3.023,.772,.056,.087)
    for(let i=0;i<16;i++)box(hut,terracotta,-1.666+.219*i,1.329,-3.069,.101,2.636,.171)
    for(const s of [-1,1]){
      box(hut,teal,1.763,1.775,s*1.444,.082,1.115,1.515)
      for(let i=0;i<11;i++)box(hut,stone,1.836,1.326+i*.093,s*1.444,.159,.031,1.294).rotation.z=.291
    }
  }
  // Two inclined racks maintain a clear central maintenance aisle.
  for(const x of [3.465,8.567]){
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        const h=.762-t*.917*Math.sin(.302)
        box(g,teal,x+1.619*s,h*.5,-9.58+t*.917*Math.cos(.302),.08,h,.081)
      }
    }
    const rack=group(g,'Photovoltaics',x,.814,-9.58)
    rack.rotation.x=.302
    box(rack,teal,0,0,0,4.249,.109,2.794)
    if(lite)continue
    for(let i=0;i<4;i++)for(const s of [-1,1]){
      const u=(i-1.5)*1.048
      box(rack,stone,u,.061,s*.684,1.033,.024,1.353)
      box(rack,sky,u,.078,s*.684,.996,.018,1.318)
      for(let j=-2;j<=2;j++)box(rack,teal,u,.088,s*.684+j*.219,.996,.006,.016)
    }
  }
  if(lite)return
  for(let i=0;i<46;i++)box(g,i%3?stone:ivory,.63+.239*i,.017,-3.583,.234,.034,5.974)
  for(const x of [2,5.49,9.016])trough(g,x,.035,-1.075,2.927,.663,47)
  for(const x of [1.63,5.011,8.428]){
    box(g,teal,x,.216,-1.705,2.712,.412,.667)
    for(let i=0;i<6;i++)box(g,timber,x,.451,-1.971+.107*i,2.735,.063,.101)
  }
}
