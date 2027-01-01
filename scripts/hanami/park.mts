import type {Builder,Definition} from '../../sdk/shared/types.mjs'
import type {Plant} from './types.mjs'
// Hanami · spring promenade. Ground datum Y = 0 m, south is +Z.
// Caller restores each generated GLB's entry.placement before rotating/scaling.
import {bakeRooms} from '../costa/bake-rooms.mjs'
import {landscape,skyline} from './park-land.mjs'
import {crossing,seat,lantern,pavilion} from './park-joinery.mjs'

const bake=(name:string,build:Builder):Builder=>g=>bakeRooms(g,new Map([[name,build]]),[[name,0,0,0]],()=>name,false)
export const parkAssets:Definition[]=[
  ['hanami-garden','Hanami · water garden','Landscape',g=>landscape(g),{height:0}],
  ['hanami-ridges','Hanami · wooded foothills','Landscape',skyline,{height:0}],
  ['hanami-bridge','Hanami · vermilion footbridge','Landscape',bake('Crossing',crossing),{height:0}],
  ['hanami-lantern','Hanami · snow-viewing lantern','Landscape',bake('Kasuga',lantern),{height:0}],
  ['hanami-bench','Hanami · cedar bench','Furniture',bake('Bench',seat),{height:0}],
  ['hanami-tea','Hanami · open tea pavilion','Architecture',bake('Pavilion',pavilion),{height:0}],
]

export const parkLayout:Plant[]=[
  ['hanami-garden',0,0,0,0,1],
  ['hanami-ridges',0,0,0,0,1],
  ['hanami-bridge',0,0,0,0,1],
  ['hanami-tea',3.9,0,-11.1,0,1],
  ['hanami-bench',-3.81,0,5.16,13,1],
  ['hanami-bench',3.02,0,9.11,-108,1],
  ['hanami-bench',-5.24,0,-5.28,12,1],
  ...[[1.68,4.32,1],[-1.52,4.47,.83],[-1.68,-4.49,.96],[6.25,-7.9,.94],
      [-1.98,10.39,.92],[1.29,13.71,.86],[-6.38,.62,.88]].map<Plant>(([x,z,s])=>['hanami-lantern',x,0,z,0,s]),
  ['hanami-sakura',-1.92,0,6.85,45,1],
  ['hanami-sakura-blush',3.87,0,5.66,-72,1.03],
  ['hanami-sakura',3.24,0,11.65,-42,.97],
  ['hanami-sakura-blush',-3.29,0,12.55,124,1.15],
  ['hanami-sakura-young',-6.65,0,3.59,44,.95],
  ['hanami-sakura',-3.55,0,-4.6,-13,1.08],
  ['hanami-sakura-blush',7.12,0,-5.11,13,1.18],
  ['hanami-sakura-young',1.13,0,-8.05,6,1.04],
  ['hanami-sakura',10.45,0,1.94,204,.95],
  ['hanami-oak',-10.72,0,1.09,36,1.08],
  ['hanami-pine',-10.07,0,-7.09,137,.92],
  ['hanami-pine-slim',-7.06,0,-6.53,86,1],
  ['hanami-pine',9.4,0,-11.43,12,1.29],
  ['hanami-pine-slim',.95,0,-14.12,-42,1.27],
  ['hanami-oak',9.71,0,10.15,110,1.09],
]
