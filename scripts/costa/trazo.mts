import type {ModelEntry} from '../../sdk/shared/types.mjs'
import type {Recipe} from '../../sdk/architecture/types.mjs'
import {readFileSync} from 'node:fs'
import {compile} from '../../sdk/architecture/index.mjs'
import {saveProject} from '../../sdk/architecture/project.mjs'
export const recipe:Recipe=JSON.parse(readFileSync(new URL('../../public/recipes/trazo.json',import.meta.url),'utf8'))
export const senda=compile(recipe)
export const trazo=senda.definitions
export const writeTrazoTour=(dir:URL,rows:ModelEntry[],lite=false,variant?:string)=>saveProject(dir,
  variant?compile(recipe,{variant}):senda,rows,{lite,variant})
