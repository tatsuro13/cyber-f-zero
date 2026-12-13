import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3 } from 'three'
import { buildMachine } from '../src/ship.js'
import { machines, rivals, EDGE } from '../src/race.js'

test('the three chassis have distinct silhouettes and two separate aero surfaces', () => {
  const shapes = machines.map((_, index) => {
    const { body, wings } = buildMachine(index)
    const bounds = new Box3()
    assert.equal(wings.length, 2)
    for (const g of [body, ...wings]) {
      const n = g.attributes.position.count
      for (const attr of Object.values(g.attributes)) {
        assert.equal(attr.count, n)
        assert.ok(attr.array.every(Number.isFinite))
      }
      assert.ok(g.index.array.every((i) => i < n))
      g.computeBoundingBox()
      bounds.union(g.boundingBox)
    }
    assert.ok(Math.abs(bounds.min.x + bounds.max.x) < 1e-5)
    assert.ok(bounds.max.x + EDGE < 16)
    assert.ok(bounds.min.y > -1)
    assert.ok(body.attributes.finishId.array.includes(5))
    return [bounds.max.x, bounds.min.z, bounds.max.y]
  })
  for (const axis of [0, 1, 2]) assert.equal(new Set(shapes.map((s) => s[axis])).size, 3)
})

test('rivals use matching lighter models without the player livery', () => {
  for (const pilot of rivals) {
    const detailed = buildMachine(pilot.model)
    const rival = buildMachine(pilot.model, pilot)
    assert.equal(rival.style.color, pilot.color)
    assert.equal(rival.style.end, detailed.style.end)
    assert.ok(rival.body.index.count < detailed.body.index.count)
    assert.ok(!rival.body.attributes.finishId.array.includes(5))
  }
})
