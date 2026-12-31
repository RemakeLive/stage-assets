// Portable documents embed large base64 strings. Keep them in dist only.
// Both clean checkouts and Vite builds read the same tracked source catalog.
import {mkdir,copyFile,readFile,readdir,stat} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const source=new URL('../public/assets/',import.meta.url)
export const output=new URL('../dist/assets/',import.meta.url)
export const assetURL=name=>new URL(name,/\.stage(?:-prefab)?\.json$/.test(name)?output:source)
const readCatalog=async()=>JSON.parse(await readFile(new URL('catalog.json',source)))

export async function stageModels(rows){
  await mkdir(output,{recursive:true})
  for(const {model} of rows)
    await copyFile(new URL(model,source),new URL(model,output))
}

export async function downloads({copied=false}={}){
  const {writeHanami}=await import('./hanami/downloads.mjs')
  const {writeCosta}=await import('./costa/downloads.mjs')
  const catalog=await readCatalog()
  const tracked=new Set(await readdir(source))
  for(const row of [...catalog.scenes,...catalog.projects]){
    const name=row.prefab??row.file
    assert.ok(!tracked.has(name),'Remove derived document from public/assets: '+name)
  }
  const rows=catalog.assets.filter(row=>row.style==='Costa / Architecture')
  if(!copied)await stageModels([...rows,...catalog.assets.filter(row=>row.id.startsWith('hanami-'))])
  const {scenes,projects}=await writeCosta(output,rows)
  projects.push(...await writeHanami(output,catalog))
  assert.deepEqual(scenes,catalog.scenes,'Generated layouts diverge from the source catalog')
  assert.deepEqual(projects,catalog.projects,'Generated tours diverge from the source catalog')
  for(const row of [...scenes,...projects]){
    const name=row.prefab??row.file
    const bytes=await readFile(new URL(name,output))
    assert.equal(bytes.length,row.bytes,name)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256,name)
  }
  console.log('Verified',scenes.length+projects.length,'portable Stage downloads in dist/assets')
}

// A direct pack, validation or test command also works in a fresh checkout.
// Explicit builds always regenerate, even when previous outputs exist.
export async function ensureDownloads(){
  const {scenes,projects}=await readCatalog()
  for(const row of [...scenes,...projects]){
    try{
      if((await stat(new URL(row.prefab??row.file,output))).size===row.bytes)continue
    }catch(e){if(e.code!=='ENOENT')throw e}
    return downloads()
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await downloads({copied:process.argv.includes('--copied')})
