import * as T from 'three'
import { paint } from './geometry.js'

function numberPlate(spec) {
  return paint(384, 256, (ctx, w) => {
    const h = 152
    ctx.fillStyle = '#11151c'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#8d96a0'
    ctx.lineWidth = 6
    ctx.strokeRect(4, 4, w - 8, h - 8)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ff5619'
    ctx.font = '900 30px Helvetica, sans-serif'
    ctx.fillText('NEON RUSH', w / 2, 39)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 90px Menlo, monospace'
    ctx.fillText(spec.code, w / 2, 126)
    ctx.fillStyle = spec.code === 'R35' ? '#ae1020' : '#ececef'
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 7
    const label = { R35: 'GT-R', R34: 'S K Y L I N E', A80: 'Supra', FD3S: 'RX-7' }[spec.code]
    ctx.font = spec.code === 'A80' ? 'italic bold 97px Georgia' : 'italic 900 84px Helvetica'
    ctx.strokeText(label, w / 2, 232, 361)
    ctx.fillText(label, w / 2, 232, 361)
  })
}

export function finish(spec, lighting) {
  const print = numberPlate(spec)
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
      braking: { value: 0 },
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
      uniform float travel,thrust,braking;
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
        // 0 enamel, 1 carbon, 2 machined metal, 3 glass, 4 LEDs,
        // 5 number plate, 6 cooling mesh, 8 brake filaments, 9 exhaust.
        if(kind==5){
          vec4 ink=texture2D(decals,vec2(st.x,.407+st.y*.59));
          base=mix(base,ink.rgb,ink.a);
        }
        // Reflect the street in the clear coat, with a softer second lobe for the paint.
        float fresnel=pow(1.-max(0.,dot(V,N)),4.);
        vec3 left=mix(vec3(.018,.46,.78),port,.54);
        vec3 right=mix(vec3(1.,.024,.11),starboard,.49);
        vec3 night=mix(left,right,smoothstep(-.25,.25,R.x));
        vec2 uv=vec2(fract(.5+atan(R.x,R.z)*.47+.061*local.x+travel*.0014),
                    clamp(.491+.424*R.y,.045,.955));
        vec3 city=texture2D(skyline,uv).rgb;
        float sun=max(0.,dot(N,normalize(vec3(-.42,.82,.36))));
        float roof=clamp(.5+.5*N.y,0.,1.);
        float contact=smoothstep(-.16,.82,local.y);
        vec3 lit=mix(vec3(.028,.035,.073),vec3(.44,.495,.59),roof*roof);
        lit+=vec3(.63,.605,.565)*pow(sun,2.);
        lit+=mix(left,right,smoothstep(-.7,.7,N.x))*.36*N.x*N.x;
        lit*=mix(.38,1.,contact);
        float u=R.x+.12*local.x+.067*local.z;
        float line=R.y+.096*local.z-.114*abs(local.x);
        float scan=sin(u*5.8+travel*.036);
        vec3 reflections=city*(.87+1.35*fresnel);
        reflections+=night*(.58*strip(line-.23,.16)+3.1*strip(line-.23,.017));
        reflections+=vec3(.77,.91,1.)*strip(line-.7,.079)*(.58+1.71*strip(u+.18,.53));
        reflections+=night*strip(scan-.65,.089)*(.22+.92*abs(R.x));
        reflections+=vec3(.78,.86,1.)*(strip(abs(u)-.68,.027)+.56*strip(abs(u)-.61,.013));
        reflections+=vec3(1.,.87,.69)*strip(line+.16,.016)*strip(u-.25,.83);
        reflections+=vec3(.08,.12,.2)*smoothstep(.23,.94,R.y);
        float gloss=.111;
        if(kind==1){
          vec2 weave=vec2(local.x+local.y,local.z-local.y)*64.;
          float detail=1.-smoothstep(.22,.86,length(fwidth(weave)));
          base*=1.+detail*.26*sin(weave.x+weave.y)*cos(weave.x-weave.y);
          gloss=.033;
        }
        if(kind==2){gloss=.43; lit+=vec3(.27,.28,.31);}
        if(kind==3) {
          gloss=.169;
          base*=.37;
          // Dark silk border and soft rear-seat silhouettes below the tint.
          float border=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
          float ceramic=1.-smoothstep(.013,.033,border);
          base+=vec3(.011,.019,.023)*(1.-ceramic);
          gloss*=1.-.53*ceramic;
        }
        if(kind==6){
          vec2 cell=st*vec2(33.,6.);
          cell.x+=mod(floor(cell.y),2.)*.5;
          float rim=smoothstep(.31,.43,length(fract(cell)-.5));
          base*=.16+.84*rim;
          gloss=.028*rim;
        }
        vec3 rgb=base*lit+reflections*(gloss+fresnel*.68);
        rgb+=vec3(.12,.15,.2)*fresnel;
        if(kind==0){
          vec3 H=normalize(V+normalize(vec3(-.4,.7,.23)));
          rgb+=vec3(1.,.93,.87)*pow(max(0.,dot(H,N)),125.)*.49;
          rgb+=tint*.055*pow(clamp(1.-dot(V,N),0.,1.),2.);
          rgb*=1.-.27*(1.-smoothstep(.013,.44,abs(local.y-.51)))*(1.-smoothstep(.18,.36,abs(local.x)))*step(1.8,local.z);
        }
        if(kind==13)rgb=base*(.71+.35*sun)+reflections*.009+vec3(.016)*fresnel;
        if(kind==10) {
          float grooves=sin(length(local.yz)*360.);
          rgb=base*(.29+.18*grooves)+reflections*.032;
        }
        if(kind==11)rgb=base*(.52+.81*sun)+reflections*.094;
        float nearMotor = smoothstep(1.85,2.2,local.z)*(1.-smoothstep(.15,.37,local.y));
        rgb+=nearMotor*flare*.14*thrust;
        if(kind==4||kind==5)rgb=base;
        if(kind==8)rgb=base*(1.28+braking*2.7)+braking*vec3(.35,.067,.019);
        if(kind==9)rgb=base+flare*(thrust*1.6);
        if(kind==12){
          vec4 badge=texture2D(decals,vec2(st.x,st.y*.397));
          if(badge.a<.38)discard;
          rgb=badge.rgb*vec3(.84,.86,.88)+reflections*.29;
        }
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  // The shared sky belongs to the world. The plate belongs to this car.
  material.map = print
  return material
}
