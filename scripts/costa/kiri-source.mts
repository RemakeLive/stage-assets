type Manifest = { dependencies: { three: string }; imports: { '#architecture-library': string } }
import { readFile } from 'node:fs/promises'
import { posix } from 'node:path'

// Copy the static import closure of the standalone generator. Use the
// repository's pinned Three.js version without packaging vendor code.
export async function kiriSource(files: Map<string, Uint8Array>, trazo = false) {
  const manifest: Manifest = JSON.parse(await readFile('package.json', 'utf8'))
  const pkg = {
    private: true,
    type: 'module',
    scripts: trazo
      ? {
          build: 'node sdk/architecture/cli.mjs public/recipes/trazo.json output',
          clay: 'node sdk/architecture/cli.mjs public/recipes/trazo.json clay --variant=clay',
          starter: 'node sdk/architecture/cli.mjs public/recipes/starter.json studio',
        }
      : { build: 'node scripts/costa/kiri-rebuild.mjs' },
    dependencies: { three: manifest.dependencies.three },
  }
  if (trazo)
    Object.assign(pkg, { imports: { '#architecture-library': manifest.imports['#architecture-library'] } })
  files.set('source/package.json', Buffer.from(JSON.stringify(pkg, null, 2) + '\n'))
  async function include(path: string) {
    if (files.has('source/' + path)) return
    if (!/^(scripts|src|sdk|public)\/[a-z0-9./-]+\.(mjs|js|json)$/.test(path))
      throw Error('Unexpected path ' + path)
    const bytes = await readFile(path)
    files.set('source/' + path, bytes)
    if (path.endsWith('.json')) return
    for (const [, spec] of bytes.toString().matchAll(/\bfrom\s*['"](\.[^'"]+)['"]/g))
      await include(posix.join(posix.dirname(path), spec))
  }
  if (trazo) {
    await include(manifest.imports['#architecture-library'].slice(2))
    await include('sdk/architecture/cli.mjs')
    await include('sdk/architecture/recipe.schema.json')
    await include('sdk/architecture/assembly.mjs')
    await include('public/recipes/trazo.json')
    await include('public/recipes/starter.json')
    await include('public/recipes/alameda.json')
    await include('sdk/architecture/placement.mjs')
    await include('sdk/architecture/terrace.mjs')
    files.set('source/sdk/architecture/README.md', await readFile('sdk/architecture/README.md'))
  } else await include('scripts/costa/kiri-rebuild.mjs')
  await include('sdk/shared/stage-adapter.json')
  files.set('source/LICENSE', await readFile('LICENSE'))
}
