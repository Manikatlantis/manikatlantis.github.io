// What the figure does, and when. js/moves.js knows how a pose looks; this decides which one fits: what is being told, which project this
// is, how the visitor flies, how long nobody has done anything.
import { V, clamp, reduced } from './kit.js';

// How a pose stands on the screen. l: lying, sitting, standing or floating (to find a natural way from one to the next); size: against
// sitting; up: how far it is lifted; back: how far the cloud moves back; wide: how far it stretches; low: how far it hangs underneath
export const STAGE = Object.assign({}, ...[
  [{ l: 1 }, 'lotus knee hug play'], [{ l: 1, up: 1.9, back: 1.75 }, 'edge rod'], [{ l: 2, size: .77 }, 'stand cool folded tiptoe lean pull groove joy stomp sway seed toss cold hop'], [{ l: 0, wide: 1.32 }, 'belly sky'],
  [{ l: 3, size: .9, low: .5, wide: .8 }, 'float'], [{ l: 2, size: .84 }, 'crouch land squat'], [{ l: 3, size: .84 }, 'tuck star dive swim']
].map(([o, names]) => Object.fromEntries(names.split(' ').map(n => [n, { size: 1, up: 0, back: 0, wide: 1, low: 0, ...o }]))));

// The face that goes with a pose while nothing is being said: shapes of the mouth (low) and of eyes and brows (up), see js/head.js.
export const FACES = {
  hug: { low: { sad: .85, rest: .15 }, up: { sadeyes: .9 } }, stomp: { low: { mbp: .8, sad: .2 }, up: { frown: .95 } }, float: { low: { rest: 1 }, up: { happy: .3 }, rest: 1 }, joy: { low: { laugh: .55, smile: .45 }, up: { happy: .6 } },
  crouch: { low: { mbp: 1 }, up: { frown: .5 } }, star: { low: { laugh: .8, smile: .2 }, up: { brow: .5 } }, tuck: { low: { oo: .75, rest: .25 }, up: { brow: .8 } }, dive: { low: { laugh: .5, smile: .5 }, up: { brow: .3 } }, land: { low: { mbp: .7, smile: .3 }, up: { brow: .4 } },
  pull: { low: { ee: .65, mbp: .35 }, up: { frown: .6 } }, play: { low: { mbp: .75, rest: .25 }, up: { frown: .3 } }, cold: { low: { ee: 1 }, up: { sadeyes: .55 } }, toss: { low: { mbp: .4, rest: .6 }, up: { brow: .25 } }, seed: { low: { rest: 1 }, up: { happy: .4 } },
  sky: { low: { rest: .6, smile: .4 }, up: { happy: .5 } }, belly: { low: { rest: .7, smile: .3 }, up: { happy: .4 } }
};

// For every place: how it is told, and what comes after.
const PLAYS = {
  intro: { rest: ['stand', 'edge', 'cool', 'float', 'knee'] },
  ruby: { tell: ['stand', 'edge', 'knee', 'stand'], rest: ['edge', 'seed', 'sky', 'cool', 'knee'] },
  topaz: { tell: ['stand', 'pull', 'edge', 'stand'], rest: ['pull', 'belly', 'edge', 'joy', 'cool'] },
  emerald: { tell: ['cool', 'edge', 'stand'], rest: ['lean', 'edge', 'folded', 'belly', 'seed'] },
  diamond: { tell: ['stand', 'float', 'cool'], rest: ['cold', 'knee', 'float', 'folded'] },
  pearl: { tell: ['edge', 'stand', 'edge'], rest: ['sway'] },
  coral: { tell: ['play', 'stand', 'play'], rest: ['play', 'cool', 'edge', 'play'] },
  hessonite: { tell: ['stand', 'knee', 'cool'], rest: ['folded', 'belly', 'knee', 'seed'] },
  sapphire: { tell: ['cool', 'edge', 'stand'], rest: ['toss', 'sky', 'folded', 'toss', 'knee'] },
  cat: { tell: ['float'], rest: ['float', 'sky', 'float', 'knee'] },
  beacon: { tell: ['stand', 'edge', 'stand'], rest: ['rod', 'sky', 'cool', 'rod', 'edge'] }
}, HARBOR = { fish: 'rod', show: 'sky', tour: 'knee', bus: 'edge', grow: 'edge', ask: 'knee' }, MOOD = { Grief: 'hug', Anger: 'stomp', Calm: 'float', Hope: 'joy' }, BPM = { Grief: 54, Anger: 132, Calm: 60, Hope: 96 };
// What the hands do while each line is spoken: [left, right] per caption, then round again. A dash leaves the hand to the pose.
const ACTS = {
  welcome: [['-', 'wave'], ['open', 'open'], ['-', 'one'], ['open', 'open']], hello: [['-', 'wave']],
  ruby: [['heart', '-'], ['heart', 'open'], ['open', 'open'], ['open', 'low'], ['-', 'show'], ['open', 'open'], ['low', 'open']],
  end: [['open', 'open'], ['heart', 'open'], ['-', 'wave']]
}, TALK = [['-', 'show'], ['open', 'open'], ['-', 'open'], ['open', 'low'], ['-', 'one'], ['open', 'open'], ['-', 'point']];

export function createActor(S) {
  let pose = 'lotus', since = 0, until = 0, via = null, viaT = 0, step = 0, place = '', shot = null, turnT = 0, ride = 'ride', rideT = 0, rideN = 0, seenTalk = -1; const none = ['-', '-'], harbor = () => S.w?.beacon?.state?.().mode; // what the visitor is doing at the harbor
  const want = n => { if (n === pose || via === n) return; const a = STAGE[pose].l, b = STAGE[n].l; if (reduced() || a === b || a === 3 || b === 3) { pose = n; since = S.t; via = null; } else { via = n; viaT = S.t; pose = a === 0 || b === 0 ? (a === 2 || b === 2 ? 'squat' : 'lotus') : 'squat'; since = S.t; } };
  return {
    harbor, get pose() { return pose; }, get since() { return S.t - since; },
    /** at once, without a way in between */
    cut(n) { pose = n; since = S.t; via = null; },
    /** one short act, then back to what came before: name of the pose, seconds, hands */
    play(n, secs, hands = none) { shot = { n, hands, until: S.t + secs }; }, get shot() { return shot && S.t < shot.until ? shot : null; }, stop() { shot = null; until = 0; },
    /** hands while line id is at caption i of n */
    hands(id, i, n) { const L = ACTS[id] || TALK; return !ACTS[id] && i === n - 1 ? ['-', 'point'] : L[i % L.length]; },
    /** on the ground: which pose, and for how long already */
    ground(id, talk) {
      if (id !== place) { place = id; step = 0; until = 0; shot = shot && S.t < shot.until ? shot : null; } const calm = reduced(), t = S.t, play = PLAYS[id] || PLAYS.ruby;
      if (via && t - viaT > .3) { const n = via; via = null; pose = n; since = t; }
      if (calm) { want('lotus'); return pose; }
      if (shot && t < shot.until) { if (STAGE[shot.n]) want(shot.n); return pose; } if (shot) { shot = null; until = 0; }
      if (talk) { const L = play.tell || ['stand', 'edge'], k = Math.min(L.length - 1, Math.floor(talk.i / Math.max(1, talk.n) * L.length)); want(L[Math.max(0, k)]); until = 0; return pose; }
      if (id === 'pearl') { want(MOOD[S.mood] || 'sway'); return pose; }
      if (id === 'beacon') { const n = HARBOR[harbor()]; if (n) { want(n); return pose; } }
      if (t >= until) { want(play.rest[step % play.rest.length]); step++; until = t + 9 + (step * 7 % 6); } return pose;
    },
    beats() { return (S.w?.pearl?.clock?.() ?? S.t) * (BPM[S.mood] || 96) / 60; },
    /** in the air: riding, looking back, standing up, turning round to talk */
    air({ talk, speed, turn, idle, auto, spin }) {
      const t = S.t; if (talk) { ride = 'talk'; rideT = t; return ride; } if (shot && t < shot.until) return ride = shot.n === 'peek' ? 'peek' : 'talk';
      if (spin > 0 || speed > 118) { ride = 'ride'; rideT = t; return ride; }
      if (idle > 6 && !auto) { const k = Math.floor((idle - 6) / 11) % 3; return ride = ['talk', 'rest', 'surf'][k]; }
      const held = t - rideT, lasts = { ride: auto ? 1.5 : 7.5, peek: 2.3, surf: 6.5, talk: .3, rest: .3 }[ride]; if (ride === 'surf' && Math.abs(turn) > .75) { ride = 'ride'; rideT = t; }
      if (held > lasts) { rideT = t; if (ride !== 'ride') ride = 'ride'; else ride = rideN++ % 2 && !auto && Math.abs(turn) < .4 && speed < 100 ? 'surf' : 'peek'; } return ride;
    },
    board() { ride = 'ride'; rideT = S.t; }
  };
}
