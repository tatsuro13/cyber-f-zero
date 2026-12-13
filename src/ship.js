import * as T from 'three'
import { Batch, vector as v, haloTexture } from './geometry.js'
import { machines } from './race.js'
import { finish } from './finish.js'
import { chassis } from './bodywork.js'

const designs = [
  { dx: 1.36, nose: -3.78, end: 3.24, radius: 0.624, depth: 0.385 },
  { dx: 1.57, nose: -2.92, end: 2.94, radius: 0.515, depth: 0.515 },
  { dx: 1.28, nose: -4.21, end: 3.34, radius: 0.699, depth: 0.435 },
]

export function buildMachine(index, pilot = null) {
  const spec = machines[index]
  const style = {
    ...designs[index],
    index,
    detail: !pilot,
    color: pilot?.color ?? spec.color,
    trim: pilot ? 0x182236 : spec.trim,
    jet: spec.jet,
  }
  return { style, ...chassis(style) }
}

export function ship(index, lighting, pilot = null) {
  const spec = machines[index],
    player = !pilot
  const { style, body, wings: planes } = buildMachine(index, pilot)
  const { dx, jet } = style
  const group = new T.Group()
  const material = finish(spec, player, lighting)
  const wings = planes.map((g, i) => {
    const x = (i ? 1 : -1) * [1.5, 1.8, 0][index]
    const pivot = v(x, 0.6, 1)
    g.translate(-x, -0.6, -1)
    const part = new T.Mesh(g, material)
    part.position.copy(pivot)
    return part
  })
  group.add(new T.Mesh(body, material), ...wings)
  const halo = haloTexture(),
    strips = new Batch(),
    plumes = [],
    jets = []
  for (const s of [-1, 1]) {
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color: jet,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    glow.position.set(dx * s, -0.19, style.end + 0.24)
    glow.scale.set(2.8, 1.69, 1)
    group.add(glow)
    jets.push(glow)
    const bar = (d, h) => v(s * (1.21 + d), 0.47 + h, 2.686)
    strips.face(bar(-1.54, -0.47), bar(1.54, -0.47), bar(1.54, 0.47), bar(-1.54, 0.47), jet)
    const core = new Batch()
    core.face(v(-0.83, 0, 0), v(0.83, 0, 0), v(0.38, 0, 1), v(-0.38, 0, 1))
    core.face(v(0, -0.38, 0), v(0, 0.38, 0), v(0, 0.15, 1), v(0, -0.15, 1))
    const jetMesh = core.mesh(
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { tint: { value: new T.Color(jet) }, phase: { value: 0 }, heat: { value: 0 } },
        vertexShader: `
        varying vec2 st;
        void main(){
          st=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
        fragmentShader: `
        uniform vec3 tint;
        uniform float phase,heat;
        varying vec2 st;
        void main(){
          float z=st.y;
          float x=abs(2.*st.x-1. + .045*z*sin(z*29.-phase));
          float rings=.84+.16*cos(28.*z-phase*.3);
          float plume=exp(-x*x*5.)*(1.-z);
          float center=(1.-smoothstep(.025,.29*rings,x))*(1.-smoothstep(.04,.85,z));
          vec3 light=tint*plume*(.52+heat*1.3)*rings;
          light+=vec3(1.,.92,.83)*center*(.1+.89*heat);
          gl_FragColor=vec4(light,1.-smoothstep(.82,1.,x));
          #include <colorspace_fragment>
        }`,
      }),
    )
    jetMesh.position.set(dx * s, -0.19, style.end - 0.02)
    group.add(jetMesh)
    plumes.push(jetMesh)
  }
  group.add(
    strips.mesh({
      map: halo,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.73,
    }),
  )
  // An oval contact shadow, cool lift rails and light spilled from the jets.
  // World.pose keeps this layer on the banked road as the body rolls above it.
  const floor = new T.Mesh(
    new T.PlaneGeometry(8, 12).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        spacing: { value: dx },
        thrust: material.uniforms.thrust,
        flare: material.uniforms.flare,
      },
      vertexShader: `
        varying vec2 coords;
        void main(){
          coords=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 coords;
        uniform float spacing,thrust;
        uniform vec3 flare;
        void main(){
          vec2 p=vec2(abs(coords.x),coords.y);
          float shadow=1.-smoothstep(.32,1.,length(p*vec2(.35,.213)));
          vec2 rail=(p-vec2(1.74,.31))*vec2(1.78,.48);
          vec2 motor=(p-vec2(spacing,3.21))*vec2(1.35,.76-.16*thrust);
          float blue=exp(-dot(rail,rail));
          float hot=exp(-dot(motor,motor));
          vec3 light=blue*vec3(.006,.74,.95)+hot*flare*(.52+thrust*.48);
          gl_FragColor=vec4(light,clamp(.81*shadow+blue*.73+hot*.73,0.,.92));
          #include <colorspace_fragment>
        }`,
    }),
  )
  floor.position.y = -0.966
  floor.renderOrder = -1
  group.add(floor)
  group.userData = { plumes, jets, wings, floor, uniforms: material.uniforms }
  return group
}
