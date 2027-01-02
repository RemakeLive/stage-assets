import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

// 1 GiB is the Pages ceiling; the modular packs + compositions add ~47 MB.
const limit = 1_040_000_000
const dist = fileURLToPath(new URL('../dist/', import.meta.url))

function unpackedBytes(path: string): number {
  const info = statSync(path)
  if (info.isFile()) return info.size
  assert(info.isDirectory(), 'Unexpected Pages entry ' + path)
  return readdirSync(path)
    .filter((name) => name !== '.git' && name !== '.github')
    .reduce((sum, name) => sum + unpackedBytes(join(path, name)), 0)
}

test('Pages site and upload archive fit the publishing budget', () => {
  const tar = process.platform === 'darwin' ? 'gtar' : 'tar'
  assert.match(execFileSync(tar, ['--version'], { encoding: 'utf8' }), /GNU tar/)
  const temp = mkdtempSync(join(process.env.RUNNER_TEMP || tmpdir(), 'stage-pages-'))
  const archive = join(temp, 'artifact.tar')
  try {
    // Match the Linux packaging step in actions/upload-pages-artifact@v3.
    execFileSync(
      tar,
      [
        '--dereference',
        '--hard-dereference',
        '--directory',
        dist,
        '-cvf',
        archive,
        '--exclude=.git',
        '--exclude=.github',
        '.',
      ],
      { stdio: ['ignore', 'ignore', 'inherit'] },
    )
    const unpacked = unpackedBytes(dist)
    const packaged = statSync(archive).size
    console.log(`Pages bytes: unpacked=${unpacked} artifact.tar=${packaged} limit=${limit}`)
    assert(unpacked <= limit && packaged <= limit, 'Pages publishing budget exceeded')
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
