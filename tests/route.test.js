import assert from 'node:assert/strict'
import test from 'node:test'
import { Course, circuits, metersPerUnit, speedometer } from '../src/race.js'
import { courseProjection } from '../src/route.js'

test('menu distances and elevations use the race clock and the actual course geometry', () => {
  const stats = circuits.map((_, i) => {
    const track = new Course(i)
    const { relief } = courseProjection(track, 860, 410)
    const distance = track.length * metersPerUnit
    const seconds = track.length / 150
    assert.equal(Math.round((distance / seconds) * 3.6), speedometer(150))
    return [(distance / 1000).toFixed(2), Math.round(relief * metersPerUnit)]
  })
  assert.deepEqual(stats, [
    ['5.03', 59],
    ['5.28', 58],
    ['5.89', 156],
    ['5.62', 65],
  ])
})

test('route previews keep the entire lap, relief and start flag inside their canvas', () => {
  for (const i of circuits.keys()) {
    const track = new Course(i)
    const { points } = courseProjection(track, 860, 410)
    assert.equal(points.length, track.count)
    assert.ok(points[0].x > 55 && points[0].y > 75)
    for (const { x, y, lift } of points) {
      assert.ok(x > 17 && x < 843 && y > 17 && y + lift < 410)
      assert.ok(lift >= 20)
    }
  }
})
