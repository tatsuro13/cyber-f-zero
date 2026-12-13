import test from 'node:test'
import assert from 'node:assert/strict'
import { Course, Race, circuits, machines } from '../src/race.js'
import { coast, results, RESULTS_AT } from '../src/finale.js'

test('winning, setting a personal record and recording the fastest lap are independent', () => {
  const race = { time: 63, rank: 1, lapTimes: [22, 20, 21] }
  assert.deepEqual(results(race, 62), { winner: true, record: false, bestLap: 1, suffix: 'ST' })
  assert.equal(results(race, 63).record, false)
  for (const [i, suffix] of ['ND', 'RD', 'TH'].entries()) {
    const placed = { ...race, rank: i + 2 }
    assert.deepEqual(results(placed, 64), { winner: false, record: true, bestLap: 1, suffix })
    assert.equal(results(placed, 0).record, true)
  }
})

test('the camera sequence and replay leave the race and all three splits intact', () => {
  for (const index of circuits.keys()) {
    const race = new Race(new Course(index), index % machines.length)
    while (!race.finished && race.time < 120) race.tick(1 / 120, { turn: 0, brake: false, boost: true })
    assert.equal(race.finished, true)
    assert.equal(race.lapTimes.length, 3)
    const state = JSON.stringify(race)
    const first = coast(race, 0)
    assert.equal(first.x, race.x)
    assert.equal(first.distance, race.distance)
    assert.equal(first.speed, race.speed)
    let prior = first
    for (let frame = 1; frame <= 600; frame++) {
      const pose = coast(race, frame / 60)
      assert.ok(pose.distance >= prior.distance)
      assert.ok(Math.abs(pose.x) <= Math.abs(prior.x))
      assert.ok(pose.speed <= prior.speed)
      for (const [i, bot] of pose.bots.entries()) {
        const lead = race.bots[i].distance - race.distance
        if (Math.abs(lead) < race.track.length / 2) assert.equal(bot.distance >= pose.distance, lead >= 0)
      }
      prior = pose
    }
    assert.equal(Math.abs(coast(race, RESULTS_AT).x), 0)
    assert.deepEqual(coast(race, 0), first)
    assert.equal(JSON.stringify(race), state)
  }
})
