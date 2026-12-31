import {editor} from './trazo-editor.mjs'
import {writeTrazoTour} from './trazo.mjs'
import {writeKiriTour} from './kiri-project.mjs'
import {writePatioTour} from './patio-project.mjs'
import {writeAltoTour} from './alto-project.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {generateAsset,style} from './export.mjs'
const dir=new URL('../../public/assets/',import.meta.url)
const args=process.argv.slice(2)
const packs=args.length?args:['villa','urban','cars','street','district','modules','transit','apartment','bay','lumbre','sol','nido','alto','patio','kiri','trazo']
const rows=[]
for(const pack of packs) {
  const definitions=(await import('./'+pack+'.mjs'))[pack]
  for(const def of definitions) {
    const {entry,glb}=await generateAsset(def)
    console.log(entry.id,entry.size,entry.triangles,'tris',entry.draws,'draws',entry.bytes,'B')
    await writeFile(new URL(entry.model,dir),glb)
    rows.push(entry)
  }
}
if(!args.length) {
  const catalog=JSON.parse(await readFile(new URL('catalog.json',dir)))
  // A standalone Costa rebuild must keep later collections and project IDs.
  const hanami=a=>a.id.startsWith('hanami-')
  catalog.assets=[...catalog.assets.filter(a=>a.style!==style&&!hanami(a)),...rows,...catalog.assets.filter(hanami)]
  const {writeScenes}=await import("./scenes.mjs")
  catalog.scenes=await writeScenes(dir,rows)
  const {writeTour}=await import('./tour.mjs')
  const {writeHouseTour}=await import('./lumbre-project.mjs')
  const {writeStreetTour}=await import('./sol-project.mjs')
  catalog.projects=[await writeTour(dir,rows),await writeHouseTour(dir,rows),await writeStreetTour(dir,rows),await writeHouseTour(dir,rows,true),await writeAltoTour(dir,rows),await writePatioTour(dir,rows),await writePatioTour(dir,rows,true),await writeKiriTour(dir,rows),await writeKiriTour(dir,rows,true),await writeTrazoTour(dir,rows),await writeTrazoTour(dir,rows,true),await writeTrazoTour(dir,rows,true,'clay'),...(catalog.projects??[]).filter(hanami)]
  await writeFile(new URL('../recipes/trazo-editor.html',dir),editor(rows))
  await writeFile(new URL('catalog.json',dir),JSON.stringify(catalog,null,2)+'\n')
}
