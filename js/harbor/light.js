// How the harbor is lit at night: lamps on the ground, the beam of the lighthouse, and windows.
// Every solid thing here is ordinary paper from the rest of the site with these three lights added in its shader.
import * as THREE from '../../vendor/three.module.js';
import { G, V, NOISE, grainTex } from '../kit.js';

// Metres of the real campus to units of this world. x is east, z is south.
export const K = .11, TALL = K * 1.7;
export const here = (x, z) => [(x - 60) * K, (z + 90) * K];
export const LENS = V(45, 18.6, 38); // the lamp of the lighthouse
export const MAP = { x: -460, z: -735, size: 1080 }; // the square, in metres, that the painted ground covers

export const night = {
  uGround: { value: null }, uGlow: { value: null },                      // the painted ground, and its light seen from above
  uHome: { value: V() }, uLens: { value: LENS }, uBeam: { value: 0 }, uShine: { value: 1 }, uOther: { value: 1 },
  uLamps: { value: 1 }, uState: { value: null },
};

export const LIGHT = /* glsl */`
uniform sampler2D uGround,uGlow; uniform vec3 uHome,uLens; uniform float uBeam,uShine,uOther,uLamps;
// how strongly the turning beam falls on a point: one arm, and a second one opposite it
float swept(vec3 w,float wide){
  vec2 d=w.xz-uLens.xz; float r=length(d), a=atan(d.y,d.x+1e-6)-uBeam; a=mod(a+3.14159,6.28318)-3.14159; float b=3.14159-abs(a);
  return uShine*(exp(-a*a/(wide*wide))*(.42+.58*uOther)+uOther*exp(-b*b/(wide*wide)))*smoothstep(2.5,9.,r)*exp(-r*.0075);
}
vec2 onMap(vec3 w){return (w.xz/${K.toFixed(3)}+vec2(60.,-90.)-vec2(${MAP.x.toFixed(1)},${MAP.z.toFixed(1)}))/${MAP.size.toFixed(1)};}
`;

/** Paper that knows about the night. `city` adds windows and lets buildings rise, `ground` takes its colour from the painted map. */
export function dress(mat, { grain = .2, scale = .5, city = false, ground = false } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, night, { uGrain: { value: grainTex() }, uTime: G.uTime });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPp,vAt,vNo; uniform vec3 uHome;
        ${city ? 'attribute vec4 aFace; attribute vec2 aUp; uniform sampler2D uState; varying vec4 vFace,vState; varying vec2 vUp;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPp=position; vNo=normalize(mat3(modelMatrix)*normal);
        ${city ? RISE + 'vFace=aFace; vUp=aUp; vState=st;' : ''}
        vAt=(modelMatrix*vec4(transformed,1.)).xyz-uHome;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPp,vAt,vNo; uniform sampler2D uGrain; uniform float uTime; ${NOISE}${LIGHT}
        ${city ? 'varying vec4 vFace,vState; varying vec2 vUp;' + WINDOWS : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${ground ? 'diffuseColor.rgb*=texture2D(uGround,onMap(vAt)).rgb;' : ''}
        {vec3 q=vPp*${scale.toFixed(3)},dn=abs(vNo);float gr=texture2D(uGrain,q.yz).r*dn.x+texture2D(uGrain,q.xz).r*dn.y+texture2D(uGrain,q.xy).r*dn.z;diffuseColor.rgb*=1.+(gr-.5)*${(grain * 2).toFixed(3)};}
        ${city ? 'diffuseColor.rgb*=mix(.5,1.,smoothstep(0.,.35,vUp.x));' : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 n=normalize(vNo),L=normalize(uLens-vAt);
        totalEmissiveRadiance+=diffuseColor.rgb*texture2D(uGlow,onMap(vAt)).rgb*uLamps*2.6*exp(-max(0.,vAt.y-1.3)*.42);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.48)*swept(vAt,.1)*(.3+1.9*max(0.,dot(n,L)));
        ${city ? 'totalEmissiveRadiance+=windows();' : ''}}`);
  };
  mat.customProgramCacheKey = () => `night${grain}${scale}${city}${ground}`; return mat;
}

// A building is as tall as its light has made it so far (r), can be lifted off the ground (b), and glows when it is spoken about (g).
const RISE = 'vec4 st=texelFetch(uState,ivec2(int(aFace.z+.5),0),0);transformed.y=transformed.y*st.r+st.b*min(1.,st.r);';
export const rising = mat => { mat.onBeforeCompile = s => { s.uniforms.uState = night.uState; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFace;uniform sampler2D uState;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + RISE); }; return mat; };

// aFace: window column, floor, number of the building, kind of front. aUp: 0 at the foot and 1 at the roof, and a number of its own in steps of 1/64 (so that every pixel of a front agrees on it).
// Fronts: 0 homes, 1 tower of slits, 2 glass, 3 brick bands, 4 garage, 5 halls of residence, 6 bare, 7 glass pavilion, 8 city far away, 9 roof, 10 glass roof
const WINDOWS = /* glsl */`
vec3 windows(){
  float kind=floor(vFace.w+.5),lit=vState.a,said=vState.g,own=floor(vUp.y*64.)/64.; vec2 p=vFace.xy,w=fwidth(p)+1e-4; vec3 c=vec3(0.);
  vec3 rim=mix(vec3(.10,.36,.42),vec3(.3,1.15,.98),said)*(.4+lit*.6);
  if(kind>8.5){
    if(kind>9.5){vec2 q=abs(fract(vAt.xz*1.1)-.5);float l=(1.-smoothstep(.4,.5,max(q.x,q.y)));c=mix(vec3(.05,.3,.34),vec3(.5,.9,.85),.25+.3*own+said*.4)*l*lit*.55;}
    return c;
  }
  vec4 b=vec4(.26,.74,.3,.8); float share=.45; vec3 warm=vec3(1.,.72,.34),cool=vec3(.55,.95,.95);
  if(kind==1.){b=vec4(.36,.64,.12,.88);share=.72;} else if(kind==2.){b=vec4(.05,.95,.12,.9);share=.86;}
  else if(kind==3.){b=vec4(.08,.92,.34,.76);share=.55;} else if(kind==4.){b=vec4(.02,.98,.42,.82);share=1.;}
  else if(kind==5.){b=vec4(.24,.76,.24,.8);share=.7;} else if(kind==7.){b=vec4(.05,.95,.05,.95);share=1.;} else if(kind==8.){b=vec4(.2,.8,.25,.75);share=.4;}
  if(kind!=6.&&p.x>-.5){
    vec2 id=floor(p),q=fract(p),lo=b.xz,hi=b.yw,in2=clamp((q-lo)/w+.5,0.,1.)*clamp((hi-q)/w+.5,0.,1.);
    float far=smoothstep(.55,1.5,max(w.x,w.y)),pane=mix(in2.x*in2.y,(hi.x-lo.x)*(hi.y-lo.y),far);
    float h=h21(id+own*91.+3.),turn=h21(id*1.7+floor(uTime*.045+h*9.)+own*17.),on=mix(step(turn,mix(share,1.,said*.8)),mix(share,1.,said*.8),far);
    vec3 tint=mix(warm,cool,step(kind==2.?.42:kind==8.?.7:.88,h21(id+5.+own*7.)));
    if(kind==5.)tint=mix(tint,hsv(h21(id+own*3.),.5,1.),.55); if(kind==4.)tint=vec3(.62,.78,.72)*.55; if(kind==7.)tint=mix(vec3(.10,.26,.36),vec3(.6,.86,.95),smoothstep(.2,1.,1.-vUp.x)*.6);
    c=tint*pane*on*(.5+.5*h)*(.72+.5*q.y)*lit*(kind==2.?.62-.12*said:kind==8.?.55:1.-.25*said);
    // cars looking for a space
    if(kind==4.){float run=fract(p.x*.045-uTime*(mod(id.y,2.)<.5?.05:-.05)+id.y*.37);c+=(mod(id.y,2.)<.5?vec3(1.,.9,.7):vec3(1.,.16,.1))*(1.-smoothstep(.0,.02,abs(run-.5)))*pane*2.2*lit;}
  }
  float t=vUp.x,e=fwidth(t)*1.6+1e-4; if(kind<7.5)c+=rim*smoothstep(1.-e,1.,t);
  return c;
}`;
