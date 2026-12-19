import * as T from 'three'
import { Batch, vector as v, offset, seeded, haloTexture, site, strut } from './geometry.js'
import { viaduct } from './viaduct.js'
import { wayfinding } from './sign-art.js'
import { kotoStructures } from './koto.js'

const up = v(0, 1, 0)
const steel = 0x13223a,
  ink = 0x080e20,
  white = 0xcfffff,
  aqua = 0x16eaff,
  red = 0xff1939

function bridge(track, frame, lights, glow) {
  const glowColor = track.spec.skyway ? track.spec.lights[0] : aqua
  for (const t of track.spec.skyway ? [0.571, 0.697] : [0.183, 0.285]) {
    const mid = t * track.length
    const a = track.sample(mid)
    const { at, box } = site(a.p, Math.atan2(a.f.x, -a.f.z))
    for (const side of [-1, 1]) {
      const leg = (y, z = 0, dx = 0) => at(side * (25 - 0.168 * y + dx), y, z)
      const base = track.spec.skyway ? a.p.y + 31 : 60
      box(frame, side * 25, 6 - base / 2, 0, 9, base, 14, steel)
      box(frame, side * 25, 4, 0, 9.1, 1, 14.2, white)
      strut(frame, leg(2), leg(94), 5, steel, 8)
      for (const face of [-1, 1]) {
        strut(frame, leg(3, 4.13 * face, 1.4), leg(94, 4.13 * face, 1.4), 0.68, glowColor)
        strut(frame, leg(3, 4.13 * face, -1.4), leg(94, 4.13 * face, -1.4), 0.24, white)
        for (let i = 0; i < 11; i++) {
          const pillar = leg(89 - i * 3.9, face * 3)
          const s = mid + face * (148 - i * 12)
          const end = track.sample(s)
          const foot = offset(end, side * 18.4, 0)
          frame.box(foot, end.r, end.up, end.f, 4.25, 2.4, 2.4, steel)
          strut(lights, pillar, foot, i % 3 === 0 ? 0.34 : 0.21, i % 3 === 0 ? white : 0x60acde)
        }
      }
      box(lights, 9.3 * side, 94.4, 0, 4.8, 1.2, 8.5, glowColor)
      box(lights, 9.3 * side, 96, 0, 1.2, 1.9, 1.2, red)
      glow(at(9.3 * side, 96), 14, red)
      glow(at(25 * side, 5), 24, glowColor)
    }
    for (const h of [38, 80]) {
      const w = (25 - h * 0.168) * 2
      box(frame, 0, h, 0, w, 4, 6, ink)
      box(lights, 0, h - 1.86, 0, w, 0.51, 6.2, glowColor)
      box(lights, 0, h + 1.75, 0, w, 0.24, 6.2, white)
      for (let i = -3; i <= 3; i++) box(lights, i * w * 0.1, h, 0, 1.7, 0.43, 6.24, white)
    }
  }
}

// A scarlet three-masted junk. Bent battens open out the sail near the top.
function junk(frame, lights, glow, x, z, heading, scale) {
  const { at, box } = site(v(x, -24, z), heading)
  const p = (x, y, z = 0) => at(x * scale, y * scale, z * scale)
  for (const side of [-1, 1]) {
    const hull = (t, y) => p(38 * t * (0.87 + 0.013 * y), y + 5 * Math.pow(t, 4), side * (1 - t * t) * 6)
    for (let j = -10; j < 10; j++) {
      const a = j / 10,
        b = (j + 1) / 10
      for (const [low, high, col] of [
        [-5, 6, ink],
        [6, 6.5, 0xff9321],
        [6.5, 8, 0x281222],
        [8, 8.3, red],
      ]) {
        frame.face(hull(a, low), hull(b, low), hull(b, high), hull(a, high), col)
      }
    }
  }
  box(frame, 0, 8 * scale, 0, 47 * scale, 6 * scale, 10 * scale, ink)
  for (let j = -7; j <= 7; j++)
    box(lights, j * 3 * scale, 9.5 * scale, 0, 2 * scale, 1.5 * scale, 10.2 * scale, 0xffbb55)
  for (const [x0, h, w] of [
    [-27, 37, 18],
    [-9, 53, 27],
    [16, 34, 21],
  ]) {
    strut(frame, p(x0, 7), p(x0, h + 14), 0.76 * scale, ink)
    const sail = (t, s) =>
      p(
        x0 + w * (s * (0.83 + 0.24 * Math.sin(3 * t) - 0.36 * t * t) - 0.23 * t * t),
        11 + h * (t * (1 - 0.18 * s) + 0.07 * s),
        s * 2 + 3 * Math.sin(s * Math.PI),
      )
    for (let j = 0; j < 9; j++) {
      const a = j / 9,
        b = (j + 1) / 9
      for (let i = 0; i < 6; i++) {
        const l = i / 6,
          r = (i + 1) / 6
        const color = [0xc0041f, 0xff1819, 0xff331d, 0xff391c, 0xff210a, 0xb90817][i]
        lights.face(sail(a, l), sail(a, r), sail(b, r), sail(b, l), color)
      }
      strut(frame, sail(a, 0), sail(a, 1), 0.49 * scale, 0x490918)
      strut(lights, sail(a, 1), sail(b, 1), 0.38 * scale, 0xff8f43)
    }
    strut(lights, sail(1, 0), sail(1, 1), 0.6 * scale, 0xff9b6a)
    glow(p(x0 + 7, h * 0.75), h * 1.48 * scale, 0xff2614)
  }
}

function wheel(frame, lights, glow, x, z, heading) {
  const { at, box } = site(v(x, 48, z), heading)
  const rim = (a, r, d = 0) => at(Math.sin(a) * r, Math.cos(a) * r, d)
  for (const side of [-1, 1]) {
    for (const j of [-1, 1]) {
      strut(frame, at(0, 0, side * 6), at(j * 33, -80, side * 12), 3, ink)
      strut(lights, at(0, 0, side * 7.7), at(j * 33, -80, side * 14), 0.83, 0xff405a)
    }
  }
  box(frame, 0, -66, 0, 95, 13, 36, steel)
  box(lights, 0, -60, 0, 96, 1, 37, 0xffac50)
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48,
      b = ((i + 1) * Math.PI) / 48
    for (const [rad, d, col, w] of [
      [54, 0, steel, 2],
      [55, -1, 0xff345b, 1.02],
      [51, -1, 0xffac89, 0.68],
      [7, -6, red, 1.72],
    ]) {
      strut(lights, rim(a, rad, d), rim(b, rad, d), w, col)
    }
    if (i % 3 === 0) {
      for (const side of [-1, 1])
        strut(lights, rim(a, 53), rim(a + 0.62 * side, 7, -5), 0.24, side === 1 ? 0xff717b : 0x7e5779)
      const cabin = rim(a, 56)
      frame.box(cabin, v(1, 0, 0), up, v(0, 0, 1), 5.2, 5.4, 5.2, 0x260e26)
      lights.box(cabin, v(1, 0, 0), up, v(0, 0, 1), 5.35, 2.8, 5.35, 0xff3361)
      glow(cabin, 15, red)
    }
  }
  glow(at(0, 0, -8), 55, red)
}

// Triangulated rock with a broken ridgeline, warm edges facing the sunset.
function crag(batch, random, x, z, radius, peak) {
  const steps = 64
  const ridges = Array.from({ length: steps }, (_, i) => 0.88 + 0.11 * Math.sin(i * 1.37) + random() * 0.19)
  let last
  for (let j = 0; j <= 10; j++) {
    const ring = ridges.map((r, i) => {
      const t = j / 10,
        angle = (i * 2 * Math.PI) / steps,
        d = t * radius * (r + 0.063 * random())
      const ledge = Math.sin(angle * 3 + 1.35) + 0.75 * Math.cos(2 * angle + t * 4)
      const y =
        peak -
        1.15 * d +
        Math.sin(t * 5) * 9 +
        Math.min(t * 2, 1) * (ledge * 8 + random() * 6) -
        (j === 10 ? 430 : 0)
      return v(x + d * Math.cos(angle), y, z + d * Math.sin(angle))
    })
    if (last)
      for (let i = 0; i < steps; i++) {
        const k = (i + 1) % steps
        const light = last[i].z < z
        const tone = light ? (random() > 0.45 ? 0x48213b : 0x622b46) : random() > 0.4 ? 0x211631 : 0x19152a
        batch.face(last[i], last[k], ring[k], ring[i], tone)
        if (j < 6 && random() > 0.58) {
          const b = ring[i],
            h = 5 + random() * 6
          for (const axis of [v(1, 0, 0), v(0, 0, 1)]) {
            for (let layer = 0; layer < 3; layer++) {
              const width = h * (0.38 - 0.076 * layer)
              const base = b.clone().addScaledVector(up, h * (0.19 * layer - 0.12))
              const top = base.clone().addScaledVector(up, h * 0.57)
              batch.face(
                base.clone().addScaledVector(axis, -width),
                top,
                top,
                base.addScaledVector(axis, width),
                0x171127,
              )
            }
          }
        }
      }
    last = ring
  }
}

function mountaintop(frame, lights, glow) {
  const random = seeded(529)
  for (const [x, z, r, h] of [
    [-260, -220, 155, 76],
    [-125, -416, 152, 47],
    [235, 227, 145, 85],
    [421, 55, 132, 53],
    [92, 2, 165, 25],
    [-295, 240, 160, 18],
  ]) {
    crag(frame, random, x, z, r, h)
  }
  // Cantilevered roof and curved glass terrace over the summit.
  const { at, box } = site(v(-260, 76, -220), 0.89)
  box(frame, 0, 7, 0, 29, 28, 18, steel)
  for (let i = 0; i < 7; i++) box(lights, 0, i * 3, 0, 29.2, 0.62, 18.2, 0xff984a)
  for (let i = 0; i < 30; i++) {
    const x = -45 + i * 3
    const arc = (x, y, z) => at(x, y + Math.pow(x / 45, 2) * 11, z)
    for (const s of [-1, 1]) {
      for (const [y1, y2, c] of [
        [16, 18, ink],
        [18, 19, 0xff5fe7],
        [19, 24, 0x392341],
        [24, 28, 0xffb45b],
        [28, 30, ink],
        [30, 31, 0xffad77],
      ]) {
        frame.face(arc(x, y1, s * 15), arc(x + 3, y1, s * 15), arc(x + 3, y2, s * 15), arc(x, y2, s * 15), c)
      }
      strut(frame, arc(x, 18, s * 15.1), arc(x, 30, s * 15.1), 0.5, ink)
    }
    for (const y of [16, 31])
      frame.face(arc(x, y, -15), arc(x + 3, y, -15), arc(x + 3, y, 15), arc(x, y, 15), ink)
  }
  for (const [x, z, y, h] of [
    [-228, -205, 32, 130],
    [-208, -187, 1, 105],
    [217, 247, 36, 128],
    [251, 198, 28, 88],
  ]) {
    const { at, box } = site(v(x, y, z), 0)
    for (const s of [-1, 1]) {
      const p = (t, side = s) => at(side * (1 + 6 * (1 - t)), t * h)
      strut(frame, p(0), p(1), 0.9, ink)
      for (let i = 0; i < 12; i++) strut(frame, p(i / 12), p((i + 1) / 12, -s), 0.5, steel)
    }
    for (let i = 0; i < 3; i++) {
      box(frame, 0, h - i * 11, 0, 10, 2, 10, ink)
      box(lights, 0, h - i * 11 + 1, 0, 10.3, 0.8, 10.3, red)
    }
    box(frame, 0, h + 10, 0, 1.4, 25, 1.4, ink)
    box(lights, 0, h + 23, 0, 1.8, 2.5, 1.8, red)
    glow(at(0, h + 23), 25, red)
  }
}

export function structures(track) {
  if (track.spec.name === 'KOTO') return kotoStructures(track)
  const frame = new Batch(),
    lights = new Batch(),
    haze = new Batch()
  function glow(p, size, col) {
    const point = (x, y) => p.clone().add(v((x * size) / 2, (y * size) / 2, 0))
    haze.face(point(-1, -1), point(1, -1), point(1, 1), point(-1, 1), col)
  }
  if (track.spec.skyway) {
    if (track.spec.skyway === 'harbour') {
      bridge(track, frame, lights, glow)
      junk(frame, lights, glow, 110, -48, -0.3, 1.52)
    }
    if (track.spec.skyway === 'summit') {
      const random = seeded(934)
      for (const s of [-1, 1]) {
        crag(frame, random, 416 * s, 0, 65, 217)
        crag(frame, random, 385 * s, 24 * s, 41, 173)
        crag(frame, random, 343 * s, -268 * s, 137, 119)
      }
    }
    const signs = viaduct(track, frame, lights, glow)
    return { frame, lights, haze, signs }
  }
  if (track.index === 0) {
    wheel(frame, lights, glow, -252, 472, -1.88)
  } else if (track.index === 1) {
    bridge(track, frame, lights, glow)
    junk(frame, lights, glow, -592, -273, 0.17, 1.2)
    junk(frame, lights, glow, 404, 89, -1.95, 0.94)
  } else {
    mountaintop(frame, lights, glow)
  }
  return { frame, lights, haze }
}
export function landmarks(track) {
  const { frame, lights, haze, signs } = structures(track)
  const group = new T.Group()
  group.add(
    frame.mesh(),
    lights.mesh(),
    haze.mesh({
      map: haloTexture(),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.53,
      fog: false,
    }),
  )
  if (signs) group.add(signs.mesh({ map: wayfinding(track.index) }))
  return group
}
