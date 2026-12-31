import {patioPlan} from './patio-plan.mjs'
import {assembly} from './alto-plan.mjs'
import {nidoPlan,nidoBathPlan,nidoKitchenPlan} from './nido-plan.mjs'
import {placements,cafeParts} from './sol-plan.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {villaPlacements} from './villa.mjs'
import {sha256} from './export.mjs'

function place(slug,x,y,z,yaw=0,s=1) {
  return {asset:'costa-'+slug,position:[x,y,z],rotation:[0,yaw,0],scale:[s,s,s]}
}
// The grade at the top of a street tile is shared with the forecourt and
// the last tread of the garden. The villa sits on the lower lawn.
export const paseo=[
  place('garden',0,0,-12),place('villa',0,.196,-12),
  place('plaza',20,0,-12),place('ola',20,.25,-10.44),
  place('plaza',-20,0,-12),place('ola-cafe',-23.68,.25,-8.08),place('bruma',-13.81,.25,-8.65),
  ...[-24,-12,0,12,24].map(x=>place(x===12?'crossing':'avenue',x,0,3)),
  place('vela',-23,.1,4.81,90),place('nacar',-4.6,.1,1.24,-90),place('brasa',20.4,.1,4.81,90),
  place('palm',-8.68,.196,-6.3,35,1.09),place('palm',8.91,.196,-5.84,148,1.14),
  place('palm',-8.82,.196,-16.87,228,.96),place('palm',-17.5,.25,-3.26,12,.84),
  place('palm',28.9,.25,-4.03,54),place('palm',-29,.25,-4.7,224),
  place('lamp',-12,.25,-.48),place('lamp',7.94,.25,-.48),place('lamp',25.2,.25,-.48),
  place('bench',15.13,.25,-2.42),place('bin',16.61,.25,-2.42),
  place('bench',-12.21,.25,-2.81),place('planter',-16.01,.25,-2.66),
  place('planter',18.55,.25,-3.55),place('planter',24.25,.25,-3.55),
]
// One 20 × 18 m plaza behind two 12 m road tiles. The glazed shelter
// stands at the back of the footway with a clear path in front.
const parada=[
  place('plaza',0,0,-15),place('ola-furnished',0,.25,-14.3),
  place('avenue',-6,0,0),place('crossing',6,0,0),
  place('shelter',-3.65,.25,-5.15),place('cycle',.12,.25,-4.19),
  place('fig',-7.38,.25,-4.24),place('fig',8.32,.25,-4.24,90),
  place('bollard',-5.88,.25,-3.99),place('charge',-1.19,.25,-4.11),
  place('bench',3.1,.25,-6.52),place('bin',4.6,.25,-6.55),
  place('brasa',-.95,.1,-1.76,-90),place('lamp',-9.66,.25,-3.58),
]
export function houseParts(rows){
  const room=id=>{
    const {placement}=rows.find(row=>row.id==='costa-lumbre-'+id)
    return place('lumbre-'+id,...placement)
  }
  return [room('shell'),place('stair',0,0,0),room('salon'),room('kitchen'),room('suite'),room('spa')]
}
export function propertyParts(rows){
  return [...houseParts(rows),
    place('lumbre-court',...rows.find(r=>r.id==='costa-lumbre-court').placement),
    place('avenue',-6,-.43,16),place('avenue',6,-.43,16),
    place('nacar',-9.45,-.33,14.24,-90),
    place('palm',-8.22,-.18,5.58,41,1.13),place('palm',8.4,-.18,-4.26,156,1.07),
    place('fig',7.72,-.18,7.95,180,1.09),
    place('lamp',10.64,-.18,12.38),place('bay',0,-1.46,0)]
}

export async function writeScenes(dir,rows) {
  const index=new Map(rows.map(a=>[a.id,a]))
  const scenes=[]
  for(const [id,name,parts] of [
    ['costa-mirador','Casa Mirador · editable rooms',villaPlacements],
    ['costa-paseo','Paseo del Sol',paseo],
    ['costa-parada','Parada 07 · Ola',parada],
    ['costa-lumbre','Casa Lumbre · editable rooms',houseParts(rows)],
    ['costa-lumbre-lot','Casa Lumbre · street to garden',propertyParts(rows)],
    ['costa-miga-corner','MIGA · furnished café',placements(rows,cafeParts)],
    ['costa-sol','Cruce del Sol',placements(rows)],
    ['costa-nido-cook','Nido · kitchen wall',placements(rows,nidoKitchenPlan)],
    ['costa-nido-wash','Nido · washroom fixtures',placements(rows,nidoBathPlan)],
    ['costa-nido','Nido · furnished rooms',placements(rows,nidoPlan)],
    ['costa-alto','Alto · mountain villa',assembly(rows)],
    ['costa-alto-stack','Alto · exploded assembly',assembly(rows,true)],
    ['costa-patio','Patio Sur · mixed-use district',placements(rows,patioPlan)],
  ]) {
    const assets={},objects=[]
    let placementBytes=0,triangles=0
    for(const part of parts) {
      const row=index.get(part.asset)
      if(!row) throw Error('Unknown scene asset '+part.asset)
      assets[row.id]??=(await readFile(new URL(row.model,dir))).toString('base64')
      placementBytes+=row.bytes
      triangles+=row.triangles
      objects.push({id:'part-'+objects.length,name:row.name,...part})
    }
    const prefab=id+'.stage-prefab.json'
    const data=Buffer.from(JSON.stringify({version:1,name,assets,objects},null,2)+'\n')
    if(placementBytes>32*1024*1024)throw Error('Stage placement budget exceeded')
    await writeFile(new URL(prefab,dir),data)
    scenes.push({id,name,prefab,parts:objects.length,bytes:data.length,placementBytes,triangles,sha256:sha256(data)})
    console.log(name,objects.length,'parts',placementBytes,'placed bytes',data.length,'prefab bytes')
  }
  return scenes
}
