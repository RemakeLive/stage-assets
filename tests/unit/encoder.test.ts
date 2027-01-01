import { test, expect } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { canonicalNode } from '../../scripts/encoder.mjs'
import { sha256 } from '../../scripts/catalog-contract.mjs'
import { matchesDownload } from '../../scripts/downloads.mjs'

test('Bun resolves the pinned Node encoder regardless of its own execPath', async () => {
  const expected = (await readFile('.node-version', 'utf8')).trim()
  const actual = execFileSync(canonicalNode(), ['--version'], { encoding: 'utf8' }).trim()
  expect(actual).toBe('v' + expected)
})
test('the warm cache rejects missing files and same-length corruption', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'stage-cache-'))
  try {
    const url = pathToFileURL(join(dir, 'fixture.json'))
    const row = { bytes: 2, sha256: sha256('{}') }
    expect(await matchesDownload(url, row)).toBe(false)
    await writeFile(url, '[]')
    expect(await matchesDownload(url, row)).toBe(false)
    await writeFile(url, '{}')
    expect(await matchesDownload(url, row)).toBe(true)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
