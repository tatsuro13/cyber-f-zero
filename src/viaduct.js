import { Batch, offset, seeded, site, strut, vector as v } from './geometry.js'

const ink = 0x080e21,
  steel = 0x213550,
  white = 0xcfffff
const { cos, sin, PI } = Math
const sides = [-1, 1]

// Check the entire column, not just the contact point on the upper deck.
// A gap in the row of piers lets the lower road pass underneath.
export function piers(track, foundation) {
  const bottom = track.spec.skyway === 'summit' ? -420 : -26
  for (let i = 0; i < track.count; i += 16) {
    const a = track.frames[i]
    const blocked = track.frames.some(({ p }, j) => {
      const gap = Math.abs(j - i)
      if (gap < 16 || track.count - gap < 16 || p.y > a.p.y + 12) return false
      return (p.x - a.p.x) ** 2 + (p.z - a.p.z) ** 2 < 34 ** 2
    })
    if (blocked) continue
    const { at, box } = site(a.p, Math.atan2(a.f.x, -a.f.z))
    const h = a.p.y - bottom
    box(foundation, 0, -h / 2 - 3, 0, 6.8, h - 6, 6.2, ink)
    box(foundation, 0, -11, 0, 8, 3, 7.4, steel)
    for (const side of sides) {
      strut(foundation, at(0, -13), offset(a, 12 * side, -2.6), 3.6, steel, 5)
      box(foundation, 3.45 * side, -h / 2 - 6, 0, 0.2, h - 12, 0.55, track.spec.lights[1])
    }
    box(foundation, 0, -11, 0, 8.1, 0.56, 7.5, track.spec.lights[0])
    foundation.box(offset(a, 0, -2.7), a.r, a.up, a.f, 31, 2.5, 5.4, steel)
  }
}

function directions(track, frame, lights) {
  const signs = new Batch()
  track.spec.gates.forEach((t, i) => {
    const a = track.sample(t * track.length)
    const pt = (x, y, z = 0) => offset(a, x, y, z)
    const box = (batch, x, y, w, h, d, color) => batch.box(pt(x, y), a.r, a.up, a.f, w, h, d, color)
    for (const s of sides) {
      box(frame, s * 17.4, 6, 1.7, 15, 1.9, ink)
      box(lights, s * 16.85, 6, 0.28, 14, 2, track.spec.lights[0])
    }
    box(frame, 0, 13, 36, 1.9, 2, steel)
    box(lights, 0, 12.2, 36, 0.3, 2.1, white)
    box(frame, 0, 13.5, 23, 5.1, 2.32, ink)
    signs.face(
      pt(-11, 11.2, -1.2),
      pt(11, 11.2, -1.2),
      pt(11, 15.8, -1.2),
      pt(-11, 15.8, -1.2),
      0xffffff,
      0,
      (3 - i) / 4 + 0.002,
      1,
      (4 - i) / 4 - 0.002,
    )
  })
  return signs
}

function sunPass(track, frame, lights, glow) {
  // Open ribs follow the banking rather than cutting across the hairpins.
  for (const t of [0.207, 0.441, 0.683, 0.88]) {
    for (let i = 0; i < 12; i++) {
      const a = track.sample(track.length * t + i * 11)
      const h = 15 + 6 * cos((i * PI) / 6)
      for (const s of sides) {
        const foot = offset(a, 17.7 * s, -1)
        const elbow = offset(a, 23 * s, h * 0.7, -1.6)
        const tip = offset(a, (10 + 9 * sin(i * 0.42)) * s, h + 6, -3)
        for (const [p, q] of [
          [foot, elbow],
          [elbow, tip],
        ]) {
          strut(frame, p, q, 1.6, 0x5b1a2b, 2.4)
          const rim = (x) => x.clone().addScaledVector(a.f, -1.35)
          strut(lights, rim(p), rim(q), 0.58, i % 3 === 0 ? 0xffedde : 0xff681b)
        }
        glow(tip, 16, 0xff4808)
      }
    }
  }
}

function festival(track, frame, lights, glow) {
  // Three temple spires, one inside each leaf of the knot.
  const gold = 0xffb526,
    red = 0xff193b
  for (const [x, z, h] of [
    [0, -262, 242],
    [-273, 117, 189],
    [279, 105, 207],
  ]) {
    const { at, box } = site(v(x, 0, z), 0.25)
    const step = h / 8
    box(frame, 0, h / 2 - 15, 0, 31, h + 30, 31, ink)
    for (let k = 1; k <= 8; k++) {
      const y = step * k,
        r = 47 - 2 * k
      const edge = (i, scale, dy) => at(scale * r * cos((i * PI) / 8), y + dy, scale * r * sin((i * PI) / 8))
      for (let j = 0; j < 16; j++) {
        const e = (i) => edge(i, 1, i % 2 ? 0 : 4.8)
        frame.face(e(j), e(j + 1), edge(j + 1, 0.48, 11), edge(j, 0.48, 11), j % 2 ? 0x491433 : 0x2d1030)
        lights.face(
          e(j),
          e(j + 1),
          edge(j + 1, 1, (j + 1) % 2 ? -1 : 3.8),
          edge(j, 1, j % 2 ? -1 : 3.8),
          gold,
        )
        if (j % 2 === 0) {
          strut(frame, edge(j, 0.58, -step + 4), edge(j, 0.58, 4), 3, 0x700818)
          strut(lights, edge(j, 0.62, -step + 6), edge(j, 0.62, 2), 1.2, red)
          glow(e(j), 25, red)
        }
      }
      box(lights, 0, y - 4, 0, 31.5, 4, 31.5, red)
      box(lights, 0, y - 6.5, 0, 32, 0.55, 32, gold)
    }
    for (let j = 0; j < 7; j++) box(lights, 0, h + 11 + j * 3, 0, 16 - 2 * j, 1.2, 16 - 2 * j, gold)
    box(lights, 0, h + 23, 0, 1.6, 42, 1.6, gold)
    glow(at(0, h + 40), 46, gold)
  }
  // A pair of lantern processions marks the two approaches to the low crossing.
  for (const t of [0.094, 0.452, 0.795]) {
    for (let i = 0; i < 27; i++) {
      const a = track.sample(t * track.length + 9 * i)
      for (const side of sides) {
        const p = offset(a, side * (22 + 4 * cos(i * 0.5)), 12 + 6 * sin(i * 0.4 + side))
        const { box } = site(p, i)
        const color = (i + side) % 3 ? 0xff2b0d : gold
        box(lights, 0, 0, 0, 1.8, 2.6, 1.8, color)
        box(lights, 0, -1.2, 0, 2, 0.35, 2, 0xffde86)
        glow(p, 13, color)
      }
    }
  }
  const random = seeded(397)
  for (let i = 0; i < 460; i++) {
    const p = v((random() - 0.5) * 1050, 30 + random() * 275, (random() - 0.5) * 950)
    if (track.frames.some((a) => a.p.distanceToSquared(p) < 30 ** 2)) continue
    const { at, box } = site(p, random() * PI)
    box(lights, 0, 0, 0, 1.8, 2.8, 1.8, i % 3 ? 0xff4912 : gold)
    box(lights, 0, -1.1, 0, 1.88, 0.56, 1.88, 0xffe398)
    glow(at(0, 0), 14, i % 3 ? red : gold)
  }
}

function spaceLift(frame, lights, glow) {
  // Ahead of the climb and visible again through the inner switchback.
  const { at, box } = site(v(-405, 0, 0), 0)
  const violet = 0x9f56ff,
    ice = 0x2effff
  box(frame, 0, 142, 0, 18, 340, 18, ink)
  box(lights, 0, 445, 0, 3.4, 320, 3.4, white)
  for (let i = 0; i < 8; i++) {
    const x = cos((i * PI) / 4),
      z = sin((i * PI) / 4)
    strut(frame, at(x * 34, -24, z * 34), at(x * 4, 344, z * 4), 7, steel)
    strut(lights, at(x * 38, -24, z * 38), at(x * 7, 348, z * 7), 1.7, ice)
  }
  for (const [y, r, tilt] of [
    [44, 48, -0.26],
    [101, 55, 0.47],
    [167, 42, 0.38],
    [242, 87, -0.3],
    [302, 154, 0.19],
  ]) {
    const ring = (i, dr = 0, dy = 0) => {
      const a = (i * PI) / 48
      return at((r + dr) * cos(a), y + tilt * r * sin(a) + dy, (r + dr) * sin(a))
    }
    for (let i = 0; i < 96; i++) {
      frame.face(ring(i, -7), ring(i), ring(i + 1), ring(i + 1, -7), steel)
      lights.face(ring(i), ring(i, 0, 2), ring(i + 1, 0, 2), ring(i + 1), i % 8 === 0 ? white : violet)
      lights.face(ring(i, -6, -1), ring(i, -6), ring(i + 1, -6), ring(i + 1, -6, -1), ice)
      if (i % 8 === 0) {
        glow(ring(i), 29, violet)
        strut(frame, at(0, y - 18), ring(i, -6), 1.45, ink)
      }
    }
  }
  for (let y = 350; y < 580; y += 32) glow(at(0, y), 70, ice)
}

export function viaduct(track, frame, lights, glow) {
  switch (track.spec.skyway) {
    case 'summit':
      sunPass(track, frame, lights, glow)
      break
    case 'festival':
      festival(track, frame, lights, glow)
      break
    case 'orbit':
      spaceLift(frame, lights, glow)
      break
  }
  return directions(track, frame, lights)
}
