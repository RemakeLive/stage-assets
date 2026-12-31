import {readFileSync} from 'node:fs'
import {createValidator} from './recipe-core.mjs'

const schema=JSON.parse(readFileSync(new URL('./recipe.schema.json',import.meta.url)))
export const {resolveRecipe,rotate,add}=createValidator(schema)
