import { clamp } from './race.js'

const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt))

// Keep the burst on ignition separate from the sustained thrust. A pad can
// fire another impulse even with manual boost held down.
export class Motion {
  flow = 0
  thrust = 0
  punch = 0
  compression = 0
  age = Infinity
  boosting = false
  kick = 0

  update(race, dt, reduced) {
    if (race.kick > this.kick || (race.boosting && !this.boosting)) this.age = 0
    this.boosting = race.boosting
    this.kick = race.kick
    this.age += dt
    const active = this.boosting || this.kick > 0
    this.flow = ease(this.flow, clamp(race.speed / 155, 0, 1.6), 12, dt)
    this.thrust = ease(this.thrust, active ? 1 : 0, active ? 16 : 5, dt)
    this.compression = ease(this.compression, reduced ? 0 : race.drift, 10, dt)
    this.punch = reduced ? 0 : 1.6 * (Math.exp(-this.age * 4.5) - Math.exp(-this.age * 32))
  }
}
