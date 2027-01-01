import type {Options} from './types.mjs'
import {compile as compileRecipe} from './compile.mjs'
import {library,context} from './library.mjs'

export {library}
export function compile(input:unknown,options:Options={}){
  const defaults=options.library===undefined||options.library===library
  return compileRecipe(input,{library,context:defaults?context:undefined,...options})
}
