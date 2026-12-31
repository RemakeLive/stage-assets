import {zipSync} from 'three/addons/libs/fflate.module.js'
import {grade} from './grade.mjs'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

// Stage translates this pass-through convention into a full-screen quad.
const vertex=`varying vec2 st;
void main(){
  st=gl_MultiTexCoord0.xy;
  gl_Position=ftransform();
}
`
export function shaders(){
  return [false,true].map(pixel=>{
    const {fragment}=grade(pixel)
    const name=pixel?'hanami-cut-paper.zip':'hanami-early-light.zip'
    const bytes=zipSync({'shaders/final.fsh':Buffer.from(fragment),'shaders/final.vsh':Buffer.from(vertex)},
      {level:6,mtime:new Date(2020,0,1)})
    return {name,bytes,fragment}
  })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const {name,bytes} of shaders())await writeFile('public/assets/'+name,bytes)
}
