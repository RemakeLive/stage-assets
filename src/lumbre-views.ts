import type { Shot, View } from './catalog.js'
// Time in seconds. Each take uses an eased move between two eye positions,
// followed by an editorial cut. Heights share the finished entrance floor.
export const walkthrough: Shot[]=[
  ['Street',4,[-7.86,1.48,19.1],[-4.36,1.51,18.62],[0,2.99,1.4],42],
  ['Threshold',3,[0,1.505,7.72],[0,1.58,3.58],[0,1.77,-1.55],64,[-1.07,1.44,-.12]],
  ['Salon',3.5,[-1.49,1.52,3.67],[-2.44,1.38,3.57],[-4.68,1.24,-.76],62],
  ['Phono',2.5,[-4.59,1.175,1.09],[-4.79,1.152,.64],[-5.56,.734,.53],43],
  ['Kitchen',3.5,[1.58,1.57,2.16],[1.5,1.52,.99],[3.92,1.38,-3.13],62],
  ['Dining',2.5,[5.44,1.52,3.65],[4.83,1.52,3.65],[3.3,.92,1.25],48],
  ['Stair',5,[0,1.57,2.88],[0,4.8,-3.08],[0,3.7,-1.53],66,[0,4.81,-5.81]],
  ['Suite',3,[-.62,4.8,-3.53],[-1.94,4.71,-2.87],[-4.26,4.55,-1.81],65,[-4.44,4.45,.13]],
  ['Bath',3,[2.07,4.81,-.4],[2.83,4.79,-.62],[4.16,4.39,-3.34],68],
  ['Water garden',4,[-5.63,1.56,-9.31],[-5.68,1.61,-7.75],[1.06,1.27,-5.08],62],
]
export const lumbreViews: View[]=walkthrough.map<View>(([name,,eye,,target,fov])=>[name,eye,target,fov])
