// Compression bytes are public identifiers. Do not let the Vite host select
// the PNG or gzip implementation, even with Bun's node shim at the front of PATH.
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { delimiter, join } from 'node:path'
let binary: string | undefined
export function canonicalNode() {
  if (binary) return binary
  const version = 'v' + readFileSync('.node-version', 'utf8').trim()
  if (!process.versions.bun && process.version === version) return (binary = process.execPath)
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    if (!dir) continue
    const path = join(dir, process.platform === 'win32' ? 'node.exe' : 'node')
    if (!existsSync(path)) continue
    try {
      if (
        execFileSync(path, ['--version'], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim() === version
      )
        return (binary = path)
    } catch {
      continue
    }
  }
  throw Error(
    'Install Node ' + version + ' on PATH for reproducible Stage downloads (see .node-version)',
  )
}
