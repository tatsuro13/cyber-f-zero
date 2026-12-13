import * as T from 'three'
import { Batch, vector as v } from './geometry.js'

const carbon = 0x101824,
  gunmetal = 0x273445,
  alloy = 0x627385,
  black = 0x030716
const enamel = 0,
  composite = 1,
  metal = 2,
  glass = 3,
  led = 4,
  print = 5,
  mesh = 6,
  active = 7
const section = [
  [-0.63, 1],
  [0.63, 1],
  [0.79, 0.95],
  [0.97, 0.62],
  [1, 0.39],
  [0.96, -0.37],
  [0.78, -0.81],
  [0.56, -1],
  [-0.56, -1],
  [-0.78, -0.81],
  [-0.96, -0.37],
  [-1, 0.39],
  [-0.97, 0.62],
  [-0.79, 0.95],
]

class Panels extends Batch {
  finishes = []
  normals = []
  patch(a, b, c, d, color, kind = enamel, uv) {
    super.face(a, b, c, d, color, ...(uv || []))
    this.finishes.push(kind, kind, kind, kind)
  }
  geometry() {
    const g = new T.BufferGeometry()
    for (const [name, data, dim] of [
      ['position', this.vertices, 3],
      ['uv', this.uvs, 2],
      ['color', this.colors, 3],
      ['finishId', this.finishes, 1],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, dim))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    for (const [i, n] of this.normals) g.attributes.normal.setXYZ(i, n.x, n.y, n.z)
    return g
  }
  band(a, b, paint, kind = enamel) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      const [color, mode] = typeof paint === 'function' ? paint(i) : [paint, kind]
      this.patch(a[i], a[j], b[j], b[i], color, mode)
    }
  }
  // Rings go from nose to tail. The upper shoulder is bevelled and the
  // keel uses a separate, darker material.
  loft(profiles, color, kind = enamel, lower = carbon) {
    const rings = profiles.map(([z, x, y, w, h]) => section.map(([a, b]) => v(x + a * w, y + b * h, z)))
    for (let i = 1; i < rings.length; i++)
      this.band(rings[i - 1], rings[i], (edge) => {
        if (edge >= 4 && edge <= 10) return [lower, composite]
        return [color, kind]
      })
    for (const cap of [rings[0], rings.at(-1)]) {
      for (let i = 0; i < cap.length / 2 - 1; i++)
        this.patch(cap.at(-i), cap[i + 1], cap[i + 2], cap.at(-i - 1), lower, composite)
    }
    return rings
  }

  // A tapered aerofoil with an actual leading edge and end plates.
  blade(root, tip, thickness, color, stripe, printed = false) {
    const [a, b] = root,
      [d, c] = tip
    const bottom = [a, b, c, d].map((p) => v(p.x, p.y - thickness, p.z))
    this.band([a, b, c, d], bottom, (i) => [i === 1 ? stripe : gunmetal, i === 1 ? enamel : composite])
    this.patch(...bottom, carbon, composite)
    this.patch(d, c, b, a, color, printed ? print : enamel, printed ? [0.002, 0.497, 0.498, 0.002] : null)
  }
}

// Swept smoked canopy. Shared analytic normals across the panes preserve
// the skyline in the glass rather than faceting it into individual strips.
function cockpit(b, index, detail) {
  const width = [0.735, 0.55, 0.62][index],
    height = [0.83, 0.72, 0.91][index]
  const segments = detail ? 24 : 10,
    slices = detail ? 28 : 10
  const vertex = (p, q, pad = 0) => {
    const t = Math.PI * (p - 0.5),
      a = (q - 0.5) * Math.PI
    const r = Math.cos(t) * (1 - 0.6 * Math.max(0, p - 0.57) * 3)
    return v(
      (width + pad) * r * Math.sin(a),
      0.245 + (height + pad) * r * Math.cos(a),
      -0.5 + 1.9 * Math.sin(t) + 0.34 * r * Math.cos(a),
    )
  }
  for (let i = 0; i < slices; i++)
    for (let j = 0; j < segments; j++) {
      const corners = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ]
      const pts = corners.map(([x, y], k) => {
        const p = x / slices,
          q = y / segments
        const u = vertex(p, q + 0.001).sub(vertex(p, q - 0.001))
        const t = vertex(p + 0.001, q).sub(vertex(p - 0.001, q))
        const norm = t.cross(u).normalize()
        b.normals.push([b.finishes.length + k, norm])
        return vertex(p, q)
      })
      b.patch(...pts, 0x020a15, glass)
    }
  for (const p of [0.22, 0.63, 0.78]) {
    for (let j = 0; j < segments; j++) {
      const a = j / segments,
        c = (j + 1) / segments
      b.patch(
        vertex(p, a, 0.017),
        vertex(p, c, 0.017),
        vertex(p + 0.008, c, 0.017),
        vertex(p + 0.008, a, 0.017),
        gunmetal,
        metal,
      )
    }
  }
  for (const sign of [-1, 1])
    for (let i = 0; i < slices; i++) {
      const p = i / slices,
        t = (i + 1) / slices,
        q = 0.5 + sign * 0.292
      b.patch(
        vertex(p, q, 0.018),
        vertex(p, q + 0.009, 0.018),
        vertex(t, q + 0.009, 0.018),
        vertex(t, q, 0.018),
        carbon,
        composite,
      )
    }
}

// Stepped turbine housing, recessed throat and a model-specific luminous rim.
function nozzle(b, x, y, z, w, h, index, jet, detail) {
  const outline =
    index === 1
      ? Array.from({ length: detail ? 32 : 16 }, (_, i) => {
          const a = (i * Math.PI * 2) / (detail ? 32 : 16)
          return [Math.cos(a), Math.sin(a)]
        })
      : index === 2
        ? [
            [-0.84, 1],
            [0.84, 1],
            [1, 0.68],
            [0.85, -0.7],
            [0.6, -1],
            [-0.6, -1],
            [-0.85, -0.7],
            [-1, 0.68],
          ]
        : [
            [-0.68, 1],
            [0.68, 1],
            [0.85, 0.86],
            [1, 0.52],
            [1, -0.51],
            [0.76, -0.93],
            [0.57, -1],
            [-0.57, -1],
            [-0.76, -0.93],
            [-1, -0.51],
            [-1, 0.52],
            [-0.85, 0.86],
          ]
  const ring = (r, t) => outline.map(([a, d]) => v(x + w * r * a, y + h * r * d, z + t))
  const layers = [
    [1.04, -1.28, carbon, composite],
    [1.1, -0.62, carbon, composite],
    [1, -0.53, alloy, metal],
    [0.98, -0.49, black, composite],
    [0.97, -0.44, jet, active],
    [1, -0.41, black, composite],
    [1, -0.14, gunmetal, metal],
    [0.96, -0.095, alloy, metal],
    [0.91, -0.085, black, composite],
    [0.88, -0.085, jet, active],
    [0.85, -0.08, black, composite],
    [0.79, -0.15, carbon, composite],
    [0.74, -0.14, jet, led],
    [0.71, -0.29, black, composite],
    [0.65, -0.06, gunmetal, metal],
    [0.63, 0, alloy, metal],
    [0.55, 0, jet, led],
    [0.47, -0.07, jet, led],
    [0.36, -0.09, 0xfff7ed, led],
    [0.29, -0.09, jet, led],
  ]
  let last
  for (const [r, t, col, kind] of layers) {
    const next = ring(r, t)
    if (last) b.band(last, next, col, kind)
    last = next
  }
  b.band(last, ring(0, -0.092), 0xfff6eb, led)
  if (!detail) return
  const lip = ring(1.015, -0.38),
    rim = ring(1.015, -0.16)
  for (let i = 0; i < lip.length; i++) {
    const k = (i + 1) % lip.length
    const a = lip[i].clone().lerp(lip[k], 0.08),
      c = rim[i].clone().lerp(rim[k], 0.08)
    b.patch(a, lip[k], rim[k], c, i % 2 ? carbon : gunmetal, composite)
    b.patch(lip[i], a, c, rim[i], alloy, metal)
  }
}

// Tapered luminous tail lamps set in carbon recesses with a bright inner tube.
function tail(b, s, index, jet) {
  const line = [
    [
      [0, 0.335, 2.49],
      [0.68, 0.35, 2.48],
      [0.84, 0.49, 2.58],
      [1.84, 0.49, 2.58],
      [2.14, 0.325, 2.23],
    ],
    [
      [0, 0.258, 2.49],
      [0.43, 0.27, 2.49],
      [0.8, 0.48, 2.44],
      [1.68, 0.52, 2.42],
      [2.1, 0.65, 2.41],
    ],
    [
      [0.46, 0.445, 2.54],
      [0.76, 0.53, 2.54],
      [1.92, 0.53, 2.49],
      [2.11, 0.28, 2.32],
    ],
  ][index]
  for (const [radius, depth, tint, kind] of [
    [0.139, 0, black, composite],
    [0.065, 0.02, jet, led],
    [0.018, 0.031, 0xffecdc, led],
  ]) {
    const point = (i, h) => v(line[i][0] * s, line[i][1] + h * radius, line[i][2] + depth)
    for (let i = 1; i < line.length; i++)
      b.patch(point(i - 1, 1), point(i, 1), point(i, -1), point(i - 1, -1), tint, kind)
  }
  const y = [0.31, 0.34, 0.365][index],
    z = [2.59, 2.41, 2.54][index]
  for (const h of [0, 0.055]) {
    const p = (x, dy) => v((1.01 + x) * s, y - h + dy, z)
    b.patch(p(0, 0), p(0.64, 0), p(0.59, -0.024), p(0.05, -0.024), jet, led)
  }
}

function nacelle(b, style, s) {
  const { index, dx, nose, color, trim, jet, detail } = style
  const x = s * dx
  const rear = [2.54, 2.35, 2.48][index]
  const prow = [nose + 0.76, nose - 0.61, nose + 1.82][index]
  const center = [1.49, 1.67, 1.37][index]
  const shoulder = [0.66, 0.57, 0.74][index]
  b.loft(
    [
      [prow, x * 0.93, -0.14, 0.088, 0.058],
      [prow + 0.63, x * 0.97, -0.1, 0.32, 0.23],
      [-0.48, x, 0.01, 0.57, 0.42],
      [1.28, x, 0.02, 0.69, 0.53],
      [rear - 0.36, x, 0.04, 0.69, 0.5],
      [rear, x, 0.08, 0.57, 0.38],
    ],
    carbon,
    composite,
    black,
  )

  // The raised fairing bridges an exposed intake duct. A change in plan
  // view is as important as a change in height for the chase camera.
  const panels = [
    [prow + 0.09, dx * 0.93, 0.11, -0.038],
    [prow + 0.74, dx * 0.98, 0.31, 0.24],
    [-0.56, center - 0.025, 0.46, 0.52],
    [-0.14, center, 0.48, 0.525],
    [0.25, center, 0.5, 0.57],
    [1.12, center, 0.586, shoulder + 0.08],
    [1.87, center, 0.62, shoulder + 0.054],
    [rear, center - 0.07, 0.597, shoulder - 0.015],
  ]
  const point = ([z, m, w, y], u, h = 0) => v(s * (m + w * u), y + h, z)
  for (let i = 1; i < panels.length; i++) {
    const a = panels[i - 1],
      d = panels[i]
    const segment = (u, q, du, dq, col, kind, uv) =>
      b.patch(point(a, u, du), point(a, q, dq), point(d, q, dq), point(d, u, du), col, kind, uv)
    const tex = (z) => 0.995 - (0.486 * (z - panels[4][0])) / (rear - panels[4][0])
    if (i > 4 && detail) {
      segment(-1, 0.74, 0, 0, color, print, [0.501, tex(a[0]), 0.997, tex(d[0])])
    } else {
      segment(-1, 0.74, 0, 0, i === 4 ? black : color, i === 4 ? composite : enamel)
      if (i !== 4) segment(-0.81, -0.52, 0.008, 0.008, trim, enamel)
    }
    segment(0.74, 0.9, 0, -0.04, color, enamel)
    segment(0.9, 1.24, -0.04, -0.25, color, enamel)
    segment(1.24, 1.25, -0.25, -0.32, trim, enamel)
    segment(1.25, 1, -0.32, -0.58, i === 5 ? black : gunmetal, composite)
    segment(-1, -1.14, 0, -0.12, i === 4 ? carbon : color, enamel)
    segment(-1.14, -0.94, -0.12, -0.48, black, composite)
    if (i === 4 && detail) {
      for (let j = 0; j < 4; j++) {
        const lerp = (u, p, h) => point(a, u, h).lerp(point(d, u, h), p / 4)
        b.patch(
          lerp(-0.87, j, 0.025),
          lerp(0.54, j, 0.025),
          lerp(0.54, j + 0.7, 0.094),
          lerp(-0.87, j + 0.7, 0.094),
          gunmetal,
          metal,
        )
      }
    }
    if (i === 6 && detail) {
      const q = (u) => point(a, u, 0.009)
      b.patch(
        q(-1),
        q(0.75),
        point(a, 0.75, 0.002).add(v(0, 0, 0.024)),
        point(a, -1, 0.002).add(v(0, 0, 0.024)),
        black,
        composite,
      )
    }
  }
  const end = panels.at(-1)
  b.patch(point(end, -1), point(end, 0.74), point(end, 0.74, -0.43), point(end, -1, -0.43), black, composite)
  b.patch(
    point(end, 0.74),
    point(end, 1.24, -0.25),
    point(end, 1.03, -0.54),
    point(end, 0.74, -0.43),
    carbon,
    composite,
  )
  const guide = (u, y, z) => v(s * u, y, z)
  // Light blades in the nose and broad, chamfered carbon side sills.
  const rail = dx + 0.55
  b.loft(
    [
      [prow + 0.42, x, -0.26, 0.25, 0.058],
      [-0.31, s * rail, -0.39, 0.19, 0.12],
      [1.72, s * (rail - 0.06), -0.42, 0.23, 0.13],
      [2.45, x, -0.49, 0.28, 0.04],
    ],
    gunmetal,
    metal,
  )
  const lamp = (z, r, y) => guide(dx * r, y, z)
  b.patch(
    lamp(prow + 0.04, 0.88, -0.065),
    lamp(prow + 0.04, 0.99, -0.065),
    lamp(prow + 0.69, 1.205, 0.19),
    lamp(prow + 0.72, 1.196, 0.27),
    0x9fffff,
    led,
  )
  b.patch(
    guide(rail + 0.19, -0.355, -0.31),
    guide(rail + 0.19, -0.44, -0.31),
    guide(rail + 0.18, -0.49, 1.72),
    guide(rail + 0.18, -0.39, 1.72),
    0x57faff,
    led,
  )
  const side = center + 0.796
  const skirt = [
    guide(side - 0.134, 0.38, 0.51),
    guide(side, 0.412, 1.084),
    guide(side + 0.017, 0.362, 1.93),
    guide(side - 0.114, 0.182, 2.38),
  ]
  const lip = [
    guide(side - 0.18, -0.04, 0.71),
    guide(side - 0.039, -0.173, 1),
    guide(side - 0.026, -0.18, 1.94),
    guide(side - 0.18, -0.285, 2.23),
  ]
  for (let i = 0; i < 3; i++) {
    const numbered = detail && i === 1
    b.patch(
      skirt[i],
      skirt[i + 1],
      lip[i + 1],
      lip[i],
      i ? color : carbon,
      numbered ? print : enamel,
      numbered ? (s === -1 ? [0.502, 0.492, 0.997, 0.003] : [0.997, 0.492, 0.502, 0.003]) : null,
    )
    const outer = point(panels[i + 4], 1.15, -0.18)
    b.patch(outer, point(panels[i + 5], 1.15, -0.18), skirt[i + 1], skirt[i], color)
    b.patch(
      lip[i],
      lip[i + 1],
      lip[i + 1].clone().add(v(-s * 0.13, -0.116, 0)),
      lip[i].clone().add(v(-s * 0.13, -0.116, 0)),
      i === 1 ? trim : gunmetal,
    )
  }
  tail(b, s, index, jet)
  nozzle(b, x, -0.19, style.end, style.radius, style.depth, index, jet, detail)
  if (!detail) return
  // Overlapping heat shields separate the nacelles from the body colour.
  const top = style.depth - 0.145,
    z = style.end
  const cover = (u, h, t) => guide(dx + u * style.radius, top + h, z + t)
  for (let i = 0; i < 3; i++) {
    const t = -0.71 + i * 0.14,
      h = 0.035 - i * 0.018
    b.patch(
      cover(-0.71, h, t),
      cover(0.71, h, t),
      cover(0.64, h + 0.042, t + 0.12),
      cover(-0.64, h + 0.042, t + 0.12),
      i === 2 ? alloy : carbon,
      metal,
    )
  }
  // Deep side vents behind the rail. Silver lips catch passing signs.
  for (let j = 0; j < 4; j++) {
    const z = 0.84 - 0.219 * j
    const outer = (d, h, t) => guide(side - 0.01 - d - 0.047 * j, h, z + t)
    b.patch(
      outer(0.07, 0.226, 0.02),
      outer(0.07, 0.226, -0.097),
      outer(0.01, -0.227, -0.21),
      outer(0, -0.227, -0.03),
      black,
      composite,
    )
    b.patch(
      outer(0.07, 0.226, 0.024),
      outer(0.07, 0.226, 0.054),
      outer(0, -0.227, 0.006),
      outer(0, -0.227, -0.03),
      alloy,
      metal,
    )
  }
}

function fuselage(b, style) {
  const { index, nose, detail, color, trim, jet } = style
  const width = [1.24, 1.02, 1.16][index],
    tip = [0.29, 0.52, 0.09][index]
  b.loft(
    [
      [nose, 0, -0.195, tip, 0.045],
      [nose + 0.52, 0, -0.155, 0.64, 0.2],
      [-1.48, 0, 0.003, 0.93, 0.35],
      [0.4, 0, 0.023, width, 0.44],
      [2.03, 0, 0.055, width - 0.16, 0.37],
      [2.42, 0, -0.04, 0.84, 0.32],
    ],
    color,
  )
  b.loft(
    [
      [nose - 0.05, 0, -0.24, tip, 0.03],
      [nose + 0.58, 0, -0.28, 0.76, 0.08],
      [-1.28, 0, -0.33, 1.03, 0.16],
      [1.92, 0, -0.36, 1.07, 0.19],
      [2.57, 0, -0.47, 0.69, 0.11],
    ],
    carbon,
    composite,
  )
  cockpit(b, index, detail)
  // A central dorsal fairing, smoked cooling slots on either side.
  const crown = index === 1 ? 0.39 : 0.455
  b.loft(
    [
      [0.42, 0, 0.64, 0.34, 0.18],
      [1.2, 0, 0.466, 0.59, 0.22],
      [2.07, 0, 0.31, 0.73, 0.157],
      [2.45, 0, 0.24, 0.71, 0.149],
    ],
    carbon,
    composite,
  )
  const spine = (x, y, z) => v(x, y, z)
  const front = [spine(-0.34, 1.016, 0.49), spine(0.34, 1.016, 0.49)]
  const aft = [spine(-crown, 0.495, 2.415), spine(crown, 0.495, 2.415)]
  b.patch(front[0], front[1], aft[1], aft[0], color, detail ? print : enamel, [0.004, 0.995, 0.496, 0.504])
  for (const s of [-1, 1]) {
    const p = (x, y, z) => v(s * x, y, z)
    b.patch(p(0.34, 1.016, 0.49), p(0.455, 0.816, 0.51), p(0.655, 0.407, 2.4), p(crown, 0.495, 2.415), color)
    b.patch(p(0.455, 0.816, 0.51), p(0.62, 0.695, 0.72), p(0.79, 0.398, 2.38), p(0.655, 0.407, 2.4), trim)
    b.patch(
      p(0.76, 0.276, -1.71),
      p(1.01, 0.197, -1.83),
      p(1.04, 0.468, 1.51),
      p(0.68, 0.59, 0.38),
      carbon,
      composite,
    )
    for (let i = 0; i < 6; i++) {
      const z = 0.81 + 0.235 * i,
        y = 0.7 - i * 0.052
      b.patch(
        p(0.55, y, z),
        p(0.86, y - 0.09, z),
        p(0.87, y - 0.063, z + 0.13),
        p(0.57, y + 0.017, z + 0.13),
        i % 3 === 0 ? alloy : gunmetal,
        metal,
      )
    }
    // Split front fender and a light tracing the canopy rail.
    b.blade(
      [p(0.49, -0.085, nose + 0.21), p(0.78, 0.122, -1.17)],
      [p(1.49, -0.17, nose + 0.76), p(1.78, -0.06, -1.49)],
      0.105,
      carbon,
      trim,
    )
    b.patch(
      p(tip * 0.53, -0.134, nose),
      p(tip * 0.83, -0.134, nose),
      p(0.35, 0.057, nose + 0.52),
      p(0.19, 0.057, nose + 0.52),
      trim,
    )
    b.patch(
      p(0.19, 0.057, nose + 0.52),
      p(0.35, 0.057, nose + 0.52),
      p(0.42, 0.371, -1.32),
      p(0.24, 0.371, -1.32),
      trim,
    )
    b.blade(
      [p(0.52, -0.065, nose + 0.24), p(0.82, 0.16, -1.13)],
      [p(1.1, -0.084, nose + 0.688), p(1.29, 0.058, -1.47)],
      0.079,
      color,
      trim,
    )
    b.patch(
      p(0.57, -0.053, nose + 0.23),
      p(1.11, -0.08, nose + 0.688),
      p(1.11, -0.092, nose + 0.688),
      p(0.57, -0.1, nose + 0.23),
      0x85f9fd,
      led,
    )
    b.patch(
      p(0.62, 0.36, -1.46),
      p(0.672, 0.365, -1.46),
      p(0.806, 0.458, 0.7),
      p(0.769, 0.46, 0.7),
      0x79e8ff,
      led,
    )
  }

  // Recessed heat exchanger and lower diffuser vanes.
  b.patch(
    v(-0.78, 0.199, 2.45),
    v(0.78, 0.199, 2.45),
    v(0.64, -0.291, 2.59),
    v(-0.64, -0.291, 2.59),
    gunmetal,
    mesh,
  )
  b.loft(
    [
      [2.36, 0, -0.28, 0.86, 0.15],
      [2.685, 0, -0.355, 0.79, 0.136],
    ],
    gunmetal,
    composite,
  )
  for (let i = -2; i <= 2; i++) {
    const p = (d, h, z) => v(i * 0.242 + d - h * i * 0.12, h, z)
    b.blade(
      [p(-0.041, -0.165, 2.42), p(0.041, -0.165, 2.42)],
      [p(-0.034, -0.35, 2.96), p(0.034, -0.35, 2.96)],
      0.17,
      gunmetal,
      carbon,
    )
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.083 - i * 0.067
    b.patch(
      v(-0.181, y, 2.56),
      v(0.181, y, 2.56),
      v(0.176, y - 0.032, 2.56),
      v(-0.176, y - 0.032, 2.56),
      jet,
      led,
    )
  }
}

function aero(b, style, s) {
  const { index, trim, color, detail } = style
  const p = (x, y, z) => v(s * x, y, z)
  if (index === 0) {
    // Swept, canted tailplanes with a gap above the rear shoulders.
    b.blade(
      [p(1.49, 0.61, 0.88), p(1.51, 0.65, 2.11)],
      [p(2.015, 1.31, 1.62), p(2.11, 1.47, 2.51)],
      0.19,
      carbon,
      trim,
    )
    b.blade(
      [p(1.51, 0.72, 0.66), p(1.58, 0.73, 2.125)],
      [p(2.29, 1.72, 1.99), p(2.34, 1.81, 2.63)],
      0.115,
      color,
      trim,
      detail,
    )
    b.blade(
      [p(1.81, 0.61, 1.24), p(1.72, 0.63, 2.17)],
      [p(2.53, 1.03, 2.18), p(2.59, 1.08, 2.53)],
      0.073,
      carbon,
      trim,
    )
  } else if (index === 1) {
    // A double crescent running down the outside of the shorter chassis.
    b.blade(
      [p(1.85, 0.13, -1.91), p(1.94, 0.44, 1.94)],
      [p(2.49, 0.54, 0.89), p(2.79, 0.93, 2.84)],
      0.145,
      color,
      trim,
    )
    b.blade(
      [p(2.44, 0.61, 1.17), p(2.67, 0.88, 2.68)],
      [p(2.69, 1.14, 2.27), p(2.8, 1.34, 2.91)],
      0.1,
      trim,
      color,
    )
    b.blade(
      [p(1.13, 0.51, 1.14), p(1.37, 0.63, 2.46)],
      [p(1.38, 1.04, 2.16), p(1.47, 1.1, 2.84)],
      0.074,
      color,
      trim,
    )
    b.patch(
      p(2.55, 0.85, 2.79),
      p(2.8, 0.94, 2.86),
      p(2.8, 0.896, 2.866),
      p(2.55, 0.805, 2.799),
      0xeaff19,
      led,
    )
  } else {
    b.blade(
      [p(0.96, 0.638, 0.679), p(1.02, 0.62, 2.26)],
      [p(1.23, 1.33, 1.58), p(1.23, 1.33, 2.41)],
      0.13,
      carbon,
      trim,
    )
    b.blade(
      [p(0, 1.34, 1.62), p(0, 1.39, 2.24)],
      [p(2.28, 1.26, 2.1), p(2.4, 1.365, 2.64)],
      0.126,
      carbon,
      color,
    )
    b.blade(
      [p(2.18, 1.046, 1.77), p(2.2, 1.046, 2.43)],
      [p(2.41, 1.54, 2.08), p(2.44, 1.57, 2.73)],
      0.24,
      color,
      carbon,
    )
    b.patch(p(0.09, 1.407, 2.14), p(0.09, 1.412, 2.21), p(2.34, 1.388, 2.62), p(2.34, 1.384, 2.55), color)
  }
}

export function chassis(style) {
  const b = new Panels()
  fuselage(b, style)
  const wings = []
  for (const s of [-1, 1]) {
    nacelle(b, style, s)
    if (style.detail) {
      const wing = new Panels()
      aero(wing, style, s)
      wings.push(wing.geometry())
    } else aero(b, style, s)
  }
  return { body: b.geometry(), wings }
}
