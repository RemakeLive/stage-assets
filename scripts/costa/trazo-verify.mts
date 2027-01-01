// Run the shipped sources in a new directory. Only Three from the pinned
// local installation is linked into this temporary standalone project.
import {unzipSync} from 'three/addons/libs/fflate.module.js'
import {readFile,writeFile,mkdir,mkdtemp,symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,dirname,join} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
import {compareProjects} from './alameda-check.mjs'
import {sha256} from './export.mjs'
const root=await mkdtemp(join(tmpdir(),'trazo-'))
const town=process.argv.includes('--alameda')
const name=town?'Alameda':'Trazo'
const files=unzipSync(await readFile('dist-pack/'+name+'.zip'))
const kit=(key:string)=>{
  const file=files[name+'/'+key]
  assert.ok(file,key)
  return Buffer.from(file)
}
if(!town){
  const index=kit('Index.html').toString()
  for(const [,key] of index.matchAll(/(?:src|href)="([^"]+)"/g))kit(key)
}
for(const [key,value] of Object.entries(files)){
  if(!key.startsWith((name+'/source/')))continue
  const path=resolve(root,key.slice((name+'/source/').length))
  assert.ok(path.startsWith(root+'/'))
  await mkdir(dirname(path),{recursive:true})
  await writeFile(path,value)
}
await mkdir(join(root,'node_modules'))
await symlink(resolve('node_modules/three'),join(root,'node_modules/three'),'dir')
const {scripts}:{scripts:Record<string,string>}=JSON.parse(kit('source/package.json').toString())
const read=(key:string)=>readFile(join(root,key))
if(town){
  await promisify(execFile)(process.execPath,['rebuild.mjs'],{cwd:root})
  for(const [file,suffix] of [['Light','lite'],['Camera','camera']]){
    const actual=kit('Alameda-'+file+'.stage.json')
    const cli=await read('costa-alameda-'+suffix+'.stage.json')
    console.log(file,compareProjects(actual,cli))
  }
  assert.equal(sha256(kit('Alameda-Editor.html')),sha256(await readFile('dist/recipes/trazo-editor.html')))
}else for(const [script,dir] of [['build','output'],['clay','clay'],['starter','studio']]){
  const [, ...args]=scripts[script].split(' ')
  await promisify(execFile)(process.execPath,args,{cwd:root})
  type Row={file?:string;model?:string;prefab?:string;sha256:string}
  const manifest:{models:Row[];projects:Row[];prefab:Row}=JSON.parse((await read(dir+'/manifest.json')).toString())
  const {models,projects,prefab}=manifest
  for(const row of [...models,...projects,prefab]){
    const key=row.file??row.prefab??row.model
    assert.ok(key)
    const hash=sha256(await read(dir+'/'+key))
    assert.equal(hash,row.sha256)
    if(script==='build'||key==='costa-trazo-clay.stage.json')
      assert.equal(hash,sha256(kit(row.file?key:'assets/'+key)),key)
  }
  console.log(script,models.length,'GLBs, prefab and',projects.length,'projects reproduced')
}
console.log('Verified standalone archive',Object.keys(files).length,'entries',root)
