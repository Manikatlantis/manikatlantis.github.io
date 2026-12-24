// Little lights around the figure: seeds that drift by like dandelions, a ring when it lands, a puff when it leaps.
import * as THREE from '../vendor/three.module.js';
import { C, V, TAU, clamp, lerp, smooth } from './kit.js';

const MAX = 110;
export function createSparks(scene) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), dat = new Float32Array(MAX * 3); // dat: size, light, kind (0 dot, 1 seed)
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: { value: 30 } },
    vertexShader: `attribute vec3 color,dat;uniform float uS;varying vec3 vC;varying vec2 vD;void main(){vC=color;vD=dat.yz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.,dat.x*uS);}`,
    fragmentShader: `varying vec3 vC;varying vec2 vD;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a=r<.002?0.:atan(p.y,p.x);float glow=exp(-r*r*5.)*.55+exp(-r*r*40.),hairs=pow(abs(cos(a*4.)),26.)*(1.-smoothstep(.2,.86,r))*.5+(1.-smoothstep(0.,.07,abs(r-.62)))*pow(abs(cos(a*4.)),6.)*.5;gl_FragColor=vec4(vC*(glow+hairs*vD.y)*vD.x*(1.-smoothstep(.75,1.,r)),1.);}` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 30; scene.add(pts);
  const L = Array.from({ length: MAX }, () => ({ on: 0, p: V(), v: V(), c: C('#fff'), age: 0, life: 1, size: .3, seed: 0, drag: 1, fall: 0, home: null })); let next = 0;
  const one = o => { const s = L[next = (next + 1) % MAX]; if (s.keep) return null; Object.assign(s, { on: 1, age: 0, life: 1, size: .3, seed: 0, drag: 1.6, fall: 0, keep: 0 }, o); s.p = o.p.clone(); s.v = (o.v || V()).clone(); s.c = C(o.c || '#fff'); return s; };
  const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
  // a few seeds that always keep the figure company
  const seeds = Array.from({ length: 7 }, (_, i) => { const s = L[MAX - 1 - i]; Object.assign(s, { on: 1, keep: 1, seed: 1, size: .62 + (i % 3) * .16, p: V(rnd(4), 3 + rnd(3), rnd(2)), c: C(['#ffe9b8', '#a9f3e4', '#ffd0dc'][i % 3]), k: i * 1.7, near: 0 }); return s; });
  const want = V();
  return {
    seeds, pts,
    /** a ring of light and bits on the ground */
    ring(p, k = 1) { for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, sp = (5 + Math.random() * 3) * k; one({ p: V(p.x + Math.cos(a) * 1.2, p.y + .1, p.z + Math.sin(a) * .8), v: V(Math.cos(a) * sp, .6 + Math.random() * 1.6, Math.sin(a) * sp * .6), life: .55 + Math.random() * .5, size: .34 + Math.random() * .3, drag: 3.2, c: ['#ffdf9a', '#fff6e0', '#8ff0e0'][i % 3] }); } },
    puff(p, n = 16, k = 1) { for (let i = 0; i < n; i++) one({ p: V(p.x + rnd(.9), p.y + rnd(.5), p.z + rnd(.5)), v: V(rnd(3.4) * k, rnd(2.4) * k + .8, rnd(2) * k), life: .5 + Math.random() * .8, size: .26 + Math.random() * .36, drag: 2.2, seed: i % 4 ? 0 : 1, c: ['#ffdf9a', '#ffffff', '#ffc0d0', '#8ff0e0'][i % 4] }); },
    trail(p) { one({ p: V(p.x + rnd(.4), p.y + rnd(.4), p.z + rnd(.4)), v: V(rnd(.5), rnd(.5), 0), life: .7 + Math.random() * .4, size: .3 + Math.random() * .2, c: Math.random() < .5 ? '#ffe2a0' : '#9ff3e6' }); },
    /** px: pixels per unit; mid: the chest; hand: where a seed may come to rest, or null; ring: how closely they circle (0 to 1); calm: no motion */
    update(dt, t, { px, mid, head, hand, ring = 0, show = 1, calm = false }) {
      m.uniforms.uS.value = px * devicePixelRatio_(); let live = 0;
      seeds.forEach((s, i) => { // they fade while they pass in front of the body
        const a = t * (.16 + ring * .5) * (i % 2 ? 1 : -1) * (ring > .5 ? (i % 2 ? 1 : -1) : 1) + s.k * 2.4, R = lerp(3.6 + (i % 3) * .9, 3.3 + (i % 2) * .5, ring); want.set(mid.x + Math.cos(a) * R, mid.y + Math.sin(t * .5 + s.k) * lerp(2.6, .8, ring) + lerp(.6, 0, ring), mid.z + Math.sin(a) * lerp(1.6, 2.6, ring));
        const landing = hand && i === 0; if (landing) want.copy(hand); const clear = landing ? 1 : Math.max(smooth(0, -.8, s.p.z - mid.z), smooth(1.4, 2.5, Math.abs(s.p.x - mid.x)) * smooth(1.7, 2.6, Math.hypot(s.p.x - head.x, s.p.y - head.y))); const k = 1 - Math.exp(-(landing ? 2.4 : .9 + ring) * dt); if (calm) s.p.copy(want); else s.p.lerp(want, k); s.light = lerp(s.light ?? 0, show * clear * (landing ? 1.15 : .45 + .35 * Math.sin(t * 1.3 + s.k)), 1 - Math.exp(-5 * dt));
      });
      for (let i = 0; i < MAX; i++) {
        const s = L[i], j = i * 3; if (!s.on) { dat[j] = dat[j + 1] = 0; continue; } live++; let light = s.light;
        if (!s.keep) { s.age += dt; if (s.age > s.life) { s.on = 0; dat[j] = dat[j + 1] = 0; continue; } const q = Math.exp(-s.drag * dt); s.v.multiplyScalar(q); s.v.y -= s.fall * dt; s.p.addScaledVector(s.v, dt); const u = s.age / s.life; light = clamp(u * 8) * (1 - u * u) * show; }
        pos[j] = s.p.x; pos[j + 1] = s.p.y; pos[j + 2] = s.p.z; col[j] = s.c.r; col[j + 1] = s.c.g; col[j + 2] = s.c.b; dat[j] = s.size * 2; dat[j + 1] = light; dat[j + 2] = s.seed;
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.dat.needsUpdate = true; pts.visible = live > 0;
    }
  };
}
let dpr = () => 1; export const setRatio = f => dpr = f; const devicePixelRatio_ = () => dpr();
