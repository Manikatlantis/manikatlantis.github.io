// Hear Me Out: one melody, four feelings. A boat folded from somebody's story crosses a sea made of notes, through one gate for each stage
// of the pipeline. The mood picks the music, and the music moves the rest: the sky, the weather, the water, and the eight notes written
// across the sky, which are the same eight notes every time.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, shader, FOG_FRAG, NOISE, canvasTex, paper, mesh, cut, merge, polyShape, svgish, damp, clamp, lerp, rng, glow, word, smooth, json, reduced, beside } from '../kit.js';

const COLS = ['top', 'mid', 'acc', 'low', 'fog', 'sun', 'hemi', 'ground', 'water'], NUMS = ['key', 'stars', 'band', 'bloom', 'haze', 'dye'];
const MOODS = {
  Grief: {
    bpm: 54, sea: ['#091430', '#2b4e80', '#c2d8f2'], amp: 2.7, freq: .8, sharp: 0, pace: .5, pit: 1.5, flow: 1.4, shine: .62, line: '#c9dcf6', gate: '#9dbde6', scale: [0, 2, 3, 5, 7, 8, 10], stave: [-1, 3, 4, 3, 1, 2, 0, -1],
    sky: ['#081128', '#1a2d50', '#38557a', '#7f98b2', '#22354f', '#d4e2f4', '#9fb9dd', '#141f3c', '#132844', 1.25, .15, .55, .3, 1.2, .88],
    say: ['Grief: 54 beats a minute, a cello over a soft piano.', 'Every drop that lands is a note.'], text: ['“I still set the table for two.”', 'Grief, 54 beats a minute, D minor', '“Your chair still holds the light.”', 'D  A  Bb  A  F  G  E  D'],
  },
  Anger: {
    bpm: 132, sea: ['#130b3c', '#5836c2', '#ffd884'], amp: 5, freq: 1.5, sharp: .8, pace: 2.1, pit: 9, flow: 11, shine: 1, line: '#ffd98c', gate: '#ffc45e', scale: [-2, -1, 1, 3, 5, 6, 8], stave: [-2, 2, 3, 2, 0, 1, -1, -2],
    sky: ['#060516', '#21154f', '#4a2d9c', '#8d62f0', '#241a50', '#ffd28c', '#a998ff', '#120c30', '#1d1050', 1.5, .1, .7, .4, .9, .92],
    say: ['Anger: 132 beats a minute, low strings, brass and drums.', 'The melody is still in there.'], text: ['“They never even said sorry.”', 'Anger, 132 beats a minute, C minor', '“Now hear how loud I never was.”', 'C  G  Ab  G  Eb  F  Db  C'],
  },
  Calm: {
    bpm: 60, sea: ['#0c4f63', '#3fb3ac', '#f6fbe6'], amp: .85, freq: .5, sharp: 0, pace: .4, pit: 0, flow: .9, shine: .74, line: '#fdfff0', gate: '#fff3d2', scale: [0, 2, 4, 7, 9], stave: [6, 3, 4, 3, 1, 2, 0, -1],
    sky: ['#0d4668', '#2b95a4', '#74d0bf', '#c4f3dc', '#4ba3a9', '#fff3d6', '#dffdf4', '#1d6270', '#1f8f98', 2.1, .5, .05, .16, .5, .7],
    say: ['Calm: 60 beats a minute, harp and flute.', 'Breathe in as the ring grows, out as it shrinks.'], text: ['“For an hour, nobody needed me.”', 'Calm, 60 beats a minute, D major', '“Let the water do the talking.”', 'D  A  B  A  F#  G  E  D'],
  },
  Hope: {
    bpm: 96, sea: ['#1c4fa6', '#4f9fe8', '#fff1c8'], amp: 2.4, freq: 1, sharp: .15, pace: 1, pit: 0, flow: 4, shine: .7, line: '#fff6dc', gate: '#ffcf6e', scale: [0, 2, 4, 7, 9], stave: [-1, 3, 4, 3, 1, 2, 0, -1],
    sky: ['#174fae', '#4a9af0', '#ffcf9a', '#ffd977', '#7fb0e4', '#ffe6ac', '#fff1de', '#5673b4', '#2c6fc4', 2.5, 0, -.05, .16, .4, .75],
    say: ['Hope: 96 beats a minute, piano, violins and horns.', 'The same eight notes as grief.'], text: ['“I got on the train anyway.”', 'Hope, 96 beats a minute, D major', '“Every window turning gold.”', 'D  A  B  A  F#  G  E  D'],
  },
};
for (const m of Object.values(MOODS)) { m.sea = m.sea.map(C); m.line = C(m.line); m.gate = C(m.gate); m.pal = Object.fromEntries([...COLS.map((k, i) => [k, C(m.sky[i])]), ...NUMS.map((k, i) => [k, m.sky[COLS.length + i]])]); }
// the sky reads this object on every frame, so changing it changes the weather
export const palette = Object.fromEntries([...COLS.map(k => [k, MOODS.Hope.pal[k].clone()]), ...NUMS.map(k => [k, MOODS.Hope.pal[k]])]);

const GLYPHS = 4;
function atlas() { // quarter note, eighth note, two eighths, sharp
  return canvasTex(512, 128, x => {
    x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round'; const head = (a, b) => { x.save(); x.translate(a, b); x.rotate(-.35); x.beginPath(); x.ellipse(0, 0, 17, 12, 0, 0, TAU); x.fill(); x.restore(); }, stem = (a, b, c) => { x.lineWidth = 6; x.beginPath(); x.moveTo(a, b); x.lineTo(a, c); x.stroke(); };
    head(52, 98); stem(67, 94, 22);
    head(172, 98); stem(187, 94, 22); x.beginPath(); x.moveTo(187, 22); x.bezierCurveTo(190, 44, 222, 50, 212, 82); x.bezierCurveTo(212, 62, 196, 56, 187, 52); x.fill();
    head(287, 100); head(343, 92); stem(301, 96, 28); stem(357, 88, 20); x.lineWidth = 15; x.beginPath(); x.moveTo(303, 30); x.lineTo(355, 22); x.stroke();
    x.lineWidth = 8; stem(434, 112, 30); stem(458, 104, 20); x.lineWidth = 12; x.beginPath(); x.moveTo(418, 54); x.lineTo(474, 40); x.moveTo(418, 90); x.lineTo(474, 76); x.stroke();
  }, false);
}
// The clef is drawn with one stroke of a broad pen: from the dot at the foot, up, over, and round the line of the note G.
function clef() {
  const pts = [[-.62, -2.55], [-.35, -3.0], [.2, -3.05], [.5, -2.45], [.32, -1.2], [.05, .6], [-.12, 2.2], [.02, 3.5], [.42, 4.15], [.72, 3.6], [.55, 2.7], [-.1, 1.75], [-.95, .75], [-1.2, -.3], [-.65, -1.0], [.25, -1.05], [.95, -.5], [.85, .3], [.2, .62], [-.4, .3], [-.42, -.25], [-.1, -.5]], pen = [.3, .1, .1, .13, .12, .11, .13, .16, .12, .2, .28, .3, .3, .28, .22, .16, .18, .2, .17, .12, .08, .05];
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, 'centripetal');
  return canvasTex(192, 448, (x, w, h) => { x.fillStyle = '#fff'; const k = 54, n = 900; for (let i = 0; i <= n; i++) { const u = i / n, p = curve.getPoint(u), f = u * (pen.length - 1), j = Math.min(pen.length - 2, Math.floor(f)), r = lerp(pen[j], pen[j + 1], f - j) * k * .62; x.beginPath(); x.arc(w / 2 + p.x * k, h * .56 - p.y * k, Math.max(1.6, r), 0, TAU); x.fill(); } });
}
// a strip of paper with a line of writing, or the shape of a voice
function strip(text, env) {
  const long = text && text.length > 24, cutAt = long ? text.lastIndexOf(' ', Math.ceil(text.length / 2) + 3) : 0, rows = long ? [text.slice(0, cutAt), text.slice(cutAt + 1)] : [text || ''], c = document.createElement('canvas'), x = c.getContext('2d'), f = "64px 'Rozha One', serif"; x.font = f;
  const w = Math.ceil(text ? Math.max(...rows.map(r => x.measureText(r).width)) + 90 : 640), h = 74 * rows.length + 46; c.width = w; c.height = h; x.fillStyle = '#fffaf0'; x.beginPath(); const r = rng(w); x.moveTo(6, 6); for (let i = 1; i < 24; i++) x.lineTo(i / 24 * w, 4 + r() * 5); x.lineTo(w - 6, 6); for (let i = 1; i < 6; i++) x.lineTo(w - 3 - r() * 6, i / 6 * h); x.lineTo(w - 6, h - 6); for (let i = 23; i > 0; i--) x.lineTo(i / 24 * w, h - 4 - r() * 5); x.lineTo(6, h - 6); for (let i = 5; i > 0; i--) x.lineTo(3 + r() * 6, i / 6 * h); x.fill();
  x.fillStyle = '#1b2f5c'; x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; if (text) rows.forEach((s, i) => x.fillText(s, w / 2, 62 + i * 74)); else for (let i = 0; i < 56; i++) { const v = +(env[Math.floor(i / 56 * env.length)] || 4) / 9, b = 6 + v * 64 * (.55 + .45 * Math.abs(Math.sin(i * 1.7))); x.fillRect(38 + i * 10.1, h / 2 - b / 2, 5.4, b); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, w: w * .06, h: h * .06 };
}
function boatGeometry() { // the paper boat everybody learns to fold
  const P = [[-5.4, 3.1, 0], [5.4, 3.1, 0], [-2.5, 0, 0], [2.5, 0, 0], [0, 2.5, 2.3], [0, 2.5, -2.3], [0, 6.1, 0], [-2.7, 1.9, 0], [2.7, 1.9, 0], [0, 2.1, 1.3], [0, 2.1, -1.3]], T = [[0, 2, 4], [2, 3, 4], [3, 1, 4], [2, 0, 5], [3, 2, 5], [1, 3, 5], [7, 9, 6], [9, 8, 6], [10, 7, 6], [8, 10, 6]], p = [], uv = [];
  for (const t of T) for (const i of t) { p.push(...P[i]); uv.push((P[i][0] + 5.4) / 10.8, P[i][1] / 6.1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const RAD = 62, NAMES = ['Story', 'Feeling', 'Words', 'Melody', 'Voice'], WHEN = [.045, .24, .44, .64, .84];

export async function create({ group, S, audio }) {
  const D = await json('data/moods.json'), still = reduced(), r = rng(4); let mood = 'Hope', M = MOODS.Hope, song = D.hope, pos = 0, last = 0, ev = 0, beat = 0, stage = -1, hero = 1;
  const w = { Grief: 0, Anger: 0, Calm: 0, Hope: 1 }; // how much of each weather there is right now

  // ---- the sea: sheet music that moves like water ---------------------------
  const PER = 8.4, LINE = 1.05; // a stave every PER units, its five lines LINE apart
  const rip = Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)); let ri = 0;
  const U = { uAt: { value: atlas() }, uAmp: { value: M.amp }, uFr: { value: M.freq }, uPh: { value: 0 }, uFlow: { value: 0 }, uSharp: { value: M.sharp }, uPit: { value: 0 }, uA: { value: M.sea[0].clone() }, uB: { value: M.sea[1].clone() }, uC: { value: M.sea[2].clone() }, uRip: { value: rip }, uHand: { value: V(0, 0, 999) }, uLamp: { value: new THREE.Vector4(0, 0, 0, 0) }, uRain: { value: 0 }, uSunny: { value: 1 }, uFlash: { value: 0 }, uShine: { value: M.shine } };
  const wave = `uniform vec4 uRip[10];uniform vec3 uHand;uniform float uAmp,uFr,uPh,uSharp,uPit,uTime,uFlow;
  float wob(float x){return 5.*sin(x*.043+1.)+2.2*sin(x*.017-2.);}
  float sea(vec2 q){float l=length(q),a=sin(q.x*.09*uFr+uPh)*cos(q.y*.07*uFr-uPh*.8),b=sin((q.x+q.y)*.16*uFr-uPh*1.4),c=sin(q.y*.31*uFr+uPh*2.);a=mix(a,1.-2.*abs(a),uSharp);b=mix(b,1.-2.*abs(b),uSharp);
  float h=(a+.5*b+.28*c)*uAmp*(.2+.8*(1.-smoothstep(${RAD - 16}.,${RAD}.,l)))-exp(-dot(q-vec2(5.,-30.),q-vec2(5.,-30.))*.009)*uPit;for(int i=0;i<10;i++){float d=distance(q,uRip[i].xy),t=uTime-uRip[i].z,f=d-t*17.;h+=uRip[i].w*3.6*exp(-f*f*.045)*exp(-t*.95)*step(0.,t);}
  vec2 m=q-uHand.xz;return h+2.6*exp(-dot(m,m)*.02);}`;
  const water = `uniform vec4 uLamp;uniform float uRain,uSunny,uFlash;${NOISE}
  vec3 lit(vec3 c,vec2 q){vec2 d=q-uLamp.xy;c+=vec3(1.,.72,.38)*uLamp.z*(exp(-dot(d,d)*.012)*.5+exp(-dot(d,d)*.0016)*.12);
  float path=exp(-q.x*q.x*mix(.012,.0022,smoothstep(-60.,20.,q.y)))*(1.-smoothstep(-55.,45.,q.y));c+=vec3(1.,.7,.3)*uSunny*path*.34*(.5+.5*sin(q.y*1.7+q.x*.6+uLamp.w*2.)*sin(q.x*.9-uLamp.w));
  if(uRain>.01){vec2 g=floor(q/5.),o=fract(q/5.)-.5;float s=h21(g),t=fract(uLamp.w*.55+s*7.),e=length(o-(vec2(h21(g+3.),h21(g+9.))-.5)*.5)-t*.24;c+=vec3(.6,.72,.9)*uRain*.5*(1.-smoothstep(.0,.028,abs(e)))*(1.-t)*step(.25,fract(s*13.));}
  return c+vec3(.86,.84,1.)*uFlash*.5;}`;
  const bg = new THREE.RingGeometry(.1, RAD - 1, 132, 66); bg.rotateX(-Math.PI / 2);
  group.add(new THREE.Mesh(bg, shader({ uniforms: { ...U, uSunCol: G.uSunCol }, side: THREE.DoubleSide, vertexShader: `varying float vH,vD;varying vec2 vQ;varying vec3 vN,vW;${wave}void main(){vec3 p=position;vQ=p.xz;float h=sea(p.xz),e=.8;p.y=h-.4;vH=h/(uAmp*1.7+1.2);vN=normalize(vec3(sea(vQ-vec2(e,0.))-sea(vQ+vec2(e,0.)),2.*e,sea(vQ-vec2(0.,e))-sea(vQ+vec2(0.,e))));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`, fragmentShader: `uniform vec3 uA,uB,uC,uSunCol;uniform float uFlow,uSharp,uShine;varying float vH,vD;varying vec2 vQ;varying vec3 vN,vW;${water}${FOG_FRAG}
    float wob(float x){return 5.*sin(x*.043+1.)+2.2*sin(x*.017-2.);}
    void main(){vec3 n=normalize(vN);float g=vnoise(vec3(vQ*.55,uLamp.w*.25))*.6+vnoise(vec3(vQ*1.9,1.))*.4,l=(vH*.5+.5)*5.+g*.9,f=fract(l),k=(floor(l)+.5)/6.;
    vec3 c=mix(uA,uB,smoothstep(.12,.92,k));c=mix(c,mix(uB,uC,.34),smoothstep(.76,1.12,k));c*=mix(.86,1.,smoothstep(0.,.35,f));
    c*=.42+.85*max(0.,dot(n,normalize(vec3(-.25,.8,-.5))));vec3 v=normalize(cameraPosition-vW);float sp=pow(max(0.,dot(reflect(-v,n),normalize(vec3(0.,.3,-1.)))),46.);c+=uSunCol*sp*(.16+.4*uSunny);c=mix(c,uC*.8,pow(max(0.,1.-max(0.,dot(n,v))),4.)*.14);
    float s=vQ.y-wob(vQ.x)+${LINE},w=fwidth(s)/${LINE},b=mod(s,${PER}),li=b/${LINE}+.5,i=floor(li),a=step(.5,i)*step(i,5.5)*(1.-smoothstep(.055,.055+w*1.3,abs(fract(li)-.5)))*clamp(.17/w,0.,1.);
    float x=abs(mod(vQ.x+uFlow,14.4)-7.2),wx=fwidth(vQ.x);a=max(a,step(${(LINE * .94).toFixed(3)},b)*step(b,${(LINE * 5.06).toFixed(3)})*(1.-smoothstep(.07,.07+wx*1.3,x))*clamp(.6/wx,0.,1.));
    c=mix(c,uC*uShine*(.95+.5*max(0.,vH)),a*.6);gl_FragColor=vec4(fogged(lit(c,vQ),vD),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })));
  // the notes stand on their lines and travel with them; smaller ones break off the crests like foam
  const ROW = 19, COL = 48, NF = 3600, NN = ROW * COL + NF, p = new Float32Array(NN * 3), k = new Float32Array(NN * 4); { let i = 0; for (let j = 0; j < ROW; j++) { let y = 4; for (let c = 0; c < COL; c++, i++) { y = clamp(y + Math.round((r() - .5) * 5), 0, 8); const rest = r() < .16 || c % 4 === 3 && r() < .5; p.set([(c + .5) / COL * 2 * RAD - RAD + (r() - .5) * .5, (j - 9) * PER + y * LINE * .5, 0], i * 3); k.set([rest ? 0 : 3.3, r() < .3 ? 0 : r() < .5 ? 2 : r() < .85 ? 1 : 3, r(), 0], i * 4); } } for (let q = 0; q < NF; q++, i++) { const a = q * 2.39996, d = Math.sqrt((q + .5) / NF) * RAD; p.set([Math.cos(a) * d, Math.sin(a) * d, 1], i * 3); k.set([1 + r() * .9, Math.floor(r() * GLYPHS), r(), 1], i * 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 4));
  const ink = new THREE.Points(g, shader({
    transparent: true, depthWrite: true, uniforms: U,
    vertexShader: `attribute vec4 k;uniform float uPix;varying float vH,vD,vK,vA;varying vec2 vR,vQ;${wave}void main(){vec3 p;float a=0.,s=k.x;if(k.w<.5){p.x=mod(position.x-uFlow+${RAD}.,${RAD * 2}.)-${RAD}.;p.z=position.y+wob(p.x);}else{p.x=position.x+sin(uTime*.4+k.z*40.);p.z=position.y+cos(uTime*.33+k.z*60.);a=sin(uTime*.7+k.z*30.)*.5;}
    vQ=p.xz;float h=sea(p.xz);p.y=h;vH=h/(uAmp*1.7+1.2);if(k.w>.5){float c=smoothstep(.32,.85,vH);s*=c;p.y+=c*(.4+k.z*2.2);}else s*=1.+.3*clamp(vH,-.6,1.2);vK=k.y;vR=vec2(cos(a),sin(a));vA=(1.-smoothstep(${RAD - 9}.,${RAD - 2}.,length(p.xz)));vec4 mv=modelViewMatrix*vec4(p,1.);mv.y+=s*(.5-.24*k.w)*(1.-k.w)*.62;vD=-mv.z;gl_Position=projectionMatrix*mv;gl_PointSize=uPix*s*1.35*step(.02,vA)/vD;}`,
    fragmentShader: `uniform sampler2D uAt;uniform vec3 uA,uB,uC;uniform float uShine;varying float vH,vD,vK,vA;varying vec2 vR,vQ;${water}${FOG_FRAG}void main(){vec2 q=gl_PointCoord-.5;q=mat2(vR.x,-vR.y,vR.y,vR.x)*q*1.1+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;float a=texture2D(uAt,vec2((vK+q.x)*.25,1.-q.y)).r;if(a<.42||vA<.05)discard;vec3 c=uC*uShine*mix(.95,1.7,smoothstep(.35,1.4,vH));gl_FragColor=vec4(fogged(lit(c,vQ),vD),vA);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); ink.frustumCulled = false; group.add(ink);
  const rimM = paper('#fff', { id: 'rim' }), rim = mesh(new THREE.TorusGeometry(RAD - .5, 1, 6, 120), rimM); rim.rotation.x = Math.PI / 2; rim.position.y = -2; group.add(rim);
  const tent = a => lerp(a, 1 - 2 * Math.abs(a), U.uSharp.value);
  function sea(x, z) { const A = U.uAmp.value, F = U.uFr.value, P = U.uPh.value, l = x * x + z * z; let h = (tent(Math.sin(x * .09 * F + P) * Math.cos(z * .07 * F - P * .8)) + .5 * tent(Math.sin((x + z) * .16 * F - P * 1.4)) + .28 * Math.sin(z * .31 * F + P * 2)) * A * (.2 + .8 * smooth(RAD, RAD - 16, Math.sqrt(l))) - Math.exp(-((x - 5) ** 2 + (z + 30) ** 2) * .009) * U.uPit.value; for (const q of rip) { const t = G.uTime.value - q.z; if (t < 0 || t > 5) continue; const f = Math.hypot(x - q.x, z - q.y) - t * 17; h += q.w * 3.6 * Math.exp(-f * f * .045 - t * .95); } return h; }
  const drop = (x, z, s) => { rip[ri].set(x, z, G.uTime.value, s); ri = (ri + 1) % 10; };

  // ---- the melody, written across the sky -----------------------------------
  // `u` runs along the stave from left to right, `s` counts lines from the lowest one
  const ST = { sag: { value: 0 }, tilt: { value: .14 }, shake: { value: 0 }, ink: { value: M.line.clone() }, on: { value: 1 } };
  const stave = (u, s, t, o = V()) => { const a = (u - .5) * 2.05; o.set(Math.sin(a) * 58, 0, 14 - Math.cos(a) * 58); o.y = 28 + s * 2.5 + Math.cos(a * 1.25) * (4 - ST.sag.value * 9) + o.x * ST.tilt.value + Math.sin(u * 9 + t * .8) * .7 + Math.sin(u * 70 + t * 41 + s * 2) * ST.shake.value; return o; };
  const SEG = 110, sp = [], si = []; for (let j = 0; j < 5; j++) for (let i = 0; i <= SEG; i++) for (const e of [-1, 1]) sp.push(i / SEG, j, e); for (let j = 0; j < 5; j++) for (let i = 0; i < SEG; i++) { const a = (j * (SEG + 1) + i) * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si);
  const lines = new THREE.Mesh(sg, shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSag: ST.sag, uTilt: ST.tilt, uShake: ST.shake, uInk: ST.ink, uOn: ST.on }, vertexShader: `uniform float uTime,uSag,uTilt,uShake;varying float vU;void main(){float u=position.x,s=position.y,a=(u-.5)*2.05;vU=u;vec3 p=vec3(sin(a)*58.,0.,14.-cos(a)*58.);p.y=28.+s*2.5+cos(a*1.25)*(4.-uSag*9.)+p.x*uTilt+sin(u*9.+uTime*.8)*.7+sin(u*70.+uTime*41.+s*2.)*uShake+position.z*.15;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: `uniform vec3 uInk;uniform float uOn;varying float vU;void main(){gl_FragColor=vec4(uInk,.8*uOn*smoothstep(0.,.08,vU)*(1.-smoothstep(.92,1.,vU)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); lines.frustumCulled = false; group.add(lines);
  const key = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 17.3), new THREE.MeshBasicMaterial({ map: clef(), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); group.add(key);
  const oval = new THREE.Shape(); oval.absellipse(0, 0, 1.75, 1.2, 0, TAU, false, .42); const headG = cut(oval, .7, 10), stemG = new THREE.BoxGeometry(.3, 7.4, .4);
  const beamM = U_ => shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U_, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform vec3 uInk;uniform float uK;void main(){float x=abs(vU.x-.5)*2.;gl_FragColor=vec4(uInk,uK*(1.-x)*(1.-x)*(.25+.75*vU.y));}' });
  const notes = M.stave.map((_, i) => {
    const mat = paper('#fff8e8', { emissive: '#ffffff', ei: .2, id: 'note' + i }), o = new THREE.Group(), head = mesh(headG, mat), stem = mesh(stemG, mat); stem.position.set(1.6, 3.9, 0); o.add(head, stem); const b = { uInk: ST.ink, uK: { value: 0 } }, beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beamM(b)); beam.frustumCulled = false; const halo = glow('#fff', 12, 0); o.add(halo); group.add(o, beam);
    return { o, mat, stem, beam, b, halo, u: .2 + i * .1, step: M.stave[i], hot: 0 };
  });

  // ---- five gates and the boat -------------------------------------------------
  // a page, a heart, a speech bubble, a bell, and the rings of a voice
  const frame = [q => { q.moveTo(-7, -9); q.lineTo(-7, 9); q.lineTo(3.4, 9); q.lineTo(7, 5.4); q.lineTo(7, -9); q.closePath(); }, q => { q.moveTo(0, -9.5); q.bezierCurveTo(-4, -5.6, -10.4, -2, -10, 3.6); q.bezierCurveTo(-9.6, 9.6, -2.4, 10.4, 0, 5.4); q.bezierCurveTo(2.4, 10.4, 9.6, 9.6, 10, 3.6); q.bezierCurveTo(10.4, -2, 4, -5.6, 0, -9.5); }, q => { q.moveTo(-6, -7.4); q.bezierCurveTo(-11, -7.4, -11, -5, -11, 1); q.bezierCurveTo(-11, 8.4, -9, 8.6, 0, 8.6); q.bezierCurveTo(9, 8.6, 11, 8.4, 11, 1); q.bezierCurveTo(11, -6, 9, -7.4, 1, -7.4); q.lineTo(-5.6, -11.5); q.closePath(); }, q => { q.moveTo(-9.6, -8.6); q.bezierCurveTo(-5.4, -4.6, -8, 8.8, 0, 9.4); q.bezierCurveTo(8, 8.8, 5.4, -4.6, 9.6, -8.6); q.closePath(); }, q => { q.absarc(0, 0, 9.4, 0, TAU, false); }];
  const gates = NAMES.map((n, i) => {
    const a = (i - 1.6) * .385, o = new THREE.Group(), mat = paper('#fff4df', { emissive: '#ffffff', ei: .1, id: 'gate' + i }); o.position.set(Math.sin(a) * 42, 6, 27 - Math.cos(a) * 42); o.rotation.y = clamp(a < 0 ? -(Math.PI / 2 + a) : Math.PI / 2 - a, -.75, .75);
    const s = svgish(frame[i]), pts = s.getPoints(14); s.holes.push(new THREE.Path(pts.map(q => new THREE.Vector2(q.x * .86, q.y * .86 + (i === 1 ? .15 : 0))).reverse())); const geo = cut(s, .7, 14);
    for (let j = 0; j < 3; j++) { const t = mesh(geo, mat); t.position.z = (j - 1) * 1.9; t.userData.k = .88 - j * .15; t.scale.setScalar(t.userData.k); o.add(t); } const l = word(n, { size: 5.6, color: '#fff', glowing: true }); l.position.y = 11.8; o.add(l); group.add(o); return { o, l, mat, hot: 0 };
  });
  const way = new THREE.CatmullRomCurve3([V(-59, 0, 23), ...gates.map(q => V(q.o.position.x, 0, q.o.position.z)), V(59, 0, 23)]), along = f => { const W = [-.05, ...WHEN, 1.02]; let i = 0; while (i < 5 && f > W[i + 1]) i++; return (i + clamp((f - W[i]) / (W[i + 1] - W[i]), 0, 1)) / 6; };
  const letter = canvasTex(256, 144, (x, W, H) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, W, H); x.strokeStyle = '#7f93bd'; x.lineWidth = 2.2; const q = rng(8); for (let j = 0; j < 11; j++) { let a = 12; while (a < W - 30) { const n = 14 + q() * 34; x.beginPath(); for (let b = 0; b <= n; b += 3) x.lineTo(a + b, 10 + j * 12.6 + Math.sin(b * .9 + j) * 2.6 * q()); x.stroke(); a += n + 8; } } });
  const boat = new THREE.Group(), hull = mesh(boatGeometry(), new THREE.MeshStandardMaterial({ map: letter, emissive: '#ffffff', emissiveMap: letter, emissiveIntensity: .24, roughness: 1, side: THREE.DoubleSide, flatShading: true })), mast = new THREE.Group(), lamp = glow('#ffc87a', 13, .8), wick = mesh(new THREE.OctahedronGeometry(.62), paper('#ffd9a0', { emissive: '#ffb85a', ei: 1.6, id: 'wick' })); wick.position.set(-3.7, 4.2, 0); wick.castShadow = false; lamp.position.copy(wick.position); boat.add(hull, wick, lamp); group.add(boat, mast);
  const flagU = { uMap: { value: null }, uOpen: { value: 0 }, uWind: { value: .4 } }, flag = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 1), shader({ transparent: true, side: THREE.DoubleSide, uniforms: flagU, vertexShader: `uniform float uTime,uOpen,uWind;varying vec2 vU;varying float vS;void main(){vU=uv;vec3 p=position;p.x*=uOpen;float f=(uv.x-.5)*6.+uTime*(1.5+uWind*3.);vS=cos(f);p.z+=sin(f)*(.25+uWind*.9);p.y+=sin(f*.7+1.)*uWind*.05;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: `uniform sampler2D uMap;varying vec2 vU;varying float vS;void main(){vec4 c=texture2D(uMap,vU);if(c.a<.4)discard;gl_FragColor=vec4(c.rgb*(.62+.07*vS),c.a);
    #include <colorspace_fragment>
    }` })); flag.visible = false; flag.renderOrder = 8; mast.add(flag);
  const mastLine = mesh(new THREE.CylinderGeometry(.09, .09, 8, 5), paper('#fff4df', { id: 'mast' })); boat.add(mastLine); mastLine.position.y = 8.4;
  // letters thrown up when the boat goes through a gate
  const NB = 180, bp = new Float32Array(NB * 3), bv = new Float32Array(NB * 4), bk = new Float32Array(NB), bgm = new THREE.BufferGeometry(); for (let i = 0; i < NB; i++) { bk[i] = i % GLYPHS; bv[i * 4 + 3] = -99; } bgm.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bgm.setAttribute('v', new THREE.BufferAttribute(bv, 4)); bgm.setAttribute('k', new THREE.BufferAttribute(bk, 1)); let bi = 0;
  const spray = new THREE.Points(bgm, shader({ transparent: true, depthWrite: false, uniforms: { uAt: U.uAt, uInk: ST.ink }, vertexShader: `attribute vec4 v;attribute float k;uniform float uTime,uPix;varying float vA,vK;void main(){float t=uTime-v.w;vec3 p=position+v.xyz*t*(1.-.16*t)+vec3(sin(t*3.+k*9.),0.,cos(t*2.6+k*5.))*t*.6;vA=(1.-smoothstep(.8,2.6,t))*step(0.,t);vK=k;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPix*2.6/-m.z*step(0.,vA-.001);}`, fragmentShader: `uniform sampler2D uAt;uniform vec3 uInk;varying float vA,vK;void main(){float a=texture2D(uAt,vec2((vK+gl_PointCoord.x)*.25,1.-gl_PointCoord.y)).r;if(a*vA<.05)discard;gl_FragColor=vec4(uInk,a*vA);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); spray.frustumCulled = false; group.add(spray);
  function burst(q, n = 34, up = 9) { for (let i = 0; i < n; i++) { const a = r() * TAU; bp.set([q.x + Math.cos(a) * 5, q.y + r() * 5, q.z + Math.sin(a) * 5], bi * 3); bv.set([Math.cos(a) * 4 * r(), up * (.4 + r()), Math.sin(a) * 4 * r(), G.uTime.value + r() * .15], bi * 4); bi = (bi + 1) % NB; } bgm.attributes.position.needsUpdate = bgm.attributes.v.needsUpdate = true; }

  // ---- lights that belong to single notes: they fall for grief, rise for hope, and sit on the water for calm ----
  const NL = 26, lp = new Float32Array(NL * 3), la = new Float32Array(NL * 2), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('a', new THREE.BufferAttribute(la, 2));
  const lights = new THREE.Points(lg, shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uInk: ST.ink }, vertexShader: 'attribute vec2 a;uniform float uPix;varying float vA;void main(){vA=a.x;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPix*a.y/-m.z;}', fragmentShader: 'uniform vec3 uInk;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uInk,vA*(pow(max(0.,1.-d),2.2)+.8*(1.-smoothstep(.1,.22,d))));}' })); lights.frustumCulled = false; group.add(lights);
  const seat = n => { const a = n * 2.39996 + 1, q = 13 + clamp((n - 33) / 52, 0, 1) * 42; return [Math.cos(a) * q, Math.sin(a) * q]; };

  // ---- grief: rain ---------------------------------------------------------------
  const RN = 760, rp = new Float32Array(RN * 6), rk = new Float32Array(RN * 4); for (let i = 0; i < RN; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 60, s = r(); for (const e of [0, 1]) { rp.set([Math.cos(a) * q, 0, Math.sin(a) * q], (i * 2 + e) * 3); rk.set([s, e], (i * 2 + e) * 2); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('k', new THREE.BufferAttribute(rk, 2)); const rainU = { uK: { value: 0 } };
  const rain = new THREE.LineSegments(rg, shader({ transparent: true, depthWrite: false, uniforms: rainU, vertexShader: 'attribute vec2 k;uniform float uTime;varying float vA;void main(){vec3 p=position;float h=fract(k.x*17.3-uTime*(.62+k.x*.2));p.y=h*46.+k.y*2.6;p.x+=h*3.;vA=(.35+.65*k.y)*smoothstep(0.,.05,h)*(1.-smoothstep(.85,1.,h));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float uK;varying float vA;void main(){gl_FragColor=vec4(.74,.84,1.,vA*uK*.5);}' })); rain.frustumCulled = false; group.add(rain);
  // clouds of torn paper: they hang low for grief, close in for anger, and open for hope
  const cloudShape = s => { const q = rng(s), n = 7, W = 17 + q() * 7, b = Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * 2 - 1; return [u * W, (1 - u * u) * 3 + q() * 1.6, (1 - Math.abs(u) * .55) * (4.4 + q() * 2.4)]; }), pts = []; for (let x = -W - 4; x <= W + 4; x += .9) { let y = -1; for (const [cx, cy, cr] of b) { const d = Math.abs(x - cx); if (d < cr) y = Math.max(y, cy + Math.sqrt(cr * cr - d * d)); } if (y > -1) pts.push([x, y]); } const l = pts[0][0], e = pts.at(-1)[0]; pts.push([e + .4, -1.2]); for (let i = 9; i > 0; i--) pts.push([lerp(l, e, i / 10), -1.6 - (i % 2) * 1.1]); pts.push([l - .4, -1.2]); return polyShape(pts); };
  const cloudM = [0, 1].map(i => paper('#ffffff', { id: 'cloud' + i, emissive: '#ffffff', ei: .0 })), CC = [['#5c7296', '#3a4c70'], ['#4a3c86', '#241b50'], ['#e8fff6', '#bfeee4'], ['#fffdf6', '#ffe6bd']].map(q => q.map(C));
  const clouds = [[-30, 47, -26, 1.1], [27, 50, -30, 1.25], [-4, 56, -40, 1.5], [-46, 42, -4, .85], [47, 43, -6, .9], [8, 45, -8, .75]].map(([x, y, z, s], i) => { const o = new THREE.Group(), a = mesh(cut(cloudShape(3 + i * 7), .8, 4), cloudM[0]), b = mesh(cut(cloudShape(40 + i * 7), .8, 4), cloudM[1]); a.position.set(2, -1.6, 1.7); a.scale.setScalar(.82); b.position.z = -.6; o.add(a, b); o.castShadow = false; a.castShadow = b.castShadow = false; group.add(o); return { o, x, y, z, s, i }; });
  // ---- anger: a waterspout of notes, and lightning ------------------------------------
  const WN = 1500, wk = new Float32Array(WN * 3), wgm = new THREE.BufferGeometry(); for (let i = 0; i < WN; i++) wk.set([r(), r(), Math.floor(r() * GLYPHS)], i * 3); wgm.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WN * 3), 3)); wgm.setAttribute('k', new THREE.BufferAttribute(wk, 3)); const whirlU = { uAt: U.uAt, uK: { value: 0 }, uBeat: { value: 0 }, uB: U.uB, uC: U.uC, uTurn: { value: 0 } };
  const whirl = new THREE.Points(wgm, shader({ transparent: true, depthWrite: false, uniforms: whirlU, vertexShader: `attribute vec3 k;uniform float uTime,uPix,uK,uBeat,uTurn;varying float vA,vK,vH;void main(){float h=fract(k.x+uTime*.09),a=k.y*6.2832+uTurn*(1.7-h)+h*5.,q=(3.+25.*pow(h,1.6))*(1.+uBeat*.22*(1.-h))*(.82+.36*fract(k.y*91.));vec3 p=vec3(5.+cos(a)*q+sin(uTime*.7+h*4.)*h*5.,h*58.-7.,sin(a)*q-30.);vA=uK*smoothstep(0.,.06,h)*(1.-smoothstep(.72,1.,h));vK=k.z;vH=h;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPix*(1.9+1.8*fract(k.y*37.))*(.75+.45*uBeat)/-m.z*step(.01,uK);}`, fragmentShader: `uniform sampler2D uAt;uniform vec3 uB,uC;varying float vA,vK,vH;void main(){float a=texture2D(uAt,vec2((vK+gl_PointCoord.x)*.25,1.-gl_PointCoord.y)).r*vA;if(a<.05)discard;gl_FragColor=vec4(mix(uC*.85,uB*1.7,smoothstep(.0,.6,vH)),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); whirl.frustumCulled = false; group.add(whirl);
  const boltM = new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), bolts = [0, 1].map(() => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 6), 3)); const ix = []; for (let i = 0; i < 16; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } q.setIndex(ix); const m = new THREE.Mesh(q, boltM.clone()), h = glow('#ffd98c', 30, 0); m.frustumCulled = false; group.add(m, h); return { m, h, k: 0 }; }); let nb = 0, struck = -9;
  function strike(power = 1) { // at most one every nine tenths of a second, and none at all for people who ask for less motion
    if (still || S.t - struck < .9) return; struck = S.t; const B = bolts[nb = 1 - nb], x1 = lerp(-14, 44, r()), z1 = lerp(-42, 6, r()), x0 = x1 * .5 + (r() - .5) * 22, z0 = z1 - 6, P = B.m.geometry.attributes.position; let x = x0;
    for (let i = 0; i < 17; i++) { const u = i / 16; x = lerp(x0, x1, u) + (i % 16 ? (r() - .5) * 7 : 0); const y = lerp(48, 0, u), wd = lerp(1.1, .22, u); P.setXYZ(i * 2, x - wd, y, lerp(z0, z1, u)); P.setXYZ(i * 2 + 1, x + wd, y, lerp(z0, z1, u)); } P.needsUpdate = true; B.k = power; B.h.position.set(x1, 2, z1); U.uFlash.value = Math.max(U.uFlash.value, .5 * power); drop(x1, z1, 1.5 * power);
  }
  // ---- calm: water lilies with a light in each, and a ring that breathes ------------------
  const petal = (len, wd, open) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(wd, len * .55, 0, len); s.quadraticCurveTo(-wd, len * .55, 0, 0); const q = new THREE.ShapeGeometry(s, 4); q.rotateX(open); return q; }, lily = merge([...Array.from({ length: 8 }, (_, i) => petal(2.5, .85, 1.12).rotateY(i / 8 * TAU)), ...Array.from({ length: 6 }, (_, i) => petal(2, .7, .62).rotateY((i + .5) / 6 * TAU))]);
  const LN = 24, liliesM = paper('#fffdf4', { side: THREE.DoubleSide, emissive: '#ffe7a8', ei: .3, id: 'lily' }), lilies = new THREE.InstancedMesh(lily, liliesM, LN), pads = Array.from({ length: LN }, (_, i) => { const a = i * 2.39996 + .6, q = 11 + Math.sqrt(i / LN) * 44; return { x: Math.cos(a) * q, z: Math.sin(a) * q, s: .9 + r() * .7, a: r() * TAU, hot: 0 }; }); lilies.frustumCulled = false; lilies.castShadow = lilies.receiveShadow = false; group.add(lilies);
  const breath = { m: new THREE.Mesh(new THREE.TorusGeometry(1, .012, 6, 90), new THREE.MeshBasicMaterial({ color: '#fffbe8', transparent: true, opacity: 0, fog: false, depthWrite: false })), inn: word('breathe in', { size: 6, color: '#ffffff', glowing: true }), out: word('breathe out', { size: 6, color: '#ffffff', glowing: true }) }; group.add(breath.m, breath.inn, breath.out);
  // ---- hope: a sun of cut paper, its rays, and birds folded from notes -----------------------
  const sun = new THREE.Group(), sunM = ['#ff9f2e', '#ffb84a', '#ffd27a'].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, fog: false, depthWrite: false })); sunM.forEach((m, i) => { const q = new THREE.Mesh(new THREE.CircleGeometry(27 - i * 5, 40), m); q.position.z = i * .5; q.renderOrder = -20 + i; sun.add(q); });
  const ray = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, e = .075; ray.push(Math.cos(a) * 30, Math.sin(a) * 30, 0, Math.cos(a - e) * 150, Math.sin(a - e) * 150, 0, Math.cos(a + e) * 150, Math.sin(a + e) * 150, 0); } const rayG = new THREE.BufferGeometry(); rayG.setAttribute('position', new THREE.Float32BufferAttribute(ray, 3)); const rayU = { uK: { value: 0 } }, rays = new THREE.Mesh(rayG, shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: rayU, vertexShader: 'varying float vR;void main(){vR=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uK;varying float vR;void main(){gl_FragColor=vec4(1.,.88,.6,uK*.2*(1.-smoothstep(30.,150.,vR)));}' })); rays.position.z = -1; rays.renderOrder = -21; sun.add(rays); sun.position.set(0, -20, -96); group.add(sun);
  const BN = 84, birdG = new THREE.InstancedBufferGeometry(), wing = [[0, 0, -1.2], [0, 0, 1], [1.9, 0, -.2], [0, 0, 1], [0, 0, -1.2], [-1.9, 0, -.2], [0, 0, 1], [0, 0, 2.1], [0, .5, .9]]; birdG.setAttribute('position', new THREE.Float32BufferAttribute(wing.flat(), 3)); birdG.setAttribute('k', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: BN * 2 }, () => r())), 2)); birdG.instanceCount = BN; const birdU = { uK: { value: 0 }, uUp: { value: 0 }, uA: U.uA };
  const birds = new THREE.Mesh(birdG, shader({ side: THREE.DoubleSide, uniforms: birdU, vertexShader: `attribute vec2 k;uniform float uTime,uK,uUp;varying float vL;varying float vD;void main(){float h=fract(k.x+uTime*.045),a=k.y*6.2832+uTime*(.32+.2*k.x)+h*4.,q=(16.+30.*k.y)*(1.-.35*h),f=sin(uTime*(7.+4.*k.x)+k.y*40.);vec3 p=position;p.y+=abs(p.x)*f*.62;vL=.86+.14*f*sign(p.x);p*=(1.1+k.y*.7)*uK*smoothstep(0.,.1,h)*(1.-smoothstep(.86,1.,h))*step(k.x,uUp);float c=cos(-a),s=sin(-a);p.xz=mat2(c,s,-s,c)*p.xz;p+=vec3(cos(a)*q,2.+h*58.,sin(a)*q-4.);vec4 m=modelViewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`, fragmentShader: `varying float vL,vD;${FOG_FRAG}void main(){gl_FragColor=vec4(fogged(vec3(1.,.985,.94)*vL,vD),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); birds.frustumCulled = false; group.add(birds);

  // ---- the music leads ---------------------------------------------------------------
  const strips = new Map(), tale = i => { const k = mood + i; if (!strips.has(k)) strips.set(k, strip(i < 4 ? M.text[i] : null, song.env)); return strips.get(k); };
  function show(i) { stage = i; if (i < 0) { flag.visible = false; return; } const q = tale(i); flagU.uMap.value = q.t; flag.scale.set(q.w, q.h, 1); flag.visible = true; flagU.uOpen.value = .05; }
  function play(n, hot, i) { const q = notes[i]; q.hot = Math.max(q.hot, hot); drop(q.o.position.x * .96, q.o.position.z * .96, .5 + hot * .5); }
  function hit([t, kind, n, v]) { // one note of the piece has just sounded
    const s = v / 100;
    if (kind[0] === 'T') { const i = +kind[1]; play(n, mood === 'Anger' ? .8 : 1, i); }
    else if (kind === 'L') { let b = 0, d = 99; notes.forEach((q, i) => { const e = Math.abs(q.pitch - n) + q.hot * .5; if (e < d) { d = e; b = i; } }); play(n, .8, b); }
    else if (kind === 'P') { const [x, z] = seat(n); if (mood === 'Calm') { const q = pads[Math.floor(clamp((n - 33) / 44, 0, .999) * LN)]; q.hot = 1; drop(q.x, q.z, .16); } else drop(x, z, mood === 'Grief' ? .22 + s * .4 : .16); }
    else if (kind === 'G') { const [x, z] = seat(n); drop(x, z, .22); if (mood === 'Calm') pads[(n * 5) % LN].hot = 1; }
    else if (kind === 'D') { beat = Math.max(beat, s); if (mood === 'Anger') drop(5 + (r() - .5) * 50, -12 + (r() - .5) * 40, 1.1 * s); else drop(0, 0, .5 * s); }
    else if (kind === 'S') { beat = Math.max(beat, .9); strike(.75); }
    else if (kind === 'C') { beat = 1.2; if (mood === 'Anger') strike(1.1); else { drop(0, -10, 1.6); burst(V(0, 2, -10), 60, 16); } }
    else if (kind === 'B' && mood === 'Anger') strike(.6);
  }
  const PITCH = { Grief: [62, 69, 70, 69, 65, 67, 64, 62], Anger: [48, 55, 56, 55, 51, 53, 49, 48], Calm: [74, 69, 71, 69, 66, 67, 64, 62], Hope: [74, 81, 83, 81, 78, 79, 76, 74] };
  function setMood(m, el) {
    const fresh = m !== mood; mood = m; M = MOODS[m]; song = D[m.toLowerCase()]; S.mood = m; pos = last = 0; ev = 0; show(-1); hero = 0; notes.forEach((q, i) => { q.next = M.stave[i]; q.pitch = PITCH[m][i]; }); if (fresh) drop(0, 0, 1.8);
    if (S.at === 'pearl') audio.tune({ name: m.toLowerCase(), len: song.len }); if (el) paint(el);
  }
  let box = null, heardOn = null;
  function paint(el) { el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mood)); const q = el.querySelector('.say'); q.textContent = M.say[0]; heardOn = audio.on; if (audio.on) { const i = document.createElement('i'); i.textContent = ' ' + M.say[1]; q.append(i); } else q.append(' Turn the sound on to hear it.'); }
  S.mood = mood; notes.forEach((q, i) => { q.next = q.step; q.pitch = PITCH.Hope[i]; });

  const gateC = M.gate.clone(), pl = new THREE.Plane(V(0, 1, 0), 0), hp = V(), tmp = V(), tan = V(), mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), sv = V(), qi = new THREE.Quaternion(); let cell = '', bk1 = 0, flow = M.flow, seen = 0;
  const view = { target: V(0, 13, 0), r: 104, theta: 0, phi: 1.33, min: 40, max: 165, circle: 64, ch: 26, maxPhi: 1.5 };
  return {
    r: 64, view, gemAt: V(0, 62, -6), setMood, clock: () => pos, seek(t) { pos = last = t; ev = song.ev.findIndex(e => e[0] / 100 >= t); if (ev < 0) ev = 0; },
    enter() { setMood('Hope'); },
    leave() { audio.tune(null); U.uHand.value.z = 999; },
    tools(el) { box = el; el.innerHTML = '<span class="say" aria-live="polite"></span>' + Object.keys(MOODS).map(m => `<button data-m="${m}">${m}</button>`).join(''); paint(el); el.querySelectorAll('button').forEach(b => b.onclick = () => { S.ctx.guide?.hush(); setMood(b.dataset.m, el); }); },
    pointer(type, ray) {
      pl.constant = -group.position.y; const h = ray.ray.intersectPlane(pl, hp); if (!h) return false; const x = hp.x - group.position.x, z = hp.z - group.position.z, q = Math.hypot(x, z); if (q > RAD) { U.uHand.value.z = 999; return false; } U.uHand.value.set(x, 0, z);
      const c = Math.floor(q / 6) + ':' + Math.floor(Math.atan2(z, x) * 4); if (c !== cell) { cell = c; drop(x, z, type === 'tap' ? 1.5 : .35); const i = Math.round(10 - q / 6), n = M.scale.length; audio.touch(Object.keys(MOODS).indexOf(mood), M.scale[((i % n) + n) % n] + 12 * Math.floor(i / n), type === 'tap' ? .7 : .26, x / RAD); } if (type === 'tap') { drop(x, z, 1.5); burst(V(x, 1, z), 10, 7); } return type === 'tap';
    },
    update(t, dt, near, here) {
      const e = 1 - Math.exp(-1.5 * dt); for (const k of COLS) palette[k].lerp(M.pal[k], e); for (const k of NUMS) palette[k] += (M.pal[k] - palette[k]) * e; for (const m in w) w[m] = damp(w[m], m === mood ? 1 : 0, 1.5, dt);
      ['uA', 'uB', 'uC'].forEach((k, i) => U[k].value.lerp(M.sea[i], e)); ST.ink.value.lerp(M.line, e); gateC.lerp(M.gate, e); rimM.color.copy(U.uC.value).lerp(U.uB.value, .3);
      beat = damp(beat, 0, 5, dt); U.uShine.value = damp(U.uShine.value, M.shine, 1.5, dt); U.uAmp.value = damp(U.uAmp.value, M.amp * (still ? .5 : 1), 1.5, dt); U.uFr.value = damp(U.uFr.value, M.freq, 1.1, dt); U.uSharp.value = damp(U.uSharp.value, M.sharp, 1.5, dt); U.uPit.value = damp(U.uPit.value, M.pit, 1.2, dt); U.uPh.value += dt * M.pace * (still ? .4 : 1); flow = damp(flow, M.flow * (still ? .3 : 1), 1.2, dt); U.uFlow.value += dt * flow; U.uFlash.value = damp(U.uFlash.value, 0, 6, dt);
      if (!near) return;
      // where the piece is: the sound decides, and without sound a clock of its own
      const L = song.len, heard = here ? audio.tuneAt : null; last = pos; if (heard !== null) { const d = heard - pos; pos = Math.abs(d) > .12 && Math.abs(d) < L - .3 ? heard : (pos + dt * (1 + clamp(d, -.1, .1))) % L; if (Math.abs(d) > .6 && Math.abs(d) < L - .6) { last = pos; ev = song.ev.findIndex(q => q[0] / 100 > pos); if (ev < 0) ev = 0; } } else pos = (pos + dt) % L;
      const E = song.ev; if (pos < last - 1) { while (ev < E.length) hit(E[ev++]); ev = 0; } while (ev < E.length && E[ev][0] / 100 <= pos) hit(E[ev++]);
      if (here && box && heardOn !== audio.on && box.querySelector('[data-m]')) paint(box);
      const vol = +(song.env[Math.min(song.env.length - 1, Math.floor(pos * 10))] || 0) / 9; hero = damp(hero, 1, .8, dt); seen = damp(seen, here ? 1 : 0, 1.6, dt);

      // the sentence on its way through the five stages
      const f = pos / L; let st = -1; WHEN.forEach((q, i) => { if (f >= q) st = i; }); if (st !== stage) { if (st > stage && st >= 0) { const q = gates[st]; q.hot = 1; burst(q.o.position); drop(q.o.position.x, q.o.position.z, 1); } show(st); }
      const u = along(f), lift = w.Hope * smooth(38, 52, pos) * (1 - smooth(L - 1.4, L, pos)) * (mood === 'Hope' ? 1 : 0); way.getPoint(u, tmp); way.getTangent(u, tan); const bx = tmp.x, bz = tmp.z, h0 = sea(bx, bz), hf = sea(bx + tan.x * 4, bz + tan.z * 4), hs = sea(bx - tan.z * 3, bz + tan.x * 3), edge = smooth(0, .035, f) * (1 - smooth(.965, 1, f));
      boat.visible = near; boat.position.set(bx, h0 - .5 + lift * 15 + Math.sin(t * 1.4) * lift, bz); eu.set(-(hs - h0) / 3 * .7, Math.atan2(-tan.z, tan.x), Math.atan2(hf - h0, 4) * .8 * (1 - lift) + lift * .16, 'YXZ'); qt.setFromEuler(eu); boat.quaternion.slerp(qt, 1 - Math.exp(-5 * dt)); boat.scale.setScalar(Math.max(.001, 1.65 * edge));
      const low = 1 - w.Hope * .55; lamp.material.opacity = (.45 + .5 * vol + Math.sin(t * 9) * .04) * low; lamp.scale.setScalar(11 + vol * 7); U.uLamp.value.set(bx, bz, edge * (.35 + .65 * vol) * (w.Grief * 1.1 + w.Anger * .8 + w.Calm * .45 + w.Hope * .1) * (1 - lift), t);
      qi.copy(S.camera.quaternion); mast.visible = edge > .1 && st >= 0; if (st >= 0) { flagU.uOpen.value = damp(flagU.uOpen.value, 1, 5, dt); flagU.uWind.value = damp(flagU.uWind.value, w.Anger * .9 + w.Hope * .35 + .12, 2, dt); mast.position.set(boat.position.x, boat.position.y + 19.5 + (flag.scale.y - 7) * .4, boat.position.z); mast.quaternion.copy(qi); mast.scale.setScalar(edge); }

      // on an upright phone there is no room for all five gates, so the picture travels with the boat
      const go = beside() ? .1 : clamp((900 - innerWidth) / 500, .1, 1); view.target.x = damp(view.target.x, here ? (clamp(bx, -30, 36) - 6) * go : 0, still ? 9 : .9, dt);

      // the stave
      ST.sag.value = damp(ST.sag.value, w.Grief, 2, dt); ST.tilt.value = damp(ST.tilt.value, w.Hope * .15 - w.Grief * .03, 1.4, dt); ST.shake.value = still ? 0 : damp(ST.shake.value, w.Anger * (.08 + beat * .5), 14, dt); stave(.055, 1, t, tmp); key.position.copy(tmp).setY(tmp.y + .9); key.lookAt(tmp.set(0, key.position.y + group.position.y, 40).add(V(group.position.x, 0, group.position.z))); key.material.color.copy(ST.ink.value);
      notes.forEach((q, i) => { q.step = damp(q.step, q.next, 3, dt); q.hot = damp(q.hot, 0, mood === 'Anger' ? 5 : 1.5, dt); stave(q.u, q.step / 2, t, q.o.position); const down = q.step > 3.5; q.o.lookAt(tmp.set(group.position.x, q.o.position.y + group.position.y, group.position.z + 40)); q.stem.position.set(down ? -1.6 : 1.6, down ? -3.9 : 3.9, 0); q.o.scale.setScalar(1 + q.hot * .55); q.mat.color.copy(ST.ink.value); q.mat.emissive.copy(ST.ink.value); q.mat.emissiveIntensity = .28 + q.hot * 1.5; q.halo.material.opacity = q.hot * .75; q.halo.material.color.copy(ST.ink.value); const P = q.o.position, y1 = P.y - 1; q.beam.visible = q.hot > .02; q.beam.position.set(P.x, y1 / 2, P.z); q.beam.scale.set(2.6 + q.hot * 2, y1, 1); q.beam.quaternion.setFromAxisAngle(sv.set(0, 1, 0), Math.atan2(S.camera.position.x - group.position.x - P.x, S.camera.position.z - group.position.z - P.z)); q.b.uK.value = q.hot * .5; });
      gates.forEach((q, i) => { q.hot = damp(q.hot, 0, .8, dt); const on = st === i ? 1 : 0; q.o.children.forEach((c, j) => { if (j < 3) { c.rotation.z = Math.sin(t * (.5 + 2 * w.Anger) + i + j * .7) * (.03 + .07 * w.Anger); c.scale.setScalar(c.userData.k * (1 + q.hot * .22 * (1 + j * .4) + on * .03 * Math.sin(t * 3 - j))); } }); q.mat.color.copy(gateC); q.mat.emissive.copy(gateC); q.mat.emissiveIntensity = .2 + q.hot * .8 + on * .2; q.o.position.y = 6 + Math.sin(t * .7 + i) * .4; q.l.quaternion.copy(q.o.quaternion).invert().multiply(qi); q.l.material.opacity = (.78 + .22 * on) * smooth(10, 19, Math.abs(q.o.position.x - bx)); });

      // lights for single notes
      let nl = 0; if (mood === 'Grief' || mood === 'Hope') { const fall = mood === 'Grief', a0 = fall ? pos : pos - 1.5, a1 = fall ? pos + .85 : pos; for (let i = Math.max(0, ev - 14); i < Math.min(E.length, ev + 8) && nl < NL; i++) { const [q, kind, n, v] = E[i], tm = q / 100; if ((kind !== 'P' && kind !== 'G') || tm < a0 || tm > a1) continue; const [x, z] = seat(n), g_ = fall ? (tm - pos) / .85 : (pos - tm) / 1.5; lp.set([x, fall ? 44 * g_ * (.4 + .6 * g_) + 1 : 2 + 40 * Math.sqrt(g_), z], nl * 3); la.set([(fall ? 1 - g_ * .6 : (1 - g_) * .9) * (.5 + v / 120) * w[mood], fall ? 5 : 6.5 * (1 - g_ * .4)], nl * 2); nl++; } } lg.setDrawRange(0, nl); lights.visible = nl > 0; if (nl) lg.attributes.position.needsUpdate = lg.attributes.a.needsUpdate = true;

      // the weather of each mood
      rainU.uK.value = w.Grief; rain.visible = w.Grief > .02; U.uRain.value = w.Grief; U.uSunny.value = w.Hope * smooth(-30, 14, sun.position.y);
      cloudM.forEach((m, i) => { m.color.setRGB(0, 0, 0); m.emissive.setRGB(0, 0, 0); ['Grief', 'Anger', 'Calm', 'Hope'].forEach((n, j) => { m.color.r += CC[j][i].r * w[n]; m.color.g += CC[j][i].g * w[n]; m.color.b += CC[j][i].b * w[n]; }); m.emissive.copy(m.color); m.emissiveIntensity = .18 + U.uFlash.value * 2.4; });
      clouds.forEach(c => { const a = w.Anger, hoe = w.Hope, turn = still ? 0 : t * .24 * a, X = c.x * (1 + hoe * .75) * (1 - a * .15), Z = c.z - hoe * 26, co = Math.cos(turn), si_ = Math.sin(turn); c.o.position.set(lerp(X, X * co - (Z + 14) * si_, a) + Math.sin(t * .12 + c.i) * 3, c.y + hoe * 6 + Math.sin(t * .3 + c.i * 2) * .8 + w.Calm * 24 - a * 3, lerp(Z, Math.min(6, X * si_ + (Z + 14) * co - 14), a)); c.o.scale.setScalar(Math.max(.001, c.s * (1 - w.Calm) * (1 - hoe * .3))); c.o.visible = w.Calm < .97; });
      whirlU.uK.value = w.Anger; whirl.visible = w.Anger > .02; whirlU.uBeat.value = beat; whirlU.uTurn.value += dt * (still ? .6 : 3.4 + beat * 2.4);
      bolts.forEach(B => { B.k = damp(B.k, 0, 7.5, dt); B.m.visible = B.h.visible = B.k > .03; B.m.material.opacity = Math.min(1, B.k * 1.6) * (Math.sin(S.t * 70) > -.4 ? 1 : .55); B.h.material.opacity = Math.min(.9, B.k); });
      // calm breathes with the harp: four seconds in, four seconds out
      const bp_ = (pos % 8) / 8, inh = bp_ < .5, b01 = .5 - .5 * Math.cos(bp_ * TAU), C_ = w.Calm; breath.m.visible = C_ > .02; if (C_ > .02) { const rr = 8 + b01 * 13; breath.m.position.set(5, 1.6, 12); breath.m.rotation.x = Math.PI / 2; breath.m.scale.set(rr, rr, 14); breath.m.material.opacity = C_ * .85; if (inh && bk1 !== 1) { bk1 = 1; drop(5, 12, .45); } if (!inh) bk1 = 0; } for (const [o, on] of [[breath.inn, inh], [breath.out, !inh]]) { o.visible = C_ > .05; o.material.opacity = damp(o.material.opacity, on ? C_ * .95 : 0, 3, dt); o.position.set(5, 4.6, 14); o.quaternion.copy(qi); }
      lilies.visible = C_ > .02; if (C_ > .02) { pads.forEach((q, i) => { q.hot = damp(q.hot, 0, 1.4, dt); const o = .5 + .5 * b01 + q.hot * .4, x = q.x + Math.sin(t * .1 + i) * 1.4, z = q.z + Math.cos(t * .12 + i * 2) * 1.4; eu.set(0, q.a + t * .06, 0); mx.compose(tmp.set(x, sea(x, z) + 1.1, z), qt.setFromEuler(eu), sv.set(q.s * (.72 + .4 * o), q.s * (1.25 - .35 * o), q.s * (.72 + .4 * o)).multiplyScalar(C_ * (1 + q.hot * .25))); lilies.setMatrixAt(i, mx); lilies.setColorAt(i, sc.copy(LC[0]).lerp(LC[1], q.hot)); }); lilies.instanceMatrix.needsUpdate = true; lilies.instanceColor.needsUpdate = true; liliesM.emissiveIntensity = .25 + .2 * b01; }
      // the sun comes up with the music
      const up = smooth(0, 44, pos), S_ = w.Hope * seen; sun.visible = S_ > .02; sun.position.y = lerp(-26, 30, up * .8 + .2 * hero) * S_ - 40 * (1 - S_); sunM.forEach(m => m.opacity = S_); rays.rotation.z = t * .02; rayU.uK.value = S_ * (.35 + .65 * vol) * up; birds.visible = w.Hope > .02; birdU.uK.value = w.Hope; birdU.uUp.value = damp(birdU.uUp.value, .25 + .75 * smooth(8, 44, pos), 1, dt);
    }
  };
}
const sc = C('#fff'), LC = [C('#ffffff'), C('#ffe9a0')];
