// Original seated figure in the touring wagon's cabin frame. Only the
// drive-by project carries this removable model. The catalog car is empty.
import * as T from 'three'
import {group,beam,box,mesh,finish} from './street-kit.mjs'
const skin=finish('Skin',0xae6a47,.7),hair=finish('Hair',0x281c17)
const shirt=finish('Chambray',0x28656a,.82,0,'linen')
const dark=finish('Carbon',0x171817,.43)
const pants=finish('Denim',0x273740,.88)
export function driver(root:T.Group){
  const o=group(root,'Driver',.393,.026,0)
  function form(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
    const obj=mesh(o,m,new T.SphereGeometry(1,12,8),x,y,z)
    obj.scale.set(w,h,d)
    return obj
  }
  form(0,.797,-.065,.207,.269,.135,shirt).rotation.x=-.185
  form(0,.631,-.048,.172,.091,.123,pants)
  beam(o,skin,[0,.988,-.082],[0,1.145,-.062],.065,.062,12)
  form(0,1.192,-.059,.094,.131,.106,skin)
  form(0,1.243,-.073,.102,.107,.105,hair)
  form(0,1.293,-.002,.092,.048,.061,hair)
  form(0,1.173,.042,.016,.024,.022,skin)
  box(o,dark,0,1.197,.045,.148,.013,.015)
  for(const s of [-1,1]){
    form(s*.043,1.192,.042,.04,.029,.014,dark)
    form(s*.093,1.172,-.059,.013,.024,.017,skin)
    beam(o,dark,[s*.077,1.199,.046],[s*.096,1.193,-.061],.005,.004,5)
    const elbow:T.Vector3Tuple=[s*.205,.773,.117],hand:T.Vector3Tuple=[s*.155,.937,.343]
    const shoulder:T.Vector3Tuple=[s*.161,.946,-.072]
    form(...shoulder,.079,.081,.087,shirt)
    beam(o,shirt,shoulder,elbow,.078,.056,10)
    beam(o,skin,elbow,hand,.049,.031,10)
    form(...elbow,.054,.053,.054,shirt)
    form(...hand,.037,.051,.042,skin)
    beam(o,pants,[s*.088,.636,-.062],[s*.131,.595,.354],.085,.079,10)
    beam(o,pants,[s*.131,.595,.354],[s*.135,.378,.592],.079,.05,9)
  }
  const belt=box(o,dark,0,.829,.068,.046,.543,.011)
  belt.rotation.z=-.791
}
