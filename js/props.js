// Things the figure sits on and plays with: the cloud, a fishing rod, a game pad, a paper plane, and the outline of the bird that hides
// the far leg while riding.
import * as THREE from '../vendor/three.module.js';
import { V, clamp, merge, mesh, paper, tinted, put, smooth } from './kit.js';

export function createCloud() {
  const puff = (x, y, z, a, b, c) => tinted(put(new THREE.IcosahedronGeometry(1, 3), x, y, z, 0, 0, 0, V(a, b, c)), '#fff');
  const g = merge([puff(0, -.66, .3, 3.2, .66, 2.3), puff(-2.5, -.66, .6, 1.5, .66, 1.45), puff(2.6, -.62, .5, 1.4, .62, 1.4), puff(1.1, -.9, 1.7, 1.7, .56, 1.15), puff(-1.2, -.84, 1.8, 1.55, .54, 1.15)]), p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 3.1, z = (p.getZ(i) - 1) / 2.1, k = 1 - .62 * smooth(1.15, .35, Math.hypot(x, z)) * smooth(-.75, -.1, p.getY(i)); c.setXYZ(i, c.getX(i) * k * .97, c.getY(i) * k, c.getZ(i) * Math.min(1, k * 1.06)); } // the shadow of the figure
  const m = mesh(g, paper('#fff8ee', { vc: 1, flat: false, grain: .16, scale: .5, emissive: '#5a6aa0', ei: .16 })), group = new THREE.Group(); group.add(m);
  const now = { back: 0, wide: 1, low: 0, press: 0, v: 0 };
  return {
    group, now, kick(v) { now.v -= v; },
    /** grow: 0 to 1; T: how the pose wants it (js/acting.js) */
    update(dt, grow, T) {
      const k = 1 - Math.exp(-5 * dt); now.back += (T.back - now.back) * k; now.wide += (T.wide - now.wide) * k; now.low += (T.low - now.low) * k; for (let i = 0; i < 3; i++) { const h = dt / 3; now.v += (-now.press * 210 - now.v * 9) * h; now.press += now.v * h; } // it gives way under a landing and swings back
      const s = Math.max(.001, grow), d = clamp(now.press, -.45, .35); m.scale.set(s * now.wide * (1 - d * .28), s * (1 + d), s * (1 - d * .28)); m.position.set(0, -now.low + d * .55, -now.back); m.visible = grow > .01;
    }
  };
}

/** what the figure holds; every piece shows only while its pose is on */
export function createThings(scene) {
  const gold = paper('#e9b04c', { grain: .2, scale: .6 }), teal = paper('#3fc1b4', { flat: false }), navy = paper('#31477f', { flat: false, emissive: '#1a2a5a', ei: .3 }), white = paper('#fffaf0', { side: THREE.DoubleSide, emissive: '#8a93b8', ei: .25 }), line = new THREE.MeshBasicMaterial({ color: '#fff6e0', transparent: true, opacity: .75 }), UP = V(0, 1, 0);
  // the rod: a tapered cane, a line and a float
  const rod = new THREE.Group(), cane = mesh(new THREE.CylinderGeometry(.028, .075, 4.6, 7).translate(0, 1.75, 0), gold), thread = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1, 4).translate(0, -.5, 0), line), bob = new THREE.Group(); bob.add(mesh(new THREE.SphereGeometry(.17, 14, 10), teal), mesh(new THREE.SphereGeometry(.175, 14, 7, 0, 6.3, 0, 1.5), white)); rod.add(cane, thread, bob);
  // the pad: two grips and a bar
  const pad = new THREE.Group(); pad.add(mesh(new THREE.CapsuleGeometry(.3, 1.1, 5, 14).rotateZ(Math.PI / 2), navy), mesh(new THREE.CapsuleGeometry(.24, .42, 5, 12).rotateZ(.35).translate(-.72, -.28, .05), navy), mesh(new THREE.CapsuleGeometry(.24, .42, 5, 12).rotateZ(-.35).translate(.72, -.28, .05), navy), mesh(new THREE.SphereGeometry(.09, 10, 8).translate(.42, .1, .28), gold), mesh(new THREE.SphereGeometry(.09, 10, 8).translate(.62, -.06, .28), teal), mesh(new THREE.CylinderGeometry(.13, .13, .16, 14).rotateX(1.57).translate(-.5, .04, .28), teal));
  // the plane: one folded sheet
  const fold = new THREE.BufferGeometry(); fold.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1.1, -.62, .16, -.7, -.06, .1, -.7, 0, 0, 1.1, .06, .1, -.7, .62, .16, -.7, 0, 0, 1.1, -.06, .1, -.7, 0, -.3, -.7, 0, 0, 1.1, 0, -.3, -.7, .06, .1, -.7], 3)); fold.computeVertexNormals(); const plane = mesh(fold, white); plane.rotation.order = 'YXZ';
  // the end of the serpent that churns the ocean (js/worlds/topaz.js), in the hands of the figure
  const NR = 40, rope = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), paper('#fff', { scale: .9, grain: .12 }), NR), RC = ['#1fa07a', '#1fa07a', '#1fa07a', '#f2c23c', '#127a68', '#f2c23c'].map(c => new THREE.Color(c)); rope.frustumCulled = false; rope.visible = false; for (let i = 0; i < NR; i++) rope.setColorAt(i, RC[i % 6]); scene.add(rope); const curve = new THREE.CatmullRomCurve3([V(), V(), V(), V(), V()]), mt = new THREE.Matrix4(), one = V();
  const all = [rod, pad, plane], q = new THREE.Quaternion(), d = V(), tip = V(), p = V(), a = V(), b = V(), start = V(); let flown = -1; all.forEach(o => { o.visible = false; scene.add(o); });
  return {
    all,
    rope(to, L, R, s) {
      rope.visible = !!to && s > .25; if (!rope.visible) return; const near = L.x * Math.sign(to.x) > R.x * Math.sign(to.x) ? L : R, rear = near === L ? R : L, c = curve.points; c[1].copy(rear); c[2].copy(near); c[0].copy(rear).addScaledVector(d.subVectors(near, rear).normalize(), -.8).y -= 1.5; c[4].copy(to); c[3].lerpVectors(near, to, .55).y -= Math.min(1.6, near.distanceTo(to) * .07); const grow = smooth(.25, .8, s);
      curve.getPoint(0, a); for (let i = 0; i < NR; i++) { const u = (i + 1) / NR * grow; curve.getPoint(u, b); d.subVectors(b, a); const l = d.length() || .01, w = .15 + .07 * u; q.setFromUnitVectors(UP, d.multiplyScalar(1 / l)); a.lerp(b, .5); mt.compose(a, q, one.set(w, l * 1.12, w)); rope.setMatrixAt(i, mt); a.copy(b); } rope.instanceMatrix.needsUpdate = true;
    },
    /** pose, how long it is held, where the hands are (in the scene), which way the project lies (-1 or 1), how strongly to lean while playing */
    update(name, s, t, L, R, side, lean, scale = 1) {
      rod.visible = name === 'rod'; pad.visible = name === 'play'; plane.visible = name === 'toss'; all.forEach(o => o.scale.setScalar(Math.min(1, s * 5) * scale));
      if (rod.visible) { const w = Math.sin(t * 1.3) * .04; d.set(.34 * side, .8 + w, .62).normalize(); rod.position.copy(R); cane.quaternion.setFromUnitVectors(UP, d); tip.copy(d).multiplyScalar(4.02); const deep = 6.4 + Math.sin(t * 1.9) * .16; thread.position.copy(tip); thread.scale.y = deep; bob.position.copy(tip).y -= deep; bob.rotation.z = Math.sin(t * 2.3) * .16; }
      if (pad.visible) { pad.position.addVectors(L, R).multiplyScalar(.5); pad.position.y += .12; pad.position.z += .1; pad.rotation.set(-.75, 0, -lean * .35); }
      if (plane.visible) { const u = s % 3.2, n = Math.floor(s / 3.2); if (u < 1.74) { plane.position.copy(R); plane.position.y += .26; plane.rotation.set(-.25, side * 1.2, 0); start.copy(plane.position); } else { if (flown !== n) { flown = n; } const k = (u - 1.74) / 1.46; p.set(side * (13 * k), 1.1 * Math.sin(k * 5) + 2.6 * k, -3 * k * k); plane.position.copy(start).add(p); plane.rotation.set(-.2 - Math.cos(k * 5) * .3, side * (1.57 + k * .2), Math.sin(k * 7) * .5 * side); plane.scale.setScalar(scale * (1 - smooth(.55, 1, k))); } }
    }
  };
}

/** the bird once more, invisible, so that it covers what is behind it in the figure's own picture */
export function createShade(bird, scene) {
  const m = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), group = new THREE.Group(), list = [], inv = new THREE.Matrix4(); group.matrixAutoUpdate = false; scene.add(group);
  bird.body.traverse(o => { if (o.isMesh && o.material.side !== THREE.BackSide) { const x = new THREE.Mesh(o.geometry, m); x.matrixAutoUpdate = false; x.frustumCulled = false; x.renderOrder = -5; group.add(x); list.push([o, x]); } });
  return { group, update(on, seat, root) { group.visible = on; if (!on) return; group.matrix.copy(root).multiply(inv.copy(seat).invert()); inv.copy(bird.body.matrixWorld).invert(); for (const [o, x] of list) x.matrix.multiplyMatrices(inv, o.matrixWorld); group.matrixWorldNeedsUpdate = true; } };
}
