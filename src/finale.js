import { clamp, mod } from './race.js'
import { offset } from './geometry.js'

export const RESULTS_AT = 4.35
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// Only the camera and visual doubles advance after the line. The race,
// including the positions used to determine rank, stays at the last tick.
export function coast(race, t) {
  const settle = 1 - smooth(0.1, 2.24, t)
  const surge = 0.058 * (1 - Math.exp(-12 * t))
  const travel = 15 * (1 - Math.exp(-0.92 * t)) + 14 * (1 - Math.exp(-0.19 * t))
  const distance = race.distance + race.speed * surge + travel
  return {
    time: race.time + t * 0.38,
    distance,
    x: race.x * settle,
    speed: race.speed * Math.exp(-t * 1.72),
    steer: race.steer * settle,
    vx: race.vx * settle,
    driftSign: race.driftSign,
    drift: race.drift * settle,
    hit: 0,
    boosting: t < 0.56,
    kick: 0,
    bots: race.bots.map((bot) => {
      // Nearby finishers coast past the camera in their existing order.
      const lap = race.track.length
      const gap = mod(bot.distance - race.distance + lap / 2, lap) - lap / 2
      const separation = gap >= 0 ? 56 : -12
      return {
        ...bot,
        distance: bot.distance + (distance - race.distance) + separation * smooth(0.18, 3.5, t),
      }
    }),
  }
}

export function results(race, previous) {
  return {
    suffix: ['ST', 'ND', 'RD', 'TH'][race.rank - 1],
    winner: race.rank === 1,
    record: !previous || race.time < previous,
    bestLap: race.lapTimes.indexOf(Math.min(...race.lapTimes)),
  }
}

// Start on the chase camera's axis, track alongside the craft and finish
// on its front quarter. Reserve the left side of the frame for split times.
export function victoryCamera(cam, frame, x, look, t, w, h) {
  const portrait = w <= h
  const orbit = smooth(1.12, 4.96, t)
  const hold = Math.max(t - 4.96, 0)
  const frameIn = smooth(3.38, 4.98, t)
  const yaw = 2.41 * orbit + 0.115 * Math.sin(hold * 0.33)
  const dolly = smooth(0, 1.22, t)
  const dist = 12.05 - 0.62 * orbit + 0.34 * Math.sin(hold * 0.47)
  const height = 3.72 - 1.67 * Math.sin(orbit * Math.PI) - 0.44 * orbit + 0.19 * Math.sin(hold * 0.49)
  const pos = offset(frame, x - dist * Math.sin(yaw), height, -dist * Math.cos(yaw))
  cam.position.lerp(pos, dolly)
  // Interpolate viewing directions rather than points at different distances.
  const aim = offset(frame, x, 2.36 - 1.23 * orbit, 0)
  look.lerp(aim, dolly)
  const fov =
    (2 * Math.atan((portrait ? Math.max(0.418, cam.aspect * 0.68) : 0.595) / cam.aspect) * 180) / Math.PI
  const target = portrait ? Math.min(108, fov) : clamp(fov, 29, 63)
  cam.fov += (target - cam.fov) * dolly
  const dx = portrait ? 0 : 0.196 * w,
    dy = portrait ? -0.235 * h : 0.074 * h
  cam.setViewOffset(w, h, -dx * frameIn, -dy * frameIn, w, h)
}
