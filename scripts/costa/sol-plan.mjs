// The café and civil works use a common survey frame. Imported GLBs are
// floor-centred. Rotate the individual survey offsets with each placement.
export const shop=[-15.25,.254,-13.75]
export const cafeParts=[
  ['miga',...shop],['miga-bakery',...shop],
  ['mesa',-11.87,.25,-8.13],['mesa',-18.59,.25,-8.13,180],
]
export const solParts=[
  ['cruce',0,0,0],['cruce-signals',0,0,0],['alameda',0,0,0],
  ...cafeParts,
  ['portal',11.94,.25,-14.17,0,.97],['portal',19.99,.25,-14.17,0,.97],
  ['portal',-11.95,.25,14.11,180,.97],['portal',-19.99,.25,14.11,180,.97],
  ['shelter',-21.27,.25,-5.575],['cycle',-17.81,.25,-5.93],
  ['savia',-12.11,.1,-2.174,-90],['marea',-18.15,.1,1.75,90],
  ['palm',-6.954,.25,-10.141,25,.669],['palm',7.202,.25,-7.464,141,.86],
  ['palm',-7.212,.25,7.421,262,.865],['palm',16.81,.25,17.54,93,1.14],
  ['fig',-22.77,.25,-7.752,117,.616],['fig',10.08,.25,8.04,9],
  ['bench',14.31,.25,11.88,-90],['bench',10.89,.25,14.97,180],
  ['horizonte',0,0,0],
]
export function placements(rows,parts=solParts){
  return parts.map(([slug,x,y,z,yaw=0,k=1])=>{
    const asset='costa-'+slug
    const entry=rows.find(r=>r.id===asset)
    const [dx,dy,dz]=entry.placement??[0,0,0],angle=yaw*Math.PI/180
    const c=k*Math.cos(angle),s=k*Math.sin(angle)
    const position=[x+c*dx+s*dz,y+k*dy,z-s*dx+c*dz].map(v=>+v.toFixed(6))
    return {asset,position,rotation:[0,yaw,0],scale:[k,k,k]}
  })
}
