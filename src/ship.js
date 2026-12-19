import * as T from 'three'
import { paint, haloTexture } from './geometry.js'
import { machines } from './race.js'
import { finish } from './finish.js'
import { chassis, exhaustEnd } from './bodywork.js'

export const CAR_SCALE = 1.88
export function buildMachine(index, pilot = null) {
  return chassis(index, machines[index].color, !pilot)
}

// Body roll is independent of the four tyre contact patches.
export function drive(object, distance, turn, drift, boost, brake, reduced, wetSpeed) {
  const { wheels, body, uniforms, lights, plumes, radius, spray, spill } = object.userData
  body.rotation.z = -turn * 0.025
  body.rotation.x = brake ? -0.018 : boost * 0.009
  for (const wheel of wheels) {
    wheel.rotation.y = wheel.position.z < 0 ? -turn * 0.198 + drift * 0.232 : 0
    wheel.rotation.x = -distance / (radius * CAR_SCALE)
  }
  uniforms.thrust.value = boost
  uniforms.braking.value = brake ? 1 : 0
  uniforms.travel.value = reduced ? 0 : distance
  const brakeLight = brake ? 0.95 : 0.55
  lights[0].material.opacity = brakeLight
  spill.material.opacity = brake ? 0.69 : 0.26
  if (spray) {
    spray.visible = !reduced && wetSpeed > 0.04
    spray.material.uniforms.speed.value = Math.min(1.32, wetSpeed)
  }
  for (const plume of plumes) {
    plume.visible = boost > 0.08
    if (!plume.visible) continue
    plume.scale.set(0.93, 0.93, boost * (reduced ? 1 : 1 + 0.12 * Math.sin(distance * 0.47)))
    plume.material.opacity = Math.min(0.94, boost)
  }
}

function shadow(spec) {
  const texture = paint(192, 384, (ctx, w, h) => {
    ctx.translate(w * 0.5, h * 0.5)
    ctx.scale(w / 2, h / 2)
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    grad.addColorStop(0, '#000000ff')
    grad.addColorStop(0.64, '#03030af8')
    grad.addColorStop(0.82, '#050408ac')
    grad.addColorStop(1, '#02020b00')
    ctx.fillStyle = grad
    ctx.fillRect(-1, -1, 2, 2)
    for (const x of [-0.545, 0.545])
      for (const y of [-0.412, 0.412]) {
        const patch = ctx.createRadialGradient(x, y, 0.066, x, y, 0.238)
        patch.addColorStop(0, '#000000fa')
        patch.addColorStop(1, '#00000000')
        ctx.fillStyle = patch
        ctx.fillRect(x - 0.25, y - 0.25, 0.5, 0.5)
      }
  })
  const floor = new T.Mesh(
    new T.PlaneGeometry(spec.width * 1.58, spec.length * 1.41).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  )
  floor.position.y = 0.014
  floor.renderOrder = -1
  return floor
}

// A pair of thin sheets of spray fan out from the rear contact patches.
// The wheel wakes are continuous in distance, with no per-frame allocations.
function tyreSpray(spec, travel) {
  const geom = new T.PlaneGeometry(2, 1, 14, 10)
  const pos = geom.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = 0.5 - pos.getY(i),
      x = pos.getX(i)
    pos.setXYZ(
      i,
      x * (spec.width * 0.5 + 0.204 + t * 0.78),
      0.035 + t * 0.45,
      spec.base * 0.5 + 0.146 + t * 3.3,
    )
  }
  const spray = new T.Mesh(
    geom,
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { travel, speed: { value: 0 }, track: { value: spec.width * 0.5 - 0.148 } },
      vertexShader: `
      varying vec3 p;
      void main(){
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform float travel,speed,track;
      varying vec3 p;
      float hash(vec2 id) {return fract(sin(dot(id,vec2(13.13,71.31)))*4294.); }
      void main(){
        float t=p.y*2.;
        float x=(abs(p.x)-track-.48*t)/(.14+.56*t);
        float fade=exp(-x*x*2.7)*(1.-smoothstep(.15,1.,t));
        float fleck=hash(floor(vec2(x*24.,t*27.-travel*2.)));
        vec3 tint=mix(vec3(.55,.76,1.),vec3(1.,.49,.41),smoothstep(0.,.8,t));
        gl_FragColor=vec4(tint,fade*(.096+.48*pow(fleck,8.))*speed);
      }`,
    }),
  )
  spray.visible = false
  return spray
}

export function ship(index, lighting, pilot = null) {
  const car = machines[index],
    model = buildMachine(index, pilot)
  const { spec } = model
  const group = new T.Group()
  const material = finish(car, lighting)
  const body = new T.Mesh(model.body, material)
  const wheels = [],
    lights = [],
    plumes = []
  group.add(body, shadow(spec))
  const halo = haloTexture()
  const spill = new T.Mesh(
    new T.PlaneGeometry(spec.width * 1.16, 2.12).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: halo,
      color: 0xff1207,
      blending: T.AdditiveBlending,
      opacity: 0.26,
      transparent: true,
      depthWrite: false,
    }),
  )
  spill.position.set(0, 0.037, spec.length * 0.5 + 0.024)
  group.add(spill)
  const spray = pilot ? null : tyreSpray(spec, material.uniforms.travel)
  if (spray) group.add(spray)
  const glow = new T.SpriteMaterial({
    map: halo,
    color: 0xff1810,
    opacity: 0.44,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  for (const s of [-1, 1]) {
    for (const axle of [-1, 1]) {
      const wheel = new T.Mesh(model.wheel, material)
      wheel.position.set(s * (spec.width * 0.5 - 0.148), spec.radius, axle * spec.base * 0.5)
      wheel.scale.x = s
      wheel.rotation.order = 'YXZ'
      wheels.push(wheel)
      group.add(wheel)
    }
    const lamp = new T.Sprite(glow)
    lamp.position.set(s * 0.545, spec.tail, spec.length * 0.5 + 0.137)
    lamp.scale.set(1.12, 0.68, 1)
    body.add(lamp)
    lights.push(lamp)
  }
  const flame = paint(128, 256, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w * 0.5, 0, 0.05, w * 0.5, 0, w * 0.5)
    ctx.scale(1, 4)
    grad.addColorStop(0, 'white')
    grad.addColorStop(0.19, '#f6ffffea')
    grad.addColorStop(0.56, '#8ecaff62')
    grad.addColorStop(1, '#0686fc00')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  })
  const fire = new T.MeshBasicMaterial({
    map: flame,
    color: car.jet,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  })
  const jet = new T.PlaneGeometry(index === 0 ? 0.277 : 0.389, 1.4).rotateX(-Math.PI / 2).translate(0, 0, 0.7)
  for (const x of spec.pipes) {
    const plume = new T.Mesh(jet, fire)
    plume.position.set(x, 0.218, exhaustEnd(spec, x))
    plume.visible = false
    plumes.push(plume)
    body.add(plume)
  }
  group.userData = {
    body,
    wheels,
    lights,
    spill,
    spray,
    plumes,
    uniforms: material.uniforms,
    radius: spec.radius,
  }
  group.scale.setScalar(CAR_SCALE)
  return group
}
