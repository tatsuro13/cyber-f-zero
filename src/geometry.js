import * as T from 'three'

// Combine faces by material so the city and guardrails use only a few draw calls.
export class Batch {
  constructor() {
    this.vertices = []
    this.colors = []
    this.uvs = []
    this.indices = []
  }
  face(a, b, c, d, color = 0xffffff, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const col = new T.Color(color)
    const start = this.vertices.length / 3
    for (const p of [a, b, c, d]) {
      this.vertices.push(p.x, p.y, p.z)
      this.colors.push(col.r, col.g, col.b)
    }
    this.uvs.push(u0, v0, u1, v0, u1, v1, u0, v1)
    this.indices.push(start, start + 1, start + 2, start + 2, start + 3, start)
  }
  box(center, right, up, forward, w, h, d, color) {
    const p = (x, y, z) =>
      center
        .clone()
        .addScaledVector(right, w * x * 0.5)
        .addScaledVector(up, h * y * 0.5)
        .addScaledVector(forward, d * z * 0.5)
    for (const s of [-1, 1]) {
      this.face(p(-1, -1, s), p(1, -1, s), p(1, 1, s), p(-1, 1, s), color)
      this.face(p(s, -1, 1), p(s, -1, -1), p(s, 1, -1), p(s, 1, 1), color)
      this.face(p(-1, s, -1), p(1, s, -1), p(1, s, 1), p(-1, s, 1), color)
    }
  }
  mesh(opts = {}) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    const mat = opts.isMaterial
      ? opts
      : new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, ...opts })
    return new T.Mesh(geo, mat)
  }
}
export const offset = (frame, x = 0, y = 0, z = 0) =>
  frame.p.clone().addScaledVector(frame.r, x).addScaledVector(frame.up, y).addScaledVector(frame.f, z)
export const vector = (...a) => new T.Vector3(...a)
export function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function paint(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
export function dispose(root) {
  const resources = new Set()
  root.traverse((o) => {
    if (o.geometry) resources.add(o.geometry)
    if (o.material) {
      resources.add(o.material)
      if (o.material.map) resources.add(o.material.map)
    }
  })
  resources.forEach((r) => r.dispose())
}
export function haloTexture() {
  return paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.2, '#ffffffb0')
    g.addColorStop(0.55, '#ffffff33')
    g.addColorStop(1, '#fff0')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}

const up = vector(0, 1, 0)
// Orient each structure independently of the camber of the road.
export function site(origin, heading) {
  const f = vector(Math.sin(heading), 0, -Math.cos(heading)),
    r = vector(-f.z, 0, f.x)
  const at = (x, y, z = 0) =>
    origin.clone().addScaledVector(r, x).addScaledVector(up, y).addScaledVector(f, z)
  const box = (batch, x, y, z, w, h, d, color) => batch.box(at(x, y, z), r, up, f, w, h, d, color)
  return { at, box }
}
export function strut(batch, a, b, w, color, depth = w) {
  const along = b.clone().sub(a).normalize()
  const axis = Math.abs(along.y) > 0.99 ? vector(1, 0, 0) : along.clone().cross(up).normalize()
  batch.box(a.clone().lerp(b, 0.5), axis, along, axis.clone().cross(along), w, a.distanceTo(b), depth, color)
}
