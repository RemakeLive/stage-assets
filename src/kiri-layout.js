// Stable IDs keep the same origin, so a saved shell can replace the full
// building without moving the site. Exclude unreferenced GLBs on download.
export const kiriOptions=['Furnished','Roof off','Unfurnished','Shut screens']
const roof=new Set(['costa-kiri-canopy','costa-kiri-rain','costa-kiri-sedum'])
const furniture=new Set(['costa-dining','costa-kiri-cocoon','costa-kiri-wash','costa-kiri-ofuro','costa-kiri-tokonoma'])
export const kiriFile=i=>'costa-kiri-'+['house','cutaway','empty','closed'][i]+'.stage-prefab.json'
export function configureKiri(doc,rows,i){
  if(!kiriOptions[i])throw Error('Unexpected Kiri option')
  const counts=new Map(rows.map(a=>[a.id,a.triangles]))
  const assets={},objects=[]
  let triangles=0
  for(const item of doc.objects){
    const {asset,position}=item
    if(i===1&&roof.has(asset))continue
    if(i===2&&(furniture.has(asset)||asset.startsWith('costa-nido-')))continue
    const move=i===3&&asset==='costa-kiri-shoji'&&position[2]>5.42
    const closed=[Math.sign(position[0])*.5,position[1],position[2]]
    objects.push(move?{...item,position:closed}:item)
    assets[asset]=doc.assets[asset]
    triangles+=counts.get(asset)
  }
  return {prefab:{...doc,name:'Kiri · '+kiriOptions[i],assets,objects},triangles}
}
