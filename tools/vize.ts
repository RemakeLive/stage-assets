import { compileSfc } from '@vizejs/native'
import { readdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Verify the raw SFCs without rewriting any content signed by reviewed.json.
const files = ['src', 'examples'].flatMap((dir) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.vue'))
    .map((file) => dir + '/' + file),
)
for (const filename of files.sort()) {
  const result = compileSfc(readFileSync(filename, 'utf8'), { filename })
  assert.deepEqual(result.errors, [], filename + ': ' + result.errors.join('\n'))
  assert(result.code.trim(), 'Empty SFC compilation for ' + filename)
}
console.log('Vize compiled', files.length, 'SFCs')
