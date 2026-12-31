import {writeFile} from 'node:fs/promises'
import {walkModels,writeWalks} from './walks.mjs'
import {buildBreeze} from './breeze.mjs'
import {yearStage} from './year-stage.mjs'

export async function writeHanami(dir,catalog){
  const entries=await writeWalks(dir,await walkModels({dir,catalog}))
  const camera=new URL(entries[0].file,dir)
  const save=async({entry,bytes})=>{
    await writeFile(new URL(entry.file,dir),bytes)
    entries.push(entry)
  }
  await save(await buildBreeze({camera,catalog}))
  await save(await yearStage(undefined,camera))
  return entries
}
