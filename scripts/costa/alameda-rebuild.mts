import {readFile,writeFile} from 'node:fs/promises'
import {compile} from '../../sdk/architecture/index.mjs'
import {project} from '../../sdk/architecture/project.mjs'
const plan=compile(JSON.parse(await readFile('Alameda-design.json','utf8')))
for(const camera of [false,true]){
  const {data,entry}=await project(plan,{lite:true,camera})
  await writeFile(entry.file,data)
  console.log(entry.file,entry.bytes,entry.sha256)
}
