// A drone show over the bay: 840 lights that take off from the playing field, draw the lighthouse, say welcome in the eleven languages
// of the real website, and end as the paper bird, with fireworks. Everything is mirrored in the water.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, clamp, lerp, ease, smooth, rng, shader } from '../kit.js';
import { here } from './light.js';

const N = 840, SHAPES = ['lighthouse', 'en', 'es', 'zh', 'vi', 'ht', 'pt', 'ar', 'fr', 'hi', 'bn', 'de', 'umb', 'cap', 'bird1', 'bird2'];
const TONGUES = { en: 'English', es: 'Spanish', zh: 'Chinese', vi: 'Vietnamese', ht: 'Haitian Creole', pt: 'Portuguese', ar: 'Arabic', fr: 'French', hi: 'Hindi', bn: 'Bengali', de: 'German' };
const INKS = [['#bff6ff', '#4fd8e8'], ['#ffe08a', '#ff9f5a'], ['#ffb8d8', '#ff7fae'], ['#b7ffcf', '#3fd79a'], ['#9fd0ff', '#5a8cff'], ['#fff2b0', '#8be86a'], ['#d9c2ff', '#9a7bff'], ['#a8fff0', '#38c9c0'], ['#ffd08a', '#ff8a4a'], ['#aef7c0', '#ffd257'], ['#ffc9a8', '#ff86c0'], ['#ffffff', '#7fc4ff']];
export const SKY = V(0, 37, -8);

export function createShow() {
  const group = new THREE.Group(), r = rng(12), from = new Float32Array(N * 3), to = new Float32Array(N * 3), ink0 = new Float32Array(N * 3), ink1 = new Float32Array(N * 3), k = new Float32Array(N * 4), field = new Float32Array(N * 3); let shapes = null, coming = null;
  for (let i = 0; i < N; i++) { const a = i % 30, b = i / 30 | 0, u = (a - 14.5) * 3.2, v = (b - 13.5) * 2.1, [x, z] = here(122 + .765 * u - .645 * v, -168 + .645 * u + .765 * v); field.set([x, 1.5, z], i * 3); k.set([r(), r(), r(), r()], i * 4); }
  from.set(field); to.set(field); const geo = new THREE.BufferGeometry(), put = (n, a, s) => geo.setAttribute(n, new THREE.BufferAttribute(a, s)); put('position', to, 3); put('from', from, 3); put('ink0', ink0, 3); put('ink1', ink1, 3); put('k', k, 4);
  const U = { uK: { value: 1 }, uOn: { value: 0 } }, dots = new THREE.Points(geo, shader({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: `attribute vec3 from,ink0,ink1;attribute vec4 k;uniform float uK,uTime,uPix,uOn;varying vec3 vC;void main(){float e=clamp(uK*1.5-k.x*.5,0.,1.);e=e*e*(3.-2.*e);vec3 p=mix(from,position,e);float mid=sin(e*3.14159);p+=(k.yzw-.5)*vec3(5.,6.,9.)*mid;p+=vec3(sin(uTime*1.3+k.y*40.),sin(uTime*1.7+k.z*40.),cos(uTime*1.1+k.w*40.))*.07;vC=mix(ink0,ink1,smoothstep(.35,.8,e))*(.9+.25*sin(uTime*3.+k.x*60.))*uOn;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(uPix*1.5/-m.z,3.,34.);}`,
    fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float core=(1.-smoothstep(.26,.42,d)),halo=exp(-d*d*5.)*.22*(1.-smoothstep(.7,1.,d));gl_FragColor=vec4(vC*(core*1.15+halo),1.);
    #include <colorspace_fragment>
    }` })); dots.frustumCulled = false; dots.renderOrder = 7; dots.visible = false; group.add(dots);

  // ---- fireworks: a rocket goes up from the water and opens like a paper flower
  const FB = 12, FN = 120, fg = new THREE.BufferGeometry(), fd = new Float32Array(FB * FN * 4), fk = new Float32Array(FB * FN * 2); for (let b = 0; b < FB; b++) for (let i = 0; i < FN; i++) { const o = b * FN + i, y = 1 - 2 * (i + .5) / FN, a = i * 2.39996, q = Math.sqrt(1 - y * y), s = .82 + r() * .3; fd.set([Math.cos(a) * q * s, y * s, Math.sin(a) * q * s, r()], o * 4); fk.set([b, r()], o * 2); }
  fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FB * FN * 3), 3)); fg.setAttribute('d', new THREE.BufferAttribute(fd, 4)); fg.setAttribute('k', new THREE.BufferAttribute(fk, 2)); const uO = { value: Array.from({ length: FB }, () => new THREE.Vector4(0, 0, 0, -99)) }, uC = { value: Array.from({ length: FB }, () => C('#fff')) }; let shot = 0;
  const sparks = new THREE.Points(fg, shader({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO, uC }, defines: { FB },
    vertexShader: `attribute vec4 d;attribute vec2 k;uniform vec4 uO[FB];uniform vec3 uC[FB];uniform float uTime,uPix;varying vec3 vC;void main(){vec4 o=uO[int(k.x+.5)];float t=uTime-o.w-1.1;vec3 p;float a;
      if(t<0.){float u=clamp(t/1.1+1.-k.y*.16,0.,1.);p=vec3(o.x+(d.x)*.12,o.y*(1.-(1.-u)*(1.-u)),o.z+d.z*.12);a=(1.-k.y)*.5*step(-1.1,t)*step(.01,u);vC=vec3(1.,.8,.5)*a;}
      else{float R=(1.-exp(-t*2.3))*15.;p=o.xyz+d.xyz*R;p.y-=t*t*1.5;a=(1.-smoothstep(1.1,2.9,t+k.y*.5))*(1.+.7*sin(uTime*30.+d.w*90.)*smoothstep(1.2,2.2,t));vC=mix(uC[int(k.x+.5)],vec3(1.,.95,.8),exp(-t*2.6)*.9)*a*1.5;}
      vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=a<.004?0.:clamp(uPix*1.15/-m.z,2.,26.);}`,
    fragmentShader: `varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*((1.-smoothstep(.2,.5,d))+exp(-d*d*4.)*.25*(1.-smoothstep(.7,1.,d))),1.);
    #include <colorspace_fragment>
    }` })); sparks.frustumCulled = false; sparks.renderOrder = 7; sparks.visible = false; group.add(sparks);
  let quiet = -99; const HUE = ['#5fe0ff', '#ffc24a', '#ff8fc0', '#8bffb0', '#a78bff', '#ffffff'];
  function rocket(x, y, z, hue = HUE[shot % 6]) { const b = shot++ % FB; uO.value[b].set(x, y, z, G.uTime.value); uC.value[b].set(hue); quiet = G.uTime.value + 4.4; sparks.visible = true; }

  const load = () => coming ||= (async () => { for (let i = 0; ; i++) try { const q = await fetch('data/drones.bin'); if (!q.ok) throw new Error('drones: ' + q.status); return await q.arrayBuffer(); } catch (e) { if (i > 1) { coming = null; throw e; } await new Promise(q => setTimeout(q, 500)); } })().then(b => { const p = new Int16Array(b, 0, SHAPES.length * N * 2), c = new Uint8Array(b, SHAPES.length * N * 4); shapes = Object.fromEntries(SHAPES.map((n, i) => [n, { p: p.subarray(i * N * 2, (i + 1) * N * 2), c: c.subarray(i * N, (i + 1) * N) }])); });

  // what happens when: name of the drawing, seconds to get there, seconds to stay
  const PLAN = [['lighthouse', 3.4, 2.2], ...Object.keys(TONGUES).map(t => [t, 1.25, 1.15]), ['umb', 1.4, 2.2], ['cap', 1.5, 2], ['bird1', 1.4, .15]]; let step = -1, clock = 0, flap = 0, off = V(), turn = 0, mode = 'off', heard = null; const WHITE = C('#f4fbff'), GOLD = C('#ffb431'), BLUE = C('#3f9bff'), a = C('#fff'), b = C('#fff');
  function aim(name, secs) { // the place where every drone is now becomes the place it leaves from
    const e = clamp(U.uK.value); if (e >= 1) { from.set(to); ink0.set(ink1); } else for (let i = 0; i < N; i++) { let q = clamp(e * 1.5 - k[i * 4] * .5); q = q * q * (3 - 2 * q); for (let j = 0; j < 3; j++) { from[i * 3 + j] = lerp(from[i * 3 + j], to[i * 3 + j], q); ink0[i * 3 + j] = lerp(ink0[i * 3 + j], ink1[i * 3 + j], q); } }
    if (name === 'field') to.set(field); else { const s = shapes[name], c = Math.cos(turn), n = Math.sin(turn); for (let i = 0; i < N; i++) { const x = s.p[i * 2] / 256, y = s.p[i * 2 + 1] / 256; to[i * 3] = SKY.x + off.x + x * c; to[i * 3 + 1] = SKY.y + off.y + y; to[i * 3 + 2] = SKY.z + off.z - x * n; } }
    const tongue = Object.keys(TONGUES).indexOf(name), pair = INKS[tongue >= 0 ? tongue : 11]; a.set(pair[0]); b.set(pair[1]); const own = name === 'field' ? null : shapes[name].c, plain = tongue >= 0 || name === 'umb';
    for (let i = 0; i < N; i++) { const q = !own ? WHITE : plain ? a.clone().lerp(b, clamp(shapes[name].p[i * 2] / 256 / 62 + .5)) : [WHITE, GOLD, BLUE][own[i]]; ink1[i * 3] = q.r; ink1[i * 3 + 1] = q.g; ink1[i * 3 + 2] = q.b; }
    for (const n of ['position', 'from', 'ink0', 'ink1']) geo.attributes[n].needsUpdate = true; U.uK.value = 0; dur = secs; clock = 0; heard?.(name);
  }
  let dur = 1;
  return {
    group, solid: [dots, sparks], rocket, load, tongues: TONGUES, get mode() { return mode; }, get name() { return PLAN[step]?.[0]; },
    /** face: the direction the audience looks from. on(name) is told about every new drawing. */
    async start(face, on) { await load(); turn = face; heard = on; off.set(0, 0, 0); from.set(field); to.set(field); ink0.fill(0); ink1.fill(0); U.uK.value = 1; step = 0; mode = 'show'; flap = 0; dots.visible = true; aim(PLAN[0][0], PLAN[0][1]); },
    stop() { if (mode === 'off' || mode === 'home') return; mode = 'home'; off.set(0, 0, 0); heard = null; aim('field', 3); },
    face(v) { turn = v; },
    update(t, dt) {
      if (sparks.visible && t > quiet) sparks.visible = false; if (mode === 'off') return;
      clock += dt; U.uK.value = Math.min(1, clock / dur); U.uOn.value = mode === 'home' ? 1 - smooth(.75, 1, U.uK.value) : Math.min(1, U.uOn.value + dt * 1.4);
      if (mode === 'home') { if (U.uK.value >= 1) { mode = 'off'; dots.visible = false; U.uOn.value = 0; } return; }
      if (mode === 'show' && clock > dur + PLAN[step][2]) { if (++step < PLAN.length) aim(PLAN[step][0], PLAN[step][1]); else { mode = 'bird'; flap = 0; } }
      if (mode === 'bird' && clock >= dur) { // it beats its wings and circles once before everybody goes home
        if (++flap > 15) { const h = heard; this.stop(); h?.('end'); return; } const u = flap / 15, w = u * TAU; off.set((Math.sin(w) * Math.cos(turn)) * 17, Math.sin(w * 2) * 4 + u * 3, -Math.sin(w) * Math.sin(turn) * 17); if (flap % 2) rocket(-26 + (flap * 37) % 52, 26 + (flap * 13) % 16, -30 + (flap * 17) % 34); aim(flap % 2 ? 'bird2' : 'bird1', .62);
      }
    },
  };
}
