import {readFileSync} from 'node:fs'
import {compile} from '../../sdk/architecture/index.mjs'
import {saveProject} from '../../sdk/architecture/project.mjs'
export const recipe=JSON.parse(readFileSync(new URL('../../public/recipes/trazo.json',import.meta.url)))
export const senda=compile(recipe)
export const trazo=senda.definitions
export const writeTrazoTour=(dir,rows,lite=false,variant)=>saveProject(dir,
  variant?compile(recipe,{variant}):senda,rows,{lite,variant})
