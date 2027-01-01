import type {Detail as CostaDetail} from '../../sdk/shared/types.mjs'
import type {Group as CostaGroup} from 'three'
import {box,cyl,group,lathe,vase,books,m} from './villa-kit.mjs'

// Closed base, twin illuminated shelves and brass standards.
export function display(root:CostaGroup,lite:CostaDetail=false){
  const g=group(root,'Sideboard')
  box(g,m.dark,0,.055,.204,1.786,.11,.304)
  box(g,m.walnut,0,.405,.205,1.932,.59,.407)
  box(g,m.tile,0,.728,.215,1.975,.056,.43,lite?0:.011)
  for(let j=-1;j<=1;j++){
    box(g,m.art,.637*j,.401,.416,.628,.564,.027,lite?0:.008)
    box(g,m.brass,.637*j,.618,.444,.205,.019,.033)
  }
  const top=group(root,'Gallery')
  for(const x of [-.854,.854]){
    cyl(top,m.brass,x,1.622,.121,.016,1.732,.016,10)
    for(const y of [.782,1.48,2.161,2.458])box(top,m.brass,x,y,.079,.065,.018,.161)
  }
  for(const h of [1.483,2.171]){
    box(top,m.oak,0,h,.156,1.961,.042,.312)
    box(top,m.lamp,0,h-.026,.071,1.632,.012,.012)
  }
  vase(top,-.581,.756,.245,m.umber,.893,lite?1:4)
  books(top,.39,.756,.237,3)
  vase(top,.167,1.504,.146,m.bone,.81)
  vase(top,.445,1.504,.146,m.clay,1.228)
  vase(top,.677,1.504,.173,m.bone,.624)
  for(let i=0;i<7;i++){
    const h=.238+.057*Math.sin(i*2.9)
    box(top,[m.linen,m.umber,m.art,m.clay][i%4],i*.057-.684,1.504+h/2,.148,.05,h,.187)
    if(!lite)for(const y of [1.534,1.546])box(top,m.brass,i*.057-.684,y,.243,.042,.004,.005)
  }
  if(!lite)for(let i=0;i<4;i++)lathe(top,m.bone,-.012,.756+i*.016,.214,
    [[0,0],[.068,0],[.129,.024],[.125,.031],[.044,.008],[0,.008]],18)
}
