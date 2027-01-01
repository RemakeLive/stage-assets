import { kiriShots } from '../../src/kiri-views.js'
import { patioShots } from '../../src/patio-views.js'
import { altoShots } from '../../src/alto-views.js'
import { nidoShots } from '../../src/nido-views.js'
import { streetShots } from '../../src/sol-views.js'
import { walkthrough } from '../../src/lumbre-views.js'
import { chromium } from '@playwright/test'
import { mkdir, writeFile, readFile } from 'node:fs/promises'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const page = await browser.newPage()
  await page.goto(process.env.PREVIEW_URL ?? 'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(() => typeof window.measureOrbit === 'function')
  const ids = process.argv.slice(2),
    results = []
  await mkdir('test-results', { recursive: true })
  const house = ids[0] === '--lumbre'
  const street = ids[0] === '--sol'
  const flat = ids[0] === '--nido'
  const alto = ids[0] === '--alto'
  const patio = ids[0] === '--patio'
  const kiri = ids[0] === '--kiri'
  const trazo = ids[0] === '--trazo'
  const demo = trazo
    ? (
        JSON.parse(
          (await readFile('public/recipes/trazo.json')).toString(),
        ) as import('../../sdk/architecture/types.mjs').Recipe
      ).shots
        .filter((s) => ['Veranda', 'Kitchen', 'Lounge', 'Stair', 'Suite', 'Bath'].includes(s.name))
        .map<import('../../src/catalog.js').Shot>(({ name, ms, from, end, to, fov }) => [
          name,
          ms,
          from,
          end,
          to,
          fov,
        ])
    : []
  const compare = trazo || kiri || patio || alto || flat || ids[0] === '--compare' || house || street
  const source = trazo
    ? 'costa-trazo'
    : kiri
      ? 'costa-kiri'
      : patio
        ? 'costa-patio'
        : alto
          ? 'costa-alto'
          : flat
            ? 'costa-nido'
            : street
              ? 'costa-sol'
              : house
                ? 'costa-lumbre'
                : 'costa-paseo'
  const catalog: import('./contracts.mjs').Library = JSON.parse(
    (await readFile('public/assets/catalog.json')).toString(),
  )
  const levels = catalog.assets.filter((a) => a.lod?.source === source)
  const moves = (
    trazo
      ? demo
      : kiri
        ? kiriShots.filter(([name]) => !['Assembly', 'Threshold', 'Chains', 'Yuzu'].includes(name))
        : patio
          ? patioShots.filter(([name]) =>
              ['District', 'Avenue', 'Balconies', 'Court', 'Studio', 'Salon'].includes(name),
            )
          : alto
            ? altoShots.slice(3)
            : flat
              ? nidoShots.filter(([name]) => !['Wardrobe', 'Loggia'].includes(name))
              : street
                ? streetShots.filter(([name]) => name !== 'Drive')
                : walkthrough.filter(([name]) =>
                    ['Street', 'Salon', 'Kitchen', 'Dining', 'Suite', 'Bath'].includes(name),
                  )
  ).map(([name, , eye, end, target, fov, focus]) => ({ name, eye, end, target: focus ?? target, fov }))
  const track: NonNullable<Parameters<typeof window.measureOrbit>[2]> =
    trazo || kiri || patio || alto || flat || house || street
      ? { ...moves[0], moves, samples: [5, 15, 25, 35, 45, 55], sky: true, sunDirection: [-4, 5, 3] }
      : {
          eye: [-10, 4.6, 12],
          end: [-6, 2.8, 10],
          target: [0, 1.95, -10],
          fov: 37,
          sky: true,
          sunDirection: [-4, 5, 3],
        }
  if (trazo || kiri || patio || flat || alto)
    Object.assign(track, { interior: true, sunDirection: [-2, 3, 6] })
  for (const id of compare
    ? [source, ...levels.map((a) => a.id)]
    : ids.length
      ? ids
      : ['costa-nacar', 'costa-villa', 'costa-ola', 'costa-paseo']) {
    const position = levels.find((a) => a.id === id)?.lod?.position
    const record = await page.evaluate(
      ([id, path]) =>
        window.measureOrbit(
          id,
          [
            'costa-paseo',
            'costa-mirador',
            'costa-lumbre',
            'costa-lumbre-lot',
            'costa-sol',
            'costa-nido',
            'costa-alto',
            'costa-patio',
            'costa-kiri',
            'costa-trazo',
          ].includes(id),
          path,
        ),
      [id, compare ? { ...track, position } : null] as const,
    )
    for (const sample of record.samples) {
      await writeFile(
        'test-results/' + id + '-' + sample.frame + '.png',
        Buffer.from(sample.png, 'base64'),
      )
      Reflect.deleteProperty(sample, 'png')
    }
    console.log(record)
    results.push(record)
    await writeFile(
      trazo
        ? 'test-results/trazo-comparison.json'
        : kiri
          ? 'test-results/kiri-comparison.json'
          : patio
            ? 'test-results/patio-comparison.json'
            : alto
              ? 'test-results/alto-comparison.json'
              : flat
                ? 'test-results/nido-comparison.json'
                : street
                  ? 'test-results/sol-comparison.json'
                  : house
                    ? 'test-results/lumbre-comparison.json'
                    : compare
                      ? 'test-results/compare.json'
                      : 'test-results/benchmark.json',
      JSON.stringify(
        { browser: browser.version(), track: compare ? track : undefined, results },
        null,
        2,
      ) + '\n',
    )
  }
} finally {
  await browser.close()
}
