import * as T from 'three'
import { paint } from './geometry.js'

// Each quadrant is applied directly to a shaped panel of the hull. Empty
// areas expose the original paint and take the same reflections as the ink.
function livery(spec) {
  return paint(1024, 1024, (c) => {
    const ink = '#08111b',
      accent = '#' + spec.trim.toString(16).padStart(6, '0')
    const logo = (x, y, s, color) => {
      c.save()
      c.translate(x, y)
      c.scale(s, s)
      c.fillStyle = color
      c.fill(new Path2D('M0 1H58L51 9H24L29 14H47L40 22H25L13 10H19ZM28 25H38L33 31Z'))
      c.restore()
    }
    const label = (t, x, y, size, color = ink) => {
      c.fillStyle = color
      c.font = 'italic 900 ' + size + 'px Oxanium, sans-serif'
      c.fillText(t, x, y)
    }
    const screw = (x, y) => {
      c.fillStyle = '#15202a'
      c.beginPath()
      c.arc(x, y, 5, 0, 7)
      c.fill()
      c.fillStyle = '#b0c2cc'
      c.fillRect(x - 2, y - 2, 4, 2)
    }
    const seam = (x0, y0, x1, y1) => {
      c.beginPath()
      c.moveTo(x0, y0)
      c.lineTo(x1, y1)
      c.strokeStyle = '#040a13bd'
      c.lineWidth = 3
      c.stroke()
      c.translate(0, 3)
      c.strokeStyle = '#f4ffffbb'
      c.lineWidth = 2
      c.stroke()
      c.translate(0, -3)
    }
    // Rear spine, facing the chase camera.
    c.fillStyle = ink
    c.fillRect(20, 0, 16, 512)
    c.fillRect(476, 0, 16, 512)
    c.fillStyle = accent
    c.fillRect(42, 0, 14, 512)
    c.fillRect(456, 0, 14, 512)
    c.textAlign = 'center'
    logo(186, 29, 2.4, ink)
    c.save()
    c.translate(248, 357)
    c.scale(0.76, 1)
    label(spec.num, 0, 0, 302)
    c.restore()
    label(spec.name + '  //  HK', 256, 412, 40)
    seam(56, 445, 456, 445)
    for (const x of [80, 432]) for (const y of [45, 460]) screw(x, y)

    // Port and starboard shoulder cowls, from the air intake to the tail.
    c.save()
    c.translate(512, 0)
    c.fillStyle = accent
    c.fillRect(60, 0, 74, 512)
    c.fillRect(151, 0, 23, 512)
    if (spec.name === 'KIRIN') {
      c.fillStyle = '#eeff17'
      c.fillRect(181, 0, 10, 512)
    }
    seam(0, 133, 318, 133)
    seam(318, 133, 398, 82)
    seam(398, 82, 512, 82)
    seam(0, 474, 512, 474)
    c.fillStyle = ink
    for (let i = 0; i < 4; i++) c.fillRect(229 + i * 30, 182, 21, 12)
    c.fillRect(357, 182, 82, 12)
    logo(259, 256, 2.65, ink)
    for (const x of [33, 484]) for (const y of [105, 453]) screw(x, y)
    c.restore()

    // Fin flash and competition number on the side of the chassis.
    c.translate(0, 512)
    c.fillStyle = accent
    c.fill(new Path2D('M340 0H512V240L235 320Z'))
    seam(324, 0, 114, 512)
    logo(52, 118, 2, ink)
    c.translate(512, 0)
    label(spec.num, 248, 328, 276)
    label(spec.name, 242, 416, 55)
    seam(0, 460, 512, 460)
    for (const x of [32, 478]) for (const y of [48, 404]) screw(x, y)
  })
}

export function finish(spec, player, lighting) {
  const print = player ? livery(spec) : null
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      skyline: { value: lighting.sky },
      decals: { value: print },
      port: { value: lighting.port },
      starboard: { value: lighting.starboard },
      travel: { value: 0 },
      thrust: { value: 0 },
      flare: { value: new T.Color(spec.jet) },
    },
    vertexShader: `
      attribute float finishId;
      varying vec2 st;
      varying float finishKind;
      varying vec3 tint,eye,norm,local;
      #include <fog_pars_vertex>
      void main(){
        st=uv;
        finishKind=finishId;
        tint=color;
        local=position;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        norm=normalMatrix*normal;
        eye=-mvPosition.xyz;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D skyline,decals;
      uniform vec3 port,starboard,flare;
      uniform float travel,thrust;
      varying vec2 st;
      varying float finishKind;
      varying vec3 tint,eye,norm,local;
      #include <fog_pars_fragment>

      float strip(float d,float w){
        return 1.-smoothstep(w*.25,w,abs(d));
      }
      void main(){
        vec3 V=normalize(eye);
        vec3 N=normalize(norm);
        if(dot(V,N)<0.)N=-N;
        vec3 R=reflect(-V,N);
        vec3 base=tint;
        int kind=int(finishKind+.5);
        // 0 enamel, 1 carbon, 2 machined metal, 3 canopy, 4 LEDs,
        // 5 printed enamel, 6 cooling mesh, 7 light under active aero.
        if(kind==5){
          vec4 ink=texture2D(decals,st);
          base=mix(base,ink.rgb,ink.a);
        }
        float fresnel=pow(1.-max(0.,dot(V,N)),4.);
        vec3 left=mix(vec3(.02,.72,1.),port,.72);
        vec3 right=mix(vec3(1.,.045,.13),starboard,.7);
        vec3 night=mix(left,right,smoothstep(-.8,.8,R.x));
        float key=max(0.,dot(N,normalize(vec3(-.28,.91,.36))));
        float edgeLight=pow(abs(N.x),2.);
        vec3 lit=vec3(.16,.193,.26)+vec3(.79,.8,.84)*key;
        lit+=mix(left,right,step(0.,N.x))*edgeLight*.54;
        lit*=.54+.46*smoothstep(-.65,.47,local.y);
        // The window reflections and broad overhead lights use the reflected
        // view direction, so they move across the cowls when the craft banks.
        vec2 uv=vec2(.5+atan(R.x,R.z)*.31+.012*local.x+travel*.0009,
                    clamp(.5+.49*R.y,.04,.96));
        vec3 city=texture2D(skyline,uv).rgb;
        float u=R.x+.14*local.x+.05*local.z;
        float line=R.y+.08*local.z-.08*abs(local.x);
        float scan=sin(u*7.+travel*.078);
        vec3 reflections=city*(.55+1.42*fresnel);
        reflections+=night*(.5*strip(line-.13,.19)+1.7*strip(line-.09,.029));
        reflections+=vec3(.76,.9,1.)*strip(line-.68,.061)*(.22+.42*strip(u+.18,.42));
        reflections+=night*strip(scan-.66,.15)*(.25+.52*abs(R.x));
        reflections+=vec3(.72,.86,1.)*strip(abs(u)-.61,.044);
        float gloss=.17;
        if(kind==1){
          vec2 weave=vec2(local.x+local.y,local.z-local.y)*64.;
          float detail=1.-smoothstep(.22,.86,length(fwidth(weave)));
          base*=1.+detail*.26*sin(weave.x+weave.y)*cos(weave.x-weave.y);
          gloss=.075;
        }
        if(kind==2)gloss=.39;
        if(kind==3)gloss=.32;
        if(kind==6){
          vec2 cell=st*vec2(33.,6.);
          cell.x+=mod(floor(cell.y),2.)*.5;
          float rim=smoothstep(.31,.43,length(fract(cell)-.5));
          base*=.16+.84*rim;
          gloss=.028*rim;
        }
        vec3 rgb=base*lit+reflections*(gloss+fresnel*.68);
        rgb+=vec3(.19,.28,.35)*fresnel;
        float nearMotor=smoothstep(1.85,3.3,local.z)*(1.-smoothstep(-.2,.53,local.y));
        rgb+=nearMotor*flare*(.035+.11*thrust);
        if(kind==4)rgb=base;
        if(kind==7)rgb=base*(.06+thrust);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  // The shared sky belongs to the world. The livery belongs to this ship.
  material.map = print
  return material
}
