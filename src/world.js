import * as T from 'three'
import cityImage from '../assets/city.webp'
import sunsetImage from '../assets/sunset.webp'
import kotoImage from '../assets/koto-sky.webp'
import { skyline } from './sky.js'
import { offset, vector as v, dispose, paint } from './geometry.js'
import { buildCity } from './city.js'
import { ship, drive, CAR_SCALE } from './ship.js'
import { clamp, mod, gridFor, LAPS } from './race.js'
import { Motion } from './motion.js'
import { Shutter } from './shutter.js'
import { victoryCamera } from './finale.js'
import { spectacle } from './spectacle.js'

export class World {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x03101e)
    this.shutter = new Shutter()
    this.camera = new T.PerspectiveCamera(63, 1, 0.27, 1900)
    this.reflected = this.camera.clone()
    this.mirrorMatrix = new T.Matrix4()
    this.target = new T.WebGLRenderTarget(512, 256)
    this.scene = new T.Scene()
    const texture = new T.TextureLoader().load(cityImage)
    texture.wrapS = T.MirroredRepeatWrapping
    texture.repeat.x = 4
    texture.colorSpace = T.SRGBColorSpace
    this.sky = new T.Mesh(
      new T.CylinderGeometry(1030, 1030, 1320, 80, 1, true),
      new T.MeshBasicMaterial({ side: T.BackSide, map: texture, fog: false, depthWrite: false }),
    )
    this.sky.renderOrder = -2
    this.garageSky = this.sky.material
    this.sunset = new T.TextureLoader().load(sunsetImage)
    this.sunset.colorSpace = T.SRGBColorSpace
    this.koto = new T.TextureLoader().load(kotoImage)
    this.koto.colorSpace = T.SRGBColorSpace
    this.raceSky = skyline(texture, this.sunset)
    this.scene.add(this.sky)
    this.scene.add(new T.HemisphereLight(0xe4faff, 0x47a2ff, 1.65))
    this.fillLights = []
    for (const [color, x, y, z, strength] of [
      [0xfff9ef, 1, 4, -1, 1.84],
      [0x18eafa, -3, 1, 1, 1.7],
      [0xff2650, 3, 1, -1, 2.1],
    ]) {
      const sun = new T.DirectionalLight(color, strength)
      sun.position.set(x, y, z)
      this.scene.add(sun)
      if (y === 1)
        this.fillLights.push({ light: sun, ambient: new T.Color(color), axis: sun.position.clone() })
    }
    this.studio = {
      sky: texture,
      port: this.fillLights[0].light.color,
      starboard: this.fillLights[1].light.color,
    }
    this.resize()
  }
  resize() {
    this.width = innerWidth
    this.height = innerHeight
    const ratio = this.width / this.height
    this.camera.aspect = ratio
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(2160000 / (this.width * this.height))),
    )
    this.renderer.setSize(this.width, this.height, false)
    const h = Math.min(420, this.height * 0.52)
    this.target.setSize(Math.ceil(h * ratio), Math.ceil(h))
  }
  cleanup() {
    for (const { light, ambient, axis } of this.fillLights) {
      light.position.copy(axis)
      light.color.set(ambient)
    }
    if (this.root) {
      this.scene.remove(this.root)
      dispose(this.root)
    }
    this.root = new T.Group()
    this.scene.add(this.root)
  }
  preview(index) {
    const holdAngle = this.manualPreview && this.display?.parent === this.root
    this.cleanup()
    this.scene.fog = null
    this.sky.material = this.garageSky
    this.studio.sky = this.garageSky.map
    const angle = this.display?.rotation.y
    this.display = ship(index, this.studio)
    this.display.rotation.y = holdAngle ? angle : [0.694, 0.645, 0.857, 2.33][index]
    this.manualPreview = holdAngle
    this.root.add(this.display)
    this.sky.material.color.set(0x525357)
    const stage = paint(512, 512, (c, w, h) => {
      c.fillStyle = '#151614'
      c.fillRect(0, 0, w, h)
      c.translate(256, 256)
      for (let i = 0; i < 144; i++) {
        c.rotate(Math.PI / 72)
        c.fillStyle = i % 6 ? '#8c8c84' : '#ff561b'
        c.fillRect(0, 225, 3, i % 6 ? 8 : 14)
      }
      for (const r of [84, 142, 200, 221, 253]) {
        c.strokeStyle = r === 221 ? '#ff561b' : '#63625e'
        c.lineWidth = r === 221 ? 3 : 1
        c.beginPath()
        c.arc(0, 0, r, 0, Math.PI * 2)
        c.stroke()
      }
    })
    const pad = new T.Mesh(new T.CircleGeometry(5.1, 96), new T.MeshBasicMaterial({ map: stage }))
    pad.rotation.x = -Math.PI / 2
    pad.position.y = -0.01
    this.root.add(pad)
  }
  renderPreview(dt, reduced) {
    const cam = this.camera,
      portrait = cam.aspect <= 1
    cam.fov = 42
    const distance = portrait ? Math.max(16, 13.24 / cam.aspect) : Math.max(12.66, 22.44 / cam.aspect)
    cam.position.set(0, 1.12 + distance * 0.258, distance)
    cam.up.set(0, 1, 0)
    cam.lookAt(0, 1.13, 0)
    const dx = portrait ? 0 : this.width * 0.191,
      dy = portrait ? -this.height * 0.225 : 0
    cam.setViewOffset(this.width, this.height, -dx, -dy, this.width, this.height)
    cam.updateProjectionMatrix()
    if (!reduced && !this.manualPreview) this.display.rotation.y += dt * 0.21
    this.sky.position.copy(cam.position)
    if (!portrait) this.sky.position.y -= 355
    this.renderer.render(this.scene, cam)
  }
  prepare(track, model) {
    this.followX = 0
    this.motion = new Motion()
    this.camera.clearViewOffset()
    if (this.track === track && this.model === model && this.ship?.parent === this.root) return
    this.cleanup()
    this.sky.material = this.raceSky
    this.raceSky.uniforms.summit.value = track.index === 2 || track.spec.skyway === 'summit'
    this.raceSky.uniforms.harbourRun.value = track.index === 1 || track.spec.skyway === 'harbour'
    const koto = track.spec.name === 'KOTO'
    this.raceSky.uniforms.koto.value = koto
    this.raceSky.uniforms.festival.value = track.spec.skyway === 'festival'
    this.raceSky.uniforms.orbit.value = track.spec.skyway === 'orbit'
    this.raceSky.uniforms.harbour.value = koto ? this.koto : this.garageSky.map
    this.studio.sky = this.raceSky.uniforms.summit.value ? this.sunset : this.raceSky.uniforms.harbour.value
    this.track = track
    this.model = model
    this.scene.fog = new T.FogExp2(track.spec.fog, [0.0027, 0.00165, 0.0021, 0.0017][track.index] ?? 0.00145)
    const { road, group, signClock, reflectOnShips } = buildCity(track, this.target, this.mirrorMatrix)
    this.reflectOnShips = reflectOnShips
    this.road = road
    this.signClock = signClock
    this.finale = spectacle(track)
    this.root.add(group, this.finale.group)
    this.ship = ship(model, this.studio)
    this.bots = gridFor(model).map((pilot) => ship(pilot.model, this.studio, pilot))
    this.root.add(this.ship, ...this.bots)
  }
  pose(object, a, x, turn, drift = 0) {
    object.position.copy(offset(a, x, 0.025))
    object.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(a.r, a.up, a.f.clone().negate()))
    object.rotateY(-turn * 0.122 - drift * 0.32)
  }
  reflect(a, target) {
    // Mirror the chase camera about the banked surface directly beneath the pilot.
    const cam = this.camera,
      m = this.reflected
    const mirrored = (p) => p.clone().addScaledVector(a.up, -2 * p.clone().sub(a.p).dot(a.up))
    m.position.copy(mirrored(cam.position))
    m.up.copy(cam.up).reflect(a.up)
    m.projectionMatrix.copy(cam.projectionMatrix)
    m.lookAt(mirrored(target))
    m.updateMatrixWorld()
    this.mirrorMatrix.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse)
    this.road.visible = false
    this.renderer.setRenderTarget(this.target)
    this.renderer.render(this.scene, m)
    this.renderer.setRenderTarget(null)
    this.road.visible = true
  }
  render(race, count, dt, reduced, elapsed = null) {
    const track = this.track,
      cam = this.camera
    const a = track.sample(race.distance)
    this.finale.update(track.length * LAPS - race.distance, elapsed, reduced)
    this.motion.update(race, dt, reduced)
    const { flow, thrust, punch, compression } = this.motion
    this.signClock.value = reduced ? 0 : 3.1 - count
    this.raceSky.uniforms.clock.value = this.signClock.value
    for (const { light, axis } of this.fillLights) {
      light.position.copy(a.up).addScaledVector(a.r, axis.x).addScaledVector(a.f, -axis.z)
    }
    if (!reduced) this.reflectOnShips(race.distance, this.fillLights, dt)
    const turn = race.steer * 0.74 + race.vx * 0.013
    const drift = race.driftSign * race.drift
    this.pose(this.ship, a, race.x, turn, drift)
    drive(
      this.ship,
      race.distance,
      turn,
      drift,
      thrust,
      race.braking,
      reduced,
      track.index < 2 || track.spec.skyway === 'harbour' ? flow : 0,
    )
    this.bots.forEach((o, i) => {
      const bot = race.bots[i]
      const gap = mod(bot.distance - race.distance + track.length / 2, track.length) - track.length / 2
      o.visible = gap > -6.4 && gap < 310 && (elapsed === null || elapsed < 2.75)
      if (o.visible) {
        const frame = track.sample(bot.distance)
        const bank = clamp(frame.curve * 32 + bot.vx * 0.03, -1, 1)
        const scale = gap < -3 ? clamp((gap + 6.4) / 3.4, 0.2, 1) : 1
        o.scale.setScalar(scale * CAR_SCALE)
        this.pose(o, frame, bot.x, bank)
        drive(o, bot.distance, bank, 0, bot.boosting && gap < 110 ? 1 : 0, false, reduced, 0)
      }
    })
    const aspect = cam.aspect
    const portrait = aspect < 1
    const zoom = portrait ? Math.min(1.85, 1 / aspect) : 1
    const intro = clamp(count / 3, 0, 1) ** 2
    const time = race.time - count * 0.32
    const shake = reduced ? 0 : Math.max(0, race.hit - 0.26)
    const rush = reduced ? 0 : thrust
    const cruise = Math.min(flow, 1)
    const vibration = rush * 0.021 + punch * 0.036
    cam.fov =
      (reduced
        ? 59 + flow
        : 54 + 10 * cruise + (flow - cruise) * 4 + rush * 8 + punch * 5 - compression * 3) +
      (portrait ? 9 : 0)
    cam.updateProjectionMatrix()
    this.followX += (race.x - this.followX) * (1 - Math.exp(-dt * 8))
    const x = race.x * 0.38 + this.followX * 0.62
    const height =
      (4.99 + intro * 2.3 - (reduced ? 0 : 0.24 * cruise) - rush * 0.34 - punch * 0.18) * Math.sqrt(zoom)
    const distance =
      (12.93 +
        intro * 2.55 -
        (reduced ? 0.9 : (portrait ? 1.32 : 1.76) * cruise) +
        rush * 0.36 +
        punch * 0.62 -
        compression * 0.32) *
      Math.sqrt(zoom)
    cam.position.copy(
      offset(
        a,
        x + shake * Math.sin(time * 110) + vibration * Math.sin(time * 67),
        height + shake * Math.cos(time * 140) + vibration * Math.cos(time * 96),
        -distance,
      ),
    )
    const future = track.sample(race.distance + 23)
    const aim = 1.15 + rush * 0.7 + punch * 0.3
    const look = offset(future, race.x * 0.86, aim)
    look.lerp(offset(a, race.x, aim, 23), 0.5)
    cam.up
      .copy(a.up)
      .lerp(v(0, 1, 0), 0.36)
      .normalize()
    if (!reduced) cam.up.addScaledVector(a.r, -turn * 0.058)
    if (elapsed !== null) victoryCamera(cam, a, race.x, look, elapsed, this.width, this.height)
    cam.lookAt(look)
    this.sky.position.copy(cam.position)
    this.reflect(a, look)
    if (reduced || elapsed > 1.08) this.renderer.render(this.scene, cam)
    else this.shutter.render(this.renderer, this.scene, cam, this.ship, this.bots, a, race, this.motion)
  }
}
