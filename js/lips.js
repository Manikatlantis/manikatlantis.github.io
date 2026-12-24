// The mouth follows the sounds of the recording. A track is a string of two characters for each sound: which shape the lips take,
// and for how many hundredths of a second (base 36). tools/make-voice.py writes them into voice/lines.json.
const SHAPES = {
  '.': { rest: 1 }, m: { mbp: 1 }, f: { fv: 1 }, a: { ah: 1 }, c: { ah: .5, eh: .5 }, e: { eh: 1 }, u: { eh: .45, ih: .3, rest: .25 }, i: { ih: 1 }, y: { ee: 1 }, o: { oh: 1 }, w: { oo: 1 },
  r: { oo: .45, sh: .55 }, s: { ee: .6, ih: .4 }, j: { sh: 1 }, t: { ih: .75, rest: .25 }, l: { ih: .5, eh: .5 }, k: { ih: .45, eh: .35, rest: .2 }, q: { oo: .5, oh: .3, ih: .2 }
};
const LOUD = { ah: 1, eh: .8, oh: .8, oo: .35, ih: .45, ee: .4 }; // how much a shape closes again when the voice is soft
const area = x => x <= -1 ? 0 : x >= 1 ? 1 : .5 + .5 * x + Math.sin(Math.PI * x) / (2 * Math.PI);

export function readTrack(s) { const t = [0], c = []; for (let i = 0; i < s.length; i += 2) { c.push(s[i]); t.push(t[t.length - 1] + parseInt(s[i + 1], 36) / 100); } return { t, c, i: 0 }; }

/** The mix of mouth shapes at a moment. Neighbouring sounds run into each other, and lips that have to meet always do. */
export function lipsAt(T, at, loud, out = {}) {
  for (const k in out) delete out[k]; const R = .075, { t, c } = T; while (T.i > 0 && t[T.i] > at - R) T.i--; while (T.i < c.length - 1 && t[T.i + 1] < at - R) T.i++;
  let sum = 0; for (let i = T.i; i < c.length && t[i] < at + R; i++) {
    const shut = c[i] === 'm' || c[i] === 'f', w = (area((t[i + 1] - at) / R) - area((t[i] - at) / R)) * (shut ? 2.6 : 1); if (w <= 0) continue; sum += w; const S = SHAPES[c[i]] || SHAPES['.']; for (const k in S) out[k] = (out[k] || 0) + S[k] * w;
  }
  if (!sum) { out.rest = 1; return out; } let soft = 0; for (const k in out) { out[k] /= sum; const s = (LOUD[k] || 0) * (1 - loud) * .6; soft += out[k] * s; out[k] *= 1 - s; } out.rest = (out.rest || 0) + soft; return out;
}
