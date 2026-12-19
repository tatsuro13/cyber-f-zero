import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster } from 'three'
import { circuits, Course } from '../src/race.js'
import { Batch, offset } from '../src/geometry.js'
import { piers } from '../src/viaduct.js'
import { structures } from '../src/landmarks.js'

// Smaller bounding spheres let the raycaster skip whole blocks of buildings.
function solidMeshes(batches) {
  const meshes = []
  for (const [name, batch] of Object.entries(batches)) {
    if (name === 'haze' || name === 'petals') continue
    const size = 128
    for (let i = 0; i < batch.indices.length / 6; i += size) {
      const part = new Batch()
      part.vertices = batch.vertices.slice(i * 12, (i + size) * 12)
      part.indices = batch.indices.slice(i * 6, (i + size) * 6).map((n) => n - i * 4)
      meshes.push(part.mesh())
    }
  }
  return meshes
}

test('scenery clears the full banked road, including both edges', () => {
  for (const [i, spec] of circuits.entries()) {
    const course = new Course(i)
    const batches = structures(course)
    if (spec.skyway) {
      batches.piers = new Batch()
      piers(course, batches.piers)
      assert.ok(batches.piers.indices.length > 0)
    }
    const meshes = solidMeshes(batches)
    assert.ok(meshes.length)
    for (const mesh of meshes) assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
    for (const [n, a] of course.frames.entries()) {
      for (const h of [0.5, 2.5, 5]) {
        const ray = new Raycaster(offset(a, -15.55, h), a.r, 0, 31.1)
        const hits = ray.intersectObjects(meshes, false)
        assert.equal(hits.length, 0, `${spec.name} frame ${n} at height ${h}`)
      }
    }
  }
})
