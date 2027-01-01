import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {build} from 'vite'
import {tile,repeatMeters} from './surfaces.mjs'

// Bundle only the optional plan page. The catalog itself loads none of the
// geometry code or texture bytes. An extracted HTML works over file:// too.
export async function portable(){
  const [html,license]=await Promise.all([
    readFile('public/recipes/trazo-editor.html','utf8'),
    readFile('node_modules/three/LICENSE','utf8'),
  ])
  const result=await build({configFile:false,publicDir:false,logLevel:'error',build:{
    write:false,target:'es2022',lib:{entry:'scripts/costa/trazo-worker.mjs',formats:['iife'],name:'Trazo'},
  }})
  const output=[result].flat().flatMap(r=>'output' in r?r.output:[]).filter(o=>o.type==='chunk')
  if(output.length!==1||output[0].imports.length)throw Error('Expected a standalone worker')
  const tiles:Record<string,string>={}
  for(const name of Object.keys(repeatMeters))
    for(const rough of [true,false])tiles[name+rough]=tile(name,rough).toString('base64')
  const code=Buffer.from(output[0].code).toString('base64')
  const payload=JSON.stringify({tiles,code})
  return html.replace('<script type="application/json" id="catalog">',before=>
    '<!-- Three.js\n'+license+'-->\n<script type="application/json" id="worker">'+payload+'</script>\n'+before)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const html=await portable()
  await writeFile('dist/recipes/trazo-editor.html',html)
  console.log('Trazo · standalone editor',Buffer.byteLength(html),'bytes')
}
