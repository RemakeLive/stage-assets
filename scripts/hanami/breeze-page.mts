import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {build} from 'vite'
import {buildBreeze} from './breeze.mjs'

export async function garden(reuse=false){
  if(!reuse)await buildBreeze({stage:false})
  const page=await readFile('scripts/hanami/breeze.html','utf8')
  const license=await readFile(new URL('../LICENSE',import.meta.resolve('three')),'utf8')
  const data=await readFile('test-results/breeze/scene.json','utf8')
  const result=await build({configFile:false,publicDir:false,logLevel:'error',build:{
    write:false,target:'es2022',lib:{entry:'scripts/hanami/breeze-view.mjs',formats:['iife'],name:'Breeze'}
  }})
  const chunks=[result].flat().flatMap(r=>'output' in r?r.output:[]).filter(o=>o.type==='chunk')
  if(chunks.length!==1||chunks[0].imports.length)throw Error('Expected a standalone viewer')
  return page.replace('</script>',()=>data.replaceAll('<','\\u003c')+'</script>')
    .replace('<!-- scripts -->',()=>'<!-- Three.js\n'+license+'-->\n<script>'+
    chunks[0].code.replaceAll('</script','<\\/script')+'</script>')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const html=await garden(process.argv.includes('--reuse'))
  await mkdir('dist/recipes',{recursive:true})
  await writeFile('dist/recipes/breeze.html',html)
  console.log('Hanami · WebGL park',Buffer.byteLength(html),'bytes')
}
