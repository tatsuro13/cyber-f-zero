import * as T from 'three'

// Measure the apparent speed of nearby surfaces using their depth and the
// projected direction of travel. The HUD is drawn after this pass.
export class Shutter {
  constructor() {
    this.target = new T.WebGLRenderTarget(1, 1, {
      samples: 2,
      depthTexture: new T.DepthTexture(1, 1),
      colorSpace: T.SRGBColorSpace,
    })
    this.focus = new T.Vector3()
    this.hull = new T.Vector3()
    this.projected = new T.Vector3()
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.scene = new T.Scene()
    this.uniforms = {
      picture: { value: this.target.texture },
      depthMap: { value: this.target.depthTexture },
      origin: { value: this.focus },
      ship: { value: this.hull },
      rivals: { value: Array.from({ length: 4 }, () => new T.Vector4()) },
      lens: { value: new T.Vector2() },
      exposure: { value: 0 },
      thrust: { value: 0 },
    }
    const material = new T.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 coord;
        void main(){
          coord=uv;
          gl_Position=vec4(position.xy,0.,1.);
        }`,
      fragmentShader: `
        uniform sampler2D picture,depthMap;
        uniform vec3 origin,ship;
        uniform vec4 rivals[4];
        uniform vec2 lens;
        uniform float exposure,thrust;
        varying vec2 coord;
        void main(){
          vec2 ray=coord-origin.xy;
          vec3 color=texture2D(picture,coord).rgb;
          // Inverse perspective depth falls to zero at the far plane.
          float invZ=(1.-texture2D(depthMap,coord).r)/lens.y;
          float rim=smoothstep(.13,.54,length(ray));
          vec2 body=(coord-ship.xy)*vec2(max(lens.x,.88),1.25);
          float mask=smoothstep(.19,.315,length(body));
          // An opponent travelling alongside the player should stay in focus.
          for(int i=0;i<4;i++){
            vec4 rival=rivals[i];
            vec2 d=(coord-rival.xy)*vec2(lens.x,1.65);
            mask*=1.-rival.w*(1.-smoothstep(.49,1.15,length(d)/rival.z));
          }
          float speed=mask*rim*min(.19,exposure*invZ);
          if(speed>.001){
            vec2 trail=ray*speed;
            vec3 light=vec3(0.);
            // Subpixel offsets dissolve banding in long trails from thin LEDs.
            float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
            for(int i=0;i<9;i++){
              float u=(float(i)+jitter)/9.;
              vec3 sampleColor=texture2D(picture,coord-trail*u).rgb;
              light+=sampleColor*(1.36-.72*u)*(1.+vec3(1.,0.,-1.)*(u-.44)*thrust);
            }
            float amount=smoothstep(.0,.055,speed)*.79;
            color=mix(color,light*(1.+.15*thrust)/9.,amount);
          }
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    })
    this.scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), material))
  }

  render(renderer, scene, camera, craft, bots, frame, race, motion) {
    const { flow, thrust, punch } = motion
    const u = this.uniforms
    const { width, height } = renderer.domElement
    this.target.setSize(width, height)
    renderer.setRenderTarget(this.target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    this.focus
      .copy(camera.position)
      .addScaledVector(frame.f, 100)
      .addScaledVector(frame.r, (70 * race.vx) / Math.max(60, race.speed))
      .project(camera)
      .multiplyScalar(0.5)
      .addScalar(0.5)
    this.hull
      .copy(craft.position)
      .addScaledVector(frame.up, 1.14)
      .project(camera)
      .multiplyScalar(0.5)
      .addScalar(0.5)
    const masks = u.rivals.value
    let count = 0
    for (const [i, bot] of bots.entries()) {
      if (!bot.visible) continue
      const p = this.projected
        .copy(bot.position)
        .addScaledVector(frame.up, 1.12)
        .applyMatrix4(camera.matrixWorldInverse)
      const depth = -p.z
      if (depth > 35 || depth <= 0) continue
      const radius = (0.89 * camera.projectionMatrix.elements[5] * bot.scale.x) / depth
      p.applyMatrix4(camera.projectionMatrix).multiplyScalar(0.5).addScalar(0.5)
      if (Math.abs(p.x - 0.5) > 0.5 + radius / camera.aspect) continue
      const blur = Math.min(0.68, Math.abs(race.bots[i].speed - race.speed) / 180)
      masks[count++].set(p.x, p.y, radius, 1 - blur)
      if (count === masks.length) break
    }
    while (count < masks.length) masks[count++].set(0, 0, 1, 0)
    u.lens.value.set(camera.aspect, camera.near)
    u.exposure.value = flow * (1.25 + 0.95 * thrust + 1.5 * punch)
    u.thrust.value = thrust + 0.3 * punch
    renderer.render(this.scene, this.camera)
  }
}
