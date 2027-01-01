import { canonicalNode } from '../scripts/encoder.mjs'
// Run every recipe from Bun, retaining Node for the canonical binary encoders,
// ESM fixtures, and Node test runner. Pass CLI arguments to the final step.
import { spawnSync } from 'node:child_process'
const tasks: Record<string, string[][]> = {
  generate: [
    ['node', 'scripts/generate.mjs'],
    ['node', 'scripts/structures.mjs'],
    ['node', 'scripts/costa/generate.mjs'],
    ['node', 'scripts/hanami/generate.mjs'],
    ['node', 'scripts/hanami/shaders.mjs'],
    ['node', 'scripts/hanami/breeze.mjs'],
    ['node', 'scripts/hanami/year-stage.mjs', '--catalog'],
    ['node', 'scripts/animals/generate.mjs'],
  ],
  build: [
    ['node', 'scripts/styles.mjs'],
    ['node', 'node_modules/vite/bin/vite.js', 'build'],
    ['node', 'scripts/costa/trazo-portable.mjs'],
    ['node', 'scripts/hanami/portable.mjs'],
    ['node', 'scripts/hanami/breeze-page.mjs'],
    ['node', 'scripts/hanami/year-page.mjs'],
    ['node', 'sdk/pets/portable.mjs'],
  ],
  dev: [['node', 'node_modules/vite/bin/vite.js']],
  'fauna:detail': [['node', 'scripts/fauna-detail/generate.mjs']],
  'pack:motion': [['node', 'scripts/animals/motion-pack.mjs']],
  'pack:nocturne': [['node', 'sdk/nocturne/generate.mjs']],
  'pack:detail': [['node', 'scripts/fauna-detail/pack.mjs']],
  'fauna:photos': [['node', 'scripts/fauna-detail/photograph.mjs']],
  downloads: [['node', 'scripts/downloads.mjs']],
  'build:api': [
    ['node', 'scripts/project-api.mjs'],
    ['node', 'scripts/example-api.mjs'],
    [
      'node',
      '--test',
      'scripts/project-api.test.mjs',
      'scripts/example-api.test.mjs',
      'scripts/gallery.test.mjs',
      'scripts/pages-budget.test.mjs',
    ],
  ],
  'pond:light': [['node', 'scripts/hanami/pond-stage.mjs']],
  'pack:year': [['node', 'scripts/hanami/year-pack.mjs']],
  'pack:breeze': [['node', 'scripts/hanami/breeze-pack.mjs']],
  'pack:hanami': [['node', 'scripts/hanami/pack.mjs']],
  'pack:costa': [['node', 'scripts/costa/pack.mjs']],
  modularize: [['python3', 'scripts/costa/modularize.py']],
  test: [
    ['node', 'scripts/downloads.mjs'],
    [
      'node',
      '--test',
      'sdk/nocturne/nocturne.test.mjs',
      'scripts/catalog.test.mjs',
      'scripts/costa/costa.test.mjs',
      'scripts/costa/cli.test.mjs',
      'sdk/architecture/standalone.test.mjs',
      'scripts/hanami/hanami.test.mjs',
      'scripts/hanami/breeze.test.mjs',
      'scripts/hanami/phenology.test.mjs',
      'scripts/hanami/year.test.mjs',
      'scripts/hanami/pond.test.mjs',
      'scripts/animals/animals.test.mjs',
      'scripts/animals/domestic/domestic.test.mjs',
      'scripts/animals/wildlife/wildlife.test.mjs',
      'scripts/animals/wetlands/wildlife.test.mjs',
      'sdk/pets/pets.test.mjs',
      'sdk/atmosphere/sky.test.mjs',
      'sdk/atmosphere/stage.test.mjs',
      'sdk/fauna/fauna.test.mjs',
      'scripts/fauna-detail/detail.test.mjs',
    ],
    ['bun', 'test', 'sdk/architecture/standalone.test.mjs'],
    ['bun', 'test', 'tests/unit'],
  ],
}
const [, , task, ...args] = process.argv
if (!Object.hasOwn(tasks, task)) throw Error('Unknown task ' + task)
const steps = tasks[task]
for (const [command, ...argv] of [
  ['bun', 'scripts/compile.ts'],
  ...steps.slice(0, -1),
  [...steps.at(-1)!, ...args],
]) {
  const { status, error } = spawnSync(command === 'node' ? canonicalNode() : command, argv, {
    stdio: 'inherit',
  })
  if (error) throw error
  if (status !== 0) process.exit(status ?? 1)
}
