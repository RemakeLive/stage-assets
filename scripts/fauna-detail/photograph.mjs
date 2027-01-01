// Capture the actual round-tripped GLBs. No proxy meshes or image synthesis.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {withStudio} from './preview.mjs'

const rows=JSON.parse(await readFile('scripts/fauna-detail/manifest.json'))
const original=JSON.parse(await readFile('public/assets/catalog.json')).assets
const review=process.argv.includes('--review')
const output='test-results/detail/'
await mkdir(output,{recursive:true})
await withStudio(async(open,frame)=>{
  for(const r of rows){
    console.log('Capturing',r.id)
    await open('/dist/assets/'+r.model)
    await writeFile('public/assets/'+r.preview,await frame({width:720,height:540,direction:r.direction,format:'webp'}))
    if(!review)continue
    const save=async(name,options)=>writeFile(output+r.id+'-'+name+'.webp',
      await frame({width:1200,height:900,format:'webp',quality:.96,...options}))
    await save('profile',{direction:[1,.04,0]})
    await save('front',{direction:[0,.05,1]})
    await save('angle',{direction:[1,.16,1]})
    await save('rear',{direction:[-.6,.28,-1]})
    await save('face',r.closeup)
    await save('rim',{...r.closeup,rim:true})
    await open('/dist/assets/'+r.compact.model)
    await save('compact',{direction:[1,.16,1]})
    const prior=original.find(a=>a.id==='animal-'+r.species)
    await open('/assets/'+prior.model)
    await save('prior',{direction:prior.direction})
  }
})
