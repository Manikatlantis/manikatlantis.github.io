// How the figure holds itself, and how it gets from one way of sitting, standing or flying to the next.
// A pose only says where the hips, feet and hands want to be. Every value follows on a spring of its own, so weight arrives late, hands
// overshoot a little, and no pose ever snaps into another. Knees and elbows are worked out from there (js/me.js).
import * as THREE from '../vendor/three.module.js';
import { V, clamp, lerp } from './kit.js';

const N = 12 + 2 * 9 + 2 * 16, LEG = i => 12 + i * 9, ARM = i => 30 + i * 16; // hips 6, back 3, head 3, then per leg: place, turn, knee; per arm: place, palm, elbow, fingers, grip
export const GROUND = -.1, ANKLE = .685;

// Hands, written for the arm on the right of the picture; the other one mirrors it. Measured from the chest, so they move along with it.
// t: where the hand is, n: where the palm looks, pole: where the elbow points
export const HANDS = {
  knee: { t: [2.35, 1.22, 1.62], n: [-.1, -1, .25], curl: .35, flex: .15 },
  open: { t: [2, 1.88, 1.85], n: [-.2, 1, .12], curl: .24, flex: -.05 },
  low: { t: [2, 1.6, 2.05], n: [-.3, .95, .1], curl: .28 },
  heart: { t: [.75, 2.2, 1.45], n: [0, 0, -1], curl: .2, pole: [1, -.7, .1] },
  one: { t: [2.35, 3.3, 1.7], n: [-.1, 0, 1], curl: 1.7, point: 1, pole: [1, -.8, -.2] },
  point: { t: [3.75, 2.75, 1.5], n: [0, -.6, .8], curl: 1.7, point: 1, pole: [.4, -1, -.3] },
  wave: { t: [2.95, 4.15, 1], n: [0, 0, 1], curl: .08, pole: [1, -.8, -.1] },
  cheer: { t: [3.15, 4.35, .5], n: [0, 0, 1], curl: .12, pole: [1, -.6, -.1] },
  show: { t: [3.85, 2.95, .95], n: [-.1, .8, .55], curl: .12, flex: -.25, pole: [.5, -1, -.2] }, // an open hand towards the project
  side: { t: [2.2, .22, .35], n: [-1, .05, .1], curl: .5, pole: [.6, -.2, -1] },
  hip: { t: [1.5, .62, .35], n: [-.7, -.2, -.6], curl: .5, flex: .3, pole: [1, 0, -.5] },
  wide: { t: [4.3, 3.05, .1], n: [0, -1, .15], curl: .1, flex: -.1, pole: [.2, -1, -.4] },
  back: { t: [2.6, 1.1, -2.1], n: [.2, .3, -1], curl: .15, pole: [.6, .3, -1] },
  chin: { t: [.62, 3.72, 1.12], n: [-.35, .9, -.1], curl: .75, flex: -.5, pole: [.55, -1, .1] },
  nape: { t: [.75, 5.0, -1.95], n: [-.2, .1, 1], curl: .5, pole: [1, .35, -.1] },
  belly: { t: [.55, 1.15, 1.2], n: [0, 0, -1], curl: .3, pole: [1, -.5, -.2] },
  fold: { t: [-.65, 1.95, 1.42], n: [0, -.1, -1], curl: .3, pole: [1, -.35, .35] },
  up: { t: [1.5, 5.5, .2], n: [-.2, 0, 1], curl: .15, pole: [1, 0, -.2] },
  pad: { t: [.62, 1.75, 2.25], n: [-1, .1, .1], curl: .9, pole: [.9, -.8, -.1] },
  fists: { t: [1.35, 2.5, 1.9], n: [-.8, 0, -.4], curl: 1.7, pole: [.8, -1, -.1] },
};

/** the springs: f is how fast, z how much it settles, r how eagerly it starts (y + 2z/w y' + y''/w² = x + r z/w x') */
function spring(n) {
  const y = new Float64Array(n), v = new Float64Array(n), last = new Float64Array(n); let first = true;
  return { y, v,
    snap(x) { y.set(x); last.set(x); v.fill(0); first = false; },
    step(x, dt, f, z, r) {
      if (first) return this.snap(x); const w = 2 * Math.PI * f, k1 = z / (Math.PI * f), k3 = r * z / w; let k2 = 1 / (w * w); k2 = Math.max(k2, dt * dt / 2 + dt * k1 / 2, dt * k1); if (dt <= 0) return;
      for (let i = 0; i < n; i++) { const xd = (x[i] - last[i]) / dt; last[i] = x[i]; y[i] += dt * v[i]; v[i] += dt * (x[i] + k3 * xd - y[i] - k1 * v[i]) / k2; }
    }
  };
}

export function createMoves(me) {
  const goal = new Float64Array(N), S = spring(N), R = me.REST, T = me.turn, e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), qh = new THREE.Quaternion(), p = V(), g = V();
  let turnBy = T, face = 0, root = 0, side = 1; // face: turned this far away from where the ground points, as when sitting backwards on the bird; root: how the ground itself is turned; side: -1 on the right of the screen
  const put = (at, ...v) => { for (let i = 0; i < v.length; i++) goal[at + i] = v[i]; };
  // ---- the words poses are written in --------------------------------------
  // hips: where the belt is; tilt forward, turn, lean. Feet and grips are measured on the ground under the hips, turned like the hips.
  const o = {
    hips(x, y, z, tilt = 0, turn = 0, lean = 0) { turnBy = T + turn + face; put(0, x, y, z, tilt, turnBy, lean); },
    seen(y) { return y * side - T - root; }, get side() { return side; }, // a turn measured from the visitor, towards the project
    back(tilt = 0, turn = 0, lean = 0) { put(6, tilt, turn, lean); }, head(nod = 0, turn = 0, lean = 0) { put(9, nod, turn, lean); },
    foot(i, x, y, z, turn = 0, tip = 0, roll = 0, kx = 0, ky = 0, kz = 1) { const c = Math.cos(turnBy), s = Math.sin(turnBy), at = LEG(i); put(at, goal[0] + x * c + z * s, y, goal[2] - x * s + z * c, turnBy + turn, tip, roll, kx * c + kz * s, ky, -kx * s + kz * c); },
    hand(i, name, d) { const P = typeof name === 'string' ? HANDS[name] : name, s = me.arms[i].s, at = ARM(i), l = P.pole || [1, -.6, -.5]; put(at, P.t[0] * s + (d?.[0] || 0) * s, P.t[1] + (d?.[1] || 0), P.t[2] + (d?.[2] || 0), P.n[0] * s, P.n[1], P.n[2], l[0] * s, l[1], l[2], P.curl || 0, P.flex || 0, P.point || 0); goal[at + 15] = 0; },
    // a hand that holds on to something that does not move with the chest: the cloud, a knee, the neck of the bird
    grip(i, x, y, z, P = {}) { const s = me.arms[i].s, at = ARM(i), n = P.n || [0, -1, .2], l = P.pole || [1, -.3, -.8], c = Math.cos(turnBy), k = Math.sin(turnBy); put(at, goal[at], goal[at + 1], goal[at + 2], n[0] * s, n[1], n[2], l[0] * s, l[1], l[2], P.curl ?? .3, P.flex || 0, P.point || 0, goal[0] + x * c + z * k, y, goal[2] - x * k + z * c); goal[at + 15] = 1; }
  };
  const P = poses(o, R);
  // ---- from numbers to bones -----------------------------------------------
  const inHips = v => v.sub(me.hips.position).applyQuaternion(qh), inv = new THREE.Matrix4();
  function apply(add = NOTHING) {
    const y = S.y; me.hips.position.set(y[0] + add.x, y[1] + add.y, y[2]); me.hips.rotation.set(y[3] + add.tilt, y[4], y[5] + add.lean); me.spine.rotation.set(y[6] + add.bend, y[7] + add.twist, y[8]);
    qh.copy(me.hips.quaternion).invert();
    me.legs.forEach((l, i) => { const a = LEG(i); inHips(l.t.set(y[a], y[a + 1] + (add.feet?.[i] || 0), y[a + 2])); l.pole.set(y[a + 6], y[a + 7], y[a + 8]).applyQuaternion(qh); l.q.copy(qh).multiply(q.setFromEuler(e.set(y[a + 4], y[a + 3], y[a + 5]))); me.step(l); });
    me.root.updateWorldMatrix(true, false); me.hips.updateMatrix(); me.spine.updateMatrix(); me.torso.updateMatrix(); me.frame.updateMatrix(); inv.multiplyMatrices(me.hips.matrix, me.spine.matrix).multiply(me.torso.matrix).multiply(me.frame.matrix).invert(); // from the ground to the chest
    me.arms.forEach((h, i) => { const a = ARM(i), w = clamp(y[a + 15]); h.t.set(y[a], y[a + 1], y[a + 2]); if (add.hands) h.t.add(add.hands[i]); if (w > .001) h.t.lerp(g.set(y[a + 12], y[a + 13], y[a + 14]).applyMatrix4(inv), w); h.n.set(y[a + 3], y[a + 4], y[a + 5]); h.pole.set(y[a + 6], y[a + 7], y[a + 8]); h.curl = y[a + 9]; h.flex = y[a + 10]; h.point = clamp(y[a + 11]); if (w > .5) { p.copy(h.t); } me.bend(h); });
  }
  return {
    P, o, goal, spring: S, head: S.y.subarray ? S.y.subarray(9, 12) : null, at: LEG, arm: ARM,
    /** name of the pose, time; k.hands: names from HANDS where the pose leaves a hand free, k.face, and what a pose asks for itself */
    aim(name, t = 0, k = {}) { goal.fill(0); face = k.face || 0; root = k.root || 0; side = k.side || 1; (P[name] || P.lotus)(t, k); if (k.hands) for (const i of [0, 1]) if (HANDS[k.hands[i]] && !P[name]?.keep?.[i]) o.hand(i, k.hands[i]); if (!goal[ARM(0) + 15]) keepGrip(0); if (!goal[ARM(1) + 15]) keepGrip(1); },
    step(dt, f = 2, z = .78, r = .4) { const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) S.step(goal, dt / n, f, z, i ? 0 : r / n); },
    snap() { S.snap(goal); }, apply,
    kick(i, v) { S.v[i] += v; }
  };
  function keepGrip(i) { const a = ARM(i); for (let k = 12; k < 15; k++) goal[a + k] = S.y[a + k]; } // a hand that lets go leaves from where it held on
}
const NOTHING = { x: 0, y: 0, tilt: 0, lean: 0, bend: 0, twist: 0 };

function poses(o, R) {
  const { hips, back, head, foot, hand, grip, seen } = o, sin = Math.sin, G = GROUND + ANKLE + .1; // a flat foot has its ankle here
  const both = (f) => { f(0, -1); f(1, 1); };
  const P = {
    // ---- sitting -----------------------------------------------------------
    lotus() { hips(R.x, R.y, R.z); back(); head(); foot(0, -.42, .2, 1.72, 1.15, .15, .55, -1, .22, .35); foot(1, .5, .22, 1.3, -1.15, .15, -.55, 1, .22, .35); hand(0, 'knee'); hand(1, 'knee'); },
    edge(t) { // on the rim of the cloud, legs swinging
      hips(0, .72, .1, .06); back(.02); both((i, s) => { const w = sin(t * 2.1 + i * 2.6), k = .5 + .5 * sin(t * .31); foot(i, .92 * s, -1.05 + Math.abs(w) * .06, 1.75 + w * .42 * k, .12 * s, .42 - w * .42 * k, 0, .05 * s, .5, 1); });
      grip(0, -1.72, .12, .55, EDGE); grip(1, 1.72, .12, .55, EDGE);
    },
    knee(t) { // one knee up, an arm resting on it
      hips(-.05, .62, -.35, -.12, .1); back(.1, -.12); foot(0, -.55, .2, 1.5, 1.2, .15, .55, -1, .2, .4); foot(1, .85, G - .1, 1.25, .18, 0, 0, .12, 1, .35);
      grip(1, .95, 2.42, 1.75, { n: [0, -.7, .7], curl: .35, flex: .7, pole: [1, .1, -.3] }); grip(0, -1.75, .1, -.55, { n: [.1, -1, -.1], curl: .15, flex: -1.0, pole: [.5, .2, -1] });
    },
    hug() { // small and quiet: arms around the knees
      hips(0, .62, -.6, .16); back(.34); head(.3); both((i, s) => foot(i, .5 * s, G - .1, 1.12, .06 * s, 0, 0, .1 * s, 1, .35)); grip(0, -.35, 1.95, 1.62, HUG); grip(1, .35, 1.75, 1.7, HUG);
    },
    // ---- standing ----------------------------------------------------------
    stand(t) { const w = sin(t * .34); hips(.14 * w, 4.36, 0, 0, 0, -.035 * w); back(0, 0, .05 * w); foot(0, -.78, G, .02, -.24, 0, 0, -.1); foot(1, .84, G, .3, .34, 0, 0, .16); hand(0, 'side'); hand(1, 'side'); },
    cool() { hips(-.2, 4.3, 0, -.03, .1, .07); back(-.02, 0, -.09); foot(0, -.62, G, 0, -.2, 0, 0, -.1); foot(1, .98, G, .42, .5, 0, 0, .3); hand(0, 'hip'); hand(1, 'side'); },
    folded(t) { hips(.1, 4.34, 0, -.03, 0, -.03); back(-.04); foot(0, -.75, G, .1, -.26, 0, 0, -.1); foot(1, .85, G, .1, .3, 0, 0, .12); hand(0, 'fold'); hand(1, { ...FOLD2 }); },
    tiptoe() { hips(0, 4.72, .1, -.05); back(-.08); head(-.12); both((i, s) => foot(i, .5 * s, G + .34, 0, .15 * s, .55)); hand(0, 'up'); hand(1, 'up'); },
    lean(t) { hips(0, 3.85, -.75, .62, 0, 0); back(.12); head(-.42); both((i, s) => foot(i, .95 * s, G, .1, .28 * s, 0, 0, .3 * s)); grip(0, -.98, 2.55, .85, KNEE); grip(1, .98, 2.55, .85, KNEE); }, // hands on the knees, a closer look
    // ---- lying -------------------------------------------------------------
    belly(t) { // chin in the hands, feet in the air
      hips(-.7 * o.side, .78, -1.5, 1.42, seen(.78)); back(-.62, 0, 0); head(-.45, .2); both((i, s) => { const w = sin(t * 1.7 + i * 2.4); foot(i, .7 * s, 2.35 + w * .1, -2.35 + w * .5, 0, 2.5 + w * .3, 0, .1 * s, -1, -.25); }); hand(0, 'chin'); hand(1, 'chin');
    },
    sky(t) { // on the back, hands behind the head, one leg over the other
      hips(1.75 * o.side, .62, -.1, -1.32, seen(1.08)); back(.28); head(.32, -.5 * o.side); foot(0, -.62, G - .1, 2.35, 0, 0, 0, 0, 1, .4); foot(1, -.45, 2.05 + sin(t * 1.9) * .06, 2.75, .2, -.55 + sin(t * 3.8) * .14, .2, .25, 1, -.1); hand(0, 'nape'); hand(1, 'nape');
    },
    // ---- no ground at all --------------------------------------------------
    float(t) { const b = sin(t * .9); hips(0, 2.5 + b * .3, -.1, -.05 + sin(t * .7) * .06, sin(t * .23) * .22, sin(t * .6) * .07); back(.05, 0, sin(t * .6 + 1) * .05); foot(0, -.62, 2.0 + b * .24, 1.45, 1.05, .3, .5, -1, .12, .4); foot(1, .66, 2.1 + b * .24, 1.05, -1.05, .3, -.5, 1, .12, .4); hand(0, 'open', [.35, -.1 + sin(t * .9 + 1) * .1, -.2]); hand(1, 'open', [.35, -.1 + sin(t * .9) * .1, -.2]); },
    swim(t) { const k = sin(t * 2.4); hips(0, 3.4 + sin(t) * .25, -1, 1.02, -.5, sin(t * 1.2) * .1); back(-.35); head(-.5); both((i, s) => foot(i, .5 * s, 1.6 + s * k * .42, -2.5, 0, 1.5 - s * k * .3, 0, .05 * s, -.2, 1)); both((i, s) => hand(i, 'wide', [-.5 + sin(t * 1.2) * .5, .3, .9 - Math.cos(t * 1.2) * .7])); },
    // ---- in the air --------------------------------------------------------
    crouch() { hips(0, 2.15, -.55, .72); back(.22); head(-.5); both((i, s) => foot(i, .98 * s, G, .15, .34 * s, 0, 0, .42 * s, .1, 1)); hand(0, 'back'); hand(1, 'back'); }, // about to jump
    land() { hips(0, 1.95, -.35, .62, .1, .06); back(.3); head(-.5); foot(0, -1.25, G, .75, -.4, 0, 0, -.5, .3, 1); foot(1, 1.3, G + .12, -.55, .55, .35, 0, .8, .1, .8); hand(0, 'back', [.6, 1.2, .4]); grip(1, .85, .16, 1.55, { n: [0, -1, .1], curl: .25, flex: -1.1, pole: [1, .5, -.3] }); },
    tuck() { hips(0, 4.3, 0, .55); back(.55); head(.4); both((i, s) => foot(i, .52 * s, 3.1, 1.05, 0, .35, 0, .1 * s, .9, .7)); grip(0, -.62, 3.95, 1.85, HUG); grip(1, .62, 3.95, 1.85, HUG); },
    star(t) { hips(0, 4.6, 0, .25); back(-.25); head(-.3); foot(0, -1.75, 1.75, -.9, -.4, .9, 0, -.3); foot(1, 1.6, 2.2, -1.3, .4, 1.1, 0, .4); both((i, s) => hand(i, 'wide', [-.25, .9 + sin(t * 9 + i) * .12, .3])); },
    dive() { hips(0, 4.4, 0, .5); back(.05); head(-.4); both((i, s) => foot(i, .42 * s, 1.15, -1.5, 0, 1.15, 0, .05 * s, 0, 1)); hand(0, 'up', [-.2, 0, .9]); hand(1, 'up', [-.2, 0, .9]); },
    // ---- on the bird -------------------------------------------------------
    ride(t, k) { // low over the neck, knees tight, weight moving with every turn
      const low = k.low ?? .3, turn = k.turn || 0, b = sin((k.beat ?? t * 5)); hips(turn * .12, 1.0 + (1 - low) * .22 + b * .07, -.15 - low * .25, .42 + low * .42, 0, -turn * .16); back(.12 + low * .16, -turn * .1, -turn * .14); head(-.42 - low * .42, turn * .3, turn * .1);
      both((i, s) => foot(i, 1.32 * s, -1.02 + b * .04 + s * turn * .16, -1.1, .12 * s, .62, 0, .62 * s, .18, 1)); grip(0, -.42, 1.62, 3.12, NECK); grip(1, .42, 1.62, 3.12, NECK);
    },
    peek(t, k) { // riding on, looking back over the shoulder
      P.ride(t, { ...k, low: 0 }); const s = k.side ?? 1; hips(.1 * s, 1.24, -.1, .2, .42 * s, -.08 * s); back(-.04, .7 * s, .06 * s); head(-.12, .95 * s, 0); both((i, z) => foot(i, 1.32 * z, -1.02, -1.0 + z * s * .25, .12 * z, .62, 0, .62 * z, .18, 1)); grip(0, -.1, 1.75, 2.5, NECK); hand(1, 'wave', [.75, -.1, -.4]);
    },
    surf(t, k) { const n = k.turn || 0, b = sin(k.beat ?? t * 3); hips(.05, 3.55 + b * .12, 0, .12, 1.95, n * .22); back(.05, .2, -n * .2); head(-.02, -.9); foot(0, -1.3, G, -.05, -.35, 0, 0, -.55, 0, .7); foot(1, 1.45, G, .1, .4, 0, 0, .6, 0, .7); both((i, s) => hand(i, 'wide', [-.2, .25 + n * s * .7 + b * .12, .2])); }, // sideways on the back of the bird, arms out
    // ---- busy --------------------------------------------------------------
    pull(t) { const w = t * 2.3, k = sin(w); hips((-.5 + k * .3) * o.side, 3.7, -.25, -.12 + k * .17, seen(.95)); back(-.06 + k * .1, k * .16); foot(0, -1.05, G, -.75, -.3, 0, 0, -.4); foot(1, 1.0, G, .95, .2, 0, 0, .3); both((i, s) => grip(i, .16 * s, 4.75 + s * .15 + k * .12, 2.62 + s * .4 + k * .52, { n: [-1, 0, 0], curl: 1.6, pole: [1, -.75, -.25] })); },
    play(t, k) { const n = k.turn || 0; hips(R.x, R.y, R.z, .1, 0, n * .12); back(.1, 0, n * .2); head(.16, 0, n * .16); foot(0, -.42, .2, 1.72, 1.15, .15, .55, -1, .22, .35); foot(1, .5, .22, 1.3, -1.15, .15, -.55, 1, .22, .35); hand(0, 'pad', [0, n * -.3, 0]); hand(1, 'pad', [0, n * .3, 0]); },
    rod(t) { P.edge(t); const b = sin(t * 1.3) * .08; hand(1, { t: [1.15, 1.55 + b, 2.05], n: [-1, 0, .1], curl: 1.65, pole: [1, -.8, -.4] }); },
    squat() { hips(0, 2.75, -.5, .5); back(.16); head(-.4); both((i, s) => foot(i, 1.0 * s, G, .12, .32 * s, 0, 0, .4 * s, .1, 1)); grip(0, -1.05, 2.1, 1.35, KNEE); grip(1, 1.05, 2.1, 1.35, KNEE); }, // on the way up or down
    seed(t, k) { const u = k.s ?? 0, blow = u > 3.4 && u < 4.7; P.stand(t); if (blow) { hips(0, 4.3, .1, .1); back(.12); } hand(1, { t: [1.75, blow ? 2.72 : 2.35, 2.5], n: [-.12, 1, .05], curl: .2, flex: -.12, pole: [.7, -1, -.1] }); }, // a seed of light rests on the palm
    toss(t, k) { // a paper plane, again and again
      const u = (k.s ?? 0) % 3.2, w = u < 1.5 ? 0 : u < 1.95 ? 1 : 2; hips(w === 1 ? -.1 : .1, 4.3, w === 2 ? .2 : 0, w === 1 ? -.1 : w === 2 ? .12 : 0, w === 1 ? .35 : -.05); back(w === 1 ? -.08 : .04, w === 1 ? .28 : w === 2 ? -.3 : 0); foot(0, -.8, G, .5, -.2, 0, 0, -.1); foot(1, .85, G + (w === 2 ? .2 : 0), -.35, .4, w === 2 ? .4 : 0, 0, .25);
      hand(0, w === 1 ? 'wide' : 'side', w === 1 ? [-1.1, .2, 1.4] : 0); hand(1, w === 0 ? { t: [1.5, 2.9, 2.0], n: [-1, .1, .1], curl: 1.1, pole: [1, -.8, 0] } : w === 1 ? { t: [2.3, 4.3, -.9], n: [-.6, .2, .8], curl: 1.1, pole: [1, .2, -.8] } : { t: [2.9, 3.7, 2.1], n: [0, -.8, .6], curl: .2, pole: [.8, -1, 0] });
    },
    cold(t) { const j = sin(t * 41) * .018; hips(.1 + j, 4.22, 0, .07, 0, j * .4); back(.12, j); head(.06, sin(t * 33) * .02); foot(0, -.55, G, .1, -.02, 0, 0, .15); foot(1, .6, G, .15, .05, 0, 0, -.15); hand(0, { t: [-.55, 2.05 + sin(t * 8) * .1, 1.42], n: [0, -.1, -1], curl: .35, pole: [1, -.35, .35] }); hand(1, { t: [-.6, 1.78 - sin(t * 8) * .1, 1.6], n: [0, -.3, -1], curl: .35, pole: [1, -.35, .35] }); }, // rubbing the arms
    hop() { P.joy(0, { b: .5 }); },
    // ---- to the music ------------------------------------------------------
    groove(t, k) { // a two-step; k.b counts the beats, k.big how much of it shows
      const b = (k.b ?? t * 1.9) * Math.PI, m = k.big ?? 1, s = sin(b), d = Math.abs(Math.cos(b)); hips(s * .42 * m, 4.3 - d * .34 * m, 0, .04, s * .16 * m, -s * .1 * m); back(.04 + d * .05, -s * .22 * m, s * .12 * m); head(d * .1 * m, 0, -s * .08 * m); foot(0, -.85, G + Math.max(0, s) * .3 * m, .05, -.25, Math.max(0, s) * .5 * m, 0, -.2); foot(1, .9, G + Math.max(0, -s) * .3 * m, .15, .3, Math.max(0, -s) * .5 * m, 0, .25); hand(0, 'fists', [.3, s * .45 * m, 0]); hand(1, 'fists', [.3, -s * .45 * m, 0]);
    },
    joy(t, k) { const b = (k.b ?? t * 1.9) * Math.PI, d = Math.abs(sin(b)); P.groove(t, k); both((i, s) => hand(i, 'cheer', [sin(b + i) * .3, d * .5 - .1, 0])); },
    stomp(t, k) { const b = (k.b ?? t * 2) * Math.PI, d = Math.abs(Math.cos(b)), s = sin(b); hips(s * .15, 3.95 - d * .3, -.2, .26 + d * .14, s * .1); back(.1 + d * .2); head(d * .42 - .15); foot(0, -1.05, G + Math.max(0, s) * .55, .15, -.3, 0, 0, -.35); foot(1, 1.1, G + Math.max(0, -s) * .55, .15, .35, 0, 0, .4); both((i, z) => hand(i, 'fists', [.35, -d * .5, 0])); },
    sway(t) { const s = sin(t * .8); hips(s * .4, 4.32 - Math.abs(s) * .05, 0, 0, s * .1, -s * .07); back(0, s * .1, s * .14); head(.04, 0, s * .1); foot(0, -.8, G, 0, -.25, 0, 0, -.1); foot(1, .85, G, .15, .3, 0, 0, .15); hand(0, 'open', [.2, s * .25, 0]); hand(1, 'open', [.2, -s * .25, 0]); },
  };
  for (const n of ['belly', 'sky', 'hug', 'ride', 'peek', 'surf', 'pull', 'play', 'rod', 'land', 'crouch', 'tuck', 'star', 'dive', 'groove', 'joy', 'stomp', 'sway', 'tiptoe', 'lean', 'swim', 'squat', 'seed', 'toss', 'cold']) P[n].keep = [1, 1]; // the hands belong to the pose
  P.cool.keep = [1, 0]; P.knee.keep = [0, 1];
  return P;
}
const EDGE = { n: [.1, -1, .15], curl: .85, flex: -1.0, pole: [.7, .2, -1] }, HUG = { n: [-.4, -.1, -1], curl: .5, pole: [1, -.2, .1] }, KNEE = { n: [0, -.75, -.6], curl: .6, flex: .2, pole: [1, .2, -.2] }, NECK = { n: [-.9, -.3, 0], curl: 1.3, pole: [.9, -.5, .1] }, FOLD2 = { t: [-.75, 1.7, 1.62], n: [0, -.3, -1], curl: .45, pole: [1, -.35, .35] };
