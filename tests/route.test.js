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
    ['5.76', 256],
    ['5.19', 278],
    ['6.78', 284],
    ['6.02', 319],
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

test('each new layout adds one grade-separated crossing, with clearance across the full road width', () => {
  const counts = []
  for (const i of circuits.keys()) {
    if (!circuits[i].skyway) continue
    const { frames, count } = new Course(i)
    let crossings = 0
    for (let a = 0; a < count; a++) {
      const p = frames[a].p,
        q = frames[(a + 1) % count].p
      // Exclude neighbours on the same run of asphalt, including the lap seam.
      for (let b = a + 24; b < Math.min(count, count + a - 24); b++) {
        const r = frames[b].p,
          s = frames[(b + 1) % count].p
        const x = r.x - p.x,
          z = r.z - p.z
        // Both decks extend up to 16.5 units sideways, plus the sampling interval.
        if (x * x + z * z > 39 * 39) continue
        assert.ok(Math.abs(p.y - r.y) > 25, circuits[i].name + ' deck clearance')
        // Intersect the two line segments in plan view, counting endpoints once.
        const dx = q.x - p.x,
          dz = q.z - p.z,
          ex = s.x - r.x,
          ez = s.z - r.z
        const det = dx * ez - dz * ex
        if (!det) continue
        const t = (x * ez - z * ex) / det,
          u = (x * dz - z * dx) / det
        if (t >= 0 && t < 1 && u >= 0 && u < 1) crossings++
      }
    }
    counts.push(crossings)
  }
  assert.deepEqual(counts, [1, 2, 3, 4])
})
