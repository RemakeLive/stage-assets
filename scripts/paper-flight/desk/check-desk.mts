import type { Project } from '../schema.mjs'
declare global {
  interface Window { windowSizes: number[] }
}
interface Report {
  errors: string[]
  requests: string[]
  markers?: number
  master?: string
  frameAfterPlay?: string
  shiftedPaper?: number
  shiftedLastGesture?: number[]
}
import { chromium } from '@playwright/test'
import { foley } from '../foley.mjs'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'

import { join } from 'node:path'
import assert from 'node:assert/strict'
import { cueSheet, layerMarkers } from '../cue-sheet.mjs'
import { events, sampleAt } from '../score.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
const output = join(import.meta.dirname, '../../../test-results/paper-flight')
const page = await browser.newPage({ viewport: { width: 1440, height: 1024 }, acceptDownloads: true })
const report: Report = { errors: [], requests: [] }
page.on('pageerror', (e) => {
  console.error(e.message.slice(0, 300))
  report.errors.push(e.message.slice(0, 300))
})
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) report.requests.push(r.url())
})
const load = async (id: string, file: string) => {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#' + id)])
  const name = join(output, file)
  await dl.saveAs(name)
  return fs.readFileSync(name)
}
const { mix: master, paper } = foley()
try {
  await page.addInitScript(() => {
    const original = AudioBufferSourceNode.prototype.start
    window.windowSizes = []
    AudioBufferSourceNode.prototype.start = function (...params) {
      if (!this.buffer) throw Error('No playback buffer')
      window.windowSizes.push(this.buffer.length)
      return original.apply(this, params)
    }
  })
  await page.goto(pathToFileURL(join(output, 'mix-desk.html')).href)
  await page.waitForFunction(() => document.body.dataset.ready === 'true', null, { timeout: 30000 })
  const project: Project = JSON.parse((await load('saveDoc', 'flight-mix.stage.json')).toString())
  assert.ok(project.scenes[0].audio)
  assert.deepEqual(project.scenes[0].layers[0].markers, layerMarkers())
  assert(master.equals(Buffer.from(project.scenes[0].audio[0].src.split(',')[1], 'base64')))
  report.markers = Object.keys(layerMarkers()).length
  assert(master.equals(await load('saveWave', 'flight-mix.wav')))
  report.master = 'bit identical'
  assert.equal((await load('cueList', 'flight-cues.csv')).toString(), cueSheet())
  assert.equal(await page.innerText('#cueCount'), events.length + ' cues')
  assert.equal(await page.locator('#event option').count(), events.length)
  const pass = events.find((event) => event.name === 'pass')
  assert.ok(pass)
  const frame = async () => Number((await page.innerText('#frame')).split(' ')[1])
  await page.selectOption('#event', String(events.indexOf(pass)))
  assert.equal(await frame(), pass.peak)
  await page.screenshot({ path: join(output, 'desk.png'), fullPage: true })
  await page.click('#next')
  assert.equal(await frame(), pass.peak + 1)
  await page.click('#prev')
  assert.equal(await frame(), pass.peak)
  await page.click('#loop')
  assert.equal(await frame(), pass.start)
  await page.click('#play')
  await page.waitForFunction(
    (start) => Number(document.getElementById('frame')?.innerText.split(' ')[1]) > start,
    pass.start,
    { timeout: 9000 },
  )
  await page.click('#play')
  report.frameAfterPlay = await page.innerText('#frame')
  await page.locator('#tracks button').nth(2).click()
  await page.locator('#tracks button').nth(1).click()
  await page.locator('#offset').press('ArrowRight')
  const shifted = await load('saveWave', 'flight-shift.wav')

  assert(shifted.subarray(44 + 4800).equals(paper.subarray(44, paper.length - 4800)))
  assert(shifted.subarray(44, 44 + 4800).equals(paper.subarray(-4800)))
  report.shiftedPaper = 800
  const last = events.at(-1)
  assert.ok(last)
  await page.selectOption('#event', String(events.length - 1))
  await page.locator('#offset').press('Home')
  await page.click('#play')
  const sizes = await page.evaluate(() => window.windowSizes.slice(-3))
  assert.deepEqual(sizes, Array(3).fill(sampleAt(last.end - last.start)))
  report.shiftedLastGesture = sizes
  await page.click('#play')
  await page.click('#reset')
  assert(master.equals(await load('saveWave', 'flight-reset.wav')))
  await page.setViewportSize({ width: 390, height: 810 })
  await page.screenshot({ path: join(output, 'desk-mobile.png'), fullPage: true })
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert(!report.errors.length && !report.requests.length)
  fs.writeFileSync(join(output, 'desk.json'), JSON.stringify(report, null, 2))
  console.log(report)
} finally {
  await browser.close()
}
