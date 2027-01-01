import { test, expect } from 'bun:test'
import { readFileSync } from 'node:fs'
import { compileSfc } from '@vizejs/native'
import { parse } from 'vue/compiler-sfc'
import { compatibility, emitSetup } from '../../scripts/reviewed-setup.mts'

test('historical components compile in both dialects and preserve templates and styles', () => {
  expect(compatibility.size).toBe(15)
  for (const filename of compatibility) {
    const source = readFileSync(filename, 'utf8')
    const output = emitSetup(source, filename)
    expect(compileSfc(output, { filename }).errors).toEqual([])
    const { descriptor: raw } = parse(output, { filename })
    const { descriptor: typed } = parse(source, { filename })
    expect(typed.scriptSetup?.lang).toBe('ts')
    expect(raw.scriptSetup?.lang).toBeUndefined()
    expect(raw.template?.content).toEqual(typed.template?.content)
    expect(raw.styles.map((s) => s.content)).toEqual(typed.styles.map((s) => s.content))
  }
})
test('reject a missing or untyped setup instead of emitting an empty script', () => {
  expect(() => emitSetup('<template>hello</template>', 'empty.vue')).toThrow()
  expect(() => emitSetup('<script setup></script>', 'untyped.vue')).toThrow()
})
