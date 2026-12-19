import assert from 'node:assert/strict'
import test from 'node:test'
import { buildMachine, CAR_SCALE } from '../src/ship.js'
import { machines, gridFor, EDGE } from '../src/race.js'

test('all four cars fit the track, with finite geometry, functional brake lamps and tyre contact', () => {
  assert.deepEqual(
    machines.map((m) => m.code),
    ['R35', 'R34', 'A80', 'FD3S'],
  )
  for (const i of machines.keys()) {
    const { body, wheel, spec } = buildMachine(i)
    for (const g of [body, wheel]) {
      const n = g.attributes.position.count
      for (const attr of Object.values(g.attributes)) {
        assert.equal(attr.count, n)
        assert.ok(attr.array.every(Number.isFinite))
      }
      assert.ok(g.index.array.every((idx) => idx < n))
      g.computeBoundingBox()
    }
    const box = body.boundingBox
    assert.ok(Math.abs(box.min.x + box.max.x) < 1e-5)
    assert.ok(box.max.x * CAR_SCALE + EDGE < 16)
    assert.ok(box.min.y > 0)
    assert.ok(Math.abs(wheel.boundingBox.min.y + spec.radius) < 1e-5)
    assert.ok(body.attributes.finishId.array.includes(5))
    assert.ok(body.attributes.finishId.array.includes(8))
    assert.ok(body.attributes.finishId.array.includes(9))
  }
})
test('rivals use lighter geometry with the same dimensions and lights', () => {
  for (const player of machines.keys()) {
    const pilot = gridFor((player + 1) % 4).find((p) => p.model === player)
    const detailed = buildMachine(player),
      rival = buildMachine(player, pilot)
    assert.equal(rival.spec, detailed.spec)
    assert.ok(rival.body.index.count < detailed.body.index.count)
    assert.ok(rival.wheel.index.count < detailed.wheel.index.count)
    assert.ok(rival.body.attributes.finishId.array.includes(8))
  }
})

test('each car has a distinct side silhouette even with colour and scale removed', () => {
  // Sample the roof, hood and spoiler at equal fractions of body length.
  const outlines = machines.map((_, index) => {
    const { body, spec } = buildMachine(index)
    const points = body.attributes.position
    const bins = new Array(28).fill(0)
    for (let k = 0; k < points.count; k++) {
      const i = Math.floor((points.getZ(k) / spec.length + 0.5) * bins.length)
      if (i >= 0 && i < bins.length) bins[i] = Math.max(bins[i], points.getY(k))
    }
    const height = Math.max(...bins)
    return bins.map((y) => y / height)
  })
  for (const [i, outline] of outlines.entries()) {
    for (let j = i + 1; j < outlines.length; j++) {
      const delta = outline.reduce((sum, y, k) => sum + Math.abs(y - outlines[j][k]), 0)
      assert.ok(delta / outline.length > 0.02, machines[i].code + ' and ' + machines[j].code)
    }
  }
})
