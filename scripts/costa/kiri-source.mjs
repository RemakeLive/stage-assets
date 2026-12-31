import {readFile} from 'node:fs/promises'
import {posix} from 'node:path'

// Copy the static import closure of the standalone generator. Use the
// repository's pinned Three.js version without packaging vendor code.
export async function kiriSource(files){
  const manifest=JSON.parse(await readFile('package.json'))
  const pkg={private:true,type:'module',scripts:{build:'node scripts/costa/kiri-rebuild.mjs'},
    dependencies:{three:manifest.dependencies.three}}
  files.set('source/package.json',Buffer.from(JSON.stringify(pkg,null,2)+'\n'))
  async function include(path){
    if(files.has('source/'+path))return
    if(!/^(scripts|src)\/[a-z0-9./-]+\.(mjs|js|json)$/.test(path))throw Error('Unexpected path '+path)
    const bytes=await readFile(path)
    files.set('source/'+path,bytes)
    if(path.endsWith('.json'))return
    for(const [,spec] of bytes.toString().matchAll(/\bfrom\s*['"](\.[^'"]+)['"]/g))
      await include(posix.join(posix.dirname(path),spec))
  }
  await include('scripts/costa/kiri-rebuild.mjs')
  await include('scripts/costa/stage-adapter.json')
  files.set('source/LICENSE',await readFile('LICENSE'))
}
