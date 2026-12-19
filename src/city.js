import * as T from 'three'
import { Batch, offset, vector as v, seeded } from './geometry.js'
import { signage } from './signage.js'
import { asphalt, towers, overhead } from './textures.js'
import { crossings, district } from './districts.js'
import { castleTown } from './koto.js'
import { piers } from './viaduct.js'
import { landmarks } from './landmarks.js'

const up = v(0, 1, 0)
const one = v(1, 0, 0),
  depth = v(0, 0, 1)

function boulevard(track, target, mirrorMatrix) {
  const pavement = new Batch()
  const rails = new Batch()
  const foundation = new Batch()
  const accents = new Batch()
  const glow = new Batch()
  const colors = track.spec.lights
  const koto = track.spec.name === 'KOTO'
  for (let i = 0; i < track.count; i++) {
    const a = track.frames[i],
      b = track.frames[(i + 1) % track.count]
    const strip = (batch, x1, y1, x2, y2, color, uv = false) =>
      batch.face(
        offset(a, x1, y1),
        offset(a, x2, y2),
        offset(b, x2, y2),
        offset(b, x1, y1),
        color,
        0,
        uv ? i / 20 : 0,
        1,
        uv ? (i + 1) / 20 : 1,
      )
    strip(pavement, -16, 0, 16, 0, 0xffffff, true)
    strip(foundation, -16, -1.5, 16, -1.5, 0x030812)
    for (const s of [-1, 1]) {
      const color = colors[s === 1 ? 0 : 1]

      if (koto) {
        // Open timber parapet with lacquered rails and brass post caps.
        strip(rails, s * 15.8, -1.5, s * 15.8, 0.42, 0x321c30)
        strip(rails, s * 15.75, 0.18, s * 15.75, 0.35, 0xffd278)
        strip(rails, s * 15.88, 0.74, s * 15.88, 1, 0xa61715)
        strip(rails, s * 15.77, 1.46, s * 15.77, 1.78, 0xe23923)
        strip(rails, s * 15.77, 1.78, s * 16.36, 1.78, 0xff8660)
        strip(rails, s * 14.64, 0.035, s * 14.78, 0.035, color)
        strip(glow, s * 15.55, -0.45, s * 15.55, 1.1, 0xff8822)
        if (i % 2 === 0) {
          accents.box(offset(a, s * 16.1, 0.94), a.r, a.up, a.f, 0.78, 2, 0.75, 0xb22720)
          accents.box(offset(a, s * 16.1, 1.98), a.r, a.up, a.f, 0.82, 0.24, 0.82, 0xffbc5b)
          accents.box(offset(a, s * 16.1, 2.2), a.r, a.up, a.f, 0.52, 0.26, 0.52, 0x422439)
        }
      } else {
        strip(rails, s * 15.8, -1.5, s * 15.8, 1.5, 0x0d1c33)
        strip(rails, s * 15.8, 1.5, s * 16.5, 1.5, 0x496078)
        strip(rails, s * 16.5, 1.5, s * 16.5, -1.5, 0x152435)
        strip(rails, s * 15.77, 0.41, s * 15.77, 1.07, i % 3 ? 0x233348 : 0x081423)
        strip(rails, s * 15.7, 1.2, s * 15.7, 1.53, color)
        strip(rails, s * 15.66, 1.28, s * 15.66, 1.39, 0xf6fffd)
        strip(rails, s * 15.65, 0.09, s * 15.65, 0.3, color)
        strip(rails, s * 14.64, 0.035, s * 14.78, 0.035, color)
        strip(glow, s * 15.58, 0.3, s * 15.58, 2.42, color)
        if (i % 5 === 0) strip(rails, s * 15.61, 0.56, s * 15.61, 0.83, 0xeaffff)
        if (i % 4 === 0) {
          accents.box(offset(a, s * 16, 1), a.r, a.up, a.f, 1.15, 1.96, 0.41, 0x283449)
          accents.box(offset(a, s * 15.4, 1.58), a.r, a.up, a.f, 0.12, 0.55, 0.26, 0xeaffff)
        }
      }
      if (track.spec.skyway) {
        // Visible from the lower deck. The piers live in viaduct.js so
        // they can be checked against every level of the racing line.
        strip(foundation, s * 16.49, -1.45, s * 16.49, -3.6, 0x202d46)
        strip(foundation, s * 16.5, -1.82, s * 16.5, -2.65, color)
        strip(foundation, s * 16.5, -3.6, s * 13, -3.6, color)
        strip(foundation, s * 13, -3.6, s * 13, -1.5, 0x0a1221)
        if (i % 4 === 0) strip(foundation, s * 12, -1.56, 0, -1.56, color)
      } else if (i % 16 === 0) {
        const h = track.index === 2 ? 470 : 65
        const end = offset(a, s * 9, -1)
        foundation.box(end.clone().addScaledVector(up, -h / 2), a.r, up, a.f, 2.9, h, 3.3, 0x101a29)
        foundation.box(offset(a, s * 9, -3), a.r, a.up, a.f, 9, 3.5, 4.1, 0x192138)
        foundation.box(offset(a, s * 9, -4.5), a.r, a.up, a.f, 9.2, 0.36, 4.3, color)
      }
      // Direction markers on the outside of bends.
      if (i % (Math.abs(a.curve) > 0.008 ? 5 : 9) === 0 && a.curve * s < -0.003) {
        const pos = (z, y) => offset(a, s * 15.88, 0.25 + 0.64 * y, z)
        accents.face(pos(-3, 2), pos(3, 2), pos(3, 5.2), pos(-3, 5.2), 0x060e18)
        const point = (z, y) => offset(a, s * 15.76, 0.25 + 0.64 * y, z)
        for (const j of [-2.8, 0]) {
          accents.face(point(j, 2.2), point(j + 1, 2.2), point(j + 2.45, 3.6), point(j + 1.45, 3.6), 0xeeff20)
          accents.face(point(j + 1.45, 3.6), point(j + 2.45, 3.6), point(j + 1, 5), point(j, 5), 0xeeff20)
        }
      }
    }
  }
  for (const pad of track.pads) {
    for (let k = 0; k < 5; k++) {
      const center = pad.s - 9 + k * 4
      const frame = track.sample(center)
      // Conform each arrow to the bank at the crests of the elevated courses.
      const pt = (x, z, y = 0.066) =>
        track.spec.skyway ? offset(track.sample(center + z), pad.x + x, y) : offset(frame, pad.x + x, y, z)
      accents.face(pt(-4, -2), pt(4, -2), pt(4, 2), pt(-4, 2), 0x645009)
      for (const sign of [-1, 1]) {
        accents.face(
          pt(0, 0, 0.13),
          pt(sign * 3.8, -1.98, 0.13),
          pt(sign * 3.8, -0.12, 0.13),
          pt(0, 1.91, 0.13),
          0xf4ff04,
        )
        accents.face(
          pt(0, 1.55, 0.145),
          pt(sign * 3.8, -0.3, 0.145),
          pt(sign * 3.8, 0.11, 0.145),
          pt(0, 1.96, 0.145),
          0xfffeca,
        )
      }
    }
  }
  const a = track.sample(0)
  for (let j = 0; j < 2; j++)
    for (let i = -8; i < 8; i++)
      accents.box(
        offset(a, 2 * i + 1, 0.028, j * 2),
        a.r,
        a.up,
        a.f,
        2,
        0.035,
        2,
        (i + j) % 2 ? 0xf6f8f9 : 0x101626,
      )
  const asphaltTex = asphalt()
  const road = pavement.mesh(
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        paving: { value: asphaltTex },
        reflection: { value: target.texture },
        projector: { value: mirrorMatrix },
        mist: { value: new T.Color(track.spec.fog) },
      },
      vertexShader: `
      uniform mat4 projector;
      varying vec4 mirror;
      varying vec2 coord;
      varying float dist;
      void main(){
        coord = uv;
        mirror = projector * vec4(position,1.);
        vec4 eye=modelViewMatrix*vec4(position,1.);
        dist=-eye.z;
        gl_Position=projectionMatrix*eye;
      }`,
      fragmentShader: `
      varying vec4 mirror;
      varying vec2 coord;
      varying float dist;
      uniform sampler2D reflection;
      uniform sampler2D paving;
      uniform vec3 mist;
      void main(){
        vec3 road = texture2D(paving,coord).rgb;
        vec2 uv = .5+.5*mirror.xy/max(mirror.w,.01);
        vec3 grain=texture2D(paving,coord*vec2(3.,7.)).rgb;
        float rough=clamp(grain.g,.0,.1)*.5+clamp(road.r,0.,.1)*.45;
        vec2 jitter = vec2(.09,.86)*(rough-.016);
        vec3 gleam=texture2D(reflection,clamp(uv+jitter,0.,1.)).rgb;
        float edge=pow(abs(coord.x-.5)*2.,6.);
        vec3 color=road*.78+gleam*(.37+edge*.22)*(1.-smoothstep(48.,145.,dist));
        color+=vec3(.03,.13,.17)*edge;
        gl_FragColor=vec4(mix(color,mist,smoothstep(36.,420.,dist)),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  road.material.map = asphaltTex
  // Keep the supporting beams out of the road's own reflection pass.
  if (track.spec.skyway) piers(track, foundation)
  road.add(foundation.mesh())
  const guard = new T.Group()
  const lightMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `
      varying vec3 col; varying float crossRail;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        col=color*(1.-smoothstep(65.,250.,-p.z));crossRail=uv.x;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 col; varying float crossRail;
      void main(){gl_FragColor=vec4(col,pow(1.-2.*abs(crossRail-.5),3.)*.78);}
    `,
  })
  guard.add(rails.mesh(), accents.mesh(), glow.mesh(lightMat))
  return { road, guard }
}

function architecture(track) {
  const group = new T.Group()
  const lights = track.spec.lights
  const random = seeded(567 + track.index)
  const blocks = new Batch(),
    beams = new Batch(),
    entry = new Batch()
  const base = -70
  function clear(p, r) {
    for (let i = 0; i < track.count; i += 4) {
      const b = track.frames[i].p
      if ((p.x - b.x) ** 2 + (p.z - b.z) ** 2 < (r + 20) ** 2) return false
    }
    return true
  }
  function building(p, w, h, d, axis, f, id, front) {
    const pt = (x, y, z) => p.clone().addScaledVector(axis, x).addScaledVector(up, y).addScaledVector(f, z)
    const color = [0x7b92ab, 0x91bfd7, 0x8e9aad, 0x648ea7, 0x99729e][id % 5]
    const foot = track.index === 2 || track.spec.skyway === 'summit' ? -420 : base
    const wh = w / 2,
      dh = d / 2,
      top = h + base
    for (const s of [-1, 1]) {
      const u = random()
      blocks.face(
        pt(-wh, foot, dh * s),
        pt(wh, foot, dh * s),
        pt(wh, top, dh * s),
        pt(-wh, top, dh * s),
        color,
        u,
        0,
        u + w / 53,
        (top - foot) / 108,
      )
      blocks.face(
        pt(wh * s, foot, -dh),
        pt(wh * s, foot, dh),
        pt(wh * s, top, dh),
        pt(wh * s, top, -dh),
        color,
        0,
        0,
        d / 63,
        (top - foot) / 110,
      )
      if (id % 3 === 1)
        beams.box(pt(wh * s, top - h * 0.4, dh), axis, up, f, 0.51, h * 0.77, 0.46, lights[id % 2])
    }
    beams.box(pt(0, top, 0), axis, up, f, w + 1, 1.1, d + 1, 0x0b1623)
    beams.box(pt(0, top + 1.5, 0), axis, up, f, w * 0.7, 3, d * 0.65, 0x1d2736)
    if (id % 2) {
      beams.box(pt(1, top + 6, 0), axis, up, f, 0.43, 11, 0.43, 0x131e2d)
      beams.box(pt(1, top + 11, 0), axis, up, f, 0.71, 0.82, 0.71, 0xff3152)
    }
    if (front)
      for (let y = 0; y < top; y += 13) {
        beams.box(pt(0, y, 0), axis, up, f, w + 1, 0.8, d + 1, 0x081321)
        if (id % 4 === 2) beams.box(pt(0, y + 0.47, 0), axis, up, f, w + 1.13, 0.28, d + 1.13, lights[id % 2])
      }
  }
  let id = 0
  for (let i = 0; i < track.count; i += 9) {
    const a = track.frames[i]
    const f = a.f.clone().setY(0).normalize()
    const axis = v(-f.z, 0, f.x)
    for (const s of [-1, 1]) {
      if (!district(track.index, i / track.count, s)) continue
      if (random() < (track.index === 0 ? 0.13 : 0.39)) continue
      const w = 17 + random() * 11,
        d = 14 + random() * 14
      const pos = a.p.clone().addScaledVector(axis, s * (23 + d / 2 + random() * 9))
      const h = a.p.y + 87 + random() ** 2 * [89, 42, 22][track.index]
      if (!clear(pos, Math.hypot(d, w) / 2)) continue
      pos.y = 0
      building(pos, d, h, w, axis, f, ++id, true)
    }
  }
  // Stepped clusters leave channels through to the opposite shore. At the
  // Peak, the tops of the residential blocks sit below the upper viaduct.
  const clusters = [
    [
      [-295, -70, 3, 128],
      [210, -50, 3, 101],
      [465, 296, 2, 74],
      [-514, 180, 2, 115],
      [-80, 80, 2, 64],
    ],
    [
      [401, -172, 2, 96],
      [28, 108, 2, 70],
      [-376, 390, 2, 85],
    ],
    [
      [-200, 136, 2, 46],
      [354, -213, 2, 34],
      [0, -514, 3, 26],
    ],
  ]
  for (const [cx, cz, radius, height] of track.spec.clusters ?? clusters[track.index]) {
    for (let i = -radius; i <= radius; i++)
      for (let j = -radius; j <= radius; j++) {
        const edge = Math.hypot(i, j) / radius
        if (edge > 1 || random() < 0.18) continue
        const p = v(cx + i * 43 + random() * 8, 0, cz + j * 43 + random() * 8)
        const w = 14 + random() * 21,
          d = 15 + random() * 18
        const h = 62 + height * (1 - edge * 0.58) * (0.44 + 0.75 * random())
        if (clear(p, Math.hypot(w, d) / 2 + 32)) building(p, w, h, d, one, depth, ++id, false)
      }
  }
  // Skyline crossings and the starting line.
  function arch(s, y, color, start = false) {
    const a = track.sample(s)
    const bar = (x, h, w, height, thick, tint, z = 0) =>
      beams.box(offset(a, x, h, z), a.r, a.up, a.f, w, height, thick, tint)
    for (const sign of [-1, 1]) {
      bar(sign * 17, y / 2, 1.7, y + 1, 2.1, 0x172437)
      bar(sign * 16.58, y / 2, 0.48, y, 2.2, color)
    }
    bar(0, y, 35.8, 1.4, 2.2, 0x0b1724)
    bar(0, y - 0.52, 34, 0.29, 2.4, color)
    bar(0, y - 0.72, 32, 0.1, 2.38, 0xfffbff)
    if (start) {
      bar(0, y + 1.56, 35.8, 3.6, 1.8, 0x131c27)
      entry.face(
        offset(a, -16, y - 0.15, -1.14),
        offset(a, 16, y - 0.15, -1.14),
        offset(a, 16, y + 3.84, -1.14),
        offset(a, -16, y + 3.84, -1.14),
      )
    }
  }
  arch(83, 11, 0xeeff1a, true)
  for (const [fraction] of crossings[track.index] ?? []) {
    const a = track.sample(fraction * track.length)
    beams.box(offset(a, 0, 23), a.r, a.up, a.f, 113, 3.8, 12, 0x091625)
    for (const s of [-1, 1]) {
      beams.box(offset(a, 0, 23, s * 6.1), a.r, a.up, a.f, 112, 0.41, 0.31, lights[s > 0 ? 1 : 0])
      beams.box(offset(a, s * 44, 23).addScaledVector(up, -240), a.r, up, a.f, 4, 480, 9, 0x091625)
    }
  }
  if (track.index === 0) {
    for (let i = 0; i < 7; i++)
      arch(0.438 * track.length + i * 16, 10.5 + i * i * 0.38, lights[i < 4 ? 0 : 1])
  }
  group.add(blocks.mesh({ map: towers() }), beams.mesh(), entry.mesh({ map: overhead(track.spec) }))
  return group
}
export function buildCity(track, target, matrix) {
  const { road, guard } = boulevard(track, target, matrix)
  const group = new T.Group()
  const signClock = { value: 0 }
  const koto = track.spec.name === 'KOTO'
  if (track.spec.skyway) {
    group.add(road, guard, architecture(track), landmarks(track))
    const colors = track.spec.lights.map((hex) => new T.Color(hex)).reverse()
    const reflectOnShips = (s, lights) => {
      // The deck edge lights wash over each side of the car.
      const strength = 0.56 + 0.14 * Math.cos((s * Math.PI) / (16 * track.step))
      lights.forEach(({ light, ambient }, i) => light.color.copy(ambient).lerp(colors[i], strength))
    }
    return { road, group, signClock, reflectOnShips }
  }
  const scenery = koto ? castleTown(track, signClock) : signage(track, signClock)
  group.add(road, guard, scenery.group)
  if (!koto) group.add(architecture(track), landmarks(track))
  return { road, group, signClock, reflectOnShips: scenery.reflectOnShips }
}
