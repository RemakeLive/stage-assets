import { createBundledWasmCompiler } from '@windrust/wasm'
import { readFile, writeFile } from 'node:fs/promises'
const compiler = await createBundledWasmCompiler({
  moduleSource: await readFile(new URL(import.meta.resolve('@windrust/wasm/module.wasm'))),
})
try {
  compiler.updateSource('App.vue', await readFile('src/App.vue', 'utf8'))
  const { css } = compiler.build()
  await writeFile('src/utilities.css', css)
} finally {
  compiler.free()
}
