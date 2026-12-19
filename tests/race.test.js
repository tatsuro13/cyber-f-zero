import test from 'node:test'
import assert from 'node:assert/strict'
import { Course, Race, machines, circuits, gridFor, FIELD_SIZE, EDGE, LAPS, timeText } from '../src/race.js'

const courses = circuits.map((_, i) => new Course(i))
const dt = 1 / 120
const neutral = { turn: 0, brake: false, boost: false }

test('closed courses maintain an orthonormal frame at the lap boundary', () => {
  for (const track of courses) {
    const seam = track.sample(track.length)
    assert.ok(seam.p.distanceTo(track.sample(0).p) < 1e-6)
    assert.ok(track.sample(-0.01).p.distanceTo(seam.p) < 0.011)
    for (const { r, f, up } of track.frames) {
      assert.ok(Math.abs(r.dot(f)) < 1e-6)
      assert.ok(Math.abs(up.dot(f)) < 1e-6)
      assert.ok(Math.abs(up.length() - 1) < 1e-6)
      assert.ok(up.y > 0.82)
    }
  }
})

function finishRace(course, model, strategy) {
  const events = []
  const race = new Race(course, model, (e) => events.push(e))
  let ticks = 0
  while (!race.finished && ++ticks < 120 * 120) {
    race.tick(dt, strategy(race))
    assert.ok(race.power >= 0 && race.power <= 100)
    assert.ok(Math.abs(race.x) <= EDGE)
    assert.ok(race.rank >= 1 && race.rank <= FIELD_SIZE)
    assert.equal(race.rank, 1 + race.bots.filter((b) => b.distance > race.distance).length)
  }
  assert.equal(race.lapTimes.length, LAPS)
  assert.ok(Math.abs(race.lapTimes.reduce((sum, t) => sum + t, 0) - race.time) < 1e-8)
  assert.equal(events.filter((e) => e === 'lap').length, LAPS - 1)
  assert.equal(events.filter((e) => e === 'finish').length, 1)
  const time = race.time
  race.tick(dt, neutral)
  assert.equal(time, race.time)
  return race
}

for (const course of courses)
  test(course.spec.name + ' rewards active steering across all machines', () => {
    for (const i of machines.keys()) {
      const idle = finishRace(course, i, () => ({ ...neutral, boost: true }))
      const driven = finishRace(course, i, (r) => ({
        turn: Math.abs(r.x) > 4 ? -Math.sign(r.x) : 0,
        brake: false,
        boost: Math.abs(course.sample(r.distance + 30).curve) < 0.005,
      }))
      assert.ok(idle.rank > 1)
      assert.ok(driven.rank < idle.rank)
      assert.ok(driven.time < idle.time)
    }
  })

test('boost depletes, locks briefly and recharges', () => {
  const r = new Race(courses[0], 0)
  r.power = 0.03
  const input = { ...neutral, boost: true }
  r.tick(dt, input)
  assert.equal(r.power, 0)
  r.tick(dt, input)
  assert.equal(r.boosting, false)
  for (let i = 0; i < 360; i++) r.tick(dt, neutral)
  r.tick(dt, input)
  assert.equal(r.boosting, true)
})

test('three unique rivals enter with different machines and separate starting positions', () => {
  for (const player of machines.keys()) {
    const bots = new Race(courses[0], player).bots
    assert.deepEqual(
      bots.map((b) => b.pilot),
      gridFor(player),
    )
    assert.equal(new Set([player, ...bots.map((b) => b.pilot.model)]).size, 4)
  }
  const r = new Race(courses[0], 0)
  const rivals = gridFor(0)
  assert.equal(r.bots.length, 3)
  assert.equal(r.rank, 4)
  assert.equal(new Set(rivals.map((p) => p.name)).size, 3)
  assert.equal(new Set(rivals.map((p) => p.color)).size, 3)
  assert.equal(new Set(rivals.map((p) => p.model)).size, 3)
  for (const a of r.bots) {
    assert.ok(machines[a.pilot.model])
    assert.ok(a.distance > 6)
    for (const b of r.bots) {
      if (a !== b) assert.ok(Math.abs(a.distance - b.distance) > 6 || Math.abs(a.x - b.x) > 5)
    }
  }
})

test('rivals continue racing within passing range during the second lap after a boost start', () => {
  for (const course of courses) {
    const race = new Race(course, 0)
    let close = 0,
      samples = 0,
      passes = 0
    while (race.lap < 3 && race.time < 90) {
      const previous = race.rank
      race.tick(dt, { ...neutral, turn: Math.abs(race.x) > 4 ? -Math.sign(race.x) : 0, boost: true })
      if (race.lap !== 2) continue
      samples++
      if (race.rank < previous) passes++
      if (race.bots.some((b) => b.distance > race.distance && b.distance < race.distance + 92)) close++
      for (const b of race.bots) assert.ok(Math.abs(b.x) <= EDGE && b.speed > 0)
    }
    assert.ok(close > samples * 0.5, course.spec.name)
    assert.ok(passes > 0, course.spec.name)
  }
})
test('boost strips act only in their own lanes and are repeatable next lap', () => {
  const r = new Race(courses[1], 1)
  for (const [lap, x] of [
    [0, 0],
    [1, 11],
    [2, 0],
  ]) {
    r.power = 50
    r.speed = 100
    r.x = x
    r.kick = 0
    r.distance = lap * r.track.length + r.track.pads[0].s - 0.2
    r.tick(dt, neutral)
    assert.equal(r.kick > 0, x === 0)
    assert.equal(r.power > 60, x === 0)
  }
})
test('a rail strike reduces speed and prevents continuous damage', () => {
  const r = new Race(courses[2], 2)
  r.x = EDGE
  r.vx = 20
  r.speed = 130
  r.tick(dt, { ...neutral, turn: 1 })
  assert.ok(r.hit > 0 && r.speed < 100 && r.vx < 0)
  const v = r.speed
  r.tick(dt, neutral)
  assert.ok(r.speed >= v)
})
test('clock rounds across minute boundaries', () => {
  assert.equal(timeText(59.99998), '01:00.000')
  assert.equal(timeText(67.55), '01:07.550')
})

test('drift exit boost requires steering into the bend and releasing the brake', () => {
  const c = courses[0]
  const s = c.frames.findIndex((a) => a.curve > 0.004) * c.step
  for (const turn of [-1, 0, 1]) {
    const r = new Race(c, 0)
    r.distance = s
    r.speed = 150
    r.power = 55
    for (let i = 0; i < 36; i++) r.tick(dt, { brake: true, boost: false, turn })
    assert.equal(r.drift === 1, turn === 1)
    assert.equal(r.kick, 0)
    r.tick(dt, neutral)
    assert.equal(r.kick > 0, turn === 1)
    assert.equal(r.drift, 0)
  }
})

test('a second contact during cooldown keeps hulls separate without a second penalty', () => {
  const r = new Race(courses[0], 0)
  const bot = r.bots[0]
  bot.distance = 0.1
  bot.x = 0.5
  bot.hit = 0.5
  r.hit = 0.15
  r.speed = 120
  r.tick(dt, neutral)
  assert.ok(Math.abs(bot.x - r.x) >= 4)
  assert.ok(r.speed >= 120)
})

test('descents add speed and climbs scrub it only on the elevated courses', () => {
  for (const track of courses) {
    for (const sign of [-1, 1]) {
      const race = new Race(track, 0)
      const slopes = track.frames.map(({ f }) => sign * f.y)
      race.distance = slopes.indexOf(Math.max(...slopes)) * track.step
      race.speed = race.machine.speed
      race.tick(dt, neutral)
      assert.equal(Math.sign(race.speed - race.machine.speed), track.spec.skyway ? -sign : 0, track.spec.name)
    }
  }
})
