// Exercise the same tarball a downstream ESM project installs, outside the monorepo.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync, copyFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

const cwd = mkdtempSync(join(tmpdir(), 'motion-consumer-'))
const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { cwd, stdio: 'inherit' })
try {
  execFileSync('bun', ['pm', 'pack', '--destination', cwd], { cwd: 'sdk/motion', stdio: 'inherit' })
  const tar = readdirSync(cwd).find((s) => s.endsWith('.tgz'))
  assert(tar)
  const files = execFileSync('tar', ['tzf', tar], { cwd, encoding: 'utf8' }).trim().split('\n')
  for (const path of ['index.d.mts', 'index.mjs', 'LICENSE', 'quadrupeds/index.d.mts'])
    assert(files.includes('package/' + path), path)
  for (const path of files) assert(!/\.test\.|test-results|node_modules|(?<!\.d)\.mts$/.test(path), path)
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({
      private: true,
      type: 'module',
      dependencies: { 'stage-assets-motion': 'file:./' + tar },
      devDependencies: { '@types/three': '0.184.0', '@types/node': '22.20.8' },
    }),
  )
  run('bun', 'install', '--ignore-scripts')
  copyFileSync('public/assets/animal-fox.glb', join(cwd, 'fox.glb'))
  copyFileSync('tools/fixtures/consumer.mts', join(cwd, 'consumer.mts'))
  run(
    'node',
    resolve('node_modules/typescript/bin/tsc'),
    '--strict',
    '--target',
    'es2023',
    '--module',
    'NodeNext',
    'consumer.mts',
  )
  run('node', 'consumer.mjs')
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
