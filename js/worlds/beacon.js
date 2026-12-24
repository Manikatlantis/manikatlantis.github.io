// UMass Boston at night, in paper: the real campus on its peninsula, a harbor that mirrors it, and the lighthouse that keeps watch over both.
// What a visitor can do here is what Manik's real campus website does: a tour in which the buildings speak, a shuttle to ride, walking routes,
// questions for Harbor, the fishing game and eleven languages.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, clamp, damp, lerp, smooth, ease, json, reduced, beside, shader, glow, NOISE, rng, merge, mesh, tinted, paper } from '../kit.js';
import { night, LENS, here as at } from '../harbor/light.js';
import { createCampus, TWELVE, within } from '../harbor/campus.js';
import { createLighthouse } from '../harbor/lighthouse.js';
import { createWater, MIRROR, MOON } from '../harbor/water.js';
import { createFinder, createTraffic } from '../harbor/routes.js';
import { createShow, SKY } from '../harbor/show.js';
import { createFishing, SPOT } from '../harbor/fishing.js';
import { createSigns, createTag } from '../harbor/signs.js';
import { TOLD } from '../harbor/told.js';

export const palette = { top: '#050a2b', mid: '#0a2358', acc: '#124a7c', low: '#23808f', fog: '#0f3565', sun: '#bcd6ff', hemi: '#7fa8e8', ground: '#14284f', water: '#0a3560', key: 1.25, stars: 2.4, band: .55, bloom: .46, haze: .85, lamps: 1.2, lift: .8, dye: 1 };

const HOME = { p: V(1, 2, -6), theta: .49, phi: 1.33, r: 122 }, TALL = { p: V(5, -9, 2), theta: .72, phi: 1.3, r: 102 }, ORDER = TWELVE.map(t => t[0]);
const TRIP = [[5, 'air'], [9, 'campuscenter', 1.35], [12.6, 'jfk', 1.4], [16, 'home']]; // where the view goes while the figure explains the project on the hands-off tour
const TOOLS = [['tour', 'Campus tour', 'Tour'], ['bus', 'Ride the shuttle', 'Shuttle'], ['grow', '1974 to today', '1974'], ['ask', 'Ask Harbor', 'Harbor'], ['fish', 'Go fishing', 'Fish'], ['show', 'Drone show', 'Drones']];
const ASK = [
  ['Where can I eat?', 'Eat', 'campuscenter', 'In the Campus Center. The windows look out on the harbor.'],
  ['Where do I study?', 'Study', 'healey', 'Healey Library. Take the elevator to the top floor for the best view on campus.'],
  ['Where can I play sports?', 'Sports', 'clark', 'At Clark: a gym, basketball courts, a fitness center and an ice rink.'],
  ['Where do I park?', 'Park', 'garage', 'West Garage. Eight levels, 1,400 spaces.'],
  ['What should I see?', 'Visit', 'jfk', 'The JFK Library, at the very tip of the peninsula. I. M. Pei drew it.'],
  ['What was here before?', 'History', null, 'A landfill. Then, in 1974, a university. Press “1974 to today” and watch it happen.'],
];
// The story of the place. Only the years the real website gives for a building are said; the others rise in between.
const STORY = [
  ['', 'Before 1974, this peninsula was a landfill at the edge of the harbor.', [], 5],
  ['1974', 'The university moves here from downtown Boston.', ['quinn', 'mccormack', 'wheatley', 'healey'], 5.4],
  ['1979', 'The JFK Library opens at the tip.', ['jfk'], 4.2],
  ['2004', 'The Campus Center brings glass, light and a front door.', ['campuscenter', 'clark', 'terrace', 'pump'], 4.4],
  ['2015', 'The Integrated Sciences Complex opens its labs.', ['isc'], 3.8],
  ['2016', 'University Hall follows.', ['uhall'], 3.4],
  ['2018', 'The residence halls open, and students live here.', ['westres', 'eastres', 'garage'], 4.4],
  ['2022', 'I arrive over that bridge, to study computer science and physics.', [], 7.5],
  ['2026', 'I rebuild its website on my own, and graduate summa cum laude.', [], 8],
];

export async function create({ group, S, ui, audio, camera, sky, eng, scene }) {
  const small = eng.tier < 2, data = await json('data/campus.json'), campus = createCampus(data, small), beacon = createLighthouse(), water = createWater({ coast: campus.coast, small, scene, group }), traffic = createTraffic(data, campus, small), find = createFinder(data, campus);
  const show = createShow(), signs = createSigns(), tagA = createTag(), tagB = createTag(), B = campus.all, H = campus.heroes, still = reduced();
  let mode = null, box = null, words = '', step = 0, clock = 0, first = null, second = null, over = null, bare = false;
  const tell = t => { words = t; const s = box?.querySelector('.say'); if (s && s.textContent !== t) s.textContent = t; };
  const fishing = createFishing({ water, audio, tell, party: () => { for (let i = 0; i < 5; i++) setTimeout(() => mode === 'fish' && show.rocket(-30 + i * 14, 26 + (i % 3) * 5, -20 - (i % 2) * 20), i * 260); } });
  group.add(campus.group, beacon.root, traffic.group, show.group, fishing.group, signs.group, tagA.sprite, tagB.sprite); night.uHome.value.copy(group.position);
  const seen = o => o.traverse(c => c.layers.enable(MIRROR)); [...campus.solid, ...beacon.solid, ...traffic.solid, ...show.solid].forEach(seen); sky.key.layers.enable(MIRROR); sky.hemi.layers.enable(MIRROR);

  // ---- the moon belongs to the sky, so it stays far away from every eye; the city has a glow of its own
  const moon = new THREE.Mesh(new THREE.CircleGeometry(96, 64), shader({
    transparent: true, depthWrite: false, uniforms: { uNear: { value: 0 } }, vertexShader: `varying vec2 vP;void main(){vP=position.xy/96.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vP;uniform float uNear,uTime;${NOISE}void main(){float r=length(vP),R=.62;vec3 c=mix(vec3(.96,.93,.82),vec3(.70,.76,.86),smoothstep(.42,.60,fbm(vec3(vP*3.1+4.,1.))));
      for(int i=0;i<9;i++){float k=float(i);vec2 o=vec2(h21(vec2(k,3.)),h21(vec2(k,8.)))-.5;float q=.035+.075*h21(vec2(k,1.)),d=length(vP-o*.95);c*=1.-.16*(1.-smoothstep(q*.86,q,d));c+=.09*(1.-smoothstep(0.,.02,abs(d-q)))*step(vP.y,o.y*.95);}
      float w=fwidth(r)*1.5,disc=(1.-smoothstep(R-w,R+w,r));c*=.93+.1*vnoise(vec3(vP*90.,2.));float halo=exp(-max(0.,r-R)*7.)*.34*(1.-smoothstep(.8,1.,r))+(1.-smoothstep(0.,.012,abs(r-R-.13)))*.10;gl_FragColor=vec4(mix(vec3(.55,.70,1.),c*.86,disc),max(disc,halo)*uNear);
      #include <colorspace_fragment>
    }` })); moon.renderOrder = -98; moon.frustumCulled = false; group.add(moon);
  const dusk = glow('#ff9a4e', 1, 0); dusk.scale.set(330, 74, 1); dusk.position.set(-52, 6, -178); dusk.renderOrder = -5; group.add(dusk);

  // ---- a year written over the harbor, for the story of the place
  const yc = document.createElement('canvas'); yc.width = 1024; yc.height = 384; const yt = new THREE.CanvasTexture(yc); yt.colorSpace = THREE.SRGBColorSpace; const year = new THREE.Mesh(new THREE.PlaneGeometry(48, 18), new THREE.MeshBasicMaterial({ map: yt, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); year.position.set(0, 29, -30); year.visible = false; year.renderOrder = 5; seen(year); group.add(year); let yearOn = 0;
  function writeYear(t) { yearOn = t ? 1 : 0; if (!t) return; const x = yc.getContext('2d'); x.clearRect(0, 0, 1024, 384); x.font = "300px 'Rozha One', serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; const g = x.createLinearGradient(0, 80, 0, 320); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8fd8ff'); x.fillStyle = g; x.fillText(t, 512, 200); yt.needsUpdate = true; }
  // paper caps, thrown on the last day
  const CN = 60, cr = rng(66), caps = new THREE.InstancedMesh(merge([tinted(new THREE.BoxGeometry(1.5, .09, 1.5).translate(0, .32, 0), '#ffffff'), tinted(new THREE.CylinderGeometry(.46, .5, .42, 8).translate(0, .1, 0), '#e6ecf8'), tinted(new THREE.BoxGeometry(.06, .5, .06).translate(.72, .1, .72), '#ffc24a')]), paper('#ffffff', { vc: 1, emissive: '#3a5aa0', ei: .35, scale: .8 }), CN), cap = Array.from({ length: CN }, () => ({ p: V(), v: V(), w: V(cr() * 6 - 3, cr() * 6 - 3, cr() * 6 - 3), a: 0, on: false })); { const T = ['#2f7fe0', '#f7f9ff', '#ffc24a', '#58c9c4'].map(C); for (let i = 0; i < CN; i++) caps.setColorAt(i, T[i % 4]); } caps.visible = false; caps.frustumCulled = false; seen(caps); group.add(caps); const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), one = V(1, 1, 1);
  function toss() { const [x, z] = at(52, -72); caps.visible = true; for (const c of cap) { const a = cr() * TAU, q = cr() * 4.5; c.p.set(x + Math.cos(a) * q, 1.6, z + Math.sin(a) * q); c.v.set(Math.cos(a) * (.6 + cr() * 2.2), 13 + cr() * 9, Math.sin(a) * (.6 + cr() * 2.2)); c.a = -cr() * .7; c.on = true; } }

  // ---- every building has a height, a light and a glow that chase what they are told
  const now = B.map((b, i) => ({ y: .02, v: 0, a: 0, g: 0, l: 0, up: 0, lit: 0, glow: 0, lift: 0, key: b.k, wait: 0 })), byKey = Object.fromEntries(B.map((b, i) => [b.k, now[i]])); let lampsWant = 0, asleep = true, sweep = -1; const A0 = -3.62, A1 = -1.18, PACE = .56;
  // the light reaches the campus from the south and turns north
  const turnTo = B.map(b => { const [x, z] = at(b.x, b.z); let a = Math.atan2(z - LENS.z, x - LENS.x); if (a > 0) a -= TAU; return clamp((a - A0) / PACE, 0, 9); });
  function all(up, lit = up) { for (const n of now) { n.up = up; n.lit = lit; n.glow = n.lift = 0; } lampsWant = up; }
  function snap() { for (const n of now) { n.y = Math.max(.02, n.up); n.v = 0; n.a = n.lit; n.g = n.glow; n.l = n.lift; } night.uLamps.value = lampsWant; put(); }
  function put() { const st = campus.state; now.forEach((n, i) => { st[i * 4] = n.y; st[i * 4 + 1] = n.g; st[i * 4 + 2] = n.l; st[i * 4 + 3] = n.a; }); campus.touch(); }
  function wake(quick) { if (!asleep && sweep < 0) return; const first = asleep; asleep = false; if (quick || still || S.snap) { sweep = -1; all(1); snap(); } else if (first) { sweep = 0; beacon.angle = A0; } }
  function settle(dt) {
    const h = Math.min(dt, .034); let moving = false;
    for (const n of now) { const f = Math.max(.02, n.up) - n.y; n.v += (f * 46 - n.v * 6.4) * h; n.y = Math.max(.015, n.y + n.v * h); if (Math.abs(f) < .002 && Math.abs(n.v) < .01) { n.y = Math.max(.02, n.up); n.v = 0; } n.a = damp(n.a, n.lit * smooth(.35, .95, n.y), 2.6, dt); n.g = damp(n.g, n.glow, 4, dt); n.l = damp(n.l, n.lift, 4, dt); } put(); night.uLamps.value = damp(night.uLamps.value, lampsWant, 1.6, dt); return moving;
  }

  // ---- looking somewhere: the visitor can always turn the view themselves, and then keeps it
  const fit = () => innerWidth / innerHeight < .8 ? 1.42 : innerWidth / innerHeight < 1.2 ? 1.2 : 1, view = { target: HOME.p.clone(), r: beside() ? HOME.r : 112, theta: HOME.theta, phi: HOME.phi, min: 14, max: 178, maxPhi: 1.52, circle: 70, ch: 26, drift: 0 }; let glide = null, trip = -1, far = false;
  function look(p, r, theta, phi, k = 1.5) { glide = { p: p.clone(), r: r * fit(), theta, phi, k, free: false }; if (still) { view.target.copy(p); Object.assign(S.orb, { r: glide.r, theta, phi }); } }
  const goHome = () => { const h = beside() ? HOME : TALL; Object.assign(view, { r: h.r, theta: h.theta, phi: h.phi }); look(h.p, h.r, h.theta, h.phi); };
  const cut = secs => { S.cam.from.copy(camera.position); S.cam.fromQ.copy(camera.quaternion); S.cam.k = 0; S.cam.dur = secs; }; // when the camera changes hands
  // The side of a building from which the fewest walls are in the way, as close as possible to where the visitor already looks from.
  function sideOf(h, r, phi) { let best = 0, bs = 1e9; const now = S.orb.theta; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, cx = h.x + Math.sin(a) * r * Math.sin(phi), cz = h.z + Math.cos(a) * r * Math.sin(phi), cy = h.top * .5 + r * Math.cos(phi); let s = 0; for (const b of B) { if (b.id === h.id) continue; const [x, z] = at(b.x, b.z), dx = cx - h.x, dz = cz - h.z, u = clamp(((x - h.x) * dx + (z - h.z) * dz) / (dx * dx + dz * dz)), d = Math.hypot(h.x + dx * u - x, h.z + dz * u - z), y = lerp(h.top * .45, cy, u); if (u > .02 && d < 5.5 && b.h * .187 > y - 1) s += (5.5 - d) * .5; } let t = ((a - now + Math.PI * 5) % TAU) - Math.PI; const s0 = Math.abs(((a - .74 + Math.PI * 5) % TAU) - Math.PI); s += Math.abs(t) * .5 + s0 * .35; if (s < bs) { bs = s; best = a; } } return best; }
  const above = (h, up = 2.4) => V(h.x, h.top * now[h.id].y + up, h.z);
  function focus(k, close = 1) { const h = H[k], r = (30 + h.top * 1.15) * close, phi = 1.12; look(V(h.x, h.top * .42 + 1, h.z), r, sideOf(h, r, phi), phi, 1.35); beacon.aim(h); }
  function spot(k) { for (const n of now) { n.lit = k ? .42 : 1; n.glow = n.lift = 0; } if (k) { const n = byKey[k]; n.lit = 1; n.glow = 1; n.lift = .5; } lampsWant = k ? .55 : 1; for (const [q, m] of signs.emblems) m.userData.on = q === k; if (k) signs.emblem(k).userData.on = true; }

  // ---- modes
  function paint() {
    if (!box) return; const long = innerWidth > 600, b = (id, t, on) => `<button data-m="${id}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${t}</button>`, had = box.contains(document.activeElement);
    box.innerHTML = `<span class="say" aria-live="polite"></span>` + ({ tour: () => b('prev', 'Back') + b('fwd', 'Next building') + b('end', 'End the tour'), bus: () => b('end', 'Get off here'), grow: () => b('end', 'Stop the story'), ask: () => ASK.map((q, i) => b('q' + i, long ? q[0] : q[1], i === step)).join('') + b('end', 'Done'), fish: () => b('cast', 'Cast') + b('end', 'Stop fishing'), show: () => b('end', 'End the show'), walk: () => b('end', 'Clear the route') }[mode] || (() => TOOLS.map(t => b(t[0], long ? t[1] : t[2])).join('')))();
    box.querySelector('.say').textContent = words; box.querySelectorAll('button').forEach(e => e.onclick = () => press(e.dataset.m)); if (had) box.querySelector('button').focus({ preventScroll: true });
  }
  const rest = () => 'Tap a building to meet it.' + (innerWidth > 600 ? ' Tap a second one to walk there.' : '');
  function end(quiet) {
    const was = mode; if (!was) return; mode = null; audio.unspeak(); S.telling = false; writeYear(''); show.stop(); fishing.open(false); traffic.show(null); tagA.say(''); tagB.say(''); beacon.aim(null); spot(null); all(1); traffic.ride.speed = 3.4; first = second = null; if (was === 'bus') cut(2.4); if (bare) { bare = false; ui.shut(false); } if (quiet) return; goHome(); words = rest(); paint();
  }
  function clearView(only) { if (!(only && beside()) && ui.panelOpen()) { bare = true; ui.shut(true); } }
  function press(m) {
    S.ctx.guide?.hush(); wake(true); if (m === 'end') return end();
    if (m === 'fwd' || m === 'prev') return stop((step + (m === 'fwd' ? 1 : ORDER.length - 1)) % ORDER.length); if (m === 'cast') return void fishing.key(' '); if (m[0] === 'q' && mode === 'ask') return answer(+m.slice(1));
    end(true); mode = m; clock = 0; step = 0; clearView(true); // a small screen needs all of its height for this
    if (m === 'tour') { words = ''; paint(); stop(0); }
    if (m === 'bus') { words = `All aboard. Next stop: ${traffic.ride.name}.`; traffic.ride.speed = 4.6; clearView(); yaw = 0; cut(2.8); audio.note(5, .2); audio.note(7, .16); paint(); }
    if (m === 'grow') { step = -1; clearView(); all(0); for (const n of now) n.lit = 0; words = ''; look(V(0, 9, -8), 126, .3, 1.4, 1); paint(); }
    if (m === 'ask') { step = -1; words = 'On the real site, Harbor is an AI you can ask anything. Here it knows these six.'; look(V(LENS.x - 8, 11, LENS.z - 4), 44, .62, 1.38); beacon.hello(); paint(); audio.chime(3); }
    if (m === 'fish') { fishing.open(true); look(V(SPOT.x, 1.5, SPOT.z - 2), 37, .74, 1.17); paint(); }
    if (m === 'show') { words = '840 lights are taking off from the playing field.'; paint(); clearView(); look(V(0, 17, -8), beside() ? 150 : 160, .92, 1.495, 1.1); show.start(.92, drawn).catch(() => { if (mode === 'show') { end(); tell('The drones could not take off this time. Try again in a moment.'); } }); audio.hit(60, .3); }
  }
  // the tour: one building after the other, in its own words from the real website
  function stop(i) { step = i; clock = 0; const k = ORDER[i]; focus(k); spot(k); tagA.say(H[k].name, above(H[k], 5.6)); words = TOLD[k].say[0][1]; tell(words); audio.unspeak(); audio.speak('campus/' + k, () => mode === 'tour' && step === i && S.at === 'beacon' ? clock : -1).catch(() => { }); audio.note(i % 5 + 3, .16); const n = ORDER[i + 1]; if (n) audio.fetchVoice('campus/' + n); }
  function answer(i) { step = i; const [, , k, t] = ASK[i]; paint(); tell(t); if (k) { focus(k, 1.2); spot(k); tagA.say(H[k].name, above(H[k], 5.6)); audio.note(4 + i, .22); } else { spot(null); tagA.say(''); beacon.aim(null); look(HOME.p, 120, .5, 1.25); audio.note(1, .24); } }
  function drawn(name) { if (mode !== 'show') return; if (name === 'end') { tell('And everybody flies home.'); setTimeout(() => mode === 'show' && end(), 3400); return; } const t = show.tongues[name]; if (t) { const i = Object.keys(show.tongues).indexOf(name); tell(`Welcome, in ${t}. The real site speaks it too.`); audio.note(2 + i % 8, .26, (i - 5) / 7); audio.bell(audio.degree(4 + i % 6), .05, .1); } else { const s = { lighthouse: 'Beacon, the lighthouse of the real website.', umb: 'UMass Boston, my university.', cap: 'For everybody who graduated here.', bird1: 'And my paper bird.' }[name]; if (s && words !== s && !(name === 'bird1' && words.startsWith('And my'))) { tell(s); audio.chime(4); } } }
  function chapter(i) {
    step = i; clock = 0; if (i >= STORY.length) { tell('Fifty-two years in one minute.'); writeYear(''); return; } const [y, t, up] = STORY[i]; tell(t); writeYear(y); up.forEach((k, j) => { const n = byKey[k]; if (n) { n.wait = .3 + j * .45; n.next = true; } });
    if (i) { audio.note(i + 1, .3); audio.bell(audio.degree(i + 3), .07, .12); } if (i === 1) lampsWant = .45; if (i === 2 || i === 3) now.forEach((n, j) => { if (!n.key && (j % 2 ? 2 : 3) === i) { n.wait = .4 + (j % 13) * .22; n.next = true; } }); if (i === 6) lampsWant = .8;
    if (y === '2022') { const r = find({ p: [[-262, -500], [-250, -500], [-250, -488], [-262, -488]] }, H.campuscenter); traffic.show(r); look(V(-8, 5, -22), 96, .95, 1.22, .9); }
    if (y === '2026') { traffic.show(null); all(1); look(V(0, 9, -8), 122, .9, 1.42, .9); setTimeout(() => { if (mode !== 'grow') return; toss(); audio.chime(7); for (let j = 0; j < 7; j++) setTimeout(() => { if (mode === 'grow') { show.rocket(-34 + (j * 23) % 66, 24 + (j * 7) % 15, -34 + (j * 11) % 30); audio.hit(64 - j * 2, .22); } }, 500 + j * 520); }, 900); }
  }
  // ---- tapping buildings
  const plane = new THREE.Plane(V(0, 1, 0), 0), hp = V(), ro = V();
  function pick(ray) { // walks along the ray until it is inside a building that is tall enough
    ro.copy(ray.origin).sub(group.position); const d = ray.direction, a = d.x * d.x + d.z * d.z, b = ro.x * d.x + ro.z * d.z, c = ro.x * ro.x + ro.z * ro.z - 68 * 68; const disc = b * b - a * c; if (disc < 0) return null; const q = Math.sqrt(disc); let t = Math.max(0, (-b - q) / a); const t1 = (-b + q) / a;
    for (; t < t1; t += .6) { const x = ro.x + d.x * t, y = ro.y + d.y * t, z = ro.z + d.z * t; if (y < 1.2) return null; if (y > 13) continue; for (const k of ORDER) { const h = H[k]; if (Math.abs(h.x - x) > 11 || Math.abs(h.z - z) > 11 || y > h.top + .6) continue; const m = [x / .11 + 60, z / .11 - 90]; if (within(m, campus.shrink(h.p, 1.05))) return h; } } return null;
  }
  function hover(h) { if (h === over) return; if (over && mode !== 'tour' && mode !== 'ask') now[over.id].glow = over === first || over === second ? 1 : 0; over = h; if (h && mode !== 'tour' && mode !== 'ask') { now[h.id].glow = 1; if (!first) tagA.say(h.name, above(h)); } else if (!h && !first && !mode) tagA.say(''); }
  function choose(h) {
    S.ctx.guide?.hush(); audio.note(3 + h.i % 6, .26);
    if (mode === 'tour') return stop(h.i); if (mode === 'walk') { const f = second ? second : first; now[first.id].glow = 0; if (second) now[second.id].glow = 0; first = f; second = null; traffic.show(null); tagB.say(''); }
    if (!first || first === h) { mode = 'walk'; first = h; second = null; now.forEach(n => n.glow = 0); now[h.id].glow = 1; tagA.say(h.name, above(h)); tagB.say(''); words = `${h.name}. ${h.fact} Tap another building to walk there.`; beacon.aim(h); look(V(h.x * .7, 4, h.z * .7 - 2), 78, S.orb.theta, 1.12); return paint(); }
    second = h; const r = find(first, h); for (const n of now) n.glow = 0; now[first.id].glow = now[h.id].glow = 1; tagA.say(first.name, above(first)); tagB.say(h.name, above(h)); traffic.show(r); beacon.aim(h);
    words = r ? `From ${first.name} to ${h.name}: ${Math.max(10, Math.round(r.metres / 10) * 10)} meters, about ${r.minutes === 1 ? 'one minute' : r.minutes + ' minutes'} on foot.` : 'I could not find a way there.'; look(V((first.x + h.x) / 2, 3, (first.z + h.z) / 2), 44 + Math.hypot(first.x - h.x, first.z - h.z) * .9, S.orb.theta, 1.0); paint();
  }

  // ---- riding along
  let yaw = 0; const rp = V(), rl = V(), rq = new THREE.Quaternion(), up = V(0, 1, 0), eye = V(), v = V(), w = V();
  return {
    r: 82, view, gemAt: V(-14, 52, -34), campus, beacon, water, traffic, show, fishing, night,
    reach: p => Math.hypot(p.x - group.position.x, (p.y - group.position.y) * .45, p.z - group.position.z),
    sway: () => sway, get mode() { return mode; }, skip: () => { wake(true); }, press, choose: k => choose(H[k]), find, state: () => ({ mode, step, words, clock }),
    enter() { goHome(); view.target.copy(glide.p); Object.assign(S.orb, { theta: glide.theta, phi: glide.phi, r: glide.r }); trip = -1; clock = 0; words = rest(); if (asleep) wake(false); show.load().catch(() => { }); },
    leave() { end(true); hover(null); box = null; glide = null; }, tools(el) { box = el; if (!words) words = rest(); paint(); },
    key(k, down) { if (!down) return false; if (k === 'escape' && mode) { end(); return true; } if (mode === 'fish') return fishing.key(k); if (mode === 'tour' && (k === 'arrowright' || k === 'arrowleft')) { press(k === 'arrowright' ? 'fwd' : 'prev'); return true; } return false; },
    pointer(type, ray) {
      if (type === 'down' || type === 'up' || type === 'drag' || mode === 'bus' || mode === 'show' || mode === 'grow') return false; plane.constant = -group.position.y;
      if (mode === 'fish') { const h = ray.ray.intersectPlane(plane, hp); if (!h) return false; const ok = fishing.point(type, h.x - group.position.x, h.z - group.position.z); document.body.style.cursor = Math.hypot(h.x - group.position.x - SPOT.x, h.z - group.position.z - SPOT.z) < 16 ? 'crosshair' : ''; return ok; }
      const h = pick(ray.ray); if (type === 'move') { hover(h); document.body.style.cursor = h ? 'pointer' : ''; } else if (h) { choose(h); return true; }
      const q = !h && ray.ray.intersectPlane(plane, hp); if (q) { const x = q.x - group.position.x, z = q.z - group.position.z; if (type === 'tap' || Math.hypot(x - w.x, z - w.z) > 3.2) { w.set(x, 0, z); if (Math.hypot(x, z + 30) < 150) { water.touch(x, z); if (type === 'tap') audio.note(2 + Math.floor(Math.hypot(x, z) / 14) % 9, .16, x / 80); } } } return false;
    },
    camera(dt, cam) { // the seat behind the shuttle; everywhere else the visitor has the camera
      if (mode !== 'bus') return null; const R = traffic.ride, L = traffic.loop, O = S.orb, e = 1 - Math.exp(-7 * dt); yaw += O.vt * e; O.vt *= 1 - e; O.vp *= 1 - e; O.vr = 0; if (Math.abs(O.vt) < .001) yaw = damp(yaw, 0, .4, dt);
      const tall = innerWidth < innerHeight; L.get(R.d - (tall ? 6.2 : 5.4), v); v.y += 2.75; L.get(R.d + (tall ? .4 : 4.5), w); w.y += tall ? .7 : 1.1; if (yaw) { w.sub(v).applyAxisAngle(up, yaw).add(v); } const k = clock < .1 ? 1 : 1 - Math.exp(-(tall ? 5 : 3.2) * dt); rp.lerp(v, k); rl.lerp(w, k); cam.pos.copy(rp).add(group.position); m4.lookAt(rp, rl, up); cam.q.setFromRotationMatrix(m4); return { fov: innerWidth < innerHeight ? 72 : 56 };
    },
    update(t, dt, near, here, dist) {
      eye.copy(camera.position).sub(group.position); const map = S.mode === 'map', close = map ? 0 : smooth(330, 210, dist); clock += dt;
      // the night belongs to the harbor alone, even when the eye is far out at sea
      const hold = here ? 9 * Math.exp(Math.min(4, Math.pow(dist / 175, 2))) : S.mode === 'fly' && dist < 190 ? 1.6 : .22; sway = S.snap ? hold : damp(sway, hold, here ? 1.6 : 1, dt);
      if (asleep && (map || here || (S.mode === 'fly' && dist < 172))) wake(map); if (sweep >= 0) { sweep += dt; B.forEach((b, i) => { const n = now[i]; if (!n.up && sweep > turnTo[i]) { n.up = n.lit = 1; if (H[b.k] && here) audio.note(H[b.k].i % 8 + 2, .17, clamp(H[b.k].x / 50, -1, 1)); } }); lampsWant = smooth(.2, (A1 - A0) / PACE, sweep); if (sweep > (A1 - A0) / PACE + .3) { sweep = -1; all(1); } }
      for (const n of now) if (n.next && (n.wait -= dt) < 0) { n.next = false; n.up = n.lit = 1; if (H[n.key]) audio.hit(70 + H[n.key].i * 4, .22); } settle(dt);
      // the view sways a little around its place instead of turning away from it
      const O = S.orb, swing = reduced() ? 0 : .045 * Math.sin(t * .17); if (glide && here && mode !== 'bus') { const k = 1 - Math.exp(-glide.k * dt); view.target.lerp(glide.p, k); if (Math.abs(O.vt) + Math.abs(O.vp) + Math.abs(O.vr) > .004) glide.free = true; if (!glide.free) { O.r = lerp(O.r, glide.r, k); O.phi = lerp(O.phi, glide.phi, k); O.theta += (((glide.theta + swing - O.theta + Math.PI * 5) % TAU) - Math.PI) * k; } else if (!reduced()) O.theta += .045 * .17 * Math.cos(t * .17) * dt; }
      if (here && S.tour && !mode) { const i = TRIP.findLastIndex(q => clock > q[0]); if (i !== trip) { trip = i; const q = TRIP[i]; if (H[q?.[1]]) { focus(q[1], q[2]); tagA.say(H[q[1]].name, above(H[q[1]])); } else { tagA.say(''); beacon.aim(null); if (q?.[1] === 'air') look(V(2, 3, -14), 86, .34, 1.19, 1); if (q?.[1] === 'home') { goHome(); beacon.hello(); } } } }
      if (here && mode) {
        if (mode === 'tour') { const T = TOLD[ORDER[step]], s = T.say.findLast(q => clock >= q[0] - .1); if (s) tell(s[1]); S.telling = clock < T.len; if (clock > T.len + 1.1) { if (step < ORDER.length - 1) stop(step + 1); else { end(); tell('That was all twelve. On the real site you fly this tour in 3D satellite pictures.'); } } }
        if (mode === 'bus') { const R = traffic.ride; if (R.arrived) { tell(`Here we are: ${R.arrived}.`); audio.note(6, .2); audio.note(4, .18); } else if (R.wait <= 0 && R.v > 1 && !words.startsWith('Next')) tell(`Next stop: ${R.name}.`); }
        if (mode === 'grow') { if (step < 0 ? clock > .9 : step < STORY.length ? clock > STORY[step][3] : clock > 3.2) step >= STORY.length ? (end(), tell('Fifty-two years in one minute.')) : chapter(step + 1); O.theta += dt * .02; }
        if (mode === 'show') show.face(O.theta);
      }
      beacon.update(t, dt, eye, here, sweep >= 0 ? PACE : .2); traffic.group.visible = !map && dist < 330; if (far !== (dist > 420 && !map)) { far = !far; for (const m of campus.fine) m.visible = !far; campus.city.castShadow = !far; } if (traffic.group.visible) traffic.update(t, dt, dist < 210, night.uLamps.value); show.update(t, dt); fishing.update(t, dt, camera);
      year.visible = year.material.opacity > .01 || yearOn > 0; if (year.visible) { year.material.opacity = damp(year.material.opacity, yearOn * .95, 3, dt); year.rotation.y = O.theta; }
      if (caps.visible) { let any = false; cap.forEach((c, i) => { if (c.on) { c.a += dt; if (c.a > 0) { c.v.y -= 9.5 * dt; c.v.multiplyScalar(1 - .35 * dt); c.p.addScaledVector(c.v, dt); if (c.p.y < 1.5 && c.v.y < 0) { c.p.y = 1.5; c.on = c.a < 6; c.v.set(0, 0, 0); } } any = true; } const spin = c.p.y > 1.6 ? c.a : 0; m4.compose(c.p, q4.setFromEuler(e4.set(c.w.x * spin, c.w.y * spin, c.w.z * spin)), one.setScalar(c.on ? smooth(-.1, .1, c.a) : 0)); caps.setMatrixAt(i, m4); }); one.setScalar(1); caps.instanceMatrix.needsUpdate = true; if (!any) caps.visible = false; }
      for (const [k, m] of signs.emblems) { m.userData.s = damp(m.userData.s ?? 0, m.userData.on ? 1 : 0, 5, dt); m.visible = m.userData.s > .02; if (m.visible) { m.position.copy(above(H[k], 3.1)); m.position.y += Math.sin(t * 1.6) * .25; m.scale.setScalar(m.userData.s * 1.7); m.rotation.y = O.theta + Math.sin(t * .9) * .7; } }
      tagA.update(dt, camera, eye); tagB.update(dt, camera, eye);
      water.uNames.value = damp(water.uNames.value, mode === 'fish' ? .1 : 1, 2, dt);
      water.uSeen.value = eng.tier > 0 && dist < 330 && !map ? damp(water.uSeen.value, 1, 3, dt) : 0;
      moon.visible = dusk.visible = close > .01; moon.material.uniforms.uNear.value = close; dusk.material.opacity = close * .34; moon.position.copy(eye).addScaledVector(MOON, 1500); moon.quaternion.copy(camera.quaternion);
    },
  };
}
let sway = .22; // how much of the sky follows this place
