import * as T from 'three'

// Sample by viewing direction so the distant shore stays put as the
// camera banks. Altitude changes the dip to the shoreline on long climbs.
export function skyline(night, sunset) {
  return new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: {
      harbour: { value: night },
      sunset: { value: sunset },
      summit: { value: false },
      harbourRun: { value: false },
      koto: { value: false },
      orbit: { value: false },
      festival: { value: false },
      clock: { value: 0 },
    },
    vertexShader: `
      varying vec3 sight;
      void main(){
        sight = position * vec3(1.,4.,1.);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix)*sight,1.);
      }`,
    fragmentShader: `
      uniform sampler2D harbour,sunset;
      uniform bool summit,harbourRun,koto,orbit,festival;
      uniform float clock;
      uniform mat4 projectionMatrix;
      varying vec3 sight;
      const float PI=3.14159265;

      // Fade just the outer slivers of the art across the longitude seam.
      vec3 city(float u, float v){
        if(koto){
          // Only the central stretch contains the moon and snow peak.
          // Fold the outer foothills back around the rest of the horizon.
          float x=fract(u*.5)*2.;
          // Counter the cylindrical projection's stretch near the moon.
          float radius=length(vec2(x-.619,(v-.70)/3.));
          x+=(x-.619)*.38*(1.-smoothstep(.022,.069,radius));
          if(x<1.) return textureLod(harbour,vec2(x,v),0.).rgb;
          float a=1.-abs(mod(x-1.+.29,.58)-.29);
          float b=abs(mod(2.-x+.36,.72)-.36);
          return mix(textureLod(harbour,vec2(a,v),0.).rgb,
                     textureLod(harbour,vec2(b,v),0.).rgb,smoothstep(1.29,1.67,x));
        }
        float x=fract(u)*.964;
        vec3 col=textureLod(harbour,vec2(x,v),0.).rgb;
        if(x<.036) col=mix(textureLod(harbour,vec2(x+.964,v),0.).rgb,col,smoothstep(.0,.036,x));
        return col;
      }
      vec3 evening(float u, float v){
        // Use the cooler mountains off to either side for the reverse view.
        float x=fract(u)*1.5;
        if(x<1.) return textureLod(sunset,vec2(x,v),0.).rgb;
        float t=x-1.;
        return mix(textureLod(sunset,vec2(1.-t,v),0.).rgb,
                   textureLod(sunset,vec2(.5-t,v),0.).rgb,smoothstep(.12,.33,t));
      }
      // Searchlights above the waterfront sweep out from a common source.
      float beam(float x, float h, float slope){
        float spread=.0012+.012*h;
        float d=abs(x-slope*h)/spread;
        return .18*exp(-.28*d*d)+.82*exp(-3.*d*d);
      }
      float fan(float u,float y,float phase){
        float x=fract(u+.5)-.5;
        if(y<0. || abs(x)>.16) return 0.;
        float turn=sin(phase+clock*.47)*.16;
        float shine=beam(x,y,turn)+beam(x,y,turn+.19)+beam(x,y,turn-.19);
        return shine*smoothstep(.0,.03,y)*(1.-smoothstep(.05,.48,y));
      }
      void main(){
        vec3 ray=sight/max(.01,length(sight.xz));
        float angle=atan(ray.x,-ray.z)/(2.*PI);
        float altitude=cameraPosition.y;
        vec3 col;
        gl_FragDepth=1.;
        if(summit){
          float y=.302 + altitude*.00059 + ray.y*.78;
          col=evening(.35+angle,y);
          col=mix(col,vec3(.012,.003,.047),smoothstep(.93,1.32,y));
          col*=smoothstep(-.15,.04,y);
        }else{
          float scale=koto?1.31:(harbourRun?1.46:1.21);
          float u=angle*2.+(koto?.57:(harbourRun?.635:.458));
          float shore=koto?.185:.216;
          float y=shore+(ray.y+(altitude+24.)/1200.)*scale;
          if(y<shore){
            // Intersect the sea plane so pylons, hulls and buildings disappear
            // beneath the surface at the same height from every angle.
            vec3 sea=ray*((-24.-altitude)/min(-.001,ray.y));
            vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*sea,1.);
            gl_FragDepth=clamp(.5+.5*clip.z/clip.w,0.,1.);
            vec2 p=cameraPosition.xz+sea.xz;
            float wave=sin(dot(p,vec2(.4,.51))+clock*2.)*sin(p.y*.86-clock);
            float ripple=wave+sin(dot(p,vec2(.83,-1.2))-clock*2.5)*.4;
            float strength=smoothstep(.0,.13,shore-y);
            u+=ripple*.004*strength;
            y=shore*exp((y-shore)*6.);
            col=city(u,min(shore-.001,y+ripple*.012*strength))*(1.26+.26*wave);
          }else{
            col=city(u,y);
            if(harbourRun){
              col+=vec3(.025,.37,.64)*fan(u-.953,y-.634,0.);
              col+=vec3(.061,.29,.48)*fan(u-.387,y-.544,3.);
            }
          }
          if(!harbourRun && !koto)col=col*vec3(1.2,.83,1.06)+vec3(.07,.0,.09)*col.b;
          col=mix(col,vec3(.001,.006,.018),smoothstep(.92,1.23,y));
          if (festival) {
            col = col * vec3(1.48,.74,.69) + col.b * vec3(.35,.023,.04);
            col += vec3(.135,.004,.013) * exp(-5.*abs(y-.68));
          }
          if (orbit) {
            // Violet light curtains above the skyline, with a colder haze
            // between the lower deck and the city far below.
            float phase = angle*2.*PI + clock*.029;
            float arc = .76 + .08*sin(phase*5.) + .037*sin(phase*13.);
            float falloff = abs(y-arc)*(y>arc?3.4:21.);
            float streak = .73+.21*sin(phase*73.)+.06*sin(phase*180.);
            col = col * vec3(.91,.71,1.28) + vec3(.31,.04,.2)*col.b;
            col += vec3(.18,.023,.46)*exp(-falloff)*streak;
            col += vec3(.024,.17,.2)*exp(-abs(y-arc+.021)*32.)*streak;
            col = mix(col,vec3(.155,.064,.32),.45*(1.-smoothstep(.14,.59,y)));
          }
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
}
