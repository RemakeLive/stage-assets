import {detailAssets} from './scripts/fauna-detail/vite.mjs'
import {profiles} from './sdk/fauna/index.mjs'
import {portablePets} from './sdk/pets/portable.mjs'
import {stageDownloads} from './scripts/vite-downloads.mjs'
import {defineConfig,type Plugin} from 'vite'
import {coast} from './scripts/coast/portable.mjs'
import vize from '@vizejs/vite-plugin'
import {calendar} from './scripts/hanami/year-page.mjs'
import {garden} from './scripts/hanami/breeze-page.mjs'
import {nursery} from './scripts/hanami/portable.mjs'
import {portable} from './scripts/costa/trazo-portable.mjs'

// Dev serves the same self-contained HTML as the static build and the ZIP.
const editor: Plugin={
  name:'recipe-editors',
  config(){
    return {build:{rolldownOptions:{input:['index.html','recipes/motion.html','recipes/costa.html','recipes/zoom.html']}}}
  },
  configureServer(server){
    for(const [path,render] of [['pet-studio',portablePets],['trazo-editor',portable],['hanami',nursery],['breeze',garden],['year',calendar]] as const)
    server.middlewares.use('/recipes/'+path+'.html',async(req,res,next)=>{
      try{
        res.setHeader('Content-Type','text/html; charset=utf-8')
        res.end(await render())
      }catch(error){next(error)}
    })
  },
}
export default defineConfig({
  base:'./',plugins:[vize(),editor,stageDownloads,coast,detailAssets],
  // Only the eligible species list is needed on the catalog page.
  define:{__FAUNA_SPECIES__:JSON.stringify(profiles.map((p: {species: string})=>p.species))}
})
