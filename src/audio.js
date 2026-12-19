// Synthesised locally. Music, motor pitch and transients share the same clock.
const sakuraTheme = [
  [0, 7, 12, 14, 15, 14, 12, 7],
  [5, 7, 10, 12, 14, 12, 10, 7],
  [7, 12, 14, 15, 19, 17, 15, 12],
  [14, 10, 7, 5, 7, 3, 2, 0],
]

export class Sound {
  constructor(enabled) {
    this.enabled = enabled
  }
  unlock() {
    if (!this.enabled || !window.AudioContext) return
    if (this.ctx) {
      this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext())
    this.out = c.createGain()
    this.out.gain.value = 0.42
    this.out.connect(c.destination)
    this.engine = c.createGain()
    this.engine.gain.value = 0
    this.engine.connect(this.out)
    this.motor = [1, 1.012, 2.01].map((ratio, i) => {
      const osc = c.createOscillator()
      osc.type = i ? 'triangle' : 'sawtooth'
      osc.connect(this.engine)
      osc.start()
      return { osc, ratio }
    })
    const buf = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const samples = buf.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    this.noise = buf
    // Offset the two loops so the airflow has width even on a straight.
    this.wind = [-1, 1].map((side) => {
      const src = c.createBufferSource()
      src.buffer = buf
      src.loop = true
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 0.72
      const volume = c.createGain()
      volume.gain.value = 0
      const pan = c.createStereoPanner()
      pan.pan.value = side * 0.76
      src.connect(filter).connect(volume).connect(pan).connect(this.out)
      src.start(0, side < 0 ? 0 : 0.387)
      return { filter, volume, side }
    })
    this.lastPass = -1
    this.lastIgnition = -1
    this.next = 0
    this.beat = 0
    setInterval(() => this.schedule(), 40)
  }
  set(on) {
    this.enabled = on
    if (on) this.unlock()
    if (this.ctx) this.out.gain.setTargetAtTime(on ? 0.42 : 0, this.ctx.currentTime, 0.025)
  }
  drive(race, motion) {
    if (race && race !== this.race) {
      this.race = race
      this.beat = 0
    }
    this.playing = Boolean(race)
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const { flow, thrust, punch } = motion ?? { flow: 0, thrust: 0, punch: 0 }
    // Arcade transmission. Each upshift drops engine pitch without changing speed.
    const rev = flow * 4.4
    const gear = Math.min(5, Math.floor(rev))
    const tone = { R35: 0.85, R34: 1.05, A80: 0.93, FD3S: 1.37 }[race?.machine?.code] ?? 1
    const pitch =
      (36 + (rev - gear) * 42 + Math.min(rev, 1) * 49 + gear * 6 + thrust * 18 + punch * 31) * tone
    this.engine.gain.setTargetAtTime(race ? 0.038 + 0.01 * flow + 0.016 * thrust : 0, now, 0.07)
    for (const { osc, ratio } of this.motor) osc.frequency.setTargetAtTime(pitch * ratio, now, 0.045)
    for (const { filter, volume, side } of this.wind) {
      const lean = side * (race?.steer || 0)
      const draft = race?.draft && !race.boosting ? 0.74 : 1
      const level = flow * (0.135 + 0.03 * lean) * draft + 0.052 * thrust
      volume.gain.setTargetAtTime(level, now, 0.065)
      filter.frequency.setTargetAtTime(170 + flow * flow * 440 + thrust * 370 + lean * 75, now, 0.08)
    }
  }
  sweep(from, to, level, duration, pan, delay = 0, output = this.out) {
    const c = this.ctx,
      t = c.currentTime + delay
    const noise = c.createBufferSource(),
      filter = c.createBiquadFilter()
    const volume = c.createGain(),
      stereo = c.createStereoPanner()
    noise.buffer = this.noise
    filter.type = 'bandpass'
    filter.Q.value = 1.45
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + duration)
    stereo.pan.value = pan
    volume.gain.setValueAtTime(0, t)
    volume.gain.linearRampToValueAtTime(level, t + 0.032)
    volume.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    noise.connect(filter).connect(volume).connect(stereo).connect(output)
    noise.start(t)
    noise.stop(t + duration)
  }
  flyby({ offset, relative }) {
    if (!this.enabled || !this.ctx || this.ctx.currentTime - this.lastPass < 0.095) return
    this.lastPass = this.ctx.currentTime
    const rush = Math.min(1, Math.abs(relative) / 95)
    const amp = (1 - Math.abs(offset) / 17) * (0.54 + rush * 0.55)
    const duration = 0.55 - 0.25 * rush
    this.sweep(1300 + 2300 * rush, 130, amp, duration, Math.sign(offset) * 0.88)
  }
  tone(hz, end, level, duration, wave = 'sine', delay = 0, output = this.out, attack = 0.005) {
    if (!this.enabled || !this.ctx) return
    const c = this.ctx,
      t = c.currentTime + delay
    const n = c.createGain()
    const src = hz ? c.createOscillator() : c.createBufferSource()
    if (hz) {
      src.type = wave
      src.frequency.setValueAtTime(hz, t)
      src.frequency.exponentialRampToValueAtTime(end, t + duration)
    } else src.buffer = this.noise
    n.gain.setValueAtTime(0.0001, t)
    n.gain.linearRampToValueAtTime(level, t + attack)
    n.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.connect(n).connect(output)
    src.start(t)
    src.stop(t + duration)
  }
  cue(event) {
    if (event === 'tick') this.tone(510, 510, 0.3, 0.2, 'square')
    else if (event === 'go' || event === 'lap') this.tone(1020, 1020, 0.27, 0.58, 'square')
    else if (event === 'boost' || event === 'pad' || event === 'drift') {
      if (!this.enabled || !this.ctx || this.ctx.currentTime - this.lastIgnition < 0.13) return
      this.lastIgnition = this.ctx.currentTime
      this.tone(105, 33, 0.52, 0.38)
      this.tone(150, event === 'drift' ? 1230 : 850, 0.19, 0.59, 'triangle')
      this.sweep(2700, 190, 0.66, 0.72, 0)
    } else if (event === 'rail' || event === 'contact') {
      this.tone(100, 25, 0.37, 0.4, 'sawtooth')
      this.tone(0, 0, 0.34, 0.34)
    } else this.tone(620, 1160, 0.17, 0.11, 'triangle')
  }
  stopFinale() {
    if (!this.ending) return
    this.ending.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03)
    this.ending = null
  }
  finale(winner) {
    this.stopFinale()
    if (!this.enabled || !this.ctx) return
    const bus = (this.ending = this.ctx.createGain())
    bus.connect(this.out)
    // Drop the engine into a low impact, then let two detuned voices ring
    // out under the camera move. The last chord lands with the lap times.
    this.tone(194, 33, 0.72, 1.54, 'sine', 0, bus)
    this.tone(415, 56, 0.14, 1.72, 'triangle', 0, bus)
    for (const side of [-1, 1]) {
      this.sweep(4400, 140, 0.75, 1.85, side * 0.85, side > 0 ? 0.055 : 0, bus)
      this.sweep(178, 2150, 0.26, 2.3, side * 0.55, 2.25, bus)
    }
    const theme = winner
      ? [293.66, 440, 587.33, 739.99, 880, 1174.66]
      : [293.66, 369.99, 440, 554.37, 659.25, 880]
    const notes = [0.13, 0.32, 0.51, 0.89, 1.27, 1.83]
    for (const [i, hz] of theme.entries()) {
      this.tone(hz, hz, 0.21, 2.1, 'triangle', notes[i], bus, 0.025)
      this.tone(hz * 1.004, hz, 0.085, 3.45, 'sine', notes[i] + 0.185, bus, 0.11)
    }
    for (const [at, root] of [
      [0.14, 73.42],
      [1.83, 98],
      [3.14, 110],
      [4.35, 146.83],
    ]) {
      this.tone(132, 46, 0.36, 0.65, 'sine', at, bus)
      for (const ratio of [1, 2, 3, 4, 5, 6.01]) {
        const f = root * ratio
        this.tone(f, f, 0.165 / Math.sqrt(ratio), at > 4 ? 6 : 3.7, 'triangle', at, bus, 0.16)
      }
    }
    this.tone(1174.66, 1174.66, 0.14, 3.8, 'sine', 4.37, bus)
    this.sweep(2800, 170, 0.35, 3.5, 0, 4.35, bus)
  }
  schedule() {
    if (!this.enabled || !this.playing) return
    const now = this.ctx.currentTime
    if (this.next < now) this.next = now
    while (this.next < now + 0.12) {
      const t = this.next - now,
        i = this.beat++ % 128
      const koto = this.race.track.spec.name === 'KOTO'
      const bar = Math.floor(i / 32)
      const root = (koto ? [73.42, 65.41, 49, 55] : [55, 43.65, 65.41, 49])[bar]
      if (i % 4 === 0) this.tone(162, 38, 0.61, 0.24, 'sine', t)
      if (i % 8 === 4) this.tone(0, 0, 0.16, 0.14, 'sine', t)
      if (i % 2 === 0) this.tone(0, 0, 0.043, 0.04, 'sine', t)
      if (i % 4 !== 0) this.tone(root, root, 0.17, 0.216, 'triangle', t)
      if (koto) {
        // A short pick transient, two ringing strings and a quieter delayed answer.
        const note = [0, 4, 6, 10, 16, 19, 22, 28].indexOf(i % 32)
        if (note >= 0) {
          const f = 293.66 * 2 ** (sakuraTheme[bar][note] / 12)
          this.tone(f * 1.025, f, 0.22, 1.1, 'triangle', t)
          this.tone(f * 2.01, f * 2, 0.105, 0.46, 'sine', t)
          this.tone(f * 3.03, f * 3, 0.075, 0.105, 'sine', t)
          this.tone(f, f, 0.068, 1.2, 'sine', t + 0.31)
        }
      } else if (i % 2 || i % 8 === 2) {
        const hz = root * 2 ** ([12, 19, 24, 19, 15, 26, 19, 31][Math.floor(i / 2) % 8] / 12)
        this.tone(hz, hz, 0.078, 0.21, 'sawtooth', t)
        this.tone(hz * 2, hz * 2, 0.053, 0.35, 'triangle', t + 0.17)
      }
      this.next += 60 / 144 / 4
    }
  }
}
