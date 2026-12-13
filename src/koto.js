import * as T from 'three'
import { Batch, vector as v, offset, seeded, site, strut, paint, haloTexture } from './geometry.js'
import { district } from './districts.js'
import { streets } from './sign-art.js'

const wood = 0x391c27,
  red = 0xcb2819,
  ink = 0x1d1529,
  gold = 0xffbd57
const sides = [-1, 1]
const shops = ['甘味処', '旅籠', '呉服', '茶房', '蕎麦', '酒蔵', '和菓子', '染物']
const crest = shops.length + 4
const atlasSize = crest + 1
const heading = (a) => Math.atan2(a.f.x, -a.f.z)
const along = (track, t, side, y = 0) => {
  const a = track.sample(track.length * t)
  return site(offset(a, side, y), heading(a))
}

function glow({ haze }, p, size, angle, color) {
  const r = v(Math.cos(angle), 0, Math.sin(angle))
  const point = (x, y) =>
    p
      .clone()
      .addScaledVector(r, x * size)
      .add(v(0, y * size, 0))
  haze.face(point(-1, -1), point(1, -1), point(1, 1), point(-1, 1), color)
}

function lantern(town, base, x, y, z, r, cream = false) {
  const { frame, lights } = town,
    { at, box } = base
  const ring = (i, h, w) =>
    at(x + Math.sin((i * Math.PI) / 4) * w * r, y + h * r, z + Math.cos((i * Math.PI) / 4) * w * r)
  const bands = [
    [-1.38, 0.57],
    [-0.9, 0.94],
    [0.9, 0.94],
    [1.38, 0.57],
  ]
  const colors = cream ? [0xffaa56, 0xffe5a3, 0xffab42] : [0xdb2613, 0xff7133, 0xff3916]
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 8; i++)
      lights.face(
        ring(i, ...bands[j]),
        ring(i + 1, ...bands[j]),
        ring(i + 1, ...bands[j + 1]),
        ring(i, ...bands[j + 1]),
        colors[j],
      )
  }
  for (const s of sides) box(frame, x, y + s * 1.46 * r, z, r * 1.21, r * 0.28, r * 1.21, ink)
  for (const dy of [-0.84, -0.42, 0, 0.42, 0.84]) {
    const p = (i) => ring(i, dy, 0.96)
    const q = (i) => ring(i, dy + 0.042, 0.96)
    for (let i = 0; i < 8; i++) frame.face(p(i), p(i + 1), q(i + 1), q(i), cream ? 0xca6d38 : 0xb52d1d)
  }
  const p = at(x, y, z)
  glow(town, p, 5.8 * r, 0, cream ? 0xffb442 : 0xff4212)
  glow(town, p, 5.8 * r, Math.PI / 2, cream ? 0xffb442 : 0xff4212)
}

// Hip roofs turn up at each corner. Each face runs along an eave and
// tapers to the ridge, leaving a strip of light below the tiled edge.
function roof(town, base, y, w, d, h, temple = false) {
  const { at, box } = base,
    { tiles, frame, lights } = town
  const ridge = Math.max(0, w - d)
  const pieces = temple ? 10 : 4
  for (const s of sides)
    for (const front of [true, false]) {
      const point = (i, k, dy = 0) => {
        const t = (2 * i) / pieces - 1
        const lift = h * (temple ? 0.42 : 0.15) * t ** 4
        const height = y + lift * (1 - k) + h * k * k + dy
        const x = w + (ridge - w) * k,
          z = d * (1 - k)
        return front ? at(t * x, height, s * z) : at(s * x, height, t * z)
      }
      for (let i = 0; i < pieces; i++) {
        const u = (i * (front ? w : d)) / pieces
        const next = ((i + 1) * (front ? w : d)) / pieces
        for (let j = 0; j < 2; j++) {
          const k = j / 2,
            m = k + 0.5
          tiles.face(
            point(i, k),
            point(i + 1, k),
            point(i + 1, m),
            point(i, m),
            s < 0 ? 0xcdd4f5 : 0xffe2ec,
            u,
            k,
            next,
            m,
          )
        }
        const edge = (batch, a, b, color) =>
          batch.face(point(i, 0, a), point(i + 1, 0, a), point(i + 1, 0, b), point(i, 0, b), color)
        edge(frame, -0.62, 0, ink)
        edge(lights, -0.75, -0.62, temple ? gold : 0xad7051)
        frame.face(
          point(i, 0, -0.75),
          point(i + 1, 0, -0.75),
          point(i + 1, 0.52, -1.2),
          point(i, 0.52, -1.2),
          temple ? 0x451a23 : wood,
        )
        if (temple) {
          strut(frame, point(i, 0, -0.8), point(i, 0.48, -1.55), 0.51, 0x9c3422)
          strut(lights, point(i, 0, -1), point(i, 0, -0.75), 0.52, 0xffbe64)
        }
      }
      if (temple && front)
        for (const end of [0, pieces]) {
          strut(frame, point(end, 0, 0.25), point(end, 1, 0.25), 0.65, 0x545269)
          strut(lights, point(end, 0, 0.28), point(end, 0, 1.18), 0.5, gold)
        }
    }
  box(frame, 0, y + h + 0.16, 0, 2 * ridge + 1.45, 0.66, 0.93, 0x242439)
}

// A pane atlas keeps the warm paper screens and the fine timber lattice
// legible without individual geometry for every muntin.
function screens(town, base, y, w, d, h, tint) {
  for (const s of sides)
    for (const front of [true, false]) {
      const p = (x, dy) => (front ? base.at(x * w, y + dy, s * d) : base.at(s * w, y + dy, x * d))
      town.paper.face(p(-1, 0), p(1, 0), p(1, h), p(-1, h), tint, 0, 0, Math.ceil((front ? w : d) / 3), 1)
    }
}

function tower(town, base, castle = false) {
  const { at, box } = base,
    { frame, lights } = town
  const foot = castle ? 38 : 25,
    floor = castle ? 14 : 12
  for (const s of sides)
    for (const front of [true, false]) {
      const p = (x, h, w) => (front ? at(x * w, h, s * w) : at(s * w, h, x * w))
      town.stone.face(
        p(-1, -62, foot + 21),
        p(1, -62, foot + 21),
        p(1, 0, foot),
        p(-1, 0, foot),
        front ? 0xf8e3dd : 0xbbb2d8,
        0,
        0,
        7,
        6,
      )
    }
  box(frame, 0, 0.4, 0, foot * 2 + 1, 1, foot * 2 + 1, 0x383145)
  const floors = castle ? 4 : 5
  for (let i = 0; i < floors; i++) {
    const y = i * floor + 1,
      w = castle ? 29 - i * 4.8 : 14 - i * 1.45,
      d = castle ? w * 0.78 : w
    box(frame, 0, y + floor * 0.5, 0, w * 2, floor, d * 2, castle ? 0xffdfbc : 0x992015)
    box(frame, 0, y, 0, w * 2 + 6, 1.3, d * 2 + 6, ink)
    screens(town, base, y + 1, w + 0.05, d + 0.05, castle ? 4.2 : 6.1, castle ? 0xbb8c96 : 0xffe6bd)
    for (const s of sides) {
      for (let j = -3; j <= 3; j++) {
        box(frame, (j * w) / 3, y + 4.4, s * d, 0.8, 8.8, 0.8, castle ? wood : red)
        box(frame, s * w, y + 4.4, (j * d) / 3, 0.8, 8.8, 0.8, castle ? wood : red)
        box(frame, (j * (w + 2)) / 3, y + 2, s * (d + 2), 0.45, 4, 0.45, red)
        box(frame, s * (w + 2), y + 2, (j * (d + 2)) / 3, 0.45, 4, 0.45, red)
      }
      for (const dy of [1.3, 3.55]) {
        box(frame, 0, y + dy, s * (d + 2), 2 * w + 5, 0.4, 0.48, red)
        box(frame, s * (w + 2), y + dy, 0, 0.48, 0.4, 2 * d + 5, red)
      }
      box(lights, 0, y + 7, s * (d + 0.4), 2 * w + 3, 0.6, 0.52, gold)
      box(lights, s * (w + 0.4), y + 7, 0, 0.52, 0.6, 2 * d + 3, gold)
      glow(town, at(0, y + 3, s * (d + 1)), w * 1.5, 0, 0xff7114)
    }
    roof(town, base, y + floor - 3, w + 9, d + 9, i === floors - 1 ? 10 : 6, true)
    if (castle)
      for (const s of sides) {
        const left = at(-w * 0.48, y + 7.4, s * (d + 8))
        const right = at(w * 0.48, y + 7.4, s * (d + 8))
        const tip = at(0, y + 14, s * (d + 8))
        frame.face(left, right, tip, tip, 0xffdeb4)
        strut(frame, left, tip, 1.57, ink)
        strut(frame, right, tip, 1.57, ink)
        box(frame, 0, y + 9, s * (d + 8), w * 0.24, 2, 0.4, wood)
      }
  }
  if (!castle) {
    box(frame, 0, 78, 0, 0.79, 24, 0.79, ink)
    for (let j = 0; j < 10; j++) {
      const size = 4.6 - j * 0.33
      box(lights, 0, 69 + j * 1.67, 0, size, 0.56, size, gold)
    }
    box(lights, 0, 90, 0, 1.55, 2.1, 1.55, 0xffed91)
  }
}

function torii(town, base, main) {
  const { at, box } = base,
    { frame, lights } = town
  const h = main ? 25 : 17
  for (const s of sides) {
    strut(frame, at(s * 20, -28), at(s * 18.2, h), 2.95, red)
    strut(frame, at(s * 20, -28, -1.49), at(s * 18.2, h, -1.49), 0.5, 0x9b1b20, 0.19)
    box(frame, s * 18.25, h - 1.48, 0, 4.75, 1.04, 4.27, ink)
    box(lights, s * 18.25, h - 2.12, 0, 3.6, 0.25, 3.6, gold)
    box(frame, s * 19.1, 0.3, 0, 3.85, 7, 3.85, ink)
    box(frame, s * 19.1, 3.94, 0, 3.6, 0.42, 3.6, gold)
    if (main) {
      box(frame, s * 14, h - 7, 0, 0.19, 4, 0.19, ink)
      lantern(town, base, s * 14, h - 10, 0, 1.47, true)
    }
  }
  box(frame, 0, h - 4, 0, 46, 1.55, 1.56, red)
  box(frame, 0, h - 1, 0, 4.5, 7, 2, ink)
  const plaque = (x, y) => at(x, h + y, -1.09)
  town.letters.face(
    plaque(-1.92, -3.9),
    plaque(1.92, -3.9),
    plaque(1.92, 1.8),
    plaque(-1.92, 1.8),
    0xffffff,
    crest / atlasSize,
    0,
    1,
    1,
  )
  for (let i = -5; i < 5; i++) {
    const p = (j, dy) => at(j * 5.35, h + dy + 2 * (j / 5) ** 4)
    strut(frame, p(i, 0), p(i + 1, 0), 3.65, red, 2.25)
    strut(frame, p(i, 1.73), p(i + 1, 1.73), 4.3, ink, 1.44)
    strut(lights, p(i, 1), p(i + 1, 1), 4.35, gold, 0.16)
    if (main) {
      const rope = (j) => at(j * 3.5, h - 8 + 0.13 * j * j)
      strut(frame, rope(i), rope(i + 1), 0.39, 0xd49f60)
      if (i % 2 === 0) {
        const a = rope(i)
        for (let k = 0; k < 3; k++) {
          const b = a.clone().add(v(k % 2 ? -0.62 : 0.62, -0.84, 0))
          strut(lights, a, b, 0.61, 0xfff0d7, 0.28)
          a.copy(b)
        }
      }
    }
  }
}

function footbridge(town, base) {
  const { at, box } = base,
    { frame, lights } = town
  const pos = (i, y, z) => at(i * 6, y + 14 - 14 * (i / 12) ** 2, z)
  for (let j = -12; j < 12; j++) {
    strut(frame, pos(j, 0, 0), pos(j + 1, 0, 0), 12, wood, 2)
    if (j % 3 === 0) box(frame, 6 * j, -3, 0, 2.3, 30 - 28 * (j / 12) ** 2, 10, wood)
    for (const s of sides) {
      const z = s * 5.7
      strut(frame, pos(j, 0, z), pos(j + 1, 0, z), 1, red, 2)
      strut(frame, pos(j, 0, z), pos(j, 4.3, z), 0.74, red)
      strut(lights, pos(j, 3.8, z), pos(j + 1, 3.8, z), 0.62, 0xff6132)
      if (j % 3 === 0) lantern(town, base, 6 * j, 19.5 - 14 * (j / 12) ** 2, z, 0.92, true)
    }
  }
}

function placard(town, base, x, y, z, id, r) {
  const { at, box } = base
  box(town.frame, x, y, z, r * 2 + 0.38, r * 6 + 0.4, 0.45, wood)
  const p = (a, b) => at(x + r * a, y + 3 * r * b, z - 0.24)
  town.letters.face(
    p(-1, -1),
    p(1, -1),
    p(1, 1),
    p(-1, 1),
    0xffffff,
    id / atlasSize,
    0,
    (id + 1) / atlasSize,
    1,
  )
}
function machiya(town, siteAt, side, random, shop) {
  const { frame, lights } = town,
    { box, at } = siteAt
  const w = 8 + random() * 2.2,
    d = 6,
    upper = random() < 0.78
  box(frame, 0, -25, 0, w * 2 + 1, 50, 2 * d + 3, 0x332938)
  box(frame, 0, 4, 0, w * 2, 8, 2 * d, wood)
  screens(town, siteAt, 0.7, w + 0.08, d + 0.09, 5.5, random() < 0.4 ? 0xff9368 : 0xffdebd)
  if (upper) {
    box(frame, 0, 11, 0, w * 2 - 1, 8, 2 * d - 2, random() < 0.45 ? 0xb7795b : 0x6b3a36)
    screens(town, siteAt, 8.9, w - 0.41, d - 0.89, 4, random() < 0.25 ? 0x915569 : 0xffc188)
    roof(town, siteAt, 14.5, w + 1, d + 1.2, 3.8)
    box(frame, 0, 10, -d - 0.4, w * 2, 0.33, 0.3, ink)
    for (let j = -5; j <= 5; j++) box(frame, (j * (w - 1)) / 5, 9.2, -d - 0.4, 0.2, 2, 0.2, wood)
  }
  roof(town, siteAt, 6.94, w + 1, d + 2.45, upper ? 2.2 : 3.8)
  for (let j = -2; j <= 2; j++) box(frame, (j * w) / 2, 3.2, -d - 0.27, 0.5, 6.6, 0.62, wood)
  const color = [0x242d60, 0x911738, 0x195551, 0x4e2249][Math.floor(random() * 4)]
  for (let j = -1; j <= 1; j++) {
    box(frame, j * 2.25, 4.7, -d - 0.69, 2.14, 2.68, 0.1, color)
    box(lights, j * 2.25, 3.66, -d - 0.75, 2.14, 0.09, 0.03, 0xffd7bd)
  }
  const x = (w - 1) * side
  box(frame, x, 5.6, -d - 2, 0.35, 0.4, 4, wood)
  lantern(town, siteAt, x, 3.95, -d - 3, 0.95, random() < 0.31)
  if (random() < 0.53) {
    // Rotate out over the footway so the inscription faces approaching pilots.
    const origin = at(-x, 7.8, -d - 4)
    box(frame, -x, 11.7, -d - 2, 0.3, 0.5, 7, wood)
    const front = at(1, 0).sub(at(0, 0))
    placard(town, site(origin, Math.atan2(-front.x * side, front.z * side)), 0, 0, 0, shop, 1.2)
  }
}

function street(town, track, random) {
  for (const side of sides) {
    for (let s = 0; s < track.length; s += 20) {
      if (!district(track.index, s / track.length, side)) continue
      const a = track.sample(s)
      const center = offset(a, side * 31, -1)
      machiya(
        town,
        site(center, heading(a) + (side * Math.PI) / 2),
        side,
        random,
        (s / 20 + (side > 0 ? 4 : 0)) % shops.length,
      )
    }
  }
  for (const [i, t] of [0.963, 0.045, 0.423, 0.61].entries()) {
    const side = i % 2 ? 1 : -1,
      base = along(track, t, side * 20)
    base.box(town.frame, 0, -6, 0.23, 0.93, 35, 0.6, wood)
    placard(town, base, 0, 6.75, 0, i + shops.length, 1.64)
  }
  // The riverside between the shopping streets is left open to the skyline.
  for (const [a, b] of [
    [0.04, 0.17],
    [0.26, 0.33],
    [0.742, 0.815],
    [0.9, 0.951],
  ]) {
    for (let s = a * track.length; s < b * track.length; s += 32)
      for (const side of sides) {
        const base = along(track, s / track.length, side * 18.7)
        base.box(town.frame, 0, 0.5, 0, 0.6, 9, 0.6, wood)
        base.box(town.frame, 0, 5.15, 0, 1.85, 0.48, 1.85, ink)
        lantern(town, base, 0, 3.65, -0.3, 0.81, true)
      }
  }
}

function grove(town, track, random) {
  for (const side of sides) {
    for (let s = 0.422 * track.length; s < 0.532 * track.length; s += 1.6 + random() * 2) {
      const base = along(track, s / track.length, side * (22 + random() * 14))
      const k = random() * 6 - 3,
        h = 14 + random() * 24
      const p = (y, x = 0) => base.at((k * y) / h + x, y, 0)
      const tint = random() < 0.5 ? 0x18534a : 0x274041
      strut(town.frame, p(-41), p(h), 0.64, tint)
      for (let i = 3; i < h; i += 4) {
        strut(town.frame, p(i), p(i + 0.16), 0.75, 0x609264)
        if (i > 11)
          for (const dir of sides) {
            const b = p(i + 2, dir * 2)
            strut(town.frame, p(i), b, 0.13, tint)
            for (let j = 0; j < 5; j++) {
              const tip = b.clone().add(v(dir * (1 + random() * 2), random() * 3 - 2, random() * 4 - 2))
              town.frame.face(b, tip, b.clone().add(v(dir * 0.55, -0.38, 0.15)), b, 0x206454)
            }
          }
      }
    }
  }
  for (let j = 0; j < 9; j++) torii(town, along(track, 0.443 + j * 0.008, 0), false)
}

function sakura(town, base, scale, random, roadHeight) {
  const { frame, flowers } = town
  const p = (x, y, z = 0) => base.at(x * scale, y * scale, z * scale)
  const limb = (a, b, r) => strut(frame, a, b, r * scale, 0x341d30)
  const fork = p(1, 6)
  fork.y = Math.max(fork.y, roadHeight + 6)
  const root = p(0, -1)
  const elbow = root
    .clone()
    .lerp(fork, 0.48)
    .add(v(-0.77, 0, 0.65))
  limb(root, elbow, 1.32)
  limb(elbow, fork, 1.16)
  for (let j = 0; j < 6; j++) {
    const angle = j * 2.4
    const x = Math.sin(angle),
      z = Math.cos(angle)
    const knee = p(1 + x * 4, 8 + random() * 2, z * 3)
    knee.y = Math.max(knee.y, roadHeight + 8)
    limb(fork, knee, 0.71)
    for (const s of sides) {
      const end = p(1 + x * 7 + s * z * 3, 11 + random() * 5, 6 * z - s * x * 3)
      end.y = Math.max(end.y, roadHeight + 10 + 4 * scale)
      limb(knee, end, 0.38)
      for (let k = 0; k < 3; k++) {
        const a = angle + k * 2.07
        const right = v(Math.cos(a), 0, Math.sin(a))
        const top = v(-0.5 * Math.sin(a), 0.85, 0.5 * Math.cos(a))
        const r = scale * (3.8 + random() * 2.9)
        const q = (dx, dy) =>
          end
            .clone()
            .addScaledVector(right, dx * r)
            .addScaledVector(top, dy * r * 0.71)
        const tint = k === 0 ? 0xe0beea : random() < 0.5 ? 0xffdfed : 0xfff9fa
        flowers.face(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), tint)
      }
    }
  }
}

function orchards(town, track, random) {
  // Keep the right bank low on the approach to the pagoda.
  for (const [start, end, side] of [
    [0.009, 0.086, -1],
    [0.106, 0.163, 1],
    [0.17, 0.198, -1],
    [0.26, 0.303, 1],
    [0.31, 0.345, -1],
    [0.39, 0.421, 1],
    [0.538, 0.607, -1],
    [0.574, 0.611, 1],
    [0.72, 0.768, 1],
    [0.796, 0.871, -1],
    [0.818, 0.88, 1],
    [0.931, 0.955, 1],
    [0.956, 0.99, -1],
  ]) {
    for (let s = start * track.length; s < end * track.length; s += 14 + random() * 12) {
      const a = track.sample(s)
      const base = site(offset(a, side * (23 + random() * 5), -0.7), heading(a))
      base.box(town.frame, side * 8, -0.55, 0, 24, 1, 26, 0x392839)
      for (const sign of sides) {
        const p = (x, y, z) => base.at(side * 8 + x, y, z)
        town.stone.face(
          p(sign * 16, -70, -15),
          p(sign * 16, -70, 15),
          p(sign * 12, 0, 13),
          p(sign * 12, 0, -13),
          0x9784ad,
          0,
          0,
          2,
          5,
        )
        town.stone.face(
          p(-16, -70, sign * 15),
          p(16, -70, sign * 15),
          p(12, 0, sign * 13),
          p(-12, 0, sign * 13),
          0xb1acd9,
          0,
          0,
          2,
          5,
        )
      }
      sakura(town, base, 0.88 + random() * 0.78, random, a.p.y)
    }
    for (let i = 0; i < (end - start) * 6500; i++) {
      const a = track.sample((start + random() * (end - start)) * track.length)
      const center = offset(a, (random() - 0.5) * 35, random() * 17)
      const tint = random() < 0.55 ? 0xffb0c8 : 0xffefd9
      const particle = new T.Color(tint)
      // Both petal colours have full red. Store the initial fall phase in that channel.
      particle.r = (center.y - a.p.y) / 17
      town.petals.face(center, center, center, center, particle)
    }
  }
}

// Keep geometry generation independent of the canvas for the road clearance tests.
export function kotoStructures(track) {
  const town = {}
  for (const key of ['frame', 'lights', 'haze', 'tiles', 'paper', 'stone', 'letters', 'flowers', 'petals'])
    town[key] = new Batch()
  const random = seeded(1878)
  tower(town, site(v(-368, 10, -148), 0.33))
  tower(town, site(v(263, 48, -202), -0.5), true)
  footbridge(town, site(v(-261, -21, -256), 1.1))
  footbridge(town, site(v(148, -20, 184), -1.05))
  torii(town, along(track, 0.026, 0), true)
  street(town, track, random)
  grove(town, track, random)
  orchards(town, track, random)
  return town
}

function blossom() {
  return paint(384, 384, (c, w, h) => {
    const random = seeded(383)
    // Cluster tiny blossoms in sprays, from violet shade to sunlit tips.
    for (let i = 0; i < 300; i++) {
      const a = i * 2.4,
        r = 130 * Math.sqrt(random()),
        x = 192 + Math.cos(a) * r,
        y = 203 + Math.sin(a) * r * 0.84
      const radius = 10 + random() * 24
      const shade = random() * 23
      for (let j = 0; j < 88; j++) {
        const angle = j * 2.4,
          dist = radius * Math.sqrt(random())
        const dy = Math.sin(angle) * dist
        const l = 62 + shade - 0.117 * (y - 190) - 0.56 * dy + random() * 17
        c.fillStyle = 'hsl(' + (325 + random() * 22) + ' 67% ' + l + '%)'
        c.beginPath()
        c.arc(x + Math.cos(angle) * dist, y + dy, (j < 8 ? 7 : 1.1) + random() * 3, 0, Math.PI * 2)
        c.fill()
      }
    }
  })
}

function calligraphy(track) {
  const labels = [...shops, ...streets[track.index].filter((_, i) => i % 2 === 0), '']
  return paint(labels.length * 128, 384, (c, w, h) => {
    const random = seeded(107)
    labels.forEach((text, i) => {
      const x = i * 128
      if (i === crest) {
        c.fillStyle = '#261a2a'
        c.fillRect(x, 0, 128, h)
        c.strokeStyle = c.fillStyle = '#ffd878'
        c.lineWidth = 5
        c.strokeRect(x + 5, 8, 118, h - 16)
        c.save()
        c.translate(x + 64, h / 2)
        c.scale(1, 2)
        for (let k = 0; k < 5; k++) {
          c.rotate((2 * Math.PI) / 5)
          c.beginPath()
          c.ellipse(0, -26, 12, 22, 0, 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
        return
      }
      const pale = i < shops.length && i % 3 !== 1
      c.fillStyle = pale ? '#ffdba0' : i < shops.length ? '#20213e' : '#a42113'
      c.fillRect(x, 0, 128, h)
      c.fillStyle = '#601e1612'
      for (let n = 0; n < 90; n++) c.fillRect(x + random() * 128, 0, random() * 2, h)
      c.fillStyle = c.strokeStyle = pale ? '#37151f' : '#ffebba'
      c.lineWidth = 3
      c.strokeRect(x + 7, 7, 114, h - 14)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 91px "Hiragino Mincho ProN","Yu Mincho",serif'
      for (let j = 0; j < text.length; j++)
        c.fillText(text[j], x + 64, h / 2 + (j - (text.length - 1) * 0.5) * 104)
      c.fillStyle = '#cd3420'
      c.fillRect(x + 20, h - 33, 16, 16)
    })
  })
}

function driftingPetals(batch, clock) {
  return batch.mesh(
    new T.ShaderMaterial({
      uniforms: { clock },
      side: T.DoubleSide,
      vertexColors: true,
      vertexShader: `
      uniform float clock;
      varying vec3 tint;
      varying vec2 coord;
      void main(){
        float seed=dot(position,vec3(.44,.71,.32));
        float phase=clock*2.5+seed;
        vec3 p=position;
        p.y+=17.*(fract(color.r-clock*.082)-color.r);
        p.x+=sin(phase*.54)*3.;
        p.z+=cos(phase*.33)*2.;
        vec4 pos=modelViewMatrix*vec4(p,1.);
        float proximity=smoothstep(1.,5.,-pos.z);
        vec2 corner=(uv-.5)*vec2(.14+.1*sin(phase),.32)*proximity;
        pos.xy+=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*corner;
        coord=uv*2.-1.;
        tint=vec3(1.,color.gb);
        gl_Position=projectionMatrix*pos;
      }`,
      fragmentShader: `
      varying vec2 coord;
      varying vec3 tint;
      void main(){
        if(dot(coord,coord)>.96 || coord.y>.77+abs(coord.x))discard;
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
}

export function castleTown(track, clock) {
  const town = kotoStructures(track),
    group = new T.Group()
  const tileMap = paint(96, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#24273f')
    g.addColorStop(1, '#697394')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w; i += 24) {
      c.fillStyle = '#181727'
      c.fillRect(i, 0, 9, h)
      c.fillStyle = '#8585ac'
      c.fillRect(i + 8, 0, 3, h)
    }
    c.fillStyle = '#12132488'
    for (let i = 0; i < h; i += 32) c.fillRect(0, i, w, 2)
  })
  const paperMap = paint(256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#9e3427')
    g.addColorStop(0.37, '#ffb454')
    g.addColorStop(0.79, '#fff4c7')
    g.addColorStop(1, '#ff9537')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#451e21'
    for (let i = 0; i < w; i += 32) {
      c.fillRect(i, 0, i % 128 ? 3 : 10, h)
      c.fillRect(0, i, w, i % 128 ? 3 : 7)
    }
    c.fillStyle = '#281525'
    c.fillRect(0, 0, w, 16)
    c.fillRect(0, 234, w, 22)
  })
  const stoneMap = paint(256, 256, (c, w, h) => {
    const random = seeded(792)
    c.fillStyle = '#121023'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 32)
      for (let x = -32; x < w; x += 64) {
        c.fillStyle = 'hsl(242 19% ' + (19 + random() * 16) + '%)'
        c.fillRect(x + (y % 64), y, 62, 30)
      }
  })
  group.add(
    town.frame.mesh(),
    town.lights.mesh(),
    town.tiles.mesh({ map: tileMap }),
    town.paper.mesh({ map: paperMap }),
    town.stone.mesh({ map: stoneMap }),
    town.letters.mesh({ map: calligraphy(track) }),
    town.flowers.mesh({ map: blossom(), alphaTest: 0.44 }),
    town.haze.mesh({
      map: haloTexture(),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.54,
    }),
    driftingPetals(town.petals, clock),
  )
  const amber = new T.Color(0xff9c50)
  function reflectOnShips(s, fill, dt) {
    const t = (s / track.length) % 1
    for (const [i, { light, ambient }] of fill.entries()) {
      const lit = district(track.index, t, i ? 1 : -1)
      const strength = (lit ? 0.57 : 0.24) * (0.64 + 0.36 * Math.cos(s * 0.31))
      light.color.lerp(ambient.clone().lerp(amber, strength), 1 - Math.exp(-dt * 30))
    }
  }
  return { group, reflectOnShips }
}
