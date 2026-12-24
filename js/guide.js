// Manik in person: rides the bird, leaps off it at every stop, and tells the story of the project out loud.
// The figure is drawn on a sheet of its own, laid over the world, so it is never lost behind a tower. js/acting.js decides what it does,
// js/moves.js how it moves; here it gets its place on the screen, its voice, its eyes and its words.
import * as THREE from '../vendor/three.module.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { createMe } from './me.js';
import { createMoves } from './moves.js';
import { createActor, STAGE, FACES } from './acting.js';
import { createCloud, createThings, createShade } from './props.js';
import { createSparks, setRatio } from './sparks.js';
import { readTrack, lipsAt } from './lips.js';
import { V, C, TAU, clamp, lerp, damp, smooth, json, beside, reduced } from './kit.js';

const TALL = 9, FAR = 30, ON_BIRD = .252, SEAT = V(0, .235, -.6); // sitting, the figure is nine units high; it is looked at from thirty away, except on the bird, where it is seen exactly like the bird
const wrap = a => ((a + Math.PI * 5) % TAU) - Math.PI;

export async function createGuide(ctx) {
  const { S, audio, bird, camera, sky, eng } = ctx, $ = s => document.querySelector(s);
  const [me, lines] = await Promise.all([createMe(), json('voice/lines.json')]);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 1, 60);
  const key = new THREE.DirectionalLight('#ffecd0', 2.4), hemi = new THREE.HemisphereLight('#ffe6ea', '#4a5a98', 1.15); key.position.set(5, 9, 10); scene.add(key, hemi, me.root); // for the cloud: the figure brings its own light
  const pass = new RenderPass(scene, cam); pass.clear = false; pass.clearDepth = true; pass.enabled = false; eng.composer.insertPass(pass, 2); // after the glow, which would wash over the face
  const mv = createMoves(me), actor = createActor(S), cloud = createCloud(), things = createThings(scene), sparks = createSparks(scene), shade = createShade(bird, scene), ground = new THREE.Group(); ground.add(cloud.group); scene.add(ground); setRatio(() => eng.renderer.getPixelRatio());

  const box = $('#talk'), text = box.querySelector('p'), skip = box.querySelector('button'), help = $('#help'), tools = $('#tools'), panel = $('#panel');
  const now = { x: 0, y: 0, h: 0, turn: 0 }, ridden = { x: 0, y: 0, h: 0, cx: 0, cy: 0, far: FAR, yaw: Math.PI, pitch: 0, roll: 0, ok: false }, q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), v = V(), m4 = new THREE.Matrix4(), seat = new THREE.Matrix4().compose(SEAT, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI), V(ON_BIRD, ON_BIRD, ON_BIRD));
  const shown = { x: 0, y: 0, h: 0, top: 0, hx: 0 }, told = new Set(), ptr = { x: 0, y: 0, t: -9 }, add = { x: 0, y: 0, tilt: 0, lean: 0, bend: 0, twist: 0, hands: [V(), V()] }, at = { L: V(), R: V(), mid: V(), hand: V(), feet: V(), head: V() };
  let sit = 1, vis = 0, placed = false, talk = null, due = null, quiet = false, skips = 0, was = audio.on, done = -9, blink = 2, lid = 9, beat = 0, look = 0, nod = 0, bw = 0, bh = 0, over = '', next = false, was2 = 0; const gaze = { x: 0, y: 0 }, mood = { happy: 0, brow: 0, smile: 0, rest: 0, up: {} }, shape = { rest: 1 }, aimed = {};
  let size = 1, up = 0, landT = -9, enter = 0, waveAt = 0, grip = -1, ropeEnd = 0, flip = 0, leaps = 0, hop = 0, hopV = 0, pose = 'lotus', plan = ['-', '-'], flipOn = 1;

  // ---- where the figure belongs right now ----------------------------------
  // on an upright phone the opening leaves whatever room is above the words
  const hello = document.querySelector('#intro .hello'), phoneIntro = (W, H) => { const t = hello.getBoundingClientRect().top, h = Math.min(H * .2, t + 6); return h < 84 ? null : { x: W * .77, y: Math.min(H * .315, t + 20), h, turn: -.25 }; };
  function anchor() {
    const W = innerWidth, H = innerHeight, wide = beside(), low = H <= 520;
    if (S.mode === 'boot' || S.mode === 'map' || (S.mode === 'dock' && ctx.worlds[S.at].hideBird?.())) return null;
    if (S.mode === 'intro') return low && wide ? { x: W * .9, y: H * .37, h: H * .33, turn: -.3 } : wide ? { x: W * .83, y: H * .9, h: Math.min(H * .53, W * .3), turn: -.3 } : phoneIntro(W, H);
    if (help.open) { const gap = (W - Math.min(640, W)) / 2; if (gap > 210 && !low) { const h = Math.min(H * .44, gap * 1.35); return { x: gap * .52, y: H * .8, h, turn: .3 }; } }
    if (S.mode !== 'dock') return 'ride';
    if (S.tour) return wide ? { x: W * .86, y: H * (low ? .84 : .76), h: Math.min(H * .5, W * .28), turn: -.4 } : { x: W * .24, y: Math.min(H * .54, H - 240), h: H * .24, turn: .3 };
    if (wide && !low) { const h = clamp(H * .43, 200, 480); return { x: Math.max(h * .35 + 14, W * .115), y: H - 138 - h * .14, h, turn: .35 }; }
    // phones: above whatever controls this project has
    const r = !tools.hidden && tools.offsetHeight ? tools.getBoundingClientRect() : null, open = !panel.hidden && !panel.classList.contains('shut');
    if (wide) { const y = r && r.left < H * .36 ? r.top - 12 : H - 74, h = Math.min(H * .47, (y - 56) / .98); return { x: h * .36 + 10, y, h, turn: .35, side: 1 }; }
    const h = Math.min(H * .2, 190) * (talk ? 1 : .82); return { x: h * .36 + 6, y: (r ? r.top : H * (open ? .53 : .8)) - h * .1 - 6, h, turn: .35, side: 1 };
  }
  function onBird() { // the place on its back, as the main camera sees it
    const b = bird.body, H = innerHeight; p.copy(SEAT).applyMatrix4(b.matrixWorld); v.copy(p).applyMatrix4(camera.matrixWorldInverse); ridden.ok = v.z < -1.5 && bird.root.visible; if (!ridden.ok) return; const u = ON_BIRD * bird.root.scale.x;
    ridden.h = TALL * u * H / (2 * Math.tan(camera.fov * Math.PI / 360) * -v.z); ridden.cx = -v.x / u; ridden.cy = -v.y / u; ridden.far = -v.z / u; v.copy(p).project(camera); ridden.x = (v.x * .5 + .5) * innerWidth; ridden.y = (-v.y * .5 + .5) * H; ridden.ok = Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6;
    b.getWorldQuaternion(q); e.setFromQuaternion(q2.copy(camera.quaternion).invert().multiply(q).multiply(q.setFromAxisAngle(v.set(0, 1, 0), Math.PI)), 'YXZ'); ridden.yaw = e.y < 0 ? e.y + TAU : e.y; ridden.pitch = e.x; ridden.roll = e.z;
  }

  // ---- speech ---------------------------------------------------------------
  function say(id, from = 0) {
    const L = lines[id]; if (!L) return; hush(); if (S.mode === 'dock' && id !== 'end') ctx.ui.closeTop(); told.add(id); done = 1e9; const T = talk = { id, L, t: from, i: -1, wait: 0, last: -1, still: 0, track: L.v && readTrack(L.v) }; voice(T); ctx.ui.hearing(true);
  }
  function voice(T) { // give the recording a moment to arrive; the captions never wait for long
    if (!audio.on) return; T.wait = 2.5; audio.speak(T.L.f || T.id, () => talk === T ? T.t : -1).then(() => T.wait = 0, () => T.wait = 0);
  }
  function hush() { if (talk || due) done = S.t; due = null; if (!talk) return; talk = null; audio.unspeak(); box.classList.remove('show'); ctx.ui.hearing(false); }
  function note(t, secs = 4) { hush(); talk = { id: 'note', L: { t: secs, c: [[0, t]], j: '', w: '' }, t: 0, i: -1, wait: 0, mute: true }; }
  skip.onclick = () => { const id = talk?.id; hush(); if (S.tour) next = true; if (S.tour || id === 'note') return; if (++skips === 2 && !quiet) { quiet = true; note('All right, I’ll let you read. Tap me any time you want to hear more.', 5); } };

  function speaking(dt) {
    if (audio.on !== was) { was = audio.on; if (talk && !talk.mute) was ? voice(talk) : audio.unspeak(); }
    if (due && S.t >= due.at) { const d = due; due = null; d.ok() ? say(d.id, d.from) : done = S.t; }
    if (!talk) return 0; const T = talk, L = T.L;
    if (T.wait > 0) T.wait -= dt;
    else {
      const at = T.mute ? null : audio.spoken(); if (at === null) T.t += dt; else { T.still = at === T.last ? T.still + dt : 0; T.last = at; T.t = Math.max(T.t, at); if (T.still > 1.2) audio.unspeak(); } // a phone call can stop the sound; the story goes on
    }
    let i = 0; while (i < L.c.length - 1 && T.t >= L.c[i + 1][0]) i++;
    if (i !== T.i) { T.i = i; text.textContent = L.c[i][1].replace(/\b(\w)-(?=\w)/g, '$1-\u2060'); // D-Wave stays on one line
      skip.textContent = S.tour ? 'Next' : T.id === 'note' ? 'OK' : 'Skip'; bw = 0; }
    if (T.t >= L.t + .15) { hush(); return 0; }
    const f = T.t * 25, a = Math.floor(f), d = (s, k) => +(s[k] ?? 0) / 9; return T.mute || T.wait > 0 ? 0 : lerp(d(L.j, a), d(L.j, a + 1), f - a);
  }

  // ---- body language --------------------------------------------------------
  const LOOK = { ride: 0, tuck: 0, dive: .2, hug: .3, stomp: .3, star: .7, crouch: .8, seed: .5, toss: .35, pull: .4, cold: .75, peek: 1, surf: .8 }; // how much the pose lets the eyes go where they want
  function moves(dt, open, name, opt, spd) {
    const calm = reduced(), t = S.t, telling = talk && !talk.mute && talk.wait <= 0, W = innerWidth, H = innerHeight, flipped = now.x > W / 2 && sit > .5; beat = damp(beat, open, 7, dt); pose = name;
    let hands = talk && !talk.mute && talk.i >= 0 ? actor.hands(talk.id, talk.i, talk.L.c.length) : actor.shot?.hands || opt.hands || ['-', '-']; plan = hands; if (flipped) hands = [hands[1], hands[0]]; // on the right of the picture everything is mirrored, so that a pointing hand finds the project
    mv.aim(name, t, { ...opt, s: actor.since, hands, root: sit > .5 ? now.turn : 0, side: flipped ? -1 : 1 }); if (S.snap) mv.snap(); else mv.step(dt, spd, .74, .5);
    // what rides on top of the pose: breath, the weight of the words, a waving hand
    const b = Math.sin(t * 1.7); add.y = b * .015 + hop; add.bend = b * .012 + beat * .035; add.tilt = beat * .01; add.twist = calm ? 0 : Math.sin(t * .53) * .02;
    add.hands.forEach((h, i) => { const n = hands[i], free = n && n !== '-'; h.set(0, 0, 0); if (!free) return; if (n === 'wave') h.x += Math.sin(t * 9) * .5; else if (n === 'cheer') h.x += Math.sin(t * 13 + i) * .22; else if (!calm) { h.y += beat * .42 + Math.sin(t * 2.1 + i * 2) * .07; if (n === 'point' || n === 'show') h.z += beat * .25; } }); if (name === 'peek') add.hands[1].x += Math.sin(t * 9) * .45;
    mv.apply(add);
    // the head looks at you, at the project it is pointing to, or after your pointer; the eyes get there first
    const pointing = (plan[1] === 'point' || plan[1] === 'show') && talk && talk.i >= 0 && talk.t - talk.L.c[talk.i][0] < 1.6, idle = !talk, free = idle && t - ptr.t < 4 && sit > .5, glance = !pointing && !free && !calm && t % 7.3 > 6.4 ? Math.sin(Math.floor(t / 7.3) * 9.7) * .5 : 0, hx = shown.hx || shown.x, side = flipped ? -1 : 1;
    let aim = pointing ? .74 * side : free ? clamp((ptr.x - hx) / W * 1.6, -.62, .62) : glance, dip = free ? clamp((ptr.y - (shown.top + shown.h * .2)) / H, -.24, .28) : 0; if (name === 'seed' && actor.since < 3.5) { aim = .5; dip = .34; } if (name === 'sky' && opt.up) { aim = -.1; dip = -.6; }
    q.copy(me.root.quaternion).multiply(me.hips.quaternion).multiply(me.spine.quaternion).multiply(me.torso.quaternion); v.set(1, 0, 0).applyQuaternion(q); const roll = Math.asin(clamp(v.y, -1, 1)); v.set(Math.sin(aim) * Math.cos(dip), -Math.sin(dip), Math.cos(aim) * Math.cos(dip)).applyQuaternion(q2.copy(q).invert()); // the wish, seen from the chest
    const lift = actor.since % 11, w = (name === 'hug' ? .22 + .73 * smooth(2, 3.4, lift) * (1 - smooth(7.6, 9, lift)) : LOOK[name] ?? 1) * (opt.look ?? 1), wy = Math.atan2(v.x, v.z), gone = Math.abs(wy) > 2.1 && name !== 'peek' ? 0 : 1, bias = mv.head, yaw = lerp(bias[1], clamp(wy * .9, -1.12, 1.12), w * gone) + (calm || aim ? 0 : Math.sin(t * .37) * .07 + Math.sin(t * .83) * .04), tip = lerp(bias[0], clamp(-Math.asin(clamp(v.y, -1, 1)) * .92, -.8, .6), w * gone) + Math.sin(t * .51) * .02 + beat * .08;
    look = S.snap ? yaw : damp(look, yaw, pointing || free ? 6 : 4, dt); nod = S.snap ? tip : damp(nod, tip, 7, dt); const lean = bias[2] - roll * .5 * w; me.neck.rotation.set(nod * .4, look * .4, Math.sin(t * .6) * .015 - look * .05 + beat * .015 + lean * .4); me.hd.rotation.set(nod * .6, look * .6, Math.sin(t * .43) * .025 - look * .04 + lean * .6);
    me.torso.scale.setScalar(1 + b * .006);
    const glad = plan[1] === 'wave' || plan[1] === 'cheer' || name === 'joy' || name === 'star' || name === 'surf' || name === 'peek', bright = plan[1] === 'one' || pointing;
    gaze.x = damp(gaze.x, clamp((wy - look) * 2.4 * gone, -1, 1), 18, dt); gaze.y = damp(gaze.y, clamp((nod - tip) * 2.2, -1, 1), 18, dt); mood.happy = damp(mood.happy, glad ? .9 : name === 'hug' || name === 'stomp' ? 0 : telling ? .15 : .3, 5, dt); mood.brow = damp(mood.brow, bright ? .7 : telling ? clamp(beat * 1.2 - .5) : 0, 6, dt); mood.smile = damp(mood.smile, glad ? .85 : 0, 6, dt);
    if ((blink -= dt) < 0 || (lid > 1 && Math.abs(aim - was2) > .4)) { lid = 0; blink = Math.sin(t * 77.7) > .7 ? .32 : 1.8 + (Math.sin(t * 51.3) * .5 + .5) * 3.4; } was2 = aim; lid += dt; const shut = lid < .07 ? smooth(0, .07, lid) : 1 - smooth(.1, .24, lid);
    const F = talk ? null : FACES[name], up = F?.up || {}; for (const n of ['sadeyes', 'frown', 'brow', 'happy']) mood.up[n] = damp(mood.up[n] || 0, up[n] || 0, 7, dt); mood.rest = damp(mood.rest, F?.rest && !free && !calm && actor.since > 2.4 && actor.since % 15 < 11 ? 1 : 0, 4, dt); // a floating figure closes its eyes for a while
    see(Math.max(shut, mood.rest)); mouth(dt, open, telling, F, name);
  }
  // eyes and brows: what they do together adds up to one
  function see(shut) {
    const u = mood.up, f = u.frown, l = u.sadeyes, x = Math.abs(gaze.x) * .9, y = Math.abs(gaze.y) * .6, b = Math.max(mood.brow, u.brow), h = Math.max(mood.happy * .7 * (1 - Math.max(f, l)), u.happy), all = x + y + b + h + f + l, k = Math.max(1, all), o = (1 - shut) / k; me.head.see({ shut, open: Math.max(0, (1 - shut) - all * o), [gaze.x < 0 ? 'left' : 'right']: x * o, [gaze.y < 0 ? 'down' : 'up']: y * o, brow: b * o, happy: h * o, frown: f * o, sadeyes: l * o });
  }
  function mouth(dt, open, telling, F, name) {
    let k = 9; if (telling) { k = 40; if (talk.track) lipsAt(talk.track, talk.t + .045, open, aimed); else { for (const n in aimed) delete aimed[n]; aimed.ah = open; aimed.rest = 1 - open; } } else { for (const n in aimed) delete aimed[n]; if (F && mood.smile < .3 || F && F.low.laugh) Object.assign(aimed, F.low); else { aimed.smile = mood.smile; aimed.rest = 1 - mood.smile; } if (name === 'cold') { k = 40; aimed.ee = .5 + .5 * Math.sin(S.t * 26); aimed.mbp = 1 - aimed.ee; } if (name === 'seed' && actor.since > 3.3 && actor.since < 4.1) { delete aimed.rest; aimed.oo = 1; } }
    k = 1 - Math.exp(-k * dt); let sum = 0; for (const n in aimed) if (!(n in shape)) shape[n] = 0; for (const n in shape) { shape[n] = lerp(shape[n], aimed[n] || 0, k); if (shape[n] < .008 && !aimed[n]) delete shape[n]; else sum += shape[n]; } for (const n in shape) shape[n] /= sum; me.head.say(shape);
  }

  function bubble() {
    const on = !!talk && talk.i >= 0 && pass.enabled && !(help.open && sit < .85); if (on !== box.classList.contains('show')) box.classList.toggle('show', on); if (!on) return;
    if (!bw) { bw = box.offsetWidth; bh = box.offsetHeight; } const W = innerWidth, H = innerHeight, top = shown.top, X = shown.hx, A = anchor(), side = (A && A.side) || top - bh - 16 < 66, left = side && X > W / 2, edge = help.open && A && A !== 'ride' ? (W - Math.min(640, W)) / 2 - 4 : W;
    const x = clamp(left ? X - shown.h * .27 - bw : side ? X + shown.h * .27 : X - Math.min(70, bw * .28), 10, Math.max(10, edge - bw - 10)), y = side ? clamp(top + shown.h * .04, 60, H - bh - 10) : top - bh - 14;
    box.classList.toggle('side', !!side); box.classList.toggle('left', left); box.style.setProperty('--tip', `${clamp(X - x, 26, bw - 26).toFixed(0)}px`); box.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }

  const api = {
    say, hush, me, lines, told, actor, mv, where: () => ({ ...shown }), get pose() { return pose; }, get talking() { return !!talk && !talk.mute; }, get quiet() { return quiet; },
    // the guided tour moves on once the story here has been told
    done: (secs = 9) => !talk && !due && (next || (secs > 7 && S.t - done > 1.1)),
    greet(brief) { due = { id: brief ? 'hello' : 'welcome', at: S.t + 1.15, ok: () => S.mode === 'fly' }; },
    travel(id) { if (talk && talk.id !== 'hello') hush(); else if (due?.id === 'welcome') due.id = 'hello'; if (id && audio.on && !quiet && (S.tour || !told.has(id))) audio.fetchVoice(id); },
    later(id, secs, ok) { if (audio.on && !quiet) due = { id, at: S.t + secs, ok }; },
    arrive(id, led) { next = false; actor.play('stand', 2.5, ['-', 'wave']); if (led || (audio.on && !quiet && !told.has(id))) { done = 1e9; due = { id, at: S.t + 1.35, ok: () => S.at === id }; } },
    /** something happened at this place: do this for a while, unless a story is being told */
    act(name, secs = 3, hands) { if (!talk && !due && S.mode === 'dock' && sit === 1 && !reduced()) actor.play(name, secs, hands); },
    cheer() { if (!talk && S.mode === 'dock' && sit === 1) { actor.play('joy', 1.7, ['cheer', 'cheer']); jump(6.5); } },
    hit(x, y) { if (!pass.enabled || sit < .7) return false; const s = shown.h / TALL, near = (a, b, r) => { const vx = b.x - a.x, vy = b.y - a.y, k = clamp(((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1)); return Math.hypot(x - a.x - vx * k, y - a.y - vy * k) < r * s; }, px = o => ({ x: shown.x + o.x * s, y: shown.y - o.y * s }); return near({ x: shown.hx, y: shown.top + 1.8 * s }, px(at.mid), 2) || near(px(at.mid), px(at.feet), 1.9); },
    poke() {
      if (S.mode === 'intro') return note('Hi, I’m Manik. Press the button and I’ll show you around.', 5); if (talk) return; quiet = false; skips = 0; if (S.mode === 'dock') { jump(5.5); say(S.at); }
    },
    toggle() { if (talk) return hush(); if (!audio.on) ctx.ui.toggleSound(true); quiet = false; skips = 0; say(S.at); },
    pointer(x, y) { ptr.x = x; ptr.y = y; ptr.t = S.t; },
    update(dt) {
      const A = anchor(), W = innerWidth, H = innerHeight, busy = help.open; onBird();
      if (busy !== (over === 'help')) { over = busy ? 'help' : ''; (busy ? help : document.body).append(box); bw = 0; box.style.maxWidth = busy && innerWidth > 1000 ? `${Math.max(170, (innerWidth - 640) / 2 - 24)}px` : ''; document.body.classList.toggle('with-me', busy && A && A !== 'ride'); }
      const reading = S.mode === 'dock' && ctx.ui.reading();
      if (reading && S.tour) { // the tour waits while someone reads the résumé or writes, then picks up the same sentence
        if (talk?.id === S.at) { const { id, L, i } = talk; hush(); done = 1e9; due = { id, from: L.c[Math.max(0, i)][0], ok: () => S.at === id }; } if (due) due.at = S.t + .9;
      } else if ((A === null || reading) && talk && talk.id !== 'end') hush();
      const calm = reduced(), seated = A && A !== 'ride', id = S.mode === 'dock' ? S.at : 'intro'; if (seated) { const k = placed && vis > .02 ? 1 - Math.exp(-4.5 * dt) : 1; for (const n of ['x', 'y', 'h', 'turn']) now[n] = lerp(now[n], A[n], k); placed = true; }
      const go = seated ? 1 : ridden.ok || !A ? 0 : sit, before = sit; sit = S.snap ? go : clamp(sit + Math.sign(go - sit) * dt / (calm ? .3 : go > sit ? 1.35 : 1.15), Math.min(sit, go), Math.max(sit, go)); if (A) vis = S.snap ? 1 : Math.min(1, vis + dt * 1.6); else vis = S.snap ? 0 : Math.max(0, vis - dt * 3);
      if (!placed) { now.x = ridden.x; now.y = ridden.y; now.h = ridden.h; }
      const open = speaking(dt), rising = go >= sit, air = sit > 0 && sit < 1 && !calm;
      if (before === 0 && sit > 0 || before === 1 && sit < 1) { leaps++; flipOn = leaps % 3 ? 1 : 0; if (!S.snap && !calm) sparks.puff(at.mid, 14); if (sit < 1) bird.glow?.(1); }
      if (before < .9 && sit >= .9 && rising && !S.snap && !calm) landed(1);
      if (before > .04 && sit <= .04 && !S.snap && !calm) { bird.glow?.(1.4); actor.board(); }
      // the very first time it comes down from the sky
      const first = !calm && !S.snap && enter < 1 && S.mode === 'intro'; if (first && vis >= 1) { enter = Math.min(1, enter + dt / .85); if (enter === 1) { landed(1.2); waveAt = S.t + .45; } } else if (!first) enter = 1; if (waveAt && S.t > waveAt) { waveAt = 0; if (S.mode === 'intro') actor.play('stand', 2.6, ['-', 'wave']); } const drop = first ? 1 - enter * enter : 0;
      const w = clamp((sit - .13) / .75), k = calm ? smooth(0, 1, sit) : w * w * (3 - 2 * w), arc = calm ? 0 : Math.sin(Math.PI * w), pop = vis >= 1 ? 1 : 1 + 2.2 * (vis - 1) ** 3 + 1.2 * (vis - 1) ** 2; // a small overshoot as it appears

      // what it does
      let name, opt = {}, spd = 1.75; const face = .35 * (ridden.x > W / 2 ? -1 : 1) - ridden.yaw, landing = S.t - landT < .36;
      if (drop) { name = enter < .8 ? 'star' : 'land'; spd = 3; }
      else if (air) { name = rising ? sit < .13 ? 'crouch' : w < .3 ? 'star' : w < .8 ? (flipOn ? 'tuck' : 'star') : 'land' : sit > .87 ? 'crouch' : w > .5 ? 'star' : sit > .06 ? 'dive' : 'ride'; spd = 3.3; if (actor.pose !== 'stand') actor.cut('stand'); }
      else if (sit >= 1 || (calm && sit > .5)) { if (landing && !calm) { name = 'land'; spd = 3; } else { name = actor.ground(id, talk && !talk.mute ? { i: talk.i, n: talk.L.c.length } : null); if (name === 'groove' || name === 'joy' || name === 'stomp') { opt.b = actor.beats(); spd = 2.8; } if (name === 'sky') opt.up = S.w?.beacon?.mode === 'show' && S.at === 'beacon'; if (S.at === 'coral') opt.turn = Math.sin(S.t * 1.1) * .7; } }
      else { const r = calm ? 'talk' : actor.air({ talk: !!talk, speed: ctx.f.speed, turn: ctx.f.turn, idle: S.auto ? 0 : ctx.f.idle || 0, auto: !!S.auto, spin: ctx.f.spin }), F = ctx.f; spd = 2; opt = { turn: F.turn, low: clamp((F.speed - 30) / 95 + (F.spin > 0 ? 1 : 0)), beat: S.t * 5 }; name = r === 'talk' ? 'lotus' : r === 'rest' ? 'knee' : r; if (r === 'talk' || r === 'rest') { opt.face = face; if (!talk) opt.hands = r === 'talk' ? ['-', actor.since % 5 < 2 ? 'wave' : '-'] : 0; } if (r === 'surf') opt.look = Math.sin(S.t * .8) > -.2 ? 1 : 0; }
      const T = STAGE[name] || STAGE.lotus, ks = S.snap ? 1 : 1 - Math.exp(-4 * dt); size += (T.size - size) * ks; up += (T.up - up) * ks;
      if (hopV || hop) { hopV -= 34 * dt; hop += hopV * dt; if (hop <= 0) { hop = hopV = 0; if (sit === 1) { cloud.kick(3.2); sparks.ring(at.feet, .6); } } }

      // where that is on the screen
      const nh = now.h * size, ny = now.y - up * nh / TALL; shown.x = lerp(ridden.x, now.x, k); shown.h = Math.max(0, lerp(ridden.h, nh, k) * pop); shown.y = lerp(ridden.y, ny, k) - arc * H * .13 - drop * H * 1.15; pass.enabled = shown.h > 4 && (ridden.ok || k > .02); if (!pass.enabled) { shown.top = shown.y; bubble(); return; }
      const s = shown.h / TALL, far = lerp(ridden.far, FAR, k), cx = lerp(ridden.cx, 0, k), cy = lerp(ridden.cy, TALL / 2, k); cam.position.set(cx, cy, far); cam.near = Math.max(.5, far - 17); cam.far = far + 22; cam.aspect = W / H; cam.fov = 2 * Math.atan(H / (2 * s * far)) * 180 / Math.PI; cam.setViewOffset(W, H, W / 2 - cx * s - shown.x, H / 2 + cy * s - shown.y, W, H); cam.updateMatrixWorld();
      // which way it faces: on the bird like the bird, on the ground towards the visitor, with a somersault in between
      const kt = smooth(.1, .9, w), bob = calm || k < 1 ? 0 : Math.sin(S.t * 1.15) * .1; q.setFromEuler(e.set(lerp(ridden.pitch, .05, kt), lerp(ridden.yaw, now.turn, kt), lerp(ridden.roll, 0, kt), 'YXZ')); me.root.quaternion.copy(q); me.root.position.set(0, bob, 0);
      flip = air && flipOn && (rising || w > 0) ? TAU * smooth(.12, .9, w) : 0; if (flip) { q2.copy(q).multiply(q2.setFromAxisAngle(v.set(1, 0, 0), flip)); p.set(0, 3.7, 0); me.root.quaternion.setFromEuler(e).multiply(q2.setFromAxisAngle(v, flip)); me.root.position.copy(p.clone().applyQuaternion(q)).sub(p.applyQuaternion(me.root.quaternion)); }
      const gs = nh * pop / shown.h; ground.position.set((now.x - shown.x) / s, (shown.y - ny) / s + bob * gs, 0); ground.scale.setScalar(gs); ground.quaternion.setFromEuler(e.set(.05, now.turn, 0, 'YXZ')); cloud.update(dt, calm ? smooth(.35, 1, k) : drop ? 1 : smooth(.42, .72, sit), T);
      // the cloud takes the light of the sky, the figure a breath of it
      const c = sky.cur; key.color.copy(c.sun).lerp(v1.set('#fff3e2'), .55); hemi.color.copy(c.hemi).lerp(v1.set('#fff'), .45); hemi.groundColor.copy(c.ground).lerp(v1.set('#6a78b8'), .5); v1.copy(c.hemi).lerp(c.sun, .5); v1.multiplyScalar(1 / Math.max(v1.r, v1.g, v1.b, .01)); me.U.uTint.value.set(1, 1, 1).lerp(v1, .14);
      moves(dt, open, name, opt, spd); me.root.updateMatrixWorld(true); me.head.update(cam.position);
      me.root.matrixWorld.decompose(p, q, v); shade.update(k === 0 && !drop, seat, m4.compose(p, q, v.set(1, 1, 1)));
      // where head, hands and feet ended up
      me.hd.localToWorld(p.set(0, 3.2, -.6)); shown.hx = shown.x + p.x * s; shown.top = shown.y - p.y * s; me.hd.localToWorld(at.head.set(0, 1.5, -.5)); me.arms[0].hand.localToWorld(at.L.set(0, -.5, 0)); me.arms[1].hand.localToWorld(at.R.set(0, -.5, 0)); me.spine.localToWorld(at.mid.set(0, 1, 0)); at.feet.set(0, 0, 0); me.legs.forEach(l => at.feet.add(l.foot.getWorldPosition(p).multiplyScalar(.5)));
      const seedy = name === 'seed' && actor.since > .9 && actor.since < 3.9; if (name === 'seed' && actor.since - dt < 3.9 && actor.since >= 3.9) sparks.puff(at.R, 12, 1.4); at.hand.copy(at.R).y += .55; if (air) sparks.trail(at.mid);
      sparks.update(dt, S.t, { px: s, mid: at.mid, head: at.head, hand: seedy ? at.hand : null, ring: name === 'float' ? 1 : 0, show: vis * (sit > .5 ? 1 : .5), calm }); things.update(sit === 1 ? name : '', actor.since, S.t, at.L, at.R, now.x > W / 2 ? -1 : 1, opt.turn || 0);
      const ends = name === 'pull' && sit === 1 && ctx.worlds[S.at]?.rope?.(); let held = false; if (!ends) grip = -1; else { let near = 1e9; ends.forEach((o, i) => { if (grip >= 0 && i !== grip || v.copy(o).applyMatrix4(camera.matrixWorldInverse).z > -2) return; v.copy(o).project(camera); v.set(((v.x * .5 + .5) * W - shown.x) / s, (shown.y - (-v.y * .5 + .5) * H) / s, -2); const far = Math.hypot(v.x, v.y - 3); if (far < near) { near = far; p.copy(v); held = true; if (grip < 0) ropeEnd = i; } }); if (held && grip < 0) grip = ropeEnd; } things.rope(held ? p : null, at.L, at.R, actor.since); bubble();
    }
  };
  function landed(k) { landT = S.t; cloud.kick(7 * k); sparks.ring(p.set(0, .1, .6), k); if (S.mode !== 'intro') audio.hit(46, .1); }
  function jump(v0) { if (!reduced() && !hop) { hopV = v0 * 1.35; hop = .001; } }
  const v1 = C('#fff');
  return api;
}
