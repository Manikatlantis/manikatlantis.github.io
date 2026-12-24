// Manik's head. The cartoon picture was redrawn from 24 angles, each with its own mouths and eyes, and every angle is laid over a
// surface of its real depth. On screen the angles nearest to where the visitor stands are blended, so the face is right from each side.
// All four are first drawn solid, the nearest one on top: together they give the outline, with an ear that only one angle can see. Then
// the other three are mixed in.
import * as THREE from '../vendor/three.module.js';
import { V, clamp, json, lerp, smooth } from './kit.js';

// The site ends in a film curve that bends all colors. This is that curve backwards, so that the figure keeps the colors of its picture.
const inv = (...a) => new THREE.Matrix3().set(...a).invert();
export const FILM = `uniform mat3 uIn,uOut;uniform vec3 uTint;uniform float uBack;
vec3 film(vec3 c){c*=uTint;if(uBack<.5)return c;vec3 y=clamp(uOut*c,0.,.985),a=1.-.983729*y,b=.0245786-.432951*y,d=.000090537+.238081*y;return uIn*((-b+sqrt(b*b+4.*a*d))/(2.*a))*(.6/1.05);}`;
export const filmUniforms = () => ({ uIn: { value: inv(.59719, .35458, .04823, .076, .90834, .01566, .0284, .13383, .83777) }, uOut: { value: inv(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602) }, uTint: { value: new THREE.Color(1, 1, 1) }, uBack: { value: 1 } });

const PULL = 14; // the outline of an angle that hardly counts is drawn in by this many pixels, so that its curls do not stand out behind the others

// A shape that was not drawn for an angle is made of the ones that were.
const INSTEAD = {
  eh: { ih: .45, ah: .55 }, ee: { ih: .6, smile: .4 }, oo: { oh: .6, mbp: .4 }, sh: { ih: 1 }, fv: { mbp: 1 }, laugh: { ah: .6, smile: .4 }, sad: { mbp: 1 }, mbp: { rest: 1 }, oh: { ah: .55, ih: .45 },
  up: { open: 1 }, down: { open: 1 }, frown: { open: 1 }, sadeyes: { brow: .6, open: .4 }, happy: { half: .35, open: .65 }, left: { open: 1 }, right: { open: 1 }
};
const VERT = `attribute vec2 at;attribute vec4 ctl;uniform sampler2D uFl,uFu;uniform vec4 uLc[4],uUc[4],uLw,uUw,uLr,uUr,uBc;uniform vec3 uEx,uEy;
varying vec2 v0,vF;varying vec4 vl0,vl1,vu0,vu1;
vec2 row(sampler2D s,float i,float r){return i>254.5?vec2(0.):texelFetch(s,ivec2(int(i+.5),int(r+.5)),0).rg;}
void main(){vec2 a[4],b[4],d=vec2(0.);for(int i=0;i<4;i++){a[i]=row(uFl,ctl.x,uLr[i]);b[i]=row(uFu,ctl.y,uUr[i]);d+=a[i]*uLw[i]+b[i]*uUw[i];}
v0=at*uBc.xy+uBc.zw;vl0=vec4((at+a[0])*uLc[0].xy+uLc[0].zw,(at+a[1])*uLc[1].xy+uLc[1].zw);vl1=vec4((at+a[2])*uLc[2].xy+uLc[2].zw,(at+a[3])*uLc[3].xy+uLc[3].zw);
vu0=vec4((at+b[0])*uUc[0].xy+uUc[0].zw,(at+b[1])*uUc[1].xy+uUc[1].zw);vu1=vec4((at+b[2])*uUc[2].xy+uUc[2].zw,(at+b[3])*uUc[3].xy+uUc[3].zw);
vF=ctl.zw/255.;vec4 e=modelViewMatrix*vec4(position+uEx*d.x+uEy*d.y,1.),n;gl_Position=projectionMatrix*e;e.z+=.3*(1.-smoothstep(4.6,5.4,position.y));n=projectionMatrix*e;gl_Position.z=n.z/n.w*gl_Position.w;}`; // the jaw counts as a little nearer than it is, so that its drawn edge shows and not the line where it cuts into the neck
const FRAG = `uniform sampler2D uBase,uLow,uUp;uniform vec4 uLt,uUt,uEdge,uBc;uniform float uMix,uPull;varying vec2 v0,vF;varying vec4 vl0,vl1,vu0,vu1;${FILM}
void main(){vec4 b=texture2D(uBase,clamp(v0,uEdge.xy,uEdge.zw));
if(vF.x>.002){vec3 l=texture2D(uLow,vl0.xy).rgb*uLt.x;if(uLt.y>0.)l+=texture2D(uLow,vl0.zw).rgb*uLt.y;if(uLt.z>0.)l+=texture2D(uLow,vl1.xy).rgb*uLt.z;if(uLt.w>0.)l+=texture2D(uLow,vl1.zw).rgb*uLt.w;b.rgb=mix(b.rgb,l,vF.x);}
if(vF.y>.002){vec3 u=texture2D(uUp,vu0.xy).rgb*uUt.x;if(uUt.y>0.)u+=texture2D(uUp,vu0.zw).rgb*uUt.y;if(uUt.z>0.)u+=texture2D(uUp,vu1.xy).rgb*uUt.z;if(uUt.w>0.)u+=texture2D(uUp,vu1.zw).rgb*uUt.w;b.rgb=mix(b.rgb,u,vF.y);}
float a=b.a;if(uPull>.1)a=min(a,texture2D(uBase,clamp(v0+normalize((v0-uBc.zw)/uBc.xy-256.)*uPull*uBc.xy,uEdge.xy,uEdge.zw)).a);
a*=uMix;if(a<.012)discard;gl_FragColor=vec4(film(b.rgb),a);
#include <colorspace_fragment>
}`;

// Manik wanted a slimmer face than the drawn one. From the cheekbones down, everything beside nose, mouth and chin lies closer to the
// middle of the head, and the way from the eyes to the chin is a little longer, as it is in photos. turn: degrees to the side of the nose.
const MID = -.82, HALF = 1.05, LOOK = .14, LONG = .09;
const slim = (turn, y) => LOOK * (1 - smooth(4.95, 5.8, y)) * smooth(12, 70, Math.abs(turn)) * (1 - smooth(115, 150, Math.abs(turn)));
const longer = y => { const u = Math.max(0, 5.7 - y); return y - LONG * u * u / (u + .35) * .71; };
/** The same for a closed head: p holds points around o */
export function slimmer(p, [ox, oy, oz]) {
  for (let i = 0; i < p.length; i += 3) { const x = p[i] + ox, y = p[i + 1] + oy, z = p[i + 2] + oz - MID, k = 1 - slim(Math.atan2(x, z) * 57.2958 - 9, y); p[i] = x * k - ox; p[i + 1] = longer(y) - oy; p[i + 2] = z * k + MID - oz; } return p;
}

export async function createHead(U) {
  const load = f => new THREE.TextureLoader().loadAsync('data/' + f).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }, () => { throw Error('data/' + f); });
  const unzip = r => { if (!r.ok) throw Error('head.bin ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
  const [m, bin, base, low, up] = await Promise.all([json('data/head.json'), fetch('data/head.bin').then(unzip), load('head.webp'), load('lips.webp'), load('eyes.webp')]);
  const group = new THREE.Group(), table = ({ o, w, h }) => { const n = w * h, a = new Int8Array(bin, o, n * 2), f = new Float32Array(n * 2), t = new THREE.DataTexture(f, w, h, THREE.RGFormat, THREE.FloatType); for (let i = 0; i < n; i++) { f[i * 2] = a[i] * m.ms; f[i * 2 + 1] = a[n + i] * m.ms; } t.needsUpdate = true; return t; }, fl = table(m.fl), fu = table(m.fu);
  // Points are stored as steps from one to the next: where in the picture, and how near (sixteenths of a pixel).
  const N = m.views.reduce((s, v) => s + v.n, 0), pts = new Int16Array(bin, m.at[0], N * 2), dep = new Int16Array(bin, m.at[1], N), tri = new Int16Array(bin, m.at[2]), ctl = new Uint8Array(bin, m.at[3], N * 4); let vo = 0, to = 0;
  const views = m.views.map(v => { const V0 = vo, T0 = to; vo += v.n; to += v.m * 3; let g = null; return { ...v, row: v.i[1], col: v.i[0], get g() { return g ||= surface(v, V0, T0); } }; });
  function surface({ n, m, o, x, y, a: [turn] }, V0, T0) {
    const side = Math.hypot(x[0], x[2]), ex = x[0] / side, ez = x[2] / side, face = turn + 1; // the nose points at -1 degree
    const l = Math.hypot(...x), z = [(x[2] * y[1] - x[1] * y[2]) / l, (x[0] * y[2] - x[2] * y[0]) / l, (x[1] * y[0] - x[0] * y[1]) / l], p = new Float32Array(n * 3), at = new Float32Array(n * 2), c = new Uint8Array(n * 4), near = new Float32Array(n);
    for (let i = 0, u = 0, v = 0, w = 0; i < n; i++) { u += pts[(V0 + i) * 2]; v += pts[(V0 + i) * 2 + 1]; w += dep[V0 + i]; const a = at[i * 2] = u / 16, b = at[i * 2 + 1] = v / 16, d = near[i] = w / 16; for (let k = 0; k < 3; k++) p[i * 3 + k] = o[k] + a * x[k] + b * y[k] + d * z[k]; for (let k = 0; k < 4; k++) c[i * 4 + k] = ctl[N * k + V0 + i]; const s = p[i * 3] * ex + (p[i * 3 + 2] - MID) * ez, e = clamp(s, -HALF, HALF), k = e * slim(face + Math.asin(e / HALF) * 57.2958, p[i * 3 + 1]); p[i * 3] -= k * ex; p[i * 3 + 1] = longer(p[i * 3 + 1]); p[i * 3 + 2] -= k * ez; }
    const t = new Uint16Array(m * 3), key = new Float32Array(m); for (let i = 0, a = 0; i < m; i++) { a += tri[T0 + i * 3]; t[i * 3] = a; t[i * 3 + 1] = a + tri[T0 + i * 3 + 1]; t[i * 3 + 2] = a + tri[T0 + i * 3 + 2]; key[i] = near[t[i * 3]] + near[t[i * 3 + 1]] + near[t[i * 3 + 2]]; }
    const order = Uint16Array.from(key, (_, i) => i).sort((a, b) => key[a] - key[b]), idx = new Uint16Array(m * 3); order.forEach((j, i) => { for (let k = 0; k < 3; k++) idx[i * 3 + k] = t[j * 3 + k]; }); // far ones first, so that near ones cover them
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('at', new THREE.BufferAttribute(at, 2)); g.setAttribute('ctl', new THREE.BufferAttribute(c, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
  }
  const rows = [0, 1, 2].map(r => views.filter(v => v.row === r).sort((a, b) => a.a[0] - b.a[0])).filter(r => r.length), tilt = rows.map(r => r.reduce((s, v) => s + v.a[1], 0) / r.length);
  const v4 = () => new THREE.Vector4(), layers = [0, 1, 2, 3, 4, 5, 6].map(k => {
    const u = { ...U, uFl: { value: fl }, uFu: { value: fu }, uBase: { value: base }, uLow: { value: low }, uUp: { value: up }, uLc: { value: [v4(), v4(), v4(), v4()] }, uUc: { value: [v4(), v4(), v4(), v4()] }, uLw: { value: v4() }, uUw: { value: v4() }, uLt: { value: v4() }, uUt: { value: v4() }, uLr: { value: v4() }, uUr: { value: v4() }, uBc: { value: v4() }, uEdge: { value: v4() }, uEx: { value: V() }, uEy: { value: V() }, uMix: { value: 1 }, uPull: { value: 0 } };
    const x = new THREE.Mesh(views[0].g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); x.renderOrder = 6 + k; x.frustumCulled = false; group.add(x); return { x, u };
  });
  const R = m.r, d = V(), q = new THREE.Quaternion(), c = V(), center = V(0, 5.4, 0), mouth = { rest: 1 }, eyes = { open: 1 }, OPEN = { rest: 0, mbp: 0, fv: .1, sad: 0, smile: .35, ih: .35, ee: .35, sh: .4, oo: .4, eh: .7, oh: .8, ah: 1, laugh: 1 };
  // which shapes an angle shows for the wanted mix, at most four of them
  function pick(want, have, W, T, C, Rw, open) {
    const sum = {}; const add = (n, w, deep) => { if (w <= 0) return; const key = n === 'sadeyes' ? 'sad' : n; if (have[key]) sum[key] = (sum[key] || 0) + w; else if (deep < 4) for (const [k, v] of Object.entries(INSTEAD[n] || { [open ? 'rest' : 'open']: 1 })) add(k, w * v, deep + 1); };
    for (const n in want) add(n, want[n], 0); const top = Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, e) => s + e[1], 0) || 1; let tt = 0; const tex = top.map(([n, w]) => { const k = w / all * (open ? .3 + (OPEN[n] ?? .3) : 1); tt += k; return k; });
    for (let i = 0; i < 4; i++) { const e = top[i]; W.setComponent(i, e ? e[1] / all : 0); T.setComponent(i, e ? tex[i] / tt : 0); if (e) { const [cell, r] = have[e[0]]; C[i].fromArray(cell); Rw.setComponent(i, r); } else { C[i].copy(C[0]); Rw.setComponent(i, Rw.x); } }
  }
  const between = (list, x, a = .24) => { let i = 0; while (i < list.length - 2 && x > list[i + 1]) i++; const f = list.length < 2 ? 0 : clamp((x - list[i]) / (list[i + 1] - list[i]), 0, 1); return [i, smooth(a, 1 - a, f)]; };
  const api = {
    group, mouth, eyes, views, layers, core: null, yaw: 0, pitch: 0,
    /** from: where the viewer is, in world coordinates */
    update(from) {
      group.updateWorldMatrix(true, false); c.copy(center).applyMatrix4(group.matrixWorld); d.copy(from).sub(c).normalize(); group.getWorldQuaternion(q); d.applyQuaternion(q.invert()); d.y = -d.y; d.z = -d.z;
      const x = R[0] * d.x + R[3] * d.y + R[6] * d.z, y = R[1] * d.x + R[4] * d.y + R[7] * d.z, z = R[2] * d.x + R[5] * d.y + R[8] * d.z; // back to the angles the pictures were made for
      const pitch = api.pitch = Math.atan2(-y, -z) * 57.2958, back = z > 0, yaw = api.yaw = back ? Math.sign(x) * (180 - Math.asin(clamp(Math.abs(x), 0, 1)) * 57.2958) : Math.asin(clamp(x, -1, 1)) * 57.2958;
      const [r, fr] = between(tilt, back ? 4 : pitch, .36), near = [];
      [[r, 1 - fr], [r + 1, fr]].forEach(([i, w]) => { const row = rows[i]; if (!row) return; const [k, f] = between(row.map(v => v.a[0]), yaw); for (const [v, u] of [[row[k], w * (1 - f)], [row[k + 1], w * f]]) if (v && (u > .004 || Math.abs(v.a[0]) < 40)) near.push([v, u, Math.abs(v.a[0]) < 40 ? 1 : smooth(0, .3, u)]); });
      near.sort((a, b) => a[1] - b[1]); let sum = near.at(-1)[1]; const plan = near.map((e, i) => i < near.length - 1 ? [e[0], e[2], PULL * (1 - smooth(0, .5, e[1]))] : [e[0], 1, 0]); api.near = near.length; for (const e of near.slice(0, -1).reverse()) if (e[1] > .004) plan.push([e[0], e[1] / (sum += e[1]), PULL * (1 - smooth(0, .5, e[1]))]);
      const far = Math.hypot(Math.max(0, Math.abs(yaw + 1) - 58), Math.max(0, Math.abs(pitch) - 30)), turned = Math.max(Math.abs(yaw), Math.abs(pitch) * 1.7), seen = 1 - smooth(1, 12, far); // past the drawn angles the closed head takes over
      if (api.core) { api.core.visible = turned > 38; api.core.scale.setScalar(lerp(.865, .99, 1 - seen)); }
      layers.forEach(({ x: o, u }, k) => {
        const e = plan[k]; o.visible = !!e && seen > .01; if (!o.visible) return; const v = e[0]; u.uMix.value = e[1] * seen; u.uPull.value = e[2]; if (o.geometry !== v.g) o.geometry = v.g; u.uBc.value.fromArray(v.b); u.uEdge.value.fromArray(v.e); u.uEx.value.fromArray(v.x); u.uEy.value.fromArray(v.y);
        pick(mouth, v.low, u.uLw.value, u.uLt.value, u.uLc.value, u.uLr.value, true); pick(eyes, v.up, u.uUw.value, u.uUt.value, u.uUc.value, u.uUr.value, false);
      });
    },
    say(o) { for (const k in mouth) delete mouth[k]; Object.assign(mouth, o); }, see(o) { for (const k in eyes) delete eyes[k]; Object.assign(eyes, o); }
  };
  return api;
}
