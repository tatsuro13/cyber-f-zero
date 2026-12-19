import * as T from 'three'
import { vector as v } from './geometry.js'

const carbon = 0x131720,
  rubber = 0x101116,
  black = 0x080a0f,
  chrome = 0xb5bfcb,
  glass = 0x08101b
const sides = [-1, 1],
  tau = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => {
  t = Math.min(1, Math.max(t, 0))
  return t * t * (3 - 2 * t)
}

// Metres in model space, front facing -Z. Stations run from nose to tail.
// Each station gives half width as a fraction, shoulder and centreline heights.

export const bodies = [
  {
    length: 4.655,
    width: 1.895,
    base: 2.78,
    height: 1.37,
    radius: 0.353,
    curvature: 0.115,
    spokes: 10,
    sections: [
      [-1, 0.928, 0.609, 0.647],
      [-0.92, 0.967, 0.687, 0.716],
      [-0.63, 1, 0.805, 0.784],
      [-0.43, 0.993, 0.85, 0.857],
      [-0.13, 0.958, 0.865, 0.884],
      [0.36, 0.974, 0.947, 0.948],
      [0.63, 1, 1.01, 0.982],
      [0.9, 0.981, 0.989, 1.014],
      [1, 0.948, 0.928, 0.988],
    ],
    pipes: [-0.748, -0.585, 0.585, 0.748],
    tail: 0.81,
  },
  {
    length: 4.6,
    width: 1.78,
    base: 2.665,
    height: 1.36,
    radius: 0.332,
    curvature: 0.077,
    spokes: 6,
    sections: [
      [-1, 0.948, 0.643, 0.685],
      [-0.935, 0.981, 0.711, 0.725],
      [-0.56, 1, 0.761, 0.759],
      [-0.34, 0.977, 0.812, 0.838],
      [0.08, 0.959, 0.827, 0.857],
      [0.52, 1, 0.885, 0.926],
      [0.77, 0.995, 0.927, 0.968],
      [0.965, 0.98, 0.923, 0.972],
      [1, 0.95, 0.904, 0.952],
    ],
    pipes: [-0.633],
    tail: 0.784,
  },
  {
    length: 4.52,
    width: 1.81,
    base: 2.55,
    height: 1.275,
    radius: 0.332,
    curvature: 0.178,
    spokes: 5,
    sections: [
      [-1, 0.868, 0.478, 0.526],
      [-0.908, 0.954, 0.63, 0.622],
      [-0.66, 1, 0.776, 0.705],
      [-0.42, 0.966, 0.784, 0.773],
      [0.04, 0.932, 0.788, 0.857],
      [0.38, 0.989, 0.857, 0.92],
      [0.61, 1, 0.93, 0.955],
      [0.89, 0.975, 0.882, 0.919],
      [1, 0.92, 0.808, 0.889],
    ],
    pipes: [0.612],
    tail: 0.697,
  },
  {
    length: 4.285,
    width: 1.76,
    base: 2.425,
    height: 1.23,
    radius: 0.317,
    curvature: 0.19,
    spokes: 7,
    sections: [
      [-1, 0.829, 0.389, 0.484],
      [-0.876, 0.949, 0.563, 0.564],
      [-0.621, 1, 0.745, 0.628],
      [-0.47, 0.957, 0.769, 0.696],
      [-0.275, 0.924, 0.726, 0.763],
      [0.19, 0.938, 0.736, 0.813],
      [0.546, 1, 0.842, 0.883],
      [0.7, 0.996, 0.858, 0.881],
      [0.91, 0.96, 0.803, 0.828],
      [1, 0.865, 0.738, 0.795],
    ],
    pipes: [0.479, 0.636],
    tail: 0.657,
  },
]

// Smooth, indexed patches share vertices within a panel. Creases and panel
// gaps retain separate normals. All fixed parts go into one draw per car.
class Panels {
  constructor(detail = true) {
    this.detail = detail
  }
  vertices = []
  colors = []
  kinds = []
  uv = []
  indices = []
  grid(m, n, point, color, kind = 0) {
    // Distant rivals have fewer subdivisions on the same continuous panels.
    if (!this.detail && m >= 6 && n >= 2) {
      m = Math.max(4, Math.ceil(m * 0.6))
      n = Math.max(2, Math.ceil(n * 0.6))
    }
    const start = this.kinds.length,
      c = new T.Color(color)
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) {
        const a = i / m,
          b = j / n,
          p = point(a, b)
        this.vertices.push(p.x, p.y, p.z)
        this.colors.push(c.r, c.g, c.b)
        this.uv.push(a, b)
        this.kinds.push(kind)
        if (i && j) {
          const k = start + j * (m + 1) + i
          this.indices.push(k - m - 2, k - m - 1, k, k, k - 1, k - m - 2)
        }
      }
  }
  quad(a, b, c, d, color, kind) {
    this.grid(1, 1, (u, t) => [a, b, d, c][u + 2 * t], color, kind)
  }
  // A narrow trim strip with actual thickness for window rubbers and shut lines.
  line(points, r, color = black, kind = 1, n = 5) {
    const axes = points.map((p, i) => {
      const axis = points[Math.min(points.length - 1, i + 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize()
      const right = axis
        .clone()
        .cross(Math.abs(axis.y) > 0.95 ? v(1, 0, 0) : v(0, 1, 0))
        .normalize()
      return [right, right.clone().cross(axis)]
    })
    this.grid(
      n,
      points.length - 1,
      (u, t) => {
        const j = Math.round(t * (points.length - 1)),
          [a, b] = axes[j]
        return points[j]
          .clone()
          .addScaledVector(a, r * Math.cos(u * tau))
          .addScaledVector(b, r * Math.sin(u * tau))
      },
      color,
      kind,
    )
  }
  box(x, y, z, w, h, d, color, kind = 0) {
    const p = (a, b, c) => v(x + (a * w) / 2, y + (b * h) / 2, z + (c * d) / 2)
    for (const s of sides) {
      this.quad(p(-1, -1, s), p(1, -1, s), p(1, 1, s), p(-1, 1, s), color, kind)
      this.quad(p(s, -1, 1), p(s, -1, -1), p(s, 1, -1), p(s, 1, 1), color, kind)
      this.quad(p(-1, s, -1), p(1, s, -1), p(1, s, 1), p(-1, s, 1), color, kind)
    }
  }
  geometry() {
    const g = new T.BufferGeometry()
    for (const [name, data, dim] of [
      ['position', this.vertices, 3],
      ['uv', this.uv, 2],
      ['color', this.colors, 3],
      ['finishId', this.kinds, 1],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, dim))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}

const samples = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
function section(rows, z) {
  const end = rows.findIndex((a) => a[0] >= z)
  if (end <= 0) return rows[end === 0 ? 0 : rows.length - 1]
  const a = rows[end - 1],
    b = rows[end],
    t = (z - a[0]) / (b[0] - a[0])
  const prev = rows[Math.max(0, end - 2)],
    next = rows[Math.min(rows.length - 1, end + 1)]
  return a.map((x, i) => {
    const slope1 = (b[i] - prev[i]) / (b[0] - prev[0])
    const slope2 = (next[i] - x) / (next[0] - a[0])
    return mix(x, b[i], smooth(t)) + (b[0] - a[0]) * t * (1 - t) * mix(slope1, -slope2, t)
  })
}

// Individual tyre, sidewall, polished rim, drilled hub and dished spokes.
// The same wheel geometry is instanced on both sides of both axles.
function wheel(spec, detail, index) {
  const b = new Panels(),
    r = spec.radius,
    n = detail ? 40 : 20
  const ring = (d1, r1, d2, r2, color, kind = 1) =>
    b.grid(
      n,
      1,
      (u, t) => {
        const radius = mix(r1, r2, t) * r
        return v(mix(d1, d2, t), Math.cos(tau * u) * radius, Math.sin(tau * u) * radius)
      },
      color,
      kind,
    )
  for (const s of sides) {
    ring(0, 1, s * 0.106, 1, rubber, 13)
    ring(s * 0.106, 1, s * 0.133, 0.949, 0x1c1d20, 13)
    ring(s * 0.133, 0.949, s * 0.14, 0.844, 0x242426, 13)
    ring(s * 0.14, 0.844, s * 0.135, 0.766, rubber, 13)
    if (detail) ring(s * 0.141, 0.872, s * 0.141, 0.88, 0x515154, 13)
  }
  ring(0.135, 0.766, 0.143, 0.74, chrome, 2)
  ring(0.143, 0.74, 0.141, 0.687, index === 2 ? chrome : 0x393c44, index === 2 ? 2 : 1)
  ring(0.141, 0.687, 0.011, 0.687, 0x272830, 2)
  ring(0.01, 0.69, 0.01, 0, black)
  ring(0.037, 0.59, 0.037, 0.181, 0x515459, 10)
  ring(0.039, 0.494, 0.039, 0.507, 0x8f8a81, 2)
  ring(0.057, 0.24, 0.077, 0.211, carbon)
  ring(0.077, 0.211, 0.077, 0, 0x505562, 2)
  ring(0.079, 0.114, 0.079, 0, black)
  const hue = [0x353942, 0xc28446, 0xd5d7de, 0xebebdf][index]
  const makePoint = (a, rad, x) => v(x, r * rad * Math.cos(a), r * rad * Math.sin(a))
  for (let i = 0; i < spec.spokes; i++) {
    const angle = (i * tau) / spec.spokes
    for (const k of index === 0 || index === 3 ? sides : [0]) {
      const pt = (u, t, d = 0) => {
        const width = [0.033, 0.095, 0.134, 0.044][index]
        const split = k * [0.077, 0, 0, 0.167][index] * t
        const a = angle + split + u * width * (1.8 - 0.8 * t) + [0.018, 0, 0.126, -0.06][index] * t
        return makePoint(a, 0.169 + 0.55 * t, 0.095 + 0.038 * Math.sin(t * 1.91) - Math.abs(u) * 0.012 - d)
      }
      b.grid(4, 6, (u, t) => pt(u * 2 - 1, t), hue, index === 2 ? 2 : 11)
      for (const j of sides) b.grid(1, 5, (u, t) => pt(j, t, u * 0.021), 0x323336, 1)
    }
  }
  for (let i = 0; i < 5; i++) {
    const p = makePoint((i * tau) / 5, 0.151, 0.113)
    b.box(p.x, p.y, p.z, 0.018, 0.02, 0.02, chrome, 2)
  }
  if (detail) {
    for (let i = 0; i < 32; i++) {
      const angle = (i * tau) / 32
      for (const size of [0.446, 0.538]) {
        const p = makePoint(angle + size, size, 0.041)
        b.box(p.x, p.y, p.z, 0.004, 0.008, 0.008, black, 1)
      }
      if (index === 2 && i % 2 === 0) {
        const p = makePoint(angle, 0.733, 0.145)
        b.box(p.x, p.y, p.z, 0.009, 0.012, 0.012, black, 1)
      }
    }
  }
  return b.geometry()
}

function shell(b, spec, index, paint, detail) {
  const { length, width, base, radius, curvature, sections } = spec
  const L = length * 0.5,
    W = width * 0.5,
    axle = base * 0.5,
    arch = radius + 0.045
  const profile = (z) => section(sections, z / L)
  const round = index > 1
  const shoulder = round ? 0.088 : 0.051
  // Pull the corners back around the lighting clusters at each end.
  const depth = (z, x) =>
    z - Math.sign(z) * curvature * (x / W) ** 4 * smooth((Math.abs(z) / L - 0.81) / 0.19)
  const deck = (z, u, lift = 0) => {
    const [, w, h, top] = profile(z),
      x = u * w * W * 0.977
    const crown =
      mix(top, h, smooth(Math.abs(u))) +
      (round ? 0.034 : 0.012) * Math.sin(u * u * Math.PI) -
      shoulder * u ** 10 +
      (index === 0 ? 0.026 : 0) * Math.exp(-(((Math.abs(u) - 0.684) * 15) ** 2)) * smooth((-z - 0.95) / 0.42)
    return v(x, crown + lift, depth(z, x))
  }
  const flank = (s, z, t, extra = 0) => {
    const [, w, h] = profile(z),
      delta = Math.abs(Math.abs(z) - axle)
    const lower = delta <= arch ? radius + Math.sqrt(Math.max(0, arch ** 2 - delta ** 2)) : 0.125
    const y = mix(lower, h - shoulder, t)
    const level = (y - 0.125) / (h - shoulder - 0.125)
    const lip = 1 - smooth((Math.hypot(Math.max(0, y - radius), delta) - arch) / 0.115)
    const crease = Math.exp(-(((level - 0.839) * 10) ** 2)) * (round ? 0.003 : 0.013)
    const inset = smooth((0.64 - level) / 0.56) * [0.075, 0.046, 0.09, 0.103][index]
    const alongEnd = smooth((Math.abs(z) / L - 0.87) / 0.13)
    const x =
      s *
      (mix(
        W * w * (0.98 + 0.018 * Math.sin(level * Math.PI)) + 0.019 * lip + crease - inset * (1 - lip),
        W * w * 0.977 * (1 + 0.013 * Math.sin(t * Math.PI) - 0.054 * (1 - t) ** 3),
        alongEnd,
      ) +
        extra)
    return v(x, y, depth(z, x))
  }
  b.grid(detail ? 48 : 28, detail ? 78 : 42, (u, t) => deck(mix(-L, L, t), 2 * u - 1), paint)
  for (const s of sides) {
    const side = (z, t, d = 0) => flank(s, z, t, d)
    for (const [a, c] of [
      [-L, -axle - arch],
      [-axle + arch, axle - arch],
      [axle + arch, L],
    ]) {
      b.grid(
        detail ? 32 : 12,
        detail ? 20 : 11,
        (u, t) => side(mix(a, c, u) + (u === 0 ? 0.00001 : u === 1 ? -0.00001 : 0), t),
        paint,
      )
      b.grid(
        12,
        1,
        (u, t) => {
          const p = side(mix(a + 0.00001, c - 0.00001, u), 0)
          p.y -= t * 0.046
          p.x += s * (0.023 - 0.01 * t)
          return p
        },
        carbon,
        1,
      )
      if (detail)
        b.line(
          samples(14, (u) => side(mix(a + 0.00001, c - 0.00001, u), 0.104, 0.006)),
          0.006,
          0x31363a,
        )
    }
    for (const sign of sides) {
      const z0 = sign * axle
      const around = (u, t) => {
        const z = z0 - arch * Math.cos(Math.PI * u)
        const p = side(z, t)
        p.y = mix(radius + arch * Math.sin(Math.PI * u), profile(z)[2] - shoulder, t)
        return p
      }
      b.grid(detail ? 32 : 14, 6, around, paint)
      const lip = samples(detail ? 32 : 14, (u) => around(u, 0))
      for (const k of sides) {
        const p = lip[k < 0 ? 0 : lip.length - 1].clone()
        p.y = 0.125
        if (k < 0) lip.unshift(p)
        else lip.push(p)
      }
      b.line(lip, index === 1 ? 0.016 : 0.009, paint, 0)
      if (index < 2) {
        const rim = lip.map((p) => p.clone().add(v(s * 0.001, -0.009, 0)))
        b.line(rim, 0.009, black)
      }
      for (let i = 1; i < lip.length; i++) {
        const a = lip[i - 1],
          c = lip[i],
          inward = v(-s * 0.28, 0, 0)
        b.quad(a, c, c.clone().add(inward), a.clone().add(inward), black, 1)
      }
    }
    // Close the character line between the bonnet and side panels.
    b.grid(
      52,
      2,
      (u, t) => {
        const z = mix(-L, L, u)
        return deck(z, s).lerp(side(z, 1), t)
      },
      paint,
    )
    if (detail) {
      b.line(
        samples(28, (t) => deck(mix(-L + 0.06, cabins[index].roof[0][0], t), s * (0.61 + 0.11 * t), 0.004)),
        0.004,
        0x34353a,
      )
      const a = -axle + arch + 0.138,
        c = [0.536, 0.694, 0.637, 0.495][index]
      const seam = (z, t) => side(z, t, 0.004)
      b.line(
        [
          ...samples(15, (u) => seam(a - 0.034 * Math.sin(u * Math.PI), mix(1, 0.12, u))),
          seam(a + 0.061, 0.078),
          seam(c - 0.184, 0.078),
          ...samples(17, (t) => seam(c - 0.145 * (1 - t) ** 4, 0.139 + t * 0.861)),
        ],
        0.004,
        black,
      )
      if (index !== 3) {
        const lock = side(c - 0.128, 0.849, 0.012)
        b.box(lock.x, lock.y, lock.z, 0.028, 0.035, 0.16, carbon)
        b.box(lock.x + s * 0.01, lock.y + 0.004, lock.z, 0.026, 0.019, 0.143, chrome, 2)
      }
      // Distinct air extractor behind the front wheel, sill and rear intake.
      const intake = (corners) => {
        const f = (u, t, d) =>
          side(
            mix(mix(corners[0], corners[1], t), mix(corners[2], corners[3], t), u),
            mix(corners[4], corners[5], t),
            d,
          )
        b.grid(10, 14, (u, t) => f(u, t, 0.009), 0x252936, 6)
        b.line(
          samples(14, (t) => f(0, t, 0.016)),
          0.012,
          index === 0 ? chrome : carbon,
          2,
        )
        b.line(
          samples(14, (t) => f(1, t, 0.016)),
          0.009,
          carbon,
        )
        b.line(
          samples(10, (u) => f(u, 1, 0.016)),
          0.01,
          black,
        )
      }
      if (index === 0) intake([a - 0.066, a - 0.114, a - 0.031, a + 0.088, 0.304, 0.953])
      if (index === 1) {
        for (const t of [0.73, 0.798, 0.866])
          b.line([side(a - 0.092, t, 0.021), side(a - 0.016, t, 0.021)], 0.012, black)
      }
      if (index === 2) intake([0.35, 0.744, 0.79, 0.813, 0.06, 0.477])
      if (index === 3) intake([a - 0.065, a - 0.119, a + 0.164, a - 0.041, 0.096, 0.652])
      const half = axle - arch - 0.003
      const skirt = (u, t) => {
        const p = side(half * (u * 2 - 1), 0.015 + t * 0.097, 0.046 * (1 - t))
        p.y -= 0.051 * (1 - t)
        return p
      }
      b.grid(25, 3, skirt, index === 0 ? carbon : paint, 0)
      b.line(
        samples(26, (u) => skirt(u, 0.166)),
        0.009,
        index === 0 ? 0xe11919 : carbon,
        0,
      )
    }
  }
  b.box(0, 0.151, 0, width * 0.73, 0.112, length * 0.91, black, 1)
  // Bumpers wrap the same arc as the hood, so lamps and grilles sit flush.
  for (const end of sides) {
    const z = end * L,
      [, w] = profile(z)
    b.grid(
      52,
      26,
      (u, t) => {
        const p = deck(z, 2 * u - 1)
        p.y = mix(0.124, p.y, t)
        p.x *= 1 + 0.013 * Math.sin(t * Math.PI) - 0.054 * (1 - t) ** 3
        p.z = depth(z, p.x)
        return p
      },
      paint,
    )
    b.grid(
      32,
      1,
      (u, t) => {
        const x = (u * 2 - 1) * W * w * 0.993
        return v(x, 0.084 + t * 0.054, depth(z, x) + end * (0.036 - 0.022 * t))
      },
      carbon,
      1,
    )
  }
  return { deck, depth, profile }
}

// Model-specific roof splines: [longitudinal station, centre height, half-width].
// The side glazing is trimmed independently of the roof. This allows the R35
// flying buttress, a short upright R34 cabin and the FD's wraparound hatch.
const cabins = [
  {
    roof: [
      [-1.07, 0.819, 0.779],
      [-0.862, 0.991, 0.735],
      [-0.309, 1.304, 0.644],
      [-0.186, 1.354, 0.631],
      [0.126, 1.37, 0.626],
      [0.46, 1.347, 0.629],
      [0.802, 1.262, 0.642],
      [1.29, 1.092, 0.669],
      [1.733, 0.972, 0.644],
    ],
    screen: -0.244,
    hatch: 0.518,
    post: 0.433,
    last: 1.091,
    rail: 0.102,
    glassEnd: 1.63,
  },
  {
    roof: [
      [-0.955, 0.794, 0.763],
      [-0.803, 0.962, 0.737],
      [-0.302, 1.304, 0.653],
      [-0.184, 1.351, 0.642],
      [0.313, 1.36, 0.649],
      [0.804, 1.341, 0.656],
      [0.914, 1.292, 0.67],
      [1.406, 1.014, 0.694],
      [1.567, 0.923, 0.693],
    ],
    screen: -0.216,
    hatch: 0.843,
    post: 0.537,
    last: 1.194,
    rail: 0.059,
    glassEnd: 1.503,
  },
  {
    roof: [
      [-0.694, 0.756, 0.762],
      [-0.449, 0.933, 0.712],
      [0.014, 1.212, 0.61],
      [0.237, 1.266, 0.579],
      [0.449, 1.275, 0.579],
      [0.763, 1.243, 0.59],
      [1.168, 1.129, 0.614],
      [1.668, 0.964, 0.621],
      [1.929, 0.861, 0.563],
    ],
    screen: 0.061,
    hatch: 0.775,
    post: 0.673,
    last: 1.311,
    rail: 0.089,
    glassEnd: 1.76,
  },
  {
    roof: [
      [-0.762, 0.716, 0.743],
      [-0.468, 0.963, 0.652],
      [-0.063, 1.171, 0.537],
      [0.203, 1.23, 0.512],
      [0.454, 1.22, 0.511],
      [0.693, 1.166, 0.557],
      [1.091, 1.028, 0.646],
      [1.511, 0.878, 0.674],
      [1.798, 0.803, 0.702],
    ],
    screen: 0.007,
    hatch: 0.541,
    post: 0.547,
    last: 0.808,
    rail: 0.056,
    glassEnd: 1.715,
  },
]
function cabin(b, spec, index, shape, paint, detail) {
  const { roof, screen, hatch, post, last, rail, glassEnd } = cabins[index]
  const { deck } = shape
  const a = roof[0][0],
    end = roof.at(-1)[0]
  const curved = index >= 2
  const n = detail ? 26 : 12
  const top = (z, u, rise = 0) => {
    const [, y, w] = section(roof, z)
    const camber = [0.066, 0.047, 0.088, 0.1][index]
    return v(u * w, y - camber * (0.45 * u * u + 0.55 * u ** 6) + rise, z)
  }
  const side = (s, z, t, d = 0.0) => {
    const lower = deck(z, s * (index === 1 ? 0.905 : 0.874), -0.017)
    const p = lower.lerp(top(z, s), t)
    p.x += s * (d + (curved ? 0.041 : 0.013) * Math.sin(t * Math.PI))
    return p
  }
  const screenEdge = (z, s) => s * (1 - (z < screen ? 0.057 : rail))
  for (const [from, to, window] of [
    [a, screen, true],
    [screen, hatch, false],
    [hatch, glassEnd, true],
    [glassEnd, end, false],
  ]) {
    const roofPaint = index === 0 ? 0x202428 : paint
    b.grid(n, n, (u, t) => top(mix(from, to, t), u * 2 - 1), window ? glass : roofPaint, window ? 3 : 0)
    for (const s of sides) {
      if (window) {
        const trim = (u, t) => {
          const z = mix(from, to, t)
          return top(z, mix(screenEdge(z, s), s, u), 0.004)
        }
        b.grid(4, n, trim, index === 3 && from === hatch ? black : paint)
        b.line(
          samples(n, (t) => trim(0, t)),
          0.009,
          black,
        )
      }
      b.line(
        samples(n, (t) => top(mix(from, to, t), s)),
        0.013,
        index === 3 && from === hatch ? black : paint,
        0,
      )
    }
    if (window && detail) {
      for (const z of [from, to])
        b.line(
          samples(n, (t) => top(z, (2 * t - 1) * 0.945, 0.005)),
          0.008,
          black,
        )
      if (from === hatch) {
        for (let j = 1; j < 12; j++)
          b.line(
            samples(n, (t) => top(mix(from, to, j / 12), (2 * t - 1) * 0.884, 0.002)),
            0.0013,
            0x4a3531,
          )
        const wiper = index === 1 || index === 3
        if (wiper)
          b.line(
            samples(19, (t) => top(to - 0.119 + 0.055 * t, 0.65 * t - 0.04, 0.022)),
            0.012,
            carbon,
          )
      } else {
        for (const s of sides)
          b.line(
            samples(18, (t) => top(a + 0.164 + 0.039 * t, s * (0.75 * t + 0.04), 0.009)),
            0.012,
            black,
          )
      }
    }
  }
  for (const s of sides) {
    // Glazing behind the B-pillar is a wedge on the GT-R, squared on
    // the Skyline and a single continuous black surface on the RX-7.
    const rearCut = (t) => last - [0.368, 0.216, 0.422, 0.144][index] * t ** (index === 1 ? 3 : 1.55)
    const postAt = (t) => post - 0.061 * t
    const windows = [
      [() => a, (t) => postAt(t) - 0.029, glass, 3],
      [(t) => postAt(t) - 0.029, (t) => postAt(t) + 0.029, black, 1],
      [(t) => postAt(t) + 0.029, rearCut, glass, 3],
      [rearCut, () => end, index === 3 ? glass : paint, index === 3 ? 3 : 0],
    ]
    for (const [from, to, color, material] of windows) {
      b.grid(n, 9, (u, t) => side(s, mix(from(t), to(t), u), t), color, material)
    }
    // Window surrounds, sloping A-pillars and door mirror brackets.
    b.line(
      samples(n, (u) => side(s, mix(a, end, u), 0.048, 0.002)),
      0.014,
      black,
    )
    b.line(
      samples(n, (u) => side(s, mix(a, hatch, u), 1)),
      0.012,
      black,
    )
    b.line(
      samples(12, (u) => side(s, mix(a, screen, u), 1)),
      0.024,
      index === 3 ? black : paint,
      0,
    )
    b.line(
      samples(9, (t) => side(s, rearCut(t), t, 0.002)),
      0.012,
      black,
    )
    if (detail) {
      b.line(
        samples(20, (t) => side(s, mix(a, last, t), 0.018, 0.008)),
        0.0065,
        index === 1 ? chrome : carbon,
        2,
      )
      if (index === 3) b.box(s * 0.751, 0.888, 0.584, 0.04, 0.099, 0.04, carbon, 1)
    }
    const z = a + 0.279,
      x = spec.width * 0.5,
      y = side(s, z, 0.376).y
    b.line([side(s, z, 0.24), v(s * (x + 0.008), y, z)], 0.025, black)
    b.grid(
      20,
      9,
      (u, t) =>
        v(
          s * (x + 0.036 + 0.117 * Math.sin(t * Math.PI) * Math.cos(u * tau)),
          y + 0.035 + 0.059 * Math.cos(t * Math.PI),
          z + 0.087 * Math.sin(t * Math.PI) * Math.sin(tau * u),
        ),
      index === 0 ? carbon : paint,
    )
    b.grid(
      18,
      1,
      (u, t) =>
        v(
          s * (x + 0.036 + 0.093 * t * Math.cos(tau * u)),
          y + 0.034 + 0.046 * t * Math.sin(tau * u),
          z + 0.068,
        ),
      0x9da7af,
      2,
    )
  }
}

function spoiler(b, spec, index, paint) {
  const z = spec.length * 0.5 - [0.201, 0.21, 0.228, 0.204][index]
  const span = [0.747, 0.802, 0.788, 0.745][index]
  const top = [1.084, 1.214, 1.187, 0.925][index]
  const arched = index === 2
  const blade = index === 1 ? carbon : paint
  const arch = (x) =>
    arched ? 0.174 * (x / span) ** 6 : index === 3 ? 0.038 * (1 - (x / span) ** 2) : 0.018 * (x / span) ** 2
  const point = (x, t, lower) =>
    v(x, top + 0.029 * t - 0.041 * lower - arch(x), z + 0.062 * t + 0.034 * Math.abs(x / span) ** 2)
  for (const d of [0, 1]) {
    b.grid(28, 2, (u, t) => point((u * 2 - 1) * span, t * 2 - 1, d), d === 1 && index === 0 ? carbon : blade)
    b.grid(28, 1, (u, t) => point((u * 2 - 1) * span, d ? 1 : -1, t), blade)
  }
  for (const s of sides) {
    const mount = s * span * [0.84, 0.908, 0.964, 0.814][index]
    // Swept vertical struts, rounded on the Supra, tall end plates on the R34.
    b.grid(
      16,
      10,
      (u, t) => {
        const x = mount * (arched ? 0.957 + 0.027 * Math.sin(t * Math.PI * 0.85) : 0.99 - 0.042 * t)
        const thickness = arched ? 0.059 - 0.021 * t : 0.046 - 0.023 * t
        return v(
          x + thickness * Math.cos(u * tau),
          mix(spec.tail + 0.024, top - arch(x) + 0.004, t),
          z - 0.067 * (1 - t) + (0.161 - 0.084 * t) * Math.sin(u * tau),
        )
      },
      paint,
    )
    b.quad(
      point(s * span, -1, 0),
      point(s * span, 1, 0),
      point(s * span, 1, 1),
      point(s * span, -1, 1),
      blade,
    )
    if (index === 1) b.box(s * span, top - 0.045, z, 0.038, 0.141, 0.238, paint)
    if (index === 0) b.line([v(s * 0.24, 0.943, z), v(s * 0.279, top - 0.028, z)], 0.015, black)
  }
  b.box(0, top - 0.014, z + 0.065, 0.412, 0.016, 0.01, 0xff1215, 8)
}

function fascia(b, spec, index, shape, paint, detail) {
  const L = spec.length * 0.5,
    { depth, deck } = shape
  const face = (end, x, y, h = 0.01) => v(x, y, depth(end * L, x) + end * h)
  const plate = (x, y, h = 0.01) => face(1, x, y, h)
  // Rounded rectangular trim pieces follow the curvature of the bumper.
  const panel = (end, x, y, w, h, color, kind = 0, lift = 0.01, taper = 0) => {
    b.grid(
      32,
      10,
      (u, t) => {
        const edge = Math.abs(t * 2 - 1)
        return face(
          end,
          x + (u - 0.5) * (w - Math.min(0.098, w * 0.28) * edge ** 4 + taper * t),
          y + (t - 0.5) * h,
          lift,
        )
      },
      color,
      kind,
    )
  }
  const ring = (x, y, rad, from, to, d1, d2, color, kind = 0, stretch = 1) => {
    b.grid(
      detail ? 32 : 16,
      1,
      (u, t) => {
        const angle = tau * u,
          r = rad * mix(from, to, t)
        return plate(x + r * Math.cos(angle) * stretch, y + r * Math.sin(angle), mix(d1, d2, t))
      },
      color,
      kind,
    )
  }
  // Deep lamp buckets with inner reflectors, red lenses and brake filaments.
  const tail = (x, y, r, turn = false, oval = 1) => {
    const band = (inner, outer, z1, z2, color, kind) => ring(x, y, r, inner, outer, z1, z2, color, kind, oval)
    band(1.1, 0.994, 0.019, 0.032, black, 1)
    band(0.994, 0.899, 0.032, 0.035, 0x571016)
    band(0.899, 0.776, 0.035, 0.043, turn ? 0xff791b : 0xff0811, 8)
    band(0.776, 0.71, 0.043, 0.042, turn ? 0xffce61 : 0xff5540, 4)
    band(0.71, 0.615, 0.042, 0.035, turn ? 0x9d3e05 : 0xe30612, 8)
    band(0.615, 0.36, 0.035, 0.048, turn ? 0x622c04 : 0x740309)
    band(0.36, 0, 0.048, 0.052, turn ? 0xff7c10 : 0xbc0211, 8)
    if (detail) band(0.481, 0.445, 0.047, 0.048, turn ? 0xffc541 : 0xf81818, 4)
  }
  const y = spec.tail
  if (index === 3) {
    // FD: a single curved black lens across the tail and a raised centre stop lamp.
    b.grid(
      42,
      10,
      (u, t) => {
        const x = (2 * u - 1) * (0.786 - 0.044 * (2 * t - 1) ** 4)
        return plate(x, y + 0.074 * x * x + (0.241 - 0.109 * x * x) * (t - 0.5), 0.013)
      },
      black,
      1,
    )
    panel(1, 0, y + 0.085, 0.401, 0.018, 0x8f0912, 8, 0.026)
  }
  for (const s of sides) {
    if (index <= 1) {
      tail(s * (index ? 0.666 : 0.701), y + 0.009, index ? 0.108 : 0.117)
      tail(s * (index ? 0.443 : 0.449), y - 0.006, index ? 0.076 : 0.092)
      if (index === 1) {
        panel(1, s * 0.551, y - 0.132, 0.353, 0.041, 0xbabfba, 2, 0.018)
        panel(1, s * 0.664, y - 0.132, 0.116, 0.037, 0xff9848, 4, 0.021)
      }
    } else if (index === 2) {
      panel(1, s * 0.524, y, 0.644, 0.224, black, 1, 0.013, 0.018)
      for (let j = 0; j < 4; j++) tail(s * (0.305 + j * 0.144), y + 0.013 * j, 0.069, j === 3, 0.931)
    } else {
      tail(s * 0.55, y + 0.022, 0.071, false, 1.32)
      tail(s * 0.347, y + 0.002, 0.062, false, 1.28)
    }
    if (detail && index < 2) {
      const x = s * 0.342
      b.line(
        [
          ...samples(13, (t) => plate(x * (1 - 0.059 * t), y + 0.135 - 0.218 * t, 0.009)),
          plate(x * 0.836, y - 0.148),
          plate(0, y - 0.148),
        ],
        0.004,
        black,
      )
      b.line(
        samples(12, (u) => plate(s * mix(0.06, 0.79, u), y - 0.165, 0.006)),
        0.004,
        0x161820,
      )
    }
  }
  const plateY = index === 3 ? 0.419 : index === 2 ? 0.456 : 0.491
  panel(1, 0, plateY, 0.506, 0.204, 0x151820, 1, 0.018, 0.038)
  b.quad(
    plate(-0.197, plateY - 0.078, 0.027),
    plate(0.197, plateY - 0.078, 0.027),
    plate(0.197, plateY + 0.078, 0.027),
    plate(-0.197, plateY + 0.078, 0.027),
    0xffffff,
    5,
  )
  // Tail badges and recessed number plate lights
  if (detail) {
    const w = [0.158, 0.516, 0.225, 0.176][index],
      tx = [0.244, 0, 0, 0][index],
      ty = y + [0.016, 0.001, 0.024, 0.014][index]
    b.grid(18, 6, (u, t) => plate(tx + (u - 0.5) * w, ty + (t - 0.5) * 0.068, 0.03), chrome, 12)
    if (index === 0) {
      ring(0, ty, 0.036, 1, 0.81, 0.032, 0.036, chrome, 2)
      panel(1, 0, ty, 0.081, 0.014, chrome, 2, 0.039)
    }
    for (const s of sides) {
      const x = s * 0.144
      b.line(
        [plate(x - 0.032, plateY + 0.088, 0.048), plate(x + 0.032, plateY + 0.088, 0.048)],
        0.006,
        0xffe4aa,
        4,
      )
    }
  }
  if (index === 0) {
    panel(1, 0, 0.218, 1.732, 0.212, carbon, 1, 0.022, -0.05)
    panel(1, 0, 0.192, 0.982, 0.145, 0x343641, 6, 0.038, -0.138)
    b.line(
      samples(28, (t) => plate((t - 0.5) * 1.686, 0.121, 0.067)),
      0.01,
      0xd21c19,
      0,
    )
    for (const s of sides) {
      panel(1, s * 0.691, 0.36, 0.159, 0.03, 0x99071c, 8, 0.026)
      for (const x of [0.117, 0.276, 0.394]) b.box(x * s, 0.144, L + 0.031, 0.019, 0.106, 0.078, carbon, 1)
      b.line(
        samples(9, (t) => plate(s * (0.434 + t * 0.087), 0.289 - 0.132 * t, 0.05)),
        0.012,
        black,
      )
    }
  } else if (index === 1) {
    // Vented R34 bumper with the offset rectangular fog and reversing lamps.
    for (const s of sides) {
      panel(1, s * 0.618, 0.454, 0.226, 0.102, carbon, 1, 0.03)
      panel(1, s * 0.618, 0.454, 0.189, 0.063, s === 1 ? 0xf02016 : 0x98adb8, s === 1 ? 8 : 2, 0.037)
      panel(1, s * 0.346, 0.225, 0.154, 0.096, 0x484953, 6, 0.034)
    }
    panel(1, 0, 0.16, 1.653, 0.078, carbon, 1, 0.038, -0.073)
    panel(1, -0.63, 0.222, 0.297, 0.187, black, 1, 0.037)
  } else if (index === 2) {
    panel(1, 0.597, 0.212, 0.349, 0.204, black, 1, 0.034, -0.044)
    panel(1, 0, 0.143, 1.556, 0.06, 0x17191e, 1, 0.033, -0.08)
    for (const s of sides) panel(1, s * 0.546, 0.457, 0.151, 0.035, 0xa2090c, 8, 0.019)
  } else {
    panel(1, 0, 0.19, 1.472, 0.118, carbon, 1, 0.035, -0.19)
    panel(1, 0.55, 0.225, 0.394, 0.159, black, 1, 0.038, -0.055)
    for (const s of sides) {
      panel(1, s * 0.57, 0.419, 0.194, 0.059, black, 1, 0.023)
      panel(1, s * 0.57, 0.419, 0.182, 0.042, 0xdeb28f, 2, 0.029)
    }
  }
  // Front. NACA ducts and a deep intake on the GT-R, split grille on
  // the Skyline, oval lamps on the Supra, raised headlamps on the RX-7.
  const inlet = (x, y, w, h, taper = 0) => {
    panel(-1, x, y, w + 0.041, h + 0.037, carbon, 1, 0.016, taper)
    panel(-1, x, y, w, h, 0x343946, 6, 0.028, taper)
  }
  inlet(
    0,
    [0.382, 0.313, 0.271, 0.248][index],
    index === 0 ? 1.112 : 0.924,
    [0.485, 0.283, 0.25, 0.204][index],
    index === 0 ? -0.27 : -0.118,
  )
  if (index === 0) panel(-1, 0, 0.391, 0.985, 0.083, carbon, 1, 0.053)
  if (index === 1) inlet(0, 0.568, 0.602, 0.13, 0.04)
  for (const s of sides) {
    inlet(s * 0.64, 0.301, 0.274, 0.16, -0.066)
    panel(-1, s * 0.634, 0.31, 0.215, 0.024, 0xe1fcff, 4, 0.028)
    if (index === 3) {
      const p = deck(-L + 0.413, s * 0.713)
      b.box(p.x, p.y + 0.028, p.z, 0.273, 0.144, 0.218, paint)
      b.box(p.x, p.y + 0.018, p.z - 0.112, 0.252, 0.114, 0.018, black)
      b.box(p.x, p.y + 0.02, p.z - 0.124, 0.209, 0.081, 0.01, 0xfffbed, 4)
    } else {
      // Individual optics sit in sloped housings. The Skyline keeps a
      // squared double projector, the other cars wrap over the fenders.
      const lens = (u, t, d = 0) => {
        const round = index === 2
        const lensHeight = round
          ? Math.sqrt(Math.max(0.004, 1 - (2 * u - 1) ** 2))
          : 1 - 0.17 * (2 * u - 1) ** 6
        const width = index === 0 ? 0.317 : index === 1 ? 0.483 : 0.396
        const x = s * ([0.472, 0.321, 0.372][index] + width * u)
        const upper = [0.139, 0.044, 0.072][index] + (index === 0 ? 0.216 : 0.096) * u
        const lower = [-0.09, -0.126, -0.098][index] + 0.036 * u
        const run = mix(lower, upper, 0.5 + (t - 0.5) * lensHeight)
        const z = -L + Math.max(0, run)
        const p = deck(z, x / (shape.profile(z)[1] * spec.width * 0.4885))
        p.y += Math.min(0, run) + 0.012 + d
        p.z -= 0.016 + d
        return p
      }
      b.grid(20, 18, (u, t) => lens(u, t), 0x0b1422, 1)
      for (const edge of [0, 1])
        b.line(
          samples(20, (u) => lens(u, edge, 0.004)),
          0.009,
          carbon,
        )
      b.line(
        samples(24, (u) => lens(u, 0.12, 0.013)),
        0.01,
        0xebfcff,
        4,
      )
      if (index === 0)
        b.line(
          samples(17, (t) => lens(0.903, t, 0.011)),
          0.01,
          0xf5ffff,
          4,
        )
      for (const a of [0.282, 0.664]) {
        const p = lens(a, index === 0 ? 0.37 : 0.442, 0.012)
        const angle = index === 1 ? 0.18 : 0.68
        const bulb = (r1, r2, h, color, kind) =>
          b.grid(
            20,
            1,
            (u, t) => {
              const r = mix(r1, r2, t),
                y = r * Math.sin(tau * u)
              return p.clone().add(v(r * Math.cos(tau * u), y * Math.cos(angle) + h, y * Math.sin(angle) - h))
            },
            color,
            kind,
          )
        bulb(0, 0.055, 0.009, chrome, 2)
        bulb(0, 0.046, 0.012, 0x1b2230, 1)
        bulb(0.03, 0.037, 0.016, 0xbfe7fa, 4)
        bulb(0, 0.022, 0.018, 0xfcffff, 4)
      }
    }
    if (detail && index === 0)
      b.grid(3, 12, (u, t) => deck(-1.669 + t * 0.28, s * (0.3 + u * 0.124 * t), 0.005), black, 1)
  }
}

export function chassis(index, paint, detail) {
  const spec = bodies[index],
    panels = new Panels(detail)
  const shape = shell(panels, spec, index, paint, detail)
  cabin(panels, spec, index, shape, paint, detail)
  fascia(panels, spec, index, shape, paint, detail)
  spoiler(panels, spec, index, paint)
  for (const s of sides)
    for (const end of sides) {
      const x = (spec.width / 2 - 0.082) * s
      panels.box(
        x,
        spec.radius,
        (end * spec.base) / 2 + 0.118,
        0.044,
        0.176,
        0.071,
        index === 1 ? 0xfdb931 : 0xd71a10,
        11,
      )
    }
  contourBumpers(panels, spec, index)
  exhausts(panels, spec, index, detail)
  return { spec, body: panels.geometry(), wheel: wheel(spec, detail, index) }
}

// The pipes remain circular even on the tightly wrapped FD bumper.
export function exhaustEnd(spec, x) {
  return spec.length * 0.5 + 0.073 - spec.curvature * ((2 * x) / spec.width) ** 4
}
function exhausts(b, spec, index, detail) {
  const r = [0.071, 0.102, 0.106, 0.066][index]
  for (const x of spec.pipes) {
    const z = exhaustEnd(spec, x)
    const tube = (r1, r2, d1, d2, color, kind) =>
      b.grid(
        detail ? 32 : 14,
        1,
        (u, t) => {
          const size = mix(r1, r2, t) * r
          return v(x + size * Math.cos(u * tau), 0.218 + size * Math.sin(u * tau), z + mix(d1, d2, t))
        },
        color,
        kind,
      )
    tube(1.07, 1.05, -0.226, -0.036, carbon, 1)
    tube(1.05, 1, -0.036, 0, chrome, 2)
    tube(1, 0.864, 0, 0, 0x849bb6, 2)
    tube(0.864, 0.77, 0, -0.038, 0x181924, 1)
    tube(0.77, 0, -0.038, -0.038, 0x010206, 9)
  }
}

// Shape the bumper covers and their attached details in the same space.
// The sides wrap around each end, while the lamp panel recedes into the boot.
function contourBumpers(panels, spec, index) {
  const L = spec.length / 2,
    W = spec.width / 2
  const points = panels.vertices
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i],
      y = points[i + 1],
      z = points[i + 2]
    const end = Math.abs(z),
      side = Math.abs(x) / W,
      back = z > 0
    const mask = smooth((end - L + 0.474) / 0.424)
    if (mask === 0) continue
    const corner = [0.059, 0.021, 0.099, 0.112][index] * smooth((side - 0.62) / 0.41)
    const edge = smooth((end - L + 0.27) / 0.245)
    const lower = smooth((0.335 - y) / 0.246)
    const rise = back ? smooth((y - spec.tail - 0.045) / 0.149) : smooth((y - 0.426) / 0.312)
    const shoulder = back ? 0.021 * smooth((y - 0.55) / 0.064) : 0
    const recess = back
      ? 0.021 *
        (1 - smooth((Math.abs(x) - 0.235) / 0.164)) *
        (1 - smooth((Math.abs(y - 0.488) - 0.063) / 0.083))
      : 0
    const raked = back ? [0.084, 0.029, 0.119, 0.154][index] : [0.137, 0.062, 0.134, 0.133][index]
    points[i] *= 1 - edge * [0.054, 0.029, 0.104, 0.143][index] * side ** 4 - 0.019 * lower * mask
    points[i + 1] -= mask * side ** 4 * (index >= 2 ? 0.045 : 0.018) * rise
    points[i + 2] -= Math.sign(z) * mask * (corner + lower * 0.066 + rise * raked + shoulder + recess)
  }
}
