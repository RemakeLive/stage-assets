import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {build,type Plugin} from 'vite'
import * as natural from './natural-tiles.mjs'
import * as voxel from './voxel-tiles.mjs'

// Rasterise once at build time. The browser uses the same CC0 tile bytes as Node.
export async function nursery(){
  const page=await readFile('scripts/hanami/workshop.html','utf8')
  const license=await readFile('node_modules/three/LICENSE','utf8')
  const images:Plugin={name:'nursery-png',enforce:'pre',load(id){
    if(!/\/hanami\/(natural|voxel)-tiles\.mjs$/.test(id))return
    const {tiles,...helpers}=id.endsWith('voxel-tiles.mjs')?voxel:natural
    const maps=Object.entries(tiles).map(([key,value])=>JSON.stringify(key)+
      ':Uint8Array.from(atob("'+value.toString('base64')+'"),c=>c.charCodeAt(0))')
    return Object.values(helpers).map(fn=>'export '+fn.toString()).join('\n')+
      '\nexport const tiles={'+maps.join(',')+'}'
  }}
  const result=await build({configFile:false,publicDir:false,plugins:[images],logLevel:'error',build:{
    write:false,target:'es2022',lib:{entry:'scripts/hanami/workshop.mjs',formats:['iife'],name:'Hanami'}
  }})
  const chunks=[result].flat().flatMap(r=>'output' in r?r.output:[]).filter(o=>o.type==='chunk')
  if(chunks.length!==1||chunks[0].imports.length)throw Error('Expected a standalone tree editor')
  return page.replace('<!-- scripts -->',()=>'<!-- Three.js\n'+license+'-->\n<script>'+
    chunks[0].code.replaceAll('</script','<\\/script')+'</script>')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const html=await nursery()
  await writeFile('dist/recipes/hanami.html',html)
  console.log('Hanami · tree editor',Buffer.byteLength(html),'bytes')
}
