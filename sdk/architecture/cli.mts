import type {Issue} from './types.mjs'
import {readFile} from 'node:fs/promises'
import {build} from './build.mjs'
import {library} from './index.mjs'

const [file,output,...options]=process.argv.slice(2)
const strict=options.includes('--strict')
const variant=options.find(o=>o.startsWith('--variant='))?.slice('--variant='.length)
if(file==='--list'){
  for(const [id,name] of library)console.log(id,name)
}else if(!output||output.startsWith('--')||options.length!==Number(strict)+Number(variant!==undefined)){
  console.error('node sdk/architecture/cli.mjs recipe.json output-directory [--variant=clay] [--strict] | --list')
  process.exitCode=1
}else{
  const recipe:unknown=JSON.parse(await readFile(file,'utf8'))
  const blocked=new Error('Placement errors stopped the export. No files were written.')
  function onPlacement(issues:Issue[]){
    for(const {level,id,message} of issues)console.error('[placement '+level+'] '+id+' · '+message)
    if(issues.some(i=>i.level==='error')){
      if(strict)throw blocked
      console.error('Continuing with placement errors. Use --strict to stop before export.')
    }
  }
  try{
    await build(recipe,output,{variant,onPlacement})
  }catch(error){
    if(error!==blocked)throw error
    console.error(blocked.message)
    process.exitCode=1
  }
}
