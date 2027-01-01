import {readFileSync} from 'node:fs'
import {basename,dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import type {Definition} from '../shared/types.mjs'
import type {Context} from './types.mjs'

const binding='#architecture-library'

// Bun can report ERR_MODULE_NOT_FOUND for either an absent binding or a
// missing target. Inspect the nearest package only in that ambiguous case.
function declared() {
  let dir=dirname(fileURLToPath(import.meta.url))
  while(basename(dir)!=='node_modules'){
    try {
      const manifest:{imports?:Record<string,unknown>}=JSON.parse(readFileSync(join(dir,'package.json'),'utf8'))
      return Object.keys(manifest.imports??{}).some(key=>{
        const wildcard=key.indexOf('*')
        if(wildcard===-1)return key===binding
        return binding.startsWith(key.slice(0,wildcard))&&binding.endsWith(key.slice(wildcard+1))
      })
    }catch(error) {
      if(!(error instanceof Error)||!('code' in error)||error.code!=='ENOENT')throw error
    }
    const parent=dirname(dir)
    if(parent===dir)break
    dir=parent
  }
  return false
}

// A copied SDK has no built-in furniture. Keep evaluation outside the
// resolution fallback so failures inside an installed provider propagate.
function provider() {
  try{return import.meta.resolve(binding)}
  catch(error){
    if(!(error instanceof Error)||!('code' in error))throw error
    if(error.code==='ERR_PACKAGE_IMPORT_NOT_DEFINED')return
    if(error.code==='ERR_MODULE_NOT_FOUND'&&process.versions.bun&&!declared())return
    throw error
  }
}
const url=provider()
export const {library=[],context}:{library?:Definition[];context?:Context}=url?await import(url):{}
