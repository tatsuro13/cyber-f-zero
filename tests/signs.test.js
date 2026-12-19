import test from 'node:test'
import assert from 'node:assert/strict'
import { shops, streets } from '../src/sign-art.js'
import { circuits, Course } from '../src/race.js'
import { crossings, district } from '../src/districts.js'

test('each shop has a unique bilingual sign and a valid tube icon', () => {
  assert.equal(shops.length, 32)
  assert.equal(new Set(shops.map(([name]) => name)).size, shops.length)
  const icons = new Set()
  for (const [name, latin, light, icon] of shops) {
    assert.match(name, /^\p{Script=Han}{2,4}$/u)
    assert.match(latin, /^[A-Z ]+$/)
    assert.match(light, /^#[a-f\d]{6}$/i)
    assert.ok(Number.isInteger(icon) && icon >= 0 && icon < 9)
    icons.add(icon)
  }
  assert.equal(icons.size, 9)
})

test('the four bilingual destinations are available to each course', () => {
  assert.equal(streets.length, circuits.length)
  for (const route of streets) {
    assert.equal(route.length, 8)
    for (let i = 0; i < route.length; i += 2) {
      assert.match(route[i], /^\p{Script=Han}+$/u)
      assert.match(route[i + 1], /^[a-z ]+$/i)
    }
  }
})

test('overpasses use valid sign tiles and stay in developed areas', () => {
  crossings.forEach((route, index) => {
    for (const [t, tile] of route) {
      assert.ok(district(index, t, 1) || district(index, t, -1))
      assert.ok(streets[index][tile * 2 + 1])
    }
  })
})

test('both sides open up together for long views, with separate markets in Kowloon', () => {
  for (const [index] of circuits.entries()) {
    const track = new Course(index)
    let empty = 0,
      run = 0,
      longest = 0
    for (let n = 0; n < track.count; n++) {
      const t = n / track.count
      if (district(index, t, 1) || district(index, t, -1)) {
        run = 0
        continue
      }
      empty++
      run += track.step
      longest = Math.max(longest, run)
    }
    assert.ok(empty / track.count > (track.spec.skyway ? 0.9 : [0.55, 0.8, 0.8, 0.75][index]))
    assert.ok(longest > (track.spec.skyway ? 1600 : [600, 900, 1200, 1000][index]))
  }
  for (const side of [-1, 1]) {
    assert.equal(district(0, 0.12, side), 'market')
    assert.equal(district(0, 0.2, side), undefined)
    assert.equal(district(0, 0.67, side), 'market')
  }
})
