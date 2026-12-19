import { CatmullRomCurve3, Vector3 } from 'three'
import { skyways } from './skyways.js'

export const circuits = [
  {
    title: '九龍ネオン街',
    name: 'KOWLOON',
    difficulty: 0,
    lights: ['#ff1944', '#10efff'],
    fog: 0x0b3549,
    points: [
      [-420, 0, 105],
      [-420, 0, -215],
      [-340, 10, -353],
      [-165, 26, -355],
      [70, 21, -198],
      [358, 6, -235],
      [493, 0, -101],
      [479, -6, 137],
      [360, 2, 240],
      [138, 15, 200],
      [-20, 10, 335],
      [-281, 0, 335],
    ],
  },
  {
    title: 'ヴィクトリア湾',
    name: 'VICTORIA',
    difficulty: 1,
    lights: ['#0af7ff', '#ff70cd'],
    fog: 0x163654,
    points: [
      [-555, 0, 50],
      [-455, 0, -170],
      [-250, 18, -260],
      [190, 21, -215],
      [435, 2, -315],
      [580, 0, -221],
      [470, -9, -20],
      [255, -6, 15],
      [180, 3, 206],
      [35, 21, 300],
      [-281, 12, 229],
      [-505, 0, 238],
    ],
  },
  {
    title: '太平山スカイライン',
    name: 'THE PEAK',
    difficulty: 2,
    lights: ['#ff4b20', '#be6bff'],
    fog: 0x352044,
    points: [
      [-445, 0, 113],
      [-455, 0, -144],
      [-343, 29, -350],
      [-167, 68, -332],
      [-53, 80, -135],
      [104, 66, -153],
      [268, 20, -345],
      [474, 6, -267],
      [462, 30, -68],
      [314, 55, 90],
      [382, 83, 315],
      [220, 80, 405],
      [25, 37, 258],
      [-199, 5, 344],
      [-357, 0, 292],
    ],
  },
  {
    title: '古都・桜街道',
    name: 'KOTO',
    difficulty: 1,
    lights: ['#ff5130', '#ffae43'],
    fog: 0x765374,
    points: [
      [-465, 0, 160],
      [-465, 2, -130],
      [-370, 11, -334],
      [-168, 20, -371],
      [30, 28, -253],
      [256, 36, -352],
      [466, 18, -295],
      [526, 5, -100],
      [380, 0, 47],
      [420, 10, 263],
      [200, 15, 337],
      [15, 5, 244],
      [-214, 1, 359],
      [-392, 2, 319],
    ],
  },
  ...skyways,
]
// The cars use arcade performance ratings, independently of their body dimensions.
export const machines = [
  {
    name: 'GT-R',
    make: 'NISSAN',
    code: 'R35',
    desc: 'バランス型',
    color: 0xeef1f5,
    jet: '#21cfff',
    speed: 154,
    accel: 52,
    turn: 24,
  },
  {
    name: 'SKYLINE',
    make: 'NISSAN',
    code: 'R34',
    desc: '加速型',
    color: 0x1256f8,
    jet: '#75baff',
    speed: 151,
    accel: 61,
    turn: 26,
  },
  {
    name: 'SUPRA',
    make: 'TOYOTA',
    code: 'A80',
    desc: '最高速型',
    color: 0xe31425,
    jet: '#ff993a',
    speed: 163,
    accel: 45,
    turn: 21,
  },
  {
    name: 'RX-7',
    make: 'MAZDA',
    code: 'FD3S',
    desc: '旋回型',
    color: 0xffbb0a,
    jet: '#ff6438',
    speed: 148,
    accel: 57,
    turn: 29,
  },
]
export const LAPS = 3
export const rivals = [
  { name: 'BOLT', lane: -7, grid: 14, pace: 153 },
  { name: 'TIDE', lane: 7, grid: 15, pace: 157.3 },
  { name: 'NOVA', lane: 0, grid: 26, pace: 161.6 },
]

// Use this same grid in the simulation, renderer and HUD.
export function gridFor(player) {
  const entries = [3, 1, 2, 0].filter((id) => id !== player)
  return rivals.map((driver, i) => {
    const model = entries[i]
    return { ...driver, model, color: '#' + machines[model].color.toString(16).padStart(6, '0') }
  })
}
export const FIELD_SIZE = rivals.length + 1
export const EDGE = 13.2
export const mod = (n, m) => ((n % m) + m) % m
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
const kmhPerUnit = 6.4
export const metersPerUnit = kmhPerUnit / 3.6
export const speedometer = (v) => Math.round(v * kmhPerUnit)
export function timeText(t) {
  const n = Math.round(t * 1000)
  const pad = (n, digits = 2) => String(n).padStart(digits, '0')
  return pad(Math.floor(n / 60000)) + ':' + pad(Math.floor(n / 1000) % 60) + '.' + pad(n % 1000, 3)
}

// Pre-sample by arc length. Rendering, physics, and both maps share the same centerline.
export class Course {
  constructor(index) {
    this.index = index
    this.spec = circuits[index]
    const curve = new CatmullRomCurve3(
      this.spec.points.map((p) => new Vector3(...p)),
      true,
    )
    curve.arcLengthDivisions = 3000
    this.length = curve.getLength()
    const count = (this.count = Math.ceil(this.length / 3))
    this.step = this.length / count
    this.frames = Array.from({ length: count }, (_, i) => {
      const p = curve.getPointAt(i / count),
        f = curve.getTangentAt(i / count)
      const r = new Vector3(-f.z, 0, f.x).normalize()
      const up = r.clone().cross(f)
      return { p, f, r, up }
    })
    const at = (i) => this.frames[mod(i, count)]
    this.frames.forEach((a, i) => {
      const curve =
        at(i + 4)
          .f.clone()
          .sub(at(i - 4).f)
          .dot(a.r) /
        (8 * this.step)
      a.curve = curve
      const bank = clamp(-curve * 25, -0.265, 0.265)
      a.r.applyAxisAngle(a.f, -bank)
      a.up.copy(a.r).cross(a.f)
    })
    const box = ['x', 'z'].map((axis) => {
      const coords = this.frames.map((a) => a.p[axis])
      return [Math.min(...coords), Math.max(...coords)]
    })
    this.mapCenter = box.map(([min, max]) => (min + max) / 2)
    this.mapSize = box.map(([min, max]) => max - min)
    this.pads = [0, -7, 6, 0, 7, -6, 5, -4, 0, 7].map((x, i) => ({
      x,
      s: 148 + (i * (this.length - 208)) / 10,
    }))
  }

  // The viaducts build speed on a descent. Both human and AI drivers
  // feel the slope, with a smaller penalty for the climb back up.
  slopeSpeed(frame) {
    return this.spec.skyway ? clamp(-frame.f.y * 26, -6, 13) : 0
  }

  sample(s) {
    const i = mod(s, this.length) / this.step,
      a = this.frames[Math.floor(i) % this.count],
      b = this.frames[(Math.floor(i) + 1) % this.count]
    const k = i % 1
    const lerp = (key) => a[key].clone().lerp(b[key], k)
    return {
      p: lerp('p'),
      r: lerp('r'),
      f: lerp('f'),
      up: lerp('up'),
      curve: a.curve + (b.curve - a.curve) * k,
    }
  }
}

export class Race {
  constructor(track, model, emit = () => {}) {
    this.track = track
    this.machine = machines[model]
    this.emit = emit
    this.lapTimes = []
    this.time = 0
    this.lapStart = 0
    this.distance = 0
    this.speed = 0
    this.x = 0
    this.vx = 0
    this.steer = 0
    this.power = 100
    this.braking = false
    this.boosting = false
    this.draft = false
    this.exhausted = false
    this.kick = 0
    this.drift = 0
    this.driftSign = 0
    this.hit = 0
    this.finished = false
    this.rank = FIELD_SIZE
    this.pace = 154
    this.bots = gridFor(model).map((pilot) => ({
      pilot,
      x: pilot.lane * 0.75,
      vx: 0,
      speed: 0,
      distance: pilot.grid,
      base: pilot.pace + track.spec.difficulty * 4.2,
      boosting: false,
      hit: 0,
    }))
  }
  get lap() {
    return Math.min(LAPS, this.lapTimes.length + 1)
  }
  moveRivals(dt) {
    // Respond gradually to sustained changes of pace. Leave the final sprint
    // to each pilot's own top speed, without adjusting anyone's position.
    if (this.time > 2.6) this.pace += (this.speed - this.pace) * dt * 0.58
    const remaining = this.track.length * LAPS - this.distance
    const adapt = clamp((remaining - 350) / 900, 0, 1)
    const paceBonus = clamp((this.pace - 154) * 0.96, -21, 65) * adapt
    for (const [i, b] of this.bots.entries()) {
      b.hit = Math.max(0, b.hit - dt)
      const t = this.time
      const gap = b.distance - this.distance
      const upcoming = this.track.sample(b.distance + 22)
      const bend = upcoming.curve
      const cornering = i === 1
      const sprinter = i === 2
      const burst = Math.sin(t * (sprinter ? 1.04 : 1.35) + i * 4.5)
      const launch = sprinter && this.time < 2.9 && this.boosting && !b.hit
      b.boosting = launch || (!b.hit && t > 2 && burst > 0.79 && (!sprinter || Math.abs(bend) < 0.005))
      const push = launch ? 55 : b.boosting ? (sprinter ? 34 : 21) : 0
      const chase = clamp(-gap * 0.21, -25, 31) * adapt
      const target = Math.min(
        242,
        b.base +
          push +
          paceBonus +
          chase +
          this.track.slopeSpeed(upcoming) -
          (cornering ? 190 : 600) * Math.abs(bend),
      )
      const acceleration = launch ? 128 + i : 49 + (cornering ? 10 : i * 0.58)
      b.speed += clamp(target - b.speed, -55 * dt, acceleration * dt)

      let lane = b.pilot.lane + 3.3 * Math.sin(0.78 * t + i * 2.43) + bend * (cornering ? 690 : 305)
      // Pick an open side to pass on before closing the gap.
      for (const other of this.bots) {
        const ahead = other.distance - b.distance
        if (other === b || ahead < -6 || ahead > 23) continue
        const dx = b.x - other.x
        if (Math.abs(dx) >= 5.4 || (ahead > 7 && b.speed <= other.speed)) continue
        const dir = ahead > 7 && Math.abs(other.x) > 7 ? -Math.sign(other.x) : Math.sign(dx) || 1
        lane += dir * (5.4 - Math.abs(dx)) * (ahead < 7 ? 3 : 1.3)
      }
      if (
        (Math.abs(gap) < 10 || (gap > -26 && gap < 0 && b.speed > this.speed)) &&
        Math.abs(b.x - this.x) < 5.4
      ) {
        const side = gap < -10 && Math.abs(this.x) > 6 ? -Math.sign(this.x) : Math.sign(b.x - this.x) || 1
        lane = this.x + side * 6.5
      }
      b.vx = clamp((clamp(lane, -12.2, 12.2) - b.x) * 2.6, -17, 17)
      b.x += b.vx * dt
      b.distance += b.speed * dt
    }
    // Keep adjacent cars apart even when a third driver closes the passing lane.
    for (const [i, a] of this.bots.entries()) {
      for (let j = i + 1; j < this.bots.length; j++) {
        const b = this.bots[j]
        if (Math.abs(a.distance - b.distance) >= 8.2) continue
        const overlap = 4.6 - Math.abs(a.x - b.x)
        if (overlap <= 0) continue
        const correction = Math.min(overlap / 2, 15 * dt) * (Math.sign(a.x - b.x) || 1)
        a.x = clamp(a.x + correction, -12.5, 12.5)
        b.x = clamp(b.x - correction, -12.5, 12.5)
      }
    }
  }
  tick(dt, input) {
    if (this.finished) return
    const { track, machine } = this
    const L = track.length
    this.hit = Math.max(0, this.hit - dt)
    this.kick = Math.max(0, this.kick - dt)
    this.braking = !!input.brake
    this.steer += (input.turn - this.steer) * (1 - Math.exp(-dt * 13))
    const frame = track.sample(this.distance)
    const bend = frame.curve
    // Charge only while steering into a bend. Carry the charge through its exit
    // until the pilot releases the brake, or discard it on impact.
    if (!input.brake) {
      if (this.drift === 1) {
        this.kick = 0.95
        this.speed = Math.max(this.speed, machine.speed + 20)
        this.power = Math.min(100, this.power + 12)
        this.emit('drift')
      }
      this.drift = 0
      this.driftSign = 0
    } else if (!this.hit && !this.kick && bend * input.turn > 0.0028 && this.speed > 78) {
      if (this.driftSign !== input.turn) this.drift = 0
      this.driftSign = input.turn
      this.drift = Math.min(1, this.drift + dt / 0.28)
    }
    const turbo = input.boost && !input.brake && !this.exhausted && this.power > 0 && this.hit <= 0.32
    if (turbo && !this.boosting) this.emit('boost')
    this.boosting = turbo
    if (turbo) {
      this.power = Math.max(0, this.power - 30 * dt)
      if (!this.power) this.exhausted = true
    } else {
      this.power = Math.min(100, this.power + (this.draft ? 24 : 5.3) * dt)
      if (this.power >= 15) this.exhausted = false
    }
    const vmax = machine.speed + track.slopeSpeed(frame) + (turbo ? 55 : 0) + (this.kick > 0 ? 32 : 0)
    const target = input.brake ? 64 : vmax
    // Give a rolling boost a sharper response, especially when pulling
    // out of a rival's wake. Keep the standing launch and speed caps intact.
    const rolling = clamp((this.speed - machine.speed + 35) / 35, 0, 1)
    const acc = turbo ? 135 + rolling * (this.draft ? 140 : 50) : this.kick > 0 ? 135 : machine.accel
    this.speed += clamp(target - this.speed, -dt * (input.brake ? 132 : 47), dt * acc)
    // A banked turn pushes the craft outwards. Braking gives extra grip.
    const drift = clamp(bend * this.speed * this.speed * 0.083, -22, 22) * (input.brake ? 0.35 : 1)
    const desired = machine.turn * this.steer * clamp(this.speed / 56, 0, 1) - drift
    this.vx += (desired - this.vx) * (1 - Math.exp(-dt * (input.brake ? 11 : 7.6)))
    this.x += this.vx * dt
    if (Math.abs(this.x) > EDGE) {
      const side = Math.sign(this.x)
      this.x = side * EDGE
      this.vx = -side * 14
      if (!this.hit) {
        this.hit = 0.54
        this.speed *= 0.67
        this.drift = 0
        this.kick = 0
        this.power = Math.max(0, this.power - 7)
        this.emit('rail', side)
      }
    }
    const before = this.distance
    this.distance += this.speed * dt
    this.time += dt
    for (const pad of track.pads) {
      if (before % L < pad.s && this.distance % L >= pad.s && Math.abs(this.x - pad.x) < 4.3) {
        this.kick = 0.78
        this.power = Math.min(100, this.power + 20)
        this.speed = Math.max(this.speed, machine.speed + 18)
        this.emit('pad')
      }
    }
    this.draft = false
    this.rank = 1
    this.moveRivals(dt)
    this.bots.forEach((b) => {
      if (b.distance > this.distance) this.rank++
      const dz = mod(b.distance - this.distance + L / 2, L) - L / 2,
        dx = b.x - this.x
      if (dz > 5 && dz < 45 && Math.abs(dx) < 4.6) this.draft = true
      // Compare signed gaps on the same side of the lap seam, even when
      // the two pilots are a lap apart. A collision has its own sound.
      const delta = b.speed * dt - (this.distance - before)
      const crossed = dz >= 0 !== dz - delta >= 0
      if (crossed && Math.abs(delta) > 16 * dt && Math.abs(dx) >= 4.1 && Math.abs(dx) < 13 && !b.hit) {
        this.emit('flyby', { offset: dx, relative: delta / dt })
      }
      if (Math.abs(dz) < 7.85 && Math.abs(dx) < 3.58) {
        // Separate touching cars even during the collision sound/damage cooldown.
        const side = Math.sign(dx) || (this.x > 0 ? -1 : 1)
        b.x = clamp(this.x + 4.1 * side, -12.5, 12.5)
        this.x = b.x - 4.1 * side
        if (this.hit || b.hit) return
        this.vx -= side * (turbo ? 5 : 17)
        b.x = clamp(b.x + side * 3, -12, 12)
        if (turbo || this.kick > 0) b.speed *= 0.82
        else if (dz > 0) this.speed *= 0.92
        this.hit = 0.32
        this.drift = 0
        b.hit = 0.8
        this.emit('contact', side)
      }
    })
    if (this.distance >= this.lap * L) {
      const split = this.time - (this.distance - this.lap * L) / this.speed
      this.lapTimes.push(split - this.lapStart)
      this.lapStart = split
      if (this.lapTimes.length === LAPS) {
        this.finished = true
        this.time = split
        this.emit('finish')
      } else this.emit('lap', this.lap)
    }
  }
}
