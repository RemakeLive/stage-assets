// Fixed architecture and portable suites use the same source geometry.
// The standalone furniture can be reassembled using the exported ground pivots.
import * as T from 'three'
import {group, pi} from './villa-kit.mjs'
import {shell} from './villa-shell.mjs'
import {dining, kitchen, lounge} from './villa-social.mjs'
import {bedroom, bathroom, study} from './villa-private.mjs'

const sections = [
  ['costa-villa-shell','Casa Mirador shell','Buildings',shell],
  ['costa-lounge','Mirador lounge suite','Furniture',lounge,-4.65,1.05,-pi/2],
  ['costa-kitchen','Mirador island kitchen','Furniture',kitchen],
  ['costa-dining','Mirador dining for four','Furniture',dining,-.4,-2.55],
  ['costa-bedroom','Mirador bedroom suite','Furniture',bedroom],
  ['costa-bathroom','Mirador bathroom suite','Furniture',bathroom],
  ['costa-study','Mirador home office','Furniture',study],
]
function install(g,[,name,,build,x=0,z=0,yaw=0]) {
  build(build===shell ? g : group(g,name,x,.33,z,yaw))
}
export const villaPlacements=sections.map(section=>{
  const root=new T.Group()
  install(root,section)
  const bounds=new T.Box3().setFromObject(root,true)
  const center=bounds.getCenter(new T.Vector3())
  const position=[center.x,bounds.min.y,center.z].map(n=>+n.toFixed(6))
  return {asset:section[0],position,rotation:[0,(section[6]??0)*180/pi,0],scale:[1,1,1]}
})
export const villa=[
  ['costa-villa','Casa Mirador','Buildings',g=>sections.forEach(section=>install(g,section))],
  ...sections.map(section=>section.slice(0,4)),
]
