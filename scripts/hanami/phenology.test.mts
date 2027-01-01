import {test} from 'node:test'
import assert from 'node:assert/strict'
import {phenology} from './phenology.mjs'

const trees = ['sakura', 'oak', 'pine']
const channels = ['buds', 'flowers', 'leaves', 'fruit', 'autumn', 'fall',
  'petals', 'litter', 'snow', 'fresh', 'cones', 'pollen'] as const
const climates = [
  {},
  {latitude: 32, warmth: 4, shift: 30},
  {latitude: 42, warmth: -4, shift: -30},
  {latitude: 35.7, warmth: .2, shift: 14.3}
]

test('all channels stay in range and wrap through winter at fractional days', () => {
  for (const species of trees) for (const climate of climates) {
    const at = (day:number) => phenology(species, day, climate, 1503)
    assert.deepEqual(Object.keys(at(0)).sort(), [...channels].sort())
    for (let day = 0; day < 365; day += .25) {
      const state = at(day)
      const previous = at(day - 365)
      for (const key of channels) {
        const v = state[key]
        assert.ok(Number.isFinite(v) && v >= 0 && v <= 1)
        assert.ok(Math.abs(v - previous[key]) < 1e-11)
      }
      if (species !== 'pine') assert.equal(state.cones + state.pollen, 0)
      if (species !== 'sakura') assert.equal(state.petals, 0)
      if (species !== 'oak') assert.equal(state.fruit, 0)
      if (species === 'pine') {
        assert.ok(state.leaves >= .86 && state.fall < .25)
        assert.equal(state.flowers + state.autumn, 0)
      }
    }
    const left = at(364.999), right = at(.001), center = at(0)
    for (const key of channels) {
      assert.ok(Math.abs(left[key] - right[key]) < .001)
      assert.ok(Math.abs(left[key] + right[key] - 2 * center[key]) < 1e-7)
    }
  }
})

test('reference grove flowers before leaf expansion and sheds petals in early April', () => {
  const cherry = (day:number) => phenology('sakura', day)
  assert.equal(cherry(79).buds, 1)
  assert.equal(cherry(89).flowers, 1)
  assert.equal(cherry(89).leaves, 0)
  assert.equal(cherry(94).petals, 1)
  assert.ok(cherry(94).flowers < 1 && cherry(94).leaves > 0)
  assert.equal(cherry(107).flowers + cherry(107).petals, 0)
  assert.equal(cherry(107).fresh, 1)
  assert.equal(cherry(175).leaves, 1)
  assert.equal(cherry(318).autumn, 1)
  assert.equal(cherry(327).fall, 1)
  assert.equal(cherry(0).leaves, 0)
  assert.ok(cherry(0).litter > cherry(90).litter)
})

test('oak catkins coincide with leaf flush, acorns precede late autumn drop', () => {
  const oak = (day:number) => phenology('oak', day)
  assert.equal(oak(89).flowers + oak(89).leaves, 0)
  assert.ok(oak(108).flowers > 0 && oak(108).fresh > 0 && oak(108).leaves > 0)
  assert.equal(oak(108).fruit, 0)
  assert.equal(oak(286).fruit, 1)
  assert.equal(oak(329).fruit, 0)
  assert.equal(oak(329).autumn, 1)
  assert.equal(oak(341).fall, 1)
  assert.equal(oak(10).leaves, 0)
})

test('evergreen red pine has separate spring pollen and autumn cone signals', () => {
  const pine = (day:number) => phenology('pine', day)
  assert.equal(pine(118).pollen, 1)
  assert.equal(pine(118).cones, 0)
  assert.equal(pine(131).fresh, 1)
  assert.equal(pine(286).cones, 1)
  assert.equal(pine(286).pollen, 0)
  assert.ok(pine(308).fall > pine(20).fall)
  assert.ok(pine(20).leaves < pine(185).leaves)
})

test('temperature and latitude move spring and autumn oppositely, shift delays both', () => {
  const warm = {warmth: 3}, north = {latitude: 40}
  for (const [key, day, direction] of [['flowers', 84, 1], ['autumn', 299, -1]] as const) {
    const at = (climate?:Partial<import('./phenology.mjs').Climate>) => phenology('sakura', day, climate)[key]
    assert.ok(direction * (at(warm) - at()) > 0)
    assert.ok(direction * (at(north) - at()) < 0)
  }
  for (const species of trees) for (const shift of [-30, 30]) {
    for (const day of [0, 84.5, 319, 364.25]) {
      assert.deepEqual(phenology(species, day + shift, {shift}), phenology(species, day))
    }
  }
})

test('seed varies local timing only and sampling order does not matter', () => {
  const climate = Object.freeze({latitude: 35.68, warmth: 0, shift: 0})
  const tree = phenology('sakura', 85, climate, 17)
  assert.notEqual(tree.flowers, phenology('sakura', 85, climate, 23).flowers)
  assert.equal(phenology('pine', 20, climate, 17).snow, phenology('oak', 20, climate, 23).snow)
  tree.flowers = 0
  assert.ok(phenology('sakura', 85, climate, 17).flowers > 0)
  assert.deepEqual(phenology('oak', 73, climate), phenology('oak', 73))
  assert.throws(() => phenology('maple', 0), RangeError)
  assert.throws(() => phenology('oak', NaN), TypeError)
  assert.throws(() => phenology('oak', 0, {warmth: Infinity}), TypeError)
})
