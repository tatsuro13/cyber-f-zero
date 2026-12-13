import * as T from 'three'
import postersUrl from '../assets/posters.webp'
import iconsUrl from '../assets/icons.webp'
import { Batch, seeded, vector as v, offset } from './geometry.js'
import { lettering, shops, wayfinding, tenement } from './sign-art.js'
import { crossings, district } from './districts.js'

const up = v(0, 1, 0)
// Mixed districts use different sets of businesses. The order along each
// side is deliberate so the same storefront doesn't repeat across the road.
const districts = [
  [
    [2, 4, 6, 10, 3, 1, 7, 5, 8, 11, 15, 13, 14, 9, 12, 30, 22, 20],
    [0, 1, 3, 14, 7, 13, 4, 30, 2, 10, 5, 6, 12, 15, 11, 22, 9, 8],
  ],
  [
    [18, 21, 19, 6, 23, 17, 20, 16],
    [16, 17, 18, 19, 20, 21, 23, 30, 31, 11, 6, 28],
  ],
  [
    [25, 26, 3, 24, 29, 31, 23, 27],
    [24, 27, 28, 29, 26, 23, 25, 3, 31, 20, 14, 9],
  ],
]

function texture(src) {
  const map = new T.TextureLoader().load(src)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function panel(batch, p, w, h, tile, cols, rows, inset = 0.006) {
  const u = tile % cols,
    top = rows - Math.floor(tile / cols)
  batch.face(
    p(-w / 2, -h / 2),
    p(w / 2, -h / 2),
    p(w / 2, h / 2),
    p(-w / 2, h / 2),
    0xffffff,
    (u + inset) / cols,
    (top - 1 + inset) / rows,
    (u + 1 - inset) / cols,
    (top - inset) / rows,
  )
}
// The artwork has narrower gutters between the upper rows than at the foot.
function symbol(batch, p, w, tile) {
  const row = Math.floor(tile / 3),
    col = tile % 3
  const edges = [0, 396, 801, 1254]
  const top = 1 - (edges[row] + 3) / 1254,
    bottom = 1 - (edges[row + 1] - 3) / 1254
  const x = w / 2,
    y = x * (top - bottom) * 3
  batch.face(
    p(-x, -y),
    p(x, -y),
    p(x, y),
    p(-x, y),
    0xffffff,
    (col + 0.006) / 3,
    bottom,
    (col + 0.994) / 3,
    top,
  )
}

// One material for each atlas. Emit into both the chase camera and the
// mirrored road pass, with a gentler fog falloff than unlit concrete.
function illuminated(batch, map, clock, fog, kind) {
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { art: { value: map }, time: clock, mist: { value: new T.Color(fog) } },
    defines: { [kind]: 1 },
    vertexShader: `
      varying vec2 coord;
      varying float dist;
      void main(){
        coord=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        dist=-p.z;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `
      uniform sampler2D art;
      uniform vec3 mist;
      uniform float time;
      varying vec2 coord;
      varying float dist;
      void main(){
        vec3 colour=texture2D(art,coord).rgb;
        float brightness=1.24;
        #ifdef PICTURE
          // Bright glass tubes have no rectangular backing.
          if(max(colour.r,max(colour.g,colour.b)) < .022) discard;
          brightness=1.68+.19*sin(time*2.6+floor(coord.y*3.)*2.);
        #endif
        #ifdef SCREEN
          float sweep=abs(fract(coord.y*2.-time*.21+.27*floor(coord.x*2.))-.5);
          float bars=sin(coord.y*1570.)*(1.-smoothstep(18.,64.,dist));
          brightness=1.02+bars*.11+.24*(1.-smoothstep(.0,.09,sweep));
        #endif
        #ifdef BLADE
          vec2 id=floor(coord*vec2(8.,4.));
          float phase=time*1.9+dot(id,vec2(2.1,3.4));
          brightness+=.11*sin(phase);
          if(mod(id.x,4.)<.5){
            vec2 face=fract(coord*vec2(8.,4.));
            if(abs(face.x-.5)>.45) brightness*=.8+.53*cos(phase*3.+face.y*25.);
          }
        #endif
        float fade=1.-exp(-.000023*dist*dist);
        gl_FragColor=vec4(mix(colour*brightness,mist,fade),1.);
        #include <colorspace_fragment>
      }
    `,
  })
  material.map = map
  return batch.mesh(material)
}

function lightSpill(batch) {
  return batch.mesh(
    new T.ShaderMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec2 coord;
      varying vec3 tint;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        tint=color*(1.-smoothstep(58.,206.,-p.z));
        coord=2.*uv-1.;
        gl_Position=projectionMatrix*p;
      }
    `,
      fragmentShader: `
      varying vec2 coord;
      varying vec3 tint;
      void main(){
        vec2 q=abs(coord);
        float a=1.-smoothstep(.08,1.,length(q*q));
        gl_FragColor=vec4(tint,a*.19);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
}

export function signage(track, clock) {
  const group = new T.Group()
  const steel = new Batch(),
    blades = new Batch(),
    fronts = new Batch(),
    icons = new Batch()
  const screens = new Batch(),
    roads = new Batch(),
    spill = new Batch(),
    facades = new Batch()
  const index = track.index,
    random = seeded(846 + index)
  const signs = lettering()
  const dark = 0x0b1221
  const metal = 0x273449
  const box = (pt, x, y, z, w, h, d, color) => steel.box(pt(x, y, z), pt.right, up, pt.f, w, h, d, color)
  // Boards face into the racing line, including those parallel to the facades.
  function mount(frame, side, x, y, angle, z = 0) {
    const f = frame.f.clone().setY(0).normalize()
    const r = v(-f.z, 0, f.x)
    const centre = frame.p
      .clone()
      .addScaledVector(r, x * side)
      .addScaledVector(up, y)
      .addScaledVector(f, z)
    const right = r
      .clone()
      .multiplyScalar(Math.cos(angle))
      .addScaledVector(f, -side * Math.sin(angle))
    const back = f.multiplyScalar(Math.cos(angle)).addScaledVector(r, side * Math.sin(angle))
    const pt = (dx, dy, dz = 0) =>
      centre.clone().addScaledVector(right, dx).addScaledVector(up, dy).addScaledVector(back, dz)
    pt.right = right
    pt.f = back
    return pt
  }
  function radiance(p, w, h, color) {
    spill.face(p(-w, -h, -0.32), p(w, -h, -0.32), p(w, h, -0.32), p(-w, h, -0.32), color)
  }
  function casework(p, w, h, side, color) {
    box(p, 0, 0, 0.42, w + 0.42, h + 0.4, 0.78, dark)
    for (const s of [-1, 1]) {
      box(p, w * 0.5 * s, 0, 0.27, 0.13, h + 0.24, 0.64, metal)
      box(p, 0, h * 0.5 * s, 0.28, w + 0.3, 0.18, 0.58, metal)
      box(p, w * 0.5 * s, 0, 0.38, 0.24, h * 0.94, 0.1, color)
      box(p, side * w * 0.28, s * h * 0.34, 1.86, 0.21, 0.18, 2.62, metal)
    }
    const rim = Math.min(w, h) * 0.75
    radiance(p, w * 0.5 + rim, h * 0.5 + rim, color)
  }
  function neon(p, tile, size, color) {
    symbol(icons, p, size, tile)
    radiance(p, size * 0.83, size * 0.83, color)
    box(p, 0, 0, 0.46, 0.21, size * 0.91, 0.15, metal)
    for (const s of [-1, 1]) box(p, 0, s * size * 0.26, 0.39, size * 0.77, 0.145, 0.17, metal)
  }
  function cable(a, b, sag, diameter) {
    const pt = (t, dy = 0) =>
      a
        .clone()
        .lerp(b, t)
        .addScaledVector(up, dy - 4 * sag * t * (1 - t))
    for (let j = 0; j < 9; j++) {
      const t = j / 9,
        u = (j + 1) / 9
      steel.face(pt(t), pt(u), pt(u, diameter), pt(t, diameter), 0x050910)
    }
    return pt
  }

  const count = Math.round(track.length / [27, 32, 33][index])
  const span = track.length / count
  const lighting = []
  for (const side of [-1, 1]) {
    const strip = Array(count).fill(null)
    lighting.push(strip)
    const directory = districts[index][side === 1 ? 1 : 0]
    let lastPole
    for (let n = 0; n < count; n++) {
      const along = 24 + n * span + (n === 0 ? 0 : random() * 6 - 3)
      const ratio = along / track.length
      const zone = district(index, ratio, side)
      if (!zone) {
        lastPole = null
        continue
      }
      const bay = track.sample(along)
      const block = n + Math.floor(n / directory.length) * 5
      const shop = directory[block % directory.length]
      const [word, , color, icon] = shops[shop]
      const sideWall = mount(bay, side, 24.4, 0, Math.PI / 2)
      const base = (n === 0 ? 4.1 : 3.8 + random() * 3.5) + Math.max(0, bay.r.y * side * 17)
      const interval = zone === 'arcade' ? 3 : 7
      const billboard = (zone === 'arcade' || zone === 'neon') && (n + (side === 1 ? 2 : 0)) % interval === 1
      const pictorial = (n + (side === 1 ? 3 : 0)) % 4 === 0 || (n === 0 && side === -1)
      const h = word.length === 2 ? 12.5 : word.length === 3 ? 16 : 18
      const w = word.length === 2 ? 6.7 : 5.25
      const height = base + (billboard ? 18 : pictorial ? 16 : h + 1)
      // Anchored gantries, standoff arms and side brackets sit outside the rail.
      box(sideWall, 0, height * 0.5 - 4, 0.3, 0.56, height + 10, 0.6, metal)
      for (const y of [base + 0.45, height - 1.5]) {
        box(sideWall, -side * 2.6, y, 3.2, 0.22, 0.2, 8.8, metal)
        box(sideWall, -side * 2.6, y + 0.2, 3.2, 0.12, 0.09, 8.8, dark)
      }
      strip[n] = new T.Color(color)
      if (billboard) {
        const tile = (Math.floor(n / interval) + (side > 0 ? 3 : 0) + [0, 2, 3][index]) % 4
        const rgb = ['#ff2154', '#ff6420', '#03e7f4', '#ff307c'][tile]
        strip[n].set(rgb)
        const p = mount(bay, side, 23.2, base + 10, 1.085)
        casework(p, 23, 11.5, side, rgb)
        panel(screens, p, 23, 11.5, tile, 2, 2, 0.008)
        for (const dy of [-6.1, 6.1]) box(p, 0, dy, -0.13, 23.6, 0.11, 0.23, rgb)
        box(p, 0, -6.6, 0.15, 24, 0.28, 1.55, metal)
        for (let x = -11; x <= 11; x += 2) box(p, x, -6.2, -0.55, 0.09, 0.9, 0.09, metal)
        const title = mount(bay, side, 21.6, base + 1.5, 0.69)
        casework(title, 10.2, 2.95, side, color)
        panel(fronts, title, 10.2, 2.95, shop, 4, 8)
      } else if (pictorial) {
        const p = mount(bay, side, 20.8, base + 1.7, 0.67)
        casework(p, 10.9, 3.35, side, color)
        panel(fronts, p, 10.9, 3.35, shop, 4, 8)
        const tube = mount(bay, side, 21.3, base + 9.3, 0.45)
        neon(tube, icon, 10.45, color)
      } else {
        const p = mount(bay, side, 19.65 + w * 0.1, base + h / 2, 0.25 + random() * 0.35)
        casework(p, w, h, side, color)
        panel(blades, p, w, h, shop, 8, 4)
        if (n % 3 === 0 || n === 1) {
          const badge = mount(bay, side, 20.3, base + h + 3.4, 0.45)
          neon(badge, icon, 7.5, color)
        }
      }
      const pole = sideWall(0, height - 0.6, 0.5)
      if (lastPole && lastPole.distanceTo(pole) < span * 1.46) {
        cable(lastPole, pole, 3.1, 0.095)
        cable(lastPole, pole, 4.6, 0.068)
        cable(lastPole, pole, 5.4, 0.055)
      }
      lastPole = pole
      // Keep the layered shop windows and upper signs in the busy neighbourhoods.
      const busy = zone === 'market' || zone === 'neon'
      if (busy || zone === 'arcade') {
        const small = directory[(block + Math.floor(directory.length * 0.45)) % directory.length]
        const front = mount(bay, side, 23.4, base + 1 + random() * 4, 1.52, span * 0.49)
        casework(front, 15, 4.1, side, shops[small][2])
        panel(fronts, front, 15, 4.1, small, 4, 8)
        if (busy && (zone === 'market' || n % 2 === 0)) {
          const high = mount(bay, side, 23.65, base + 13 + random() * 9, 1.16, span * 0.53)
          const upper = directory[(block + Math.ceil(directory.length * 0.72)) % directory.length]
          casework(high, 3.5, 11.5, side, shops[upper][2])
          panel(blades, high, 3.5, 11.5, upper, 8, 4)
        }
        const wash = mount(bay, side, 23.2, base + 7, Math.PI / 2)
        radiance(wash, 16, 17, color)
      }
      const wall = mount(bay, side, 26.5, 0, Math.PI / 2)
      const width = span * 1.04,
        floor = index === 2 ? -420 : -90,
        top = busy ? 26 + 6 * (n % 3) : height + 1
      facades.face(
        wall(-width / 2, floor),
        wall(width / 2, floor),
        wall(width / 2, top),
        wall(-width / 2, top),
        0xffffff,
        0,
        0,
        width / 29,
        (top - floor) / 32,
      )
      for (let y = 0; y < top; y += 8) {
        box(wall, 0, y, -0.75, width, 0.32, 1.55, dark)
        box(wall, 0, y + 0.29, -1.5, width, 0.11, 0.18, metal)
        for (let j = -1; j <= 1; j++)
          box(wall, 8 * j, y - 0.23, -1.35, 4.9, 0.08, 0.16, j === 1 ? color : 0xffdfa6)
      }
      for (const k of [-9.5, 9.5]) {
        box(wall, k, (top - 8) / 2, -0.49, 0.38, top + 8, 0.35, metal)
        box(wall, k + 0.45, (top - 8) / 2, -0.55, 0.21, top + 8, 0.24, dark)
      }
    }
  }

  // Short strings of hanging lanterns mark the night market. Other blocks
  // have looser overhead cables, leaving clear sky above the bay.
  if (index === 0) {
    for (let n = 0; n < count; n++) {
      const fraction = (n * span + 6) / track.length
      const zone = district(index, fraction, 1)
      if (!zone || !district(index, fraction, -1)) continue
      const market = zone === 'market'
      if (!market && n % 4 !== 2) continue
      const bay = track.sample(n * span + 6)
      const ends = [-1, 1].map((side) => mount(bay, side, 25, 19 + side * ((n % 3) - 1), 0, side * 3)(0, 0))
      const sag = market ? 3.8 : 5
      const pt = cable(...ends, sag, 0.104)
      cable(...ends, sag - 0.8, 0.07)
      if (!market) continue
      for (let k = 1; k < 11; k++) {
        const centre = pt(k / 11, -1.53)
        const p = (x, y, z = 0) =>
          centre.clone().addScaledVector(bay.r, x).addScaledVector(up, y).addScaledVector(bay.f, z)
        symbol(icons, p, 3.02, 5)
        radiance(p, 2.5, 2.6, '#ff1911')
      }
    }
  }

  // Use bilingual road signs as lap landmarks at the existing overpasses.
  crossings[index].forEach(([fraction, i]) => {
    const a = track.sample(track.length * fraction)
    const pos = (x, y, z = 0) => offset(a, x, y + 17, z - 6.45)
    const bar = (x, y, z, w, h, d, color) => steel.box(pos(x, y, z), a.r, a.up, a.f, w, h, d, color)
    for (const x of [-9, 9]) bar(x, 3.1, 0.64, 0.48, 5.2, 0.69, metal)
    bar(0, 0, 0.41, 24, 5.35, 0.7, dark)
    bar(0, -2.79, 0, 24, 0.2, 0.24, 0xeaffff)
    panel(roads, pos, 23.4, 4.95, i, 1, 4)
  })
  const fog = track.spec.fog
  group.add(
    steel.mesh(),
    facades.mesh({ map: tenement() }),
    illuminated(blades, signs.blades, clock, fog, 'BLADE'),
    illuminated(fronts, signs.fronts, clock, fog, 'SHOP'),
    illuminated(icons, texture(iconsUrl), clock, fog, 'PICTURE'),
    illuminated(roads, wayfinding(index), clock, fog, 'ROAD'),
    lightSpill(spill),
  )
  if (screens.indices.length) group.add(illuminated(screens, texture(postersUrl), clock, fog, 'SCREEN'))
  // Sample the two adjacent boards for each side. Reuse the scene's fill
  // lights instead of creating a dynamic light per sign.
  function reflectOnShips(distance, lights, dt) {
    const slot = ((distance - 24 + track.length) % track.length) / span
    const i = Math.floor(slot)
    const f = slot - i
    const response = 1 - Math.exp(-dt * 6)
    lighting.forEach((strip, side) => {
      const { light, ambient } = lights[side]
      const a = strip[i] ?? ambient,
        b = strip[(i + 1) % count] ?? ambient
      for (const channel of ['r', 'g', 'b']) {
        const value = 0.36 * ambient[channel] + 0.64 * (a[channel] * (1 - f) + b[channel] * f)
        light.color[channel] += (value - light.color[channel]) * response
      }
    })
  }
  return { group, reflectOnShips }
}
