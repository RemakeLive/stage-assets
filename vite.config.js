import {portablePets} from './sdk/pets/portable.mjs'
import {stageDownloads} from './scripts/vite-downloads.mjs'
import {defineConfig} from 'vite'
import {coast} from './scripts/coast/portable.mjs'
import vize from '@vizejs/vite-plugin'
import {portable} from './scripts/costa/trazo-portable.mjs'

// Dev serves the same self-contained HTML as the static build and the ZIP.
const editor={
  name:'trazo-offline-editor',
  configureServer(server){
    server.middlewares.use('/recipes/pet-studio.html',async(req,res,next)=>{
      try{
        res.setHeader('Content-Type','text/html; charset=utf-8')
        res.end(await portablePets())
      }catch(error){next(error)}
    })
    server.middlewares.use('/recipes/trazo-editor.html',async(req,res,next)=>{
      try{
        res.setHeader('Content-Type','text/html; charset=utf-8')
        res.end(await portable())
      }catch(error){next(error)}
    })
  },
}
export default defineConfig({base:'./',plugins:[vize(),editor,stageDownloads,coast]})
