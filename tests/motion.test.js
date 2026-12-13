import test from 'node:test'
import assert from 'node:assert/strict'
import { Motion } from '../src/motion.js'
import { Course, Race } from '../src/race.js'

const track = new Course(0)
const boost = { turn: 0, brake: false, boost: true }
const base = { speed: 155, boosting: false, kick: 0, drift: 0 }
const dt = 1 / 120

test('boost builds quickly, settles and reacts to a pad while the button is held', () => {
  const m = new Motion()
  const full = { ...base, boosting: true }
  m.update(full, 0.067, false)
  assert.ok(m.punch > 0.95 && m.thrust > 0.6)
  for (let i = 0; i < 120; i++) m.update(full, dt, false)
  assert.ok(m.punch < 0.02 && m.thrust > 0.99)
  m.update({ ...full, kick: 0.77 }, 0.067, false)
  assert.ok(m.punch > 0.95)
  for (let i = 0; i < 120; i++) m.update(base, dt, false)
  assert.ok(m.punch < 0.02 && m.thrust < 0.01)
})

test('the same boost looks consistent at 30, 60 and 120 Hz', () => {
  const states = [30, 60, 120].map((hz) => {
    const m = new Motion()
    for (let i = 0; i < hz / 5; i++) m.update({ ...base, boosting: true }, 1 / hz, false)
    return m
  })
  for (const key of ['flow', 'punch', 'thrust']) {
    for (const m of states) assert.ok(Math.abs(states[0][key] - m[key]) < 1e-6)
  }
})

test('reduced motion removes camera impulses and drift compression', () => {
  const m = new Motion()
  m.update({ ...base, drift: 1 }, 0.1, true)
  assert.equal(m.compression, 0)
  m.update({ ...base, kick: 0.95 }, 0.08, true)
  assert.equal(m.punch, 0)
  assert.ok(m.flow > 0 && m.thrust > 0)
})

test('a rolling boost accelerates faster in a slipstream without raising the cap', () => {
  const runs = [false, true].map((draft) => {
    const race = new Race(track, 0)
    race.bots = draft ? [race.bots[2]] : []
    if (draft) Object.assign(race.bots[0], { x: 0, distance: 31, speed: 154 })
    race.speed = race.machine.speed
    race.tick(dt, { ...boost, boost: false })
    assert.equal(race.draft, draft)
    const cap = race.machine.speed + 55
    let ticks = 0
    while (race.speed < cap - 1e-5 && ticks < 60) {
      race.tick(dt, boost)
      ticks++
    }
    assert.ok(Math.abs(race.speed - cap) < 1e-5)
    return ticks
  })
  assert.deepEqual(runs, [36, 24])
})

test('a close pass signals the correct side and relative speed exactly once, even across a lap', () => {
  for (const sign of [-1, 1]) {
    const events = []
    const race = new Race(track, 0, (event, details) => {
      if (event === 'flyby') events.push(details)
    })
    const b = race.bots[0]
    race.bots = [b]
    race.speed = 150
    Object.assign(b, { x: sign * 6, distance: track.length - sign * 0.3, speed: 150 + sign * 65 })
    for (let i = 0; i < 4; i++) race.tick(dt, { ...boost, boost: false })
    assert.equal(events.length, 1)
    assert.equal(Math.sign(events[0].offset), sign)
    assert.ok(Math.abs(events[0].relative - sign * 65) < 2)
  }
})

test('slow, distant or colliding rivals do not trigger a flyby', () => {
  for (const [x, speed] of [
    [6, 146],
    [12, 80],
    [0, 80],
  ]) {
    const events = []
    const race = new Race(track, 0, (name) => events.push(name))
    race.speed = 150
    if (x === 12) race.x = -5
    const b = race.bots[0]
    race.bots = [b]
    Object.assign(b, { x, distance: 0.01, speed })
    race.tick(dt, { ...boost, boost: false })
    assert.equal(events.includes('flyby'), false)
    assert.equal(events.includes('contact'), x === 0)
  }
})
