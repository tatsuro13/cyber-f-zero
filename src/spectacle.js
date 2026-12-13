import * as T from 'three'
import { Batch, offset, paint, seeded, vector as v } from './geometry.js'

function gantry(track) {
  const a = track.sample(0)
  const steel = new Batch(),
    face = new Batch()
  const box = (x, y, w, h, d, color, z = 0) => steel.box(offset(a, x, y, z), a.r, a.up, a.f, w, h, d, color)
  for (const side of [-1, 1]) {
    const x = 16.9 * side
    box(x, 6, 1.96, 13.8, 2.1, 0x0a1324)
    box(x, 6, 1.27, 13.8, 2.25, 0xfbff27)
    box(x, 6, 0.48, 13.8, 2.35, 0xffffff)
    for (let j = 0; j < 8; j++) box(x, 1.8 + j * 1.14, 1.88, 0.25, 2.46, 0x0c1424)
    box(0, 11.3 + side * 2, 35.8, 0.32, 2.34, 0xeeff26)
  }
  box(0, 11.3, 35.7, 3.8, 2.2, 0x051427)
  const sign = paint(2048, 216, (c, w, h) => {
    c.fillStyle = '#040a12'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#f5ffff'
    c.translate(w / 2, 0)
    c.transform(1, 0, -0.22, 1, 23, 0)
    c.font = '800 212px Oxanium,sans-serif'
    c.textAlign = 'center'
    c.fillText('FINISH', 0, 182)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 4; j++) {
          if ((i + j) % 2) continue
          c.fillStyle = i < 3 ? '#edff1b' : '#ffffff'
          c.fillRect(side * (415 + i * 54), j * 54, side * 54, 54)
        }
    }
  })
  for (const s of [-1, 1]) {
    const pt = (x, y) => offset(a, x * s, y, s * -1.14)
    face.face(pt(-17.8, 9.4), pt(17.8, 9.4), pt(17.8, 13.2), pt(-17.8, 13.2))
  }
  const gate = steel.mesh()
  gate.add(face.mesh({ map: sign }))
  return gate
}

// One batch of camera-facing ribbons for all the fountains and aerial
// bursts. Both the chase camera and the wet road see the same trajectories.
function sparks(clock) {
  const rand = seeded(2099)
  const batch = new Batch(),
    velocities = [],
    timings = []
  function particle(origin, velocity, t, life, width, kind, color) {
    batch.face(origin, origin, origin, origin, color)
    for (let k = 0; k < 4; k++) {
      velocities.push(velocity.x, velocity.y, velocity.z)
      timings.push(t, life, width, kind)
    }
  }
  const gold = [0xffba31, 0xffec87, 0xfffdcb, 0xff8e20]
  for (const side of [-1, 1]) {
    for (const [z, start] of [
      [-14, -0.32],
      [-26, -0.07],
      [-40, 0.15],
      [-55, 0.48],
    ]) {
      const origin = v(side * 15, 1.6, z)
      particle(origin, v(0, 0, 0), start, 1.45, 5.6, 3, 0xff8c24)
      for (let k = 0; k < 250; k++) {
        const velocity = v(-side * (1 + rand() * 12), 5 + rand() * 19, (rand() - 0.5) * 9)
        particle(
          origin,
          velocity,
          start + rand() * 1.26,
          0.56 + rand() * 0.94,
          0.04 + rand() * 0.115,
          0,
          gold[k % 4],
        )
      }
    }
  }
  const shells = [
    [-16, 7, -46, 0.02, 0xff8720],
    [16, 7, -46, 0.12, 0xff9c29],
    [-6, 12, -72, 0.59, 0xff4378],
    [13, 7, -57, 0.85, 0x14eaff],
    [-11, 6, -51, 1.05, 0xff245f],
    [22, 6, -48, 1.64, 0xffac24],
    [27, 7, -33, 2.16, 0xff3267],
    [17, 6, -26, 2.59, 0x11cdff],
    [18, 5, -43, 2.88, 0xffb22c],
    [12, 6, -19, 3.22, 0xff3861],
    [22, 6, -30, 3.57, 0xffb423],
    [7, 5, -15, 4.07, 0xff992b],
    [17, 5, -21, 4.52, 0x1bddff],
    [18, 7, -7, 5.34, 0xff386a],
    [6, 5, -14, 6.42, 0xff8c12],
    [17, 6, -11, 7.3, 0xffb344],
  ]
  for (const [x, y, z, t, col] of shells) {
    const origin = v(x, y, z)
    particle(origin, v(0, 0, 0), t, 0.85, 15, 3, col)
    for (let i = 0; i < 230; i++) {
      const azimuth = rand() * Math.PI * 2,
        dy = rand() * 2 - 1,
        r = Math.sqrt(1 - dy * dy)
      const velocity = v(r * Math.cos(azimuth), dy, r * Math.sin(azimuth)).multiplyScalar(
        (i % 5 === 0 ? 5 : 9) + rand() * 3,
      )
      particle(
        origin,
        velocity,
        t + rand() * 0.09,
        1.12 + rand() * 0.84,
        0.078 + rand() * 0.105,
        1,
        i % 5 === 0 ? 0xfff5bf : col,
      )
    }
  }
  // Metallic strips tumble slowly through the tracking shot.
  const foil = [0xffbd26, 0xfff8ad, 0xff274c, 0x26f8ff, 0xf9feff, 0xff972c]
  for (let i = 0; i < 1100; i++) {
    const origin = v(rand() * 37 - 17, 5 + rand() * 13, -rand() * 49 - 3)
    particle(
      origin,
      v(rand() * 5 - 2.5, rand() * 4, rand() * 4 - 2),
      rand() * 6.1 - 0.88,
      3.1 + rand() * 2,
      0.043 + rand() * 0.071,
      2,
      foil[i % foil.length],
    )
  }
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexColors: true,
    uniforms: { clock },
    vertexShader: `
      uniform float clock;
      attribute vec3 velocity;
      attribute vec4 timing;
      varying vec3 tint;
      varying vec2 st;
      varying float alpha,kind;
      vec3 flight(float t){
        if(kind>2.5) return position;
        if(kind<.5) return position+velocity*t-vec3(0.,10.*t*t,0.);
        if(kind<1.5) return position+velocity*(1.-exp(-1.55*t))*.645-vec3(0.,2.5*t*t,0.);
        return position+velocity*t+vec3(.76*sin(t*3.+position.x),-1.56*t*t,.62*cos(t*4.+position.z));
      }
      void main(){
        kind=timing.w;
        float t=clock-timing.x;
        st=uv;
        tint=color;
        alpha=0.;
        if(t<0.||t>timing.y){gl_Position=vec4(2.,2.,2.,1.);return;}
        float u=t/timing.y;
        vec3 head=flight(t);
        vec4 p=modelViewMatrix*vec4(head,1.);
        float seed=dot(velocity,vec3(17.,5.,9.));
        float width=timing.z;
        if(kind>2.5){
          p.xy+=(uv-.5)*width;
          alpha=(1.-smoothstep(.08,1.,u))*.88;
        }else if(kind>1.5){
          float a=seed+t*4.;
          vec2 s=(uv-.5)*vec2(1.3*cos(a*1.6),3.4);
          p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*s*width;
          alpha=(.6+.38*cos(a*2.))*(1.-smoothstep(.6,1.,u));
        }else{
          float lag=kind<.5?.108:.43;
          vec4 tail=modelViewMatrix*vec4(flight(max(0.,t-lag)),1.);
          vec2 dir=normalize(p.xy-tail.xy+vec2(.0001));
          p=mix(tail,p,uv.y);
          p.xy+=vec2(-dir.y,dir.x)*(uv.x*2.-1.)*width*(.18+.96*uv.y);
          alpha=(1.-smoothstep(.42,1.,u))*(.79+.21*cos(seed+t*31.));
        }
        alpha*=smoothstep(.15,1.,head.y)*smoothstep(1.65,5.2,-p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying vec2 st;
      varying float alpha,kind;
      void main(){
        float core=pow(max(0.,1.-abs(st.x*2.-1.)),1.6)*smoothstep(.0,.86,st.y)*(1.-smoothstep(.91,1.,st.y));
        if(kind>2.5)core=exp(-19.*dot(st-.5,st-.5));
        else if(kind>1.5)core=.9;
        vec3 col=tint+vec3(.53,.39,.14)*pow(core,5.);
        gl_FragColor=vec4(col,alpha*core);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = batch.mesh(material)
  mesh.geometry.setAttribute('velocity', new T.Float32BufferAttribute(velocities, 3))
  mesh.geometry.setAttribute('timing', new T.Float32BufferAttribute(timings, 4))
  mesh.frustumCulled = false
  return mesh
}

export function spectacle(track) {
  const clock = { value: 0 },
    gate = gantry(track),
    showers = sparks(clock)
  const a = track.sample(0)
  showers.position.copy(a.p)
  showers.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(a.r, a.up, a.f.clone().negate()))
  const group = new T.Group()
  group.add(gate, showers)
  function update(remaining, elapsed, reduced) {
    const crossed = elapsed !== null
    gate.visible = crossed || remaining < 410
    clock.value = crossed ? elapsed : -remaining / 164
    showers.visible = !reduced && clock.value >= -0.35 && clock.value < 9.5
  }
  return { group, update }
}
