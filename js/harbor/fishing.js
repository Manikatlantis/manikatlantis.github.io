// The fishing game of the real website, at night: glowing fish under the surface, a small boat, a line. Points are the same as in the original.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, clamp, damp, lerp, smooth, rng, shader, svgish, merge, mesh, tinted, paper, glow, word, cut } from '../kit.js';
import { dress } from './light.js';

export const SPOT = V(8, 0, 63);
const KINDS = [
  { name: 'sardine', points: 1, size: .85, color: '#9fe6ff', n: 8, v: 2.3, a: 'A sardine, 1 point.' }, { name: 'bass', points: 3, size: 1.35, color: '#7dffae', n: 5, v: 1.7, a: 'A bass, 3 points.' },
  { name: 'tuna', points: 5, size: 2.1, color: '#74a9ff', n: 3, v: 2.7, a: 'A tuna, 5 points.' }, { name: 'golden', points: 10, size: 1.3, color: '#ffcf4a', n: 1, v: 3.6, a: 'The golden fish, 10 points!' },
];
const REACH = 15;

export function createFishing({ water, audio, tell, party }) {
  const group = new THREE.Group(), r = rng(23), fish = [], v = V(), d = V(); group.position.copy(SPOT);
  // seen from above, nose toward +z
  const side = svgish(p => { p.moveTo(0, 1.25); p.bezierCurveTo(.42, .95, .55, .35, .42, -.2); p.quadraticCurveTo(.3, -.75, .1, -1.05); p.lineTo(.5, -1.55); p.quadraticCurveTo(.12, -1.42, 0, -1.4); p.quadraticCurveTo(-.12, -1.42, -.5, -1.55); p.lineTo(-.1, -1.05); p.quadraticCurveTo(-.3, -.75, -.42, -.2); p.bezierCurveTo(-.55, .35, -.42, .95, 0, 1.25); }), flat = new THREE.ShapeGeometry(side, 10).rotateX(Math.PI / 2);
  for (const [i, K] of KINDS.entries()) for (let j = 0; j < K.n; j++) {
    const uG = { value: 1 }, m = new THREE.Mesh(flat, shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uG, uCol: { value: C(K.color) }, uK: { value: r() * 9 } }, vertexShader: `uniform float uTime,uK,uG;varying vec3 vP;void main(){vec3 p=position;p.x+=sin(uTime*7.+uK+p.z*2.2)*.16*(1.-smoothstep(-1.6,1.2,p.z));vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 vP;uniform vec3 uCol;uniform float uG,uTime,uK;void main(){float edge=smoothstep(.0,.42,abs(vP.x)),rib=.75+.25*sin(vP.z*16.+vP.x*vP.x*30.);float eye=(1.-smoothstep(.05,.11,length(vec2(abs(vP.x)-.2,vP.z-.78))));vec3 c=uCol*(.34+edge*.62)*rib+vec3(1.)*eye*.7;gl_FragColor=vec4(c*uG*(.85+.15*sin(uTime*2.+uK)),1.);
    #include <colorspace_fragment>
    }` })); m.scale.setScalar(K.size); m.renderOrder = 2; const a = r() * TAU, q = 5 + r() * 9; m.position.set(Math.cos(a) * q, .07 + i * .01, Math.sin(a) * q); group.add(m); fish.push({ m, K, uG, h: r() * TAU, turn: 0, k: r() * 9, fear: 0, gone: 0, wake: r() });
  }
  // ---- a small boat with a lantern
  const boat = new THREE.Group(), hull = (() => { const st = [[-2.6, .18, .95], [-1.9, .78, .5], [-.8, 1.02, .34], [.5, 1, .34], [1.6, .72, .5], [2.7, .05, 1.1]], pos = [], q = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), at = ([z, w, y]) => [[-w, .95 + (y - .34) * .5, z], [-w * .55, y - .52, z], [w * .55, y - .52, z], [w, .95 + (y - .34) * .5, z]]; for (let i = 1; i < st.length; i++) { const a = at(st[i - 1]), b = at(st[i]); for (let j = 0; j < 3; j++) q(a[j], b[j], b[j + 1], a[j + 1]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })();
  boat.add(mesh(hull, paper('#e8743c', { side: THREE.DoubleSide, scale: .5, emissive: '#7a2a0a', ei: .35 })), mesh(new THREE.BoxGeometry(1.7, .1, .5), paper('#ffe0a8'), 0, .62, -.5), mesh(new THREE.CylinderGeometry(.05, .05, 1.7, 5), paper('#5a3a2a'), 0, 1.5, -1.7), mesh(new THREE.OctahedronGeometry(.3, 0), new THREE.MeshBasicMaterial({ color: C('#ffd08a').multiplyScalar(1.7) }), 0, 2.4, -1.7), glow('#ffb050', 7, .6)); boat.children[4].position.set(0, 2.4, -1.7);
  const rod = new THREE.Group(); rod.add(mesh(new THREE.CylinderGeometry(.025, .06, 3.6, 5).translate(0, 1.8, 0), paper('#f0d8a0'))); rod.position.set(0, .8, .6); boat.add(rod); boat.position.set(-9.5, .05, -4.5); boat.rotation.y = 1.15; group.add(boat);
  // ---- line, float and aim
  const LN = 22, line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(LN * 3), 3)), new THREE.LineBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: .75 })); line.frustumCulled = false; line.visible = false; group.add(line);
  const hook = mesh(new THREE.SphereGeometry(.22, 10, 8), paper('#ff7a4a', { emissive: '#ff5a2a', ei: .5 })); hook.visible = false; group.add(hook);
  const aim = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3c8', transparent: true, opacity: .8, depthWrite: false })); aim.renderOrder = 3; aim.visible = false; group.add(aim);
  const drops = new THREE.Points(new THREE.BufferGeometry(), shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: new THREE.Vector4(0, 0, 0, -99) }, uS: { value: 1 } }, vertexShader: `attribute vec4 d;uniform vec4 uO;uniform float uTime,uPix,uS;varying float vA;void main(){float t=uTime-uO.w;vec3 p=uO.xyz+vec3(d.x,0.,d.z)*t*2.6*uS+vec3(0.,d.y*t*5.2*uS-6.5*t*t,0.);vA=(1.-smoothstep(.5,1.1,t))*step(0.,p.y)*step(0.,t);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=vA<.01?0.:max(1.5,uPix*.2*d.w/-m.z);}`, fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.55,1.,.95)*(1.-smoothstep(.3,1.,d))*vA,1.);}` })); { const n = 70, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const q = r() * TAU, s = .3 + r() * .9; a.set([Math.cos(q) * s, .45 + r() * .75, Math.sin(q) * s, .5 + r()], i * 4); } drops.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); drops.geometry.setAttribute('d', new THREE.BufferAttribute(a, 4)); drops.frustumCulled = false; group.add(drops); }
  const marks = new Map(), mark = p => { if (!marks.has(p)) { const m = word('+' + p, { size: 2.6, color: p > 9 ? '#ffd257' : '#ffffff', glowing: true }); m.visible = false; m.renderOrder = 9; group.add(m); marks.set(p, m); } return marks.get(p); };
  const splash = (x, z, s = 1) => { drops.material.uniforms.uO.value.set(x, .1, z, G.uTime.value); drops.material.uniforms.uS.value = s; water.touch(SPOT.x + x, SPOT.z + z); };

  let on = false, act = null, total = 0, tip = V(), a = V(), b = V(), up = null, count = 0, last = V(3, 0, 2), leap = 0;
  function cast(x, z) { if (!on || act) return false; const q = Math.hypot(x, z); if (q > REACH) { x *= REACH / q; z *= REACH / q; } act = { k: 'fly', t: 0, x, z, hit: null }; hook.visible = line.visible = true; audio.note(3, .14); return true; }
  return {
    group, fish, SPOT, get total() { return total; }, get busy() { return !!act; }, cast,
    open(v) { on = v; group.visible = v; act = null; hook.visible = line.visible = aim.visible = false; if (v) { total = count = 0; tell('Tap a fish to cast your line. Sardines are 1 point, bass 3, tuna 5, and the golden one is 10.'); } },
    /** a point on the water in the harbor's own space */
    point(type, x, z) { x -= SPOT.x; z -= SPOT.z; const near = Math.hypot(x, z) < REACH + 2; aim.visible = near && !act; aim.position.set(x, .12, z); last.set(x, 0, z); if (type === 'tap' && near) return cast(x, z); return false; },
    key(k) { const s = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (s) { const c = Math.cos(.74), n = Math.sin(.74); last.x = clamp(last.x + (s[0] * c + s[1] * n) * 1.1, -REACH, REACH); last.z = clamp(last.z + (-s[0] * n + s[1] * c) * 1.1, -REACH, REACH); aim.position.set(last.x, .12, last.z); aim.visible = true; return true; } if (k === ' ' || k === 'enter') { cast(last.x, last.z); return true; } return false; },
    update(t, dt, cam) {
      group.visible = on; if (!on) return; boat.position.y = .02 + Math.sin(t * 1.1) * .09; boat.rotation.z = Math.sin(t * .9) * .05; boat.rotation.x = Math.sin(t * .7 + 1) * .03; leap = Math.max(0, leap - dt);
      for (const f of fish) {
        if (f.gone > 0) { f.gone -= dt; if (f.gone <= 0) { f.m.visible = true; const q = r() * TAU; f.m.position.set(Math.cos(q) * REACH, f.m.position.y, Math.sin(q) * REACH); f.h = q + Math.PI; f.uG.value = 0; } continue; } if (act?.hit === f && act.k !== 'fly') continue;
        const p = f.m.position, rad = Math.hypot(p.x, p.z); f.turn = damp(f.turn, Math.sin(t * .6 + f.k) * .7 + Math.sin(t * 1.7 + f.k * 3) * .5, 2, dt); let want = f.h + f.turn * dt * 1.6; if (rad > REACH - 2) { const h = Math.atan2(-p.x, -p.z); want = f.h + (((h - f.h + Math.PI * 5) % TAU) - Math.PI) * Math.min(1, dt * 2.4); }
        const bx = p.x - boat.position.x, bz = p.z - boat.position.z; if (Math.hypot(bx, bz) < 4) { const h = Math.atan2(bx, bz); want = f.h + (((h - f.h + Math.PI * 5) % TAU) - Math.PI) * Math.min(1, dt * 3); } f.h = want; f.fear = Math.max(0, f.fear - dt); const sp = f.K.v * (1 + f.fear * 2.2) * (.8 + .3 * Math.sin(t * 1.3 + f.k)); p.x += Math.sin(f.h) * sp * dt; p.z += Math.cos(f.h) * sp * dt; f.m.rotation.y = f.h; f.uG.value = damp(f.uG.value, 1, 1.5, dt);
        if (leap > 0) { const u = clamp((3 - leap - f.k * .16) / 1.1); f.m.position.y = .07 + Math.sin(u * Math.PI) * 5; f.m.rotation.x = -(.5 - u) * 2.4 * (u > 0 && u < 1 ? 1 : 0); } else { f.m.rotation.x = 0; f.m.position.y = .07 + KINDS.indexOf(f.K) * .01; }
        if ((f.wake -= dt) < 0 && f.K.points > 3) { f.wake = f.K.points > 9 ? .55 : 1.1; water.touch(SPOT.x + p.x, SPOT.z + p.z); }
      }
      if (up) { up.t += dt; up.m.visible = up.t < 1.6; up.m.position.set(up.x, 3 + up.t * 2.4, up.z); up.m.quaternion.copy(cam.quaternion); up.m.material.opacity = smooth(1.6, .9, up.t); if (up.t > 1.6) up = null; }
      rod.rotation.x = damp(rod.rotation.x, act ? act.k === 'fly' ? 1.1 : .35 + Math.sin(t * 20) * .06 : .75, 9, dt); rod.updateWorldMatrix(true, false); tip.set(0, 3.55, 0).applyMatrix4(rod.matrixWorld); group.worldToLocal(tip); aim.scale.setScalar(1 + .06 * Math.sin(t * 5)); if (!act) return;
      act.t += dt; const A = act;
      if (A.k === 'fly') { const u = clamp(A.t / .55); hook.position.lerpVectors(tip, a.set(A.x, .1, A.z), u); hook.position.y += Math.sin(u * Math.PI) * 4.2;
        if (u >= 1) { splash(A.x, A.z); audio.hit(140, .14); let bd = 1e9; for (const f of fish) { if (f.gone > 0) continue; const q = Math.hypot(f.m.position.x - A.x, f.m.position.z - A.z) - f.K.size * .75; if (q < bd) { bd = q; A.hit = f; } } if (bd > 1.35) A.hit = null; for (const f of fish) if (f !== A.hit && Math.hypot(f.m.position.x - A.x, f.m.position.z - A.z) < 5) { f.fear = 1.2; f.h = Math.atan2(f.m.position.x - A.x, f.m.position.z - A.z); } A.k = A.hit ? 'pull' : 'miss'; A.t = 0; A.at = A.hit?.m.position.clone(); if (A.hit) { A.r = A.hit.m.rotation.y; audio.note(4 + KINDS.indexOf(A.hit.K) * 2, .3); } } }
      else if (A.k === 'miss') { const u = clamp((A.t - .35) / .5); hook.position.set(A.x, .1, A.z).lerp(tip, u); if (u >= 1) { tell(total ? `Missed. You have ${total}.` : 'Missed. Aim a little ahead of the fish.'); act = null; hook.visible = line.visible = false; } }
      else { // up it comes, over the boat, shaking the water off
        const u = clamp(A.t / 1.15), f = A.hit; if (!A.wet) { A.wet = true; splash(A.at.x, A.at.z, 1.4 + f.K.size * .3); } b.copy(boat.position).add(d.set(0, 1.2, 0)); f.m.position.lerpVectors(A.at, b, u); f.m.position.y += Math.sin(u * Math.PI) * 5.5; f.m.rotation.set(-1.2 + u * 2.6, A.r + u * 5, Math.sin(A.t * 26) * .3); hook.position.copy(f.m.position);
        if (u >= 1) { f.m.visible = false; f.m.rotation.set(0, 0, 0); f.gone = f.K.points > 9 ? 14 : 2.5 + r() * 2; total += f.K.points; count++; up = { m: mark(f.K.points), t: 0, x: boat.position.x, z: boat.position.z }; audio.chime(clamp(f.K.points, 2, 7)); tell(`${f.K.a} You have ${total}.`); act = null; hook.visible = line.visible = false; if (f.K.points > 9) { leap = 3; party(); } } }
      if (act) { const p = line.geometry.attributes.position; for (let i = 0; i < LN; i++) { const u = i / (LN - 1); v.lerpVectors(tip, hook.position, u); v.y -= Math.sin(u * Math.PI) * (A.k === 'pull' ? .3 : 1.1); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; }
    },
  };
}
