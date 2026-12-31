import {readFile} from 'node:fs/promises'
import {build} from './build.mjs'
import {library} from './index.mjs'

const [file,output,option,...extra]=process.argv.slice(2)
if(file==='--list'){
  for(const [id,name] of library)console.log(id,name)
}else if(!output||extra.length||(option&&!option.startsWith('--variant='))){
  console.error('node sdk/architecture/cli.mjs recipe.json output-directory [--variant=clay] | --list')
  process.exitCode=1
}else{
  const recipe=JSON.parse(await readFile(file,'utf8'))
  await build(recipe,output,{variant:option?.slice('--variant='.length)})
}
