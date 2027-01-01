import type { Shot, View } from './catalog.js'
// Cruce del Sol. Y is measured from the road foundation. Coordinates in
// the bakery include its +0.254 m finish level. All shots stay in one set.
export const streetShots: Shot[]=[
  ['Junction',3.5,[5.95,10.38,6.51],[.43,7.8,3.96],[-10,2.75,-8.2],46,[-12.21,2.44,-9.54]],
  ['Drive',3,[-1,1.015,5.5],[6.71,1.57,5.71],[-5.90,.95,1.75],56,[4.60,.95,1.75]],
  ['Roadster',2,[-16.22,1.26,.41],[-14.31,1.74,1.12],[-12.53,.77,-2.16],49],
  ['Stop 07',2.25,[-17.73,1.78,-.36],[-19.8,1.85,-.4],[-21.16,1.54,-5.89],51],
  ['Entrance',2.75,[-15.25,1.83,-6.84],[-15.25,1.78,-12.5],[-16.1,1.55,-15.17],65],
  ['Bakery',2,[-15.8,1.77,-13.27],[-17.74,1.61,-13.23],[-17.78,1.33,-14.79],57],
  ['Arcade',2.5,[-6.15,2.04,-5.25],[-3.38,3.57,-4.7],[-15.25,3.54,-12.74],55],
]
export const streetViews: View[]=streetShots.filter(([label])=>label!=='Drive').map<View>(([name,,eye,,target,fov])=>[name,eye,target,fov])
streetViews.unshift(['Corner',[-7.15,3.38,2.89],[-14.7,2.17,-8.71],55])
streetViews.push(['Gallery',[-18.62,5.236,-12.805],[-11.74,5.185,-11.58],64])
