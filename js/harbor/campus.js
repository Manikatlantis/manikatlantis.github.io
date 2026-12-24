// Columbia Point in paper: the land, the painted ground, the real footprints of 61 buildings, trees and lamps.
// Footprints come from OpenStreetMap by way of Manik's own campus website; the shoreline is drawn by hand after the map.
import * as THREE from '../../vendor/three.module.js';
import { V, C, TAU, clamp, smooth, lerp, rng, cut, merge, mesh, tinted, polyShape, shader, put } from '../kit.js';
import { K, TALL, MAP, here, dress, rising, night } from './light.js';

// The twelve buildings that introduce themselves on the real website, in the order of its tour.
export const TWELVE = [
  ['campuscenter', 'Campus Center', 'Opened in 2004. Dining, student clubs and events. The heart of student life.'],
  ['healey', 'Healey Library', 'Eleven stories, the tallest building on campus, with the harbor in every window at the top.'],
  ['isc', 'Integrated Sciences Complex', 'Opened in 2015. Research labs for biology, chemistry and physics.'],
  ['mccormack', 'McCormack Hall', 'Liberal arts and graduate studies, in one of the first buildings from 1974.'],
  ['wheatley', 'Wheatley Hall', 'Named after Phillis Wheatley, the first published African American poet.'],
  ['quinn', 'Quinn Administration', 'Registrar, bursar and financial aid. The first stop for every new student.'],
  ['uhall', 'University Hall', 'Opened in 2016. Classrooms and labs around a tall glass atrium.'],
  ['clark', 'Clark Athletic Center', 'A gym, basketball courts, a fitness center and an ice rink.'],
  ['garage', 'West Garage', 'Eight levels and 1,400 spaces, for everyone who drives in.'],
  ['jfk', 'JFK Presidential Library', 'I. M. Pei’s landmark at the tip of the peninsula, opened in 1979.'],
  ['westres', 'West Residence Hall', 'Opened in 2018. Student rooms that look over the water.'],
  ['eastres', 'East Residence Hall', 'Opened in 2018, a minute from the harborwalk.'],
];
const WALL = { campuscenter: '#8fb7d6', healey: '#8d86a8', isc: '#7fb4d8', mccormack: '#a8748a', wheatley: '#b07a7c', quinn: '#9c6f8c', uhall: '#c6a58a', clark: '#8296bb', garage: '#8fa4bf', jfk: '#e9eef8', westres: '#d49a6a', eastres: '#d9a878', terrace: '#4d5f8a', pump: '#a78a7a' };
const HOMES = ['#5d6ca6', '#6a5f9c', '#4f7ba6', '#7a6a9e'], ROOFS = ['#3b5a8c', '#46639a', '#35507f', '#50609a'];

// ---- polygons ----------------------------------------------------------------
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const middle = p => { const s = [0, 0]; for (const q of p) { s[0] += q[0] / p.length; s[1] += q[1] / p.length; } return s; };
const shrink = (p, k, c = middle(p)) => p.map(q => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]);
export const within = ([x, y], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
export const curved = (pts, n, closed = true) => new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1])), closed, 'centripetal').getSpacedPoints(n).slice(0, closed ? n : n + 1).map(v => [v.x, v.z]);
// pushes an outline outward (or inward) along its own normals; fine for the gentle outline of the shore
export const offset = (p, d) => { const s = Math.sign(area(p)); return p.map((q, i) => { const a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [q[0] + x / l * d * s, q[1] + y / l * d * s]; }); };
const circle = (x, z, r, n = 18) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, z + Math.sin(i / n * TAU) * r]);

// ---- one big mesh for the whole town -------------------------------------------
class Town {
  pos = []; nor = []; col = []; face = []; up = [];
  vertex(p, n, c, f, u) { this.pos.push(...p); this.nor.push(...n); this.col.push(c.r, c.g, c.b); this.face.push(...f); this.up.push(...u); }
  /** a block from height a to height b (metres) over an outline (metres) */
  block(line, a, b, id, kind, color, { roof = 9, roofs = '#3b5a8c', pane = 5, floor = 4.2, own = 0 } = {}) {
    own = (Math.floor(own * 64) + .5) / 64;
    const p = (area(line) > 0 ? line : [...line].reverse()).map(q => here(...q)), c = C(color), r = C(roofs), y0 = a * TALL, y1 = b * TALL, floors = Math.max(1, Math.round((b - a) / floor));
    p.forEach((s, i) => {
      const e = p[(i + 1) % p.length], dx = e[0] - s[0], dz = e[1] - s[1], L = Math.hypot(dx, dz); if (L < 1e-4) return;
      const n = [dz / L, 0, -dx / L], cols = Math.round(L / K / pane), bare = cols < 1, tint = c.clone().multiplyScalar(.94 + .12 * ((i * 7) % 5) / 5);
      for (const [q, y, u, t] of [[e, y0, cols, 0], [s, y0, 0, 0], [s, y1, 0, 1], [e, y0, cols, 0], [s, y1, 0, 1], [e, y1, cols, 1]]) this.vertex([q[0], y, q[1]], n, tint, [bare ? -1 : u + i * 40, t * floors, id, kind], [t, own]);
    });
    const flat = p.map(q => new THREE.Vector2(...q));
    for (const f of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const [i, j, k] = f, w = (p[j][0] - p[i][0]) * (p[k][1] - p[i][1]) - (p[j][1] - p[i][1]) * (p[k][0] - p[i][0]);
      for (const m of w > 0 ? [i, k, j] : [i, j, k]) this.vertex([p[m][0], y1, p[m][1]], [0, 1, 0], r, [-1, 0, id, roof], [1, own]);
    }
  }
  mesh() {
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('color', this.col, 3); f('aFace', this.face, 4); f('aUp', this.up, 2);
    const m = mesh(g, dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { city: true, grain: .14, scale: .9 }));
    m.customDepthMaterial = rising(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); m.frustumCulled = false; return m;
  }
}

export function createCampus(data, small) {
  const group = new THREE.Group(), r = rng(31), shore = curved(data.shore, 150).map((p, i) => [p[0] + (r() - .5) * 4, p[1] + (r() - .5) * 4]), coast = shore.map(p => here(...p));

  // ---- land: sheets of paper stacked out of the water, and down into it
  const sheet = (d, y, thick, color) => { const g = cut(polyShape(offset(coast, d).map(p => [p[0], -p[1]])), thick); g.rotateX(-Math.PI / 2); g.translate(0, y - thick / 2, 0); return tinted(g, color); };
  const top = mesh(sheet(0, 1.3, .5, '#ffffff'), dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { ground: true, scale: .35, grain: .16 }));
  const steps = [sheet(.55, .98, .4, '#c9a878'), sheet(1.35, .62, .4, '#5f97a0'), sheet(2.3, .28, .5, '#35708a')], down = ['#2a5f86', '#23507c', '#1e416f', '#1a3462', '#172a56', '#142149'];
  down.forEach((c, i) => steps.push(sheet(2.8 - Math.pow(i, 1.75) * 1.55, -.6 - i * 3.4, 2.2, c)));
  const edge = mesh(merge(steps), dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { scale: .3 }));
  group.add(top, edge);

  // ---- buildings
  const town = new Town(), all = [], heroes = {}, land = data.buildings.filter(b => within([b.x, b.z], data.shore)), outline = b => b.p.map(q => [b.x + q[0], b.z + q[1]]);
  land.forEach((b, i) => {
    const p = outline(b), k = b.k, own = r(), at = middle(p), wall = WALL[k] || HOMES[i % 4], o = { own, roofs: ROOFS[i % 4] }; let h = b.h; all.push({ id: i, k, p, x: at[0], z: at[1], h });
    if (k === 'terrace') { h = 6.8; town.block(p, 0, h, i, 4, wall, { ...o, roofs: '#7f94b8', floor: 7 }); }
    else if (k === 'healey') { town.block(p, 0, 13, i, 3, wall, o); town.block(shrink(p, .62), 13, 52, i, 1, '#a49dc0', { ...o, pane: 6 }); town.block(shrink(p, .2), 52, 57, i, 6, wall, o); h = 57; }
    else if (k === 'jfk') {
      town.block(p, 0, 10, i, 3, '#cfd9ea', { ...o, roofs: '#7e94b9' }); town.block([[350, -346], [399, -335], [366, -300]], 10, 45, i, 6, wall, { ...o, roofs: '#a9bad6' });
      town.block([[389, -330], [417, -325], [412, -297], [384, -302]], 10, 38, i, 7, '#23344f', { ...o, roof: 10, pane: 4.5, floor: 4.5 }); h = 45;
    }
    else if (k === 'campuscenter') { town.block(p, 0, 17, i, 2, wall, { ...o, roofs: '#5a86ad' }); town.block(shrink(p, .74), 17, 25, i, 2, '#a9cbe2', { ...o, roof: 10 }); h = 25; }
    else if (k === 'isc') { town.block(p, 0, 23, i, 2, wall, { ...o, roofs: '#4d79a4' }); town.block(shrink(p, .36), 23, 31, i, 2, '#a3cde6', { ...o, roof: 10 }); h = 31; }
    else if (k === 'uhall') { town.block(p, 0, 26, i, 3, wall, { ...o, roofs: '#7a7f9c' }); town.block(circle(239, -40, 15), 0, 32, i, 2, '#a3cde6', { ...o, roof: 10 }); town.block([[262, 6], [300, 8], [288, 24], [258, 24]], 26, 31, i, 2, '#a3cde6', { ...o, roof: 10 }); h = 32; }
    else if (k === 'clark') { town.block(p, 0, 13, i, 3, wall, { ...o, roofs: '#5b77a6' }); town.block(shrink(p.slice(0, 7), .62), 13, 19, i, 6, '#93a8cc', { ...o, roof: 10 }); h = 19; }
    else if (k === 'garage') town.block(p, 0, h = 24, i, 4, wall, { ...o, roofs: '#6d83a6', floor: 3 });
    else if (k === 'quinn' || k === 'wheatley' || k === 'mccormack') { town.block(p, 0, h, i, 3, wall, o); town.block(shrink(p, .3), h, h + 5, i, 6, wall, o); h += 5; }
    else if (k === 'westres' || k === 'eastres') town.block(p, 0, h, i, 5, wall, { ...o, pane: 4.2, floor: 3.4, roofs: '#7a6a8c' });
    else if (k === 'pump') { town.block(p, 0, 15, i, 3, wall, o); town.block(shrink(p, .16, [300, -88]), 15, 27, i, 1, wall, o); h = 27; }
    else town.block(p, 0, h, i, 0, wall, o);
    all[i].h = h; const t = TWELVE.findIndex(x => x[0] === k); if (t >= 0) { const c = k === 'jfk' ? [385, -318] : at, [x, z] = here(...c); heroes[k] = { k, i: t, id: i, name: TWELVE[t][1], fact: TWELVE[t][2], p, x, z, h, top: h * TALL }; }
  });

  // ---- the city across the water: famous outlines, and plain ones between them
  const far = land.length, sky = (x, z, w, d, h, color = '#33508f', turn = .35, kind = 8) => { const c = Math.cos(turn), s = Math.sin(turn); town.block([[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]), 0, h, far, kind, color, { own: r(), pane: 6.5, floor: 7, roofs: '#2c4680' }); };
  const line = a => [40 + Math.sin(a) * 1330, -330 - Math.cos(a) * 1080]; for (let i = 0; i < 116; i++) { const back = i > 57, a = lerp(-1.02, .74, (i % 58) / 57) + (r() - .5) * .03, [x, z] = line(a), tall = Math.exp(-Math.pow((a + .3) / .3, 2)), k = back ? 105 : 0; sky(x + (r() - .5) * 60 + Math.sin(a) * k, z + (r() - .5) * 80 - Math.cos(a) * k, 13 + r() * 15, 12 + r() * 10, (back ? 40 : 22) + r() * 34 + tall * (back ? 70 + r() * 105 : 20 + r() * 95), back ? ['#33609c', '#3a5aa0', '#2f6a9c'][i % 3] : ['#2c4684', '#27407c', '#343f84', '#254f88'][i % 4], a); }
  { let [x, z] = line(-.52); sky(x, z, 24, 14, 210, '#3f6aa8', -.4); sky(x, z, 3, 3, 262, '#6f8fd0', 0, 6); [x, z] = line(-.4); sky(x, z + 40, 30, 8, 236, '#4b86b4', -.7, 2); [x, z] = line(-.09); sky(x, z, 15, 15, 118, '#8f86b8', 0, 1); town.block(circle(x, z, 13, 4), 118, 150, far, 6, '#a99ac8', { own: .3 }); [x, z] = line(.04); sky(x, z, 26, 12, 170, '#5a7ab8', .1); }
  // the ground that city stands on
  const main = []; for (let i = 0; i <= 26; i++) { const a = lerp(-1.18, .9, i / 26), p = line(a); main.push([p[0] + Math.sin(a) * -90 + (r() - .5) * 26, p[1] + Math.cos(a) * 90 + (r() - .5) * 26]); } for (let i = 26; i >= 0; i--) { const a = lerp(-1.18, .9, i / 26), p = line(a); main.push([p[0] + Math.sin(a) * 170, p[1] - Math.cos(a) * 170]); }
  const strip = main.map(p => here(...p)), sg = [0, 1].map(i => { const g = cut(polyShape(offset(strip, i * 1.6).map(p => [p[0], -p[1]])), .6); g.rotateX(-Math.PI / 2); g.translate(0, .5 - i * .5, 0); return tinted(g, ['#27477f', '#2f6a90'][i]); });
  edge.geometry.dispose(); edge.geometry = merge([...steps, ...sg]);
  const city = town.mesh(); group.add(city);

  // ---- trees, never on a road and never in a building
  const walls = land.filter(b => b.k !== 'terrace').map(b => ({ p: outline(b), x: b.x, z: b.z, r: Math.max(...b.p.map(q => Math.hypot(...q))) + 7 })), terrace = outline(land.find(b => b.k === 'terrace'));
  const roads = [curved(data.road, 140, false), curved(data.bus, 140)], nearRoad = (x, z, d) => roads.some(l => l.some(p => Math.hypot(p[0] - x, p[1] - z) < d)), inner = offset(shore, -13);
  const free = (x, z) => within([x, z], inner) && !within([x, z], terrace) && !walls.some(w => Math.hypot(w.x - x, w.z - z) < w.r && within([x, z], shrink(w.p, 1.12))) && !nearRoad(x, z, 11) && !onLawn(x, z), tg = [];
  const LEAF = ['#3f9a86', '#56b091', '#2f8078', '#7cc49a', '#4a8fa8'], FEW = ['#f0b45f', '#ef93b4', '#f3d88a']; let planted = 0;
  for (let i = 0; i < 2400 && planted < (small ? 170 : 330); i++) {
    const x = lerp(-345, 505, r()), z = lerp(-705, 315, r()); if (!free(x, z)) continue; planted++; const [X, Z] = here(x, z), s = .42 + r() * .5, c = r() < .13 ? FEW[i % 3] : LEAF[i % 5];
    if (r() < .45) tg.push(tinted(put(new THREE.ConeGeometry(.62, 2.1, 6), X, 1.3 + 1.05 * s, Z, 0, r() * 3, 0, s), c), tinted(put(new THREE.ConeGeometry(.46, 1.5, 6), X, 1.3 + 1.9 * s, Z, 0, r() * 3, 0, s), c));
    else tg.push(tinted(put(new THREE.IcosahedronGeometry(.72, 0), X, 1.3 + 1.25 * s, Z, r(), r() * 3, 0, V(s, s * 1.15, s)), c), tinted(put(new THREE.CylinderGeometry(.08, .1, 1, 4), X, 1.3 + .4 * s, Z, 0, 0, 0, s), '#4a3f63'));
  }
  const trees = mesh(merge(tg), dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }), { scale: 1.2, grain: .16 })); group.add(trees);

  // ---- lamps, and the ground painted with them
  const lamps = []; const along = (l, step, side, f) => { let d = 0; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); d += L; if (d > step) { d = 0; const n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], k = side * (f ? (lamps.length % 2 ? 1 : -1) : 1); const q = [b[0] + n[0] * k, b[1] + n[1] * k]; if (within(q, data.shore)) lamps.push(q); } } };
  along(roads[0], 25, 9, true); along(roads[1], 30, 9, true); along([...offset(shore, -20), offset(shore, -20)[0]], 32, 0); PATHS.forEach(p => along(curved(p, 30, false), 24, 3, true)); circle(QUAD.x, QUAD.z, 34, 8).forEach(p => lamps.push(p));
  const ground = paintGround({ shore, land, outline, roads, lamps, size: small ? 1024 : 2048 }); night.uGround.value = ground.color; night.uGlow.value = ground.glow;
  const lg = new THREE.BufferGeometry(), across = []; // the far shore and the bridge have lamps too
  for (let i = 0; i < 26; i++) across.push(main[i]); const span = [[-327, -526], [-417, -571], [-720, -712], [-1010, -800]]; for (let i = 0; i < 24; i++) { const u = i / 23 * 3, j = Math.min(2, Math.floor(u)), t = u - j; across.push([lerp(span[j][0], span[j + 1][0], t), lerp(span[j][1], span[j + 1][1], t)]); }
  const pts = [...lamps.map(q => [...here(...q), 1.3 + 1.05, 1]), ...across.map((q, i) => [...here(...q), i < 26 ? 1.1 : 2.1, .8])]; lg.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(p => [p[0], p[2], p[1]]), 3)); lg.setAttribute('k', new THREE.Float32BufferAttribute(pts.map(p => p[3]), 1));
  const bulbs = new THREE.Points(lg, shader({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: night.uLamps },
    vertexShader: `attribute float k;uniform float uPix;varying float vA;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vA=k;gl_Position=projectionMatrix*m;gl_PointSize=clamp(uPix*2.3/-m.z,2.,64.);}`,
    fragmentShader: `varying float vA;uniform float uLamps;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.66,.3)*(exp(-d*d*46.)*2.2+exp(-d*d*7.)*.2)*vA*uLamps,1.);
    #include <colorspace_fragment>
    }` })); bulbs.renderOrder = 4; group.add(bulbs);
  // the bridge to the mainland
  const deck = curved(span, 24, false).map(p => here(...p)), bg = []; for (let i = 1; i < deck.length; i++) { const [a, b] = [deck[i - 1], deck[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[0] - a[0], b[1] - a[1]); bg.push(tinted(put(new THREE.BoxGeometry(1.5, .28, L * 1.04), (a[0] + b[0]) / 2, 1.16, (a[1] + b[1]) / 2, 0, t, 0), '#4b6f9c')); if (i % 2) bg.push(tinted(put(new THREE.BoxGeometry(1.1, 2.4, .35), a[0], 0, a[1], 0, t, 0), '#35568a')); }
  group.add(mesh(merge(bg), edge.material));

  // ---- what every building is doing right now, one pixel each: height, glow, lift, windows
  const N = 128, state = new Float32Array(N * 4), tex = new THREE.DataTexture(state, N, 1, THREE.RGBAFormat, THREE.FloatType); for (let i = 0; i < N; i++) { state[i * 4] = 1; state[i * 4 + 3] = 1; } tex.needsUpdate = true; night.uState.value = tex;
  const terraceTop = 6.8 * TALL;
  return {
    group, heroes, all, land, coast, city, trees, edge, top, bulbs, lamps, far, walls, terrace, shrink, solid: [city, trees, edge, top, bulbs], fine: [trees],
    state, touch() { tex.needsUpdate = true; },
    /** how high the ground is at a place given in metres: people may walk on the terrace between the buildings */
    ground: (x, z) => within([x, z], terrace) ? terraceTop : 1.3,
  };
}

// ---- the painted ground ----------------------------------------------------------
const QUAD = { x: 52, z: -72 }, PITCH = { x: 122, z: -168, u: [.765, .645], v: [-.645, .765] };
export const PATHS = [[[52, -72], [4, -84], [-44, -96]], [[52, -72], [26, -30], [6, 12]], [[52, -72], [96, -34], [128, -2]], [[52, -72], [130, -62], [214, -42]], [[52, -72], [14, -112], [-22, -142]], [[52, -72], [74, -124], [54, -232], [14, -274]], [[14, -274], [-20, -300], [-56, -330]], [[300, -268], [262, -160], [244, -72]], [[120, 96], [128, 170], [122, 262]], [[300, 44], [330, 70], [352, 88]]];
const onLawn = (x, z) => { const dx = x - PITCH.x, dz = z - PITCH.z, a = Math.abs(dx * PITCH.u[0] + dz * PITCH.u[1]), b = Math.abs(dx * PITCH.v[0] + dz * PITCH.v[1]); return (a < 62 && b < 42) || Math.hypot(x - QUAD.x, z - QUAD.z) < 24 || PATHS.some(p => p.some(q => Math.hypot(q[0] - x, q[1] - z) < 8)); };
function paintGround({ shore, land, outline, roads, lamps, size }) {
  const s = size / MAP.size, X = x => (x - MAP.x) * s, Z = z => (z - MAP.z) * s, sheet = () => { const c = document.createElement('canvas'); c.width = c.height = size; return [c, c.getContext('2d')]; };
  const trace = (c, p, close) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(X(q[0]), Z(q[1])) : c.moveTo(X(q[0]), Z(q[1]))); if (close) c.closePath(); }, stroke = (c, p, w, color, close = false, dash = []) => { trace(c, p, close); c.lineWidth = w * s; c.strokeStyle = color; c.setLineDash(dash.map(d => d * s)); c.stroke(); c.setLineDash([]); }, fill = (c, p, color) => { trace(c, p, true); c.fillStyle = color; c.fill(); };
  const field = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [PITCH.x + PITCH.u[0] * u + PITCH.v[0] * v, PITCH.z + PITCH.u[1] * u + PITCH.v[1] * v]), arc = (cx, cz, r, n = 40) => circle(cx, cz, r, n), r = rng(8);
  const [a, x] = sheet(); x.lineJoin = x.lineCap = 'round'; x.fillStyle = '#2f7a68'; x.fillRect(0, 0, size, size);
  // lawns are layers of cut paper as well, so the bands run along the shore
  [[2 * 88, '#37866f'], [2 * 62, '#439478'], [2 * 40, '#54a585'], [2 * 23, '#e6d7ae'], [2 * 17.5, '#4d9b80'], [2 * 11, '#dcc391'], [2 * 4, '#a7b3a6']].forEach(([w, c]) => stroke(x, shore, w, c, true));
  for (let i = 0; i < 70; i++) { const q = [lerp(-280, 440, r()), lerp(-620, 230, r())], w = 9 + r() * 26; x.globalAlpha = .22; fill(x, curved(circle(q[0], q[1], w, 7).map(p => [p[0] + (r() - .5) * w, p[1] + (r() - .5) * w * .7]), 26), r() < .5 ? '#4ba184' : '#276a60'); } x.globalAlpha = 1;
  fill(x, arc(QUAD.x, QUAD.z, 38), '#5cb48b'); stroke(x, arc(QUAD.x, QUAD.z, 38), 5, '#eadfbb', true); PATHS.forEach(p => stroke(x, curved(p, 30, false), 4.6, '#eadfbb')); fill(x, arc(QUAD.x, QUAD.z, 11), '#eadfbb'); fill(x, arc(QUAD.x, QUAD.z, 7), '#3f8f8a');
  // the playing field
  fill(x, field(60, 40), '#2c7d5d'); for (let i = 0; i < 10; i++) if (i % 2) { const u = -52 + i * 10.4; fill(x, [[u, -33], [u + 10.4, -33], [u + 10.4, 33], [u, 33]].map(([p, q]) => [PITCH.x + PITCH.u[0] * p + PITCH.v[0] * q, PITCH.z + PITCH.u[1] * p + PITCH.v[1] * q]), '#368c67'); }
  stroke(x, field(52, 33), 1, '#f2fbef', true); stroke(x, [[0, -33], [0, 33]].map(([p, q]) => [PITCH.x + PITCH.u[0] * p + PITCH.v[0] * q, PITCH.z + PITCH.u[1] * p + PITCH.v[1] * q]), 1, '#f2fbef'); stroke(x, arc(PITCH.x, PITCH.z, 9.2), 1, '#f2fbef', true);
  for (const e of [-1, 1]) stroke(x, [[52 * e, -18], [36 * e, -18], [36 * e, 18], [52 * e, 18]].map(([p, q]) => [PITCH.x + PITCH.u[0] * p + PITCH.v[0] * q, PITCH.z + PITCH.u[1] * p + PITCH.v[1] * q]), 1, '#f2fbef');
  // roads
  for (const [w, c] of [[15, '#c4cfd2'], [10.5, '#33466f']]) roads.forEach((l, i) => stroke(x, l, w, c, !!i)); roads.forEach((l, i) => stroke(x, l, .9, '#f0c45c', !!i, [6, 6]));
  for (const [cx, cz, t] of [[228, 30, 0], [180, 92, .1], [-148, 84, .8], [20, 212, .5], [-150, -224, .9], [60, -302, .5], [330, -288, .8]]) for (let i = -3; i <= 3; i++) stroke(x, [[cx + Math.cos(t) * i * 1.7 - Math.sin(t) * 4, cz + Math.sin(t) * i * 1.7 + Math.cos(t) * 4], [cx + Math.cos(t) * i * 1.7 + Math.sin(t) * 4, cz + Math.sin(t) * i * 1.7 - Math.cos(t) * 4]], .9, '#f3f4ea');
  // buildings press a soft shadow into the ground around them
  x.shadowColor = '#071233'; x.shadowBlur = 11 * s; for (let i = 0; i < 2; i++) land.forEach(b => fill(x, outline(b), '#2f6a63')); x.shadowBlur = 0; land.forEach(b => stroke(x, shrink(outline(b), .92), 1.1, 'rgba(190,232,214,.5)', true, [5, 4]));

  const [g, l] = sheet(); l.fillStyle = '#000'; l.fillRect(0, 0, size, size); l.globalCompositeOperation = 'lighter'; l.lineJoin = 'round';
  land.forEach(b => { const glass = /campuscenter|isc|uhall|jfk/.test(b.k || ''); l.shadowColor = glass ? 'rgba(120,235,225,.85)' : 'rgba(255,176,92,.6)'; l.shadowBlur = (glass ? 22 : 14) * s; fill(l, outline(b), glass ? 'rgba(60,120,116,.5)' : 'rgba(70,44,20,.4)'); }); l.shadowBlur = 0;
  const pool = (px, pz, R, c) => { const q = l.createRadialGradient(X(px), Z(pz), 0, X(px), Z(pz), R * s); q.addColorStop(0, `rgba(${c},.62)`); q.addColorStop(.35, `rgba(${c},.24)`); q.addColorStop(1, `rgba(${c},0)`); l.fillStyle = q; l.fillRect(X(px) - R * s, Z(pz) - R * s, 2 * R * s, 2 * R * s); };
  lamps.forEach(q => pool(q[0], q[1], 20, '255,170,84')); for (const u of [-46, -15, 15, 46]) for (const v of [-37, 37]) pool(PITCH.x + PITCH.u[0] * u + PITCH.v[0] * v, PITCH.z + PITCH.u[1] * u + PITCH.v[1] * v, 40, '205,255,226'); pool(QUAD.x, QUAD.z, 46, '150,245,230');
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; };
  return { color: tex(a), glow: tex(g) };
}
