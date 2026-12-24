// Everything that moves on the ground: the shuttle on its loop, cars on the road, people on the paths, and the walk between two buildings,
// which is found the way the real website finds it: step by step around the walls.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, clamp, damp, lerp, smooth, rng, merge, mesh, tinted, put, shader, paper } from '../kit.js';
import { K, TALL, here, night, dress } from './light.js';
import { within, curved, offset, PATHS } from './campus.js';

export const STOPS = [[0, 'University Hall'], [3, 'JFK Library'], [5, 'the residence halls'], [8, 'Clark Athletic Center'], [10, 'Healey Library'], [13, 'McCormack Hall'], [14, 'Wheatley Hall'], [17, 'the Campus Center']];
const CELL = 6, X0 = -372, Z0 = -720, NX = 150, NZ = 176, PACE = 80; // metres, and metres a person walks in a minute

/** A way between two outlines that never goes through a wall. */
export function createFinder(data, campus) {
  let grid = null; const at = (i, j) => [X0 + (i + .5) * CELL, Z0 + (j + .5) * CELL];
  function build() { // 0 is a wall or water, anything else is how tiring a cell is
    grid = new Float32Array(NX * NZ); const land = offset(data.shore, -9), easy = [...PATHS.map(p => curved(p, 30, false)), offset(data.shore, -20)], road = [curved(data.road, 140, false), curved(data.bus, 140)];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const p = at(i, j); if (within(p, land) && !campus.walls.some(w => Math.hypot(w.x - p[0], w.z - p[1]) < w.r && within(p, campus.shrink(w.p, 1.06)))) grid[j * NX + i] = 1.7; }
    const ease = (l, r, c) => { for (const [x, z] of l) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const i = Math.floor((x - X0) / CELL) + a, j = Math.floor((z - Z0) / CELL) + b, o = j * NX + i; if (grid[o]) grid[o] = Math.min(grid[o], c); } }; road.forEach(l => ease(l, 1, 1.35)); easy.forEach(l => ease(l, 0, 1));
  }
  const beside = (o, line) => { const [x, z] = at(o % NX, o / NX | 0); let d = 1e9; for (let i = 0; i < line.length; i++) { const a = line[i], b = line[(i + 1) % line.length], u = b[0] - a[0], v = b[1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1)); d = Math.min(d, Math.hypot(a[0] + u * t - x, a[1] + v * t - z)); } return d; };
  function ring(line) { const out = [], xs = line.map(p => p[0]), zs = line.map(p => p[1]), i0 = Math.floor((Math.min(...xs) - X0) / CELL) - 3, i1 = Math.floor((Math.max(...xs) - X0) / CELL) + 3, j0 = Math.floor((Math.min(...zs) - Z0) / CELL) - 3, j1 = Math.floor((Math.max(...zs) - Z0) / CELL) + 3; for (const reach of [CELL * 1.5, CELL * 3, CELL * 5]) { for (let j = Math.max(0, j0 - 2); j <= Math.min(NZ - 1, j1 + 2); j++) for (let i = Math.max(0, i0 - 2); i <= Math.min(NX - 1, i1 + 2); i++) if (grid[j * NX + i] && beside(j * NX + i, line) < reach) out.push(j * NX + i); if (out.length) break; } return out; }
  return (from, to) => {
    if (!grid) build(); const N = NX * NZ, cost = new Float32Array(N).fill(1e9), back = new Int32Array(N).fill(-1), goal = new Uint8Array(N), heap = []; ring(to.p).forEach(o => goal[o] = 1);
    const mid = to.p.reduce((s, q) => [s[0] + q[0] / to.p.length, s[1] + q[1] / to.p.length], [0, 0]), size = Math.max(...to.p.map(q => Math.hypot(q[0] - mid[0], q[1] - mid[1]))) + CELL * 5, rest = o => { const p = at(o % NX, o / NX | 0); return Math.max(0, Math.hypot(p[0] - mid[0], p[1] - mid[1]) - size) / CELL; };
    const push = (o, k) => { let i = heap.length; heap.push([k, o]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const c of [i * 2 + 1, i * 2 + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
    for (const o of ring(from.p)) { cost[o] = 0; push(o, rest(o)); } let end = -1; const done = new Uint8Array(N);
    while (heap.length) { const o = pop(); if (done[o]) continue; done[o] = 1; if (goal[o]) { end = o; break; } const i = o % NX, j = o / NX | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const x = i + a, y = j + b, n = y * NX + x; if (x < 0 || y < 0 || x >= NX || y >= NZ || !grid[n] || (a && b && (!grid[j * NX + x] || !grid[y * NX + i]))) continue; const c = cost[o] + Math.hypot(a, b) * grid[n]; if (c < cost[n]) { cost[n] = c; back[n] = o; push(n, c + rest(n)); } } }
    if (end < 0) return null; const cells = []; for (let o = end; o >= 0; o = back[o]) cells.push(at(o % NX, o / NX | 0)); cells.reverse();
    // take the corners out: straight lines where the ground allows them
    const clear = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.5); for (let i = 0; i <= n; i++) { const x = lerp(p[0], q[0], i / n), z = lerp(p[1], q[1], i / n), o = Math.floor((z - Z0) / CELL) * NX + Math.floor((x - X0) / CELL); if (!grid[o] || grid[o] > 1.5) return false; } return true; };
    const line = [cells[0]]; for (let i = 0; i < cells.length - 1;) { let j = Math.min(cells.length - 1, i + 9); while (j > i + 1 && !clear(cells[i], cells[j])) j--; line.push(cells[j]); i = j; }
    let far = 0; for (let i = 1; i < line.length; i++) far += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    return { line: line.length > 2 ? curved(line, Math.max(12, Math.round(far / 4)), false) : line, metres: far, minutes: Math.max(1, Math.round(far / PACE)) };
  };
}

// A path in this world that can be asked for the point after so many units.
export function track(points, closed) {
  const p = points.map(q => V(...q)), at = [0]; if (closed) p.push(p[0].clone()); for (let i = 1; i < p.length; i++) at.push(at[i - 1] + p[i].distanceTo(p[i - 1])); const length = at[at.length - 1];
  return { length, at, get(d, out, dir) { d = closed ? ((d % length) + length) % length : clamp(d, 0, length); let a = 0, b = at.length - 1; while (b - a > 1) { const m = (a + b) >> 1; at[m] <= d ? a = m : b = m; } const t = (d - at[a]) / (at[b] - at[a] || 1); out.lerpVectors(p[a], p[b], t); dir?.subVectors(p[b], p[a]).normalize(); return out; } };
}

const WHEEL = new THREE.CylinderGeometry(.16, .16, .1, 10).rotateZ(Math.PI / 2);
export function createTraffic(data, campus, small) {
  const group = new THREE.Group(), r = rng(5), v = V(), d = V(), w = V(), up = V(0, 1, 0), solid = [];
  const ground = (x, z) => campus.ground(x, z) + .02, loop = track(curved(data.bus, 240).map(p => { const [x, z] = here(...p); return [x, 1.33, z]; }), true);
  // ---- the shuttle, blue like the one in the real website
  const box = (a, b, c, x, y, z, col) => tinted(new THREE.BoxGeometry(a, b, c).translate(x, y, z), col), parts = [box(.92, .74, 2.5, 0, .62, 0, '#2f7fd6'), box(.94, .1, 2.52, 0, .42, 0, '#f4f6fa'), box(.86, .1, 2.4, 0, 1.03, 0, '#e8eef8'), box(.5, .12, .9, 0, 1.12, -.3, '#c4d2e8'), box(.96, .12, 2.3, 0, .24, 0, '#1a3566')]; for (const s of [-1, 1]) for (const z of [-.8, .82]) parts.push(tinted(WHEEL.clone().translate(s * .44, .16, z), '#141c33'));
  const bus = new THREE.Group(), body = mesh(merge(parts), dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), { grain: .1, scale: 1.4 })), lit = new THREE.MeshBasicMaterial({ color: C('#ffd894').multiplyScalar(1.15) }), panes = []; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) panes.push(new THREE.BoxGeometry(.02, .3, .38).translate(s * .465, .78, -.95 + i * .47)); panes.push(new THREE.BoxGeometry(.76, .36, .02).translate(0, .76, 1.26), new THREE.BoxGeometry(.7, .26, .02).translate(0, .8, -1.26)); bus.add(body, new THREE.Mesh(merge(panes), lit));
  const beamGeo = new THREE.ConeGeometry(1.5, 6, 20, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 3), beamMat = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uLamps: night.uLamps }, vertexShader: `varying float vZ,vE;void main(){vZ=position.z/6.;vec4 m=modelViewMatrix*vec4(position,1.);vE=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}`, fragmentShader: `varying float vZ,vE;uniform float uLamps;void main(){gl_FragColor=vec4(vec3(1.,.84,.56)*pow(max(0.,vE),1.5)*(1.-vZ)*(1.-vZ)*.34*uLamps,1.);}` });
  const eyes = (o, z, y, gap, size) => { for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ color: C('#fff0cc').multiplyScalar(2) })); m.position.set(s * gap, y, z); const q = new THREE.Mesh(new THREE.SphereGeometry(size * .8, 8, 6), new THREE.MeshBasicMaterial({ color: C('#ff3b2a').multiplyScalar(1.4) })); q.position.set(s * gap, y, -z); o.add(m, q); } };
  eyes(bus, 1.28, .36, .32, .075); for (const s of [-1, 1]) { const b = new THREE.Mesh(beamGeo, beamMat); b.position.set(s * .3, .38, 1.2); b.rotation.x = .1; b.scale.set(.5, .4, .8); b.renderOrder = 5; bus.add(b); } group.add(bus); solid.push(bus);
  const stopAt = STOPS.map(([i, name]) => { const [x, z] = here(...data.bus[i]); let best = 0, bd = 1e9; for (let s = 0; s < loop.length; s += .5) { loop.get(s, v); const q = Math.hypot(v.x - x, v.z - z); if (q < bd) { bd = q; best = s; } } return { d: best, name }; }).sort((a, b) => a.d - b.d);
  // small signs where it stops
  const signs = stopAt.map(s => { loop.get(s.d, v, d); const x = v.x - d.z * .95, z = v.z + d.x * .95; return merge([tinted(new THREE.CylinderGeometry(.035, .035, 1.2, 5).translate(x, 1.9, z), '#e8eef8'), tinted(new THREE.CylinderGeometry(.24, .24, .06, 12).rotateX(Math.PI / 2).rotateY(Math.atan2(d.x, d.z)).translate(x, 2.5, z), '#ffc24a')]); }); const post = mesh(merge(signs), dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), {})); group.add(post);
  const ride = { d: stopAt[0].d + 1, v: 0, wait: 0, next: 1, pos: V(), dir: V(0, 0, 1), speed: 3.4, get name() { return stopAt[ride.next].name; }, arrived: null };

  // ---- a few cars, coming over the bridge and going home
  const road = track(curved(data.road, 160, false).map(p => { const [x, z] = here(...p); return [x, 1.33, z]; })), cars = Array.from({ length: small ? 4 : 8 }, (_, i) => { const g = new THREE.Group(), c = ['#e8b13d', '#d7dfee', '#58a7b8', '#8c7bd0', '#e98a5a'][i % 5]; g.add(mesh(merge([box(.52, .22, 1.1, 0, .24, 0, c), box(.44, .2, .56, 0, .44, -.06, '#24365f')]), body.material)); eyes(g, .56, .25, .18, .045); group.add(g); solid.push(g); return { g, way: i % 2 ? 1 : -1, d: r() * road.length, v: 3.6 + r() * 1.6 }; });

  // ---- people: a paper cone and a head, some with a lantern
  const N = small ? 46 : 96, crowd = new THREE.InstancedMesh(merge([tinted(new THREE.ConeGeometry(.13, .42, 6).translate(0, .21, 0), '#ffffff'), tinted(new THREE.SphereGeometry(.085, 7, 6).translate(0, .47, 0), '#c98d63')]), dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { grain: .08 }), N), COAT = ['#ffb84d', '#6fd0c8', '#f08fb0', '#8fa8ff', '#f4f0e4', '#e8794a', '#9ad07a'].map(C);
  const ways = [...PATHS.map(p => curved(p, 40, false)), [...offset(data.shore, -20), offset(data.shore, -20)[0]]].map(l => track(l.map(p => { const [x, z] = here(...p); return [x, ground(...p), z]; }))), folk = Array.from({ length: N }, (_, i) => { const l = ways[i % 3 ? i % ways.length : ways.length - 1]; crowd.setColorAt(i, COAT[i % COAT.length]); return { l, d: r() * l.length, v: (.32 + r() * .22) * (r() < .5 ? 1 : -1), side: (r() - .5) * .5, k: r() * 9 }; });
  crowd.castShadow = true; crowd.frustumCulled = false; group.add(crowd); solid.push(crowd); const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), one = V(1, 1, 1);

  // ---- the walk between two buildings
  const uGrow = { value: 0 }, uOut = { value: 0 }, lineMat = shader({ transparent: true, depthWrite: false, uniforms: { uGrow, uOut }, vertexShader: `attribute vec2 u;varying vec2 vU;void main(){vU=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec2 vU;uniform float uGrow,uOut,uTime;void main(){if(vU.x>uGrow)discard;float f=fract(vU.x*.62-uTime*.9),dash=smoothstep(.0,.08,f)*(1.-smoothstep(.58,.66,f))*(1.-smoothstep(.7,1.,abs(vU.y))),head=exp(-(uGrow-vU.x)*1.6);vec3 c=mix(vec3(1.,.5,.05),vec3(.04,.86,.7),smoothstep(-.4,.4,sin(vU.x*.12)));gl_FragColor=vec4(c*(1.05+head*1.5),(dash*.95+head*.5*(1.-smoothstep(.5,1.,abs(vU.y))))*uOut);
  #include <colorspace_fragment>
  }` }), way = new THREE.Mesh(new THREE.BufferGeometry(), lineMat); way.renderOrder = 3; way.frustumCulled = false; way.visible = false; group.add(way);
  const walker = new THREE.Group(); walker.add(mesh(merge([tinted(new THREE.ConeGeometry(.3, .95, 7).translate(0, .48, 0), '#ffd257'), tinted(new THREE.SphereGeometry(.2, 10, 8).translate(0, 1.1, 0), '#c98d63')]), dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#5a3a00', emissiveIntensity: .6 }), { grain: .08 }))); walker.visible = false; group.add(walker); let walk = null;

  return {
    group, solid, bus, ride, loop, crowd, walker, stops: stopAt, get walk() { return walk; },
    show(route) {
      if (!route) { walk = null; return; } const l = route.line.map(p => { const [x, z] = here(...p); return [x, campus.ground(...p) + .22, z]; }), t = track(l), pos = [], us = [], n = Math.max(24, Math.round(t.length * 3));
      for (let i = 0; i < n; i++) { const a = t.length * i / n, b = t.length * (i + 1) / n, e = [a, b].map(s => { t.get(s, v, d); return [-1, 1].map(k => [v.x - d.z * k * .4, v.y, v.z + d.x * k * .4, s, k]); }); for (const c of [e[0][0], e[0][1], e[1][0], e[1][0], e[0][1], e[1][1]]) { pos.push(c[0], c[1], c[2]); us.push(c[3], c[4]); } }
      way.geometry.dispose(); way.geometry = new THREE.BufferGeometry(); way.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); way.geometry.setAttribute('u', new THREE.Float32BufferAttribute(us, 2)); lineMat.side = THREE.DoubleSide; uGrow.value = 0; uOut.value = 1; walk = { t, d: 0, hold: 0 };
    },
    update(t, dt, near, hour) { // near: is anybody close enough to see people
      // the bus slows down for its stops
      const s = stopAt[ride.next], left = ((s.d - ride.d) % loop.length + loop.length) % loop.length; ride.arrived = null;
      if (ride.wait > 0) { ride.wait -= dt; ride.v = 0; if (ride.wait <= 0) { ride.next = (ride.next + 1) % stopAt.length; ride.d += .02; } }
      else if (left < .06) { ride.wait = 1.7; ride.arrived = s.name; } else { ride.v = damp(ride.v, Math.min(ride.speed, .25 + left * 1.1), 2.4, dt); ride.d += Math.min(left, ride.v * dt); }
      loop.get(ride.d, ride.pos); loop.get(ride.d + .9, v); loop.get(ride.d - .9, w); ride.dir.subVectors(v, w).normalize(); bus.position.copy(ride.pos).addScaledVector(d.set(ride.dir.z, 0, -ride.dir.x), -.34); bus.rotation.y = Math.atan2(ride.dir.x, ride.dir.z); bus.position.y += Math.abs(Math.sin(t * 9)) * .012 * ride.v; lit.color.setRGB(1.15, .8, .42).multiplyScalar(.35 + .8 * hour);
      for (const c of cars) { c.d = ((c.d + c.v * dt) % road.length + road.length) % road.length; const s = c.way > 0 ? c.d : road.length - c.d; road.get(s, v, d); if (c.way < 0) d.negate(); c.g.position.copy(v); c.g.position.x -= d.z * .36; c.g.position.z += d.x * .36; c.g.rotation.y = Math.atan2(d.x, d.z); const e = smooth(0, 5, s) * smooth(road.length, road.length - 5, s); c.g.visible = e > .05; c.g.scale.setScalar(Math.max(.05, e)); }
      crowd.visible = near; if (near) { for (let i = 0; i < N; i++) { const f = folk[i]; f.d += f.v * dt; if (f.d < 0 || f.d > f.l.length) { f.v = -f.v; f.d = clamp(f.d, 0, f.l.length); } f.l.get(f.d, v, d); m4.compose(w.set(v.x - d.z * f.side, v.y + Math.abs(Math.sin(t * 5 + f.k)) * .045, v.z + d.x * f.side), q4.setFromAxisAngle(up, Math.atan2(d.x * f.v, d.z * f.v)), one); crowd.setMatrixAt(i, m4); } crowd.instanceMatrix.needsUpdate = true; }
      way.visible = uOut.value > .01; walker.visible = !!walk; if (walk) { uGrow.value = Math.min(walk.t.length + 1, uGrow.value + dt * Math.max(9, walk.t.length * .5)); if (uGrow.value > 4) { walk.d += dt * 3.1; if (walk.d > walk.t.length) { walk.hold += dt; if (walk.hold > 1.6) { walk.d = walk.hold = 0; } } } walk.t.get(walk.d, walker.position, d); walker.position.y += Math.abs(Math.sin(t * 8)) * .12; walker.rotation.y = Math.atan2(d.x, d.z); walker.rotation.z = Math.sin(t * 8) * .09; } else uOut.value = damp(uOut.value, 0, 4, dt);
    }
  };
}
