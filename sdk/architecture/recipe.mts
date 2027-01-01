import schema from './recipe.schema.json' with {type:'json'}
import {createValidator} from './recipe-core.mjs'


export const {resolveRecipe,rotate,add}=createValidator(schema)
