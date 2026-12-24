// Manik in person. The head comes from js/head.js. The open collar is Manik's own character picture, laid over a surface that has
// its real depth. The rest of the body is modelled to continue it.
import * as THREE from '../vendor/three.module.js';
import { V, clamp, smooth, json } from './kit.js';
const UP = V(0, 1, 0);
import { createHead, slimmer, filmUniforms, FILM } from './head.js';

// The collar makes room for the jaw when the head turns or leans, and the neck goes along with the head. uJaw: where a point of the chest is, seen from the head; uNeck: the other way around.
const GIVE = `uniform mat4 uJaw,uNeck;
vec3 nape(vec3 p){return mix(p,(uNeck*vec4(p,1.)).xyz,smoothstep(3.95,4.75,p.y));}
float jaw(vec3 h){vec3 q=h-vec3(-.02,5.31,-.8);q.z+=.45*q.y;return length(q/vec3(1.24,1.39,1.05));}
vec3 give(vec3 p){vec3 h=(uJaw*vec4(p,1.)).xyz;float d=jaw(h),e=max(0.,1.05-d)-max(0.,1.05-jaw(p));if(e<=0.||p.y<2.8)return p;return p+transpose(mat3(uJaw))*((h-vec3(-.02,5.31,-.8))*min(e,.5)/max(d,.3));}`;
// The shirt hangs from the chest but rests on the hips, and lies over the thighs. uSeat: the hips' movement seen from the chest; uPel: from the chest into the hips, whose round shape the cloth never goes through; uHip, uKnee: both ends of each thigh and how thick it is there. A thigh that is lifted lies in front of the shirt instead.
const DRAPE = `uniform mat4 uSeat,uPel;uniform vec4 uHip[2],uKnee[2];
vec3 drape(vec3 p,vec3 n){float w=1.-smoothstep(.1,1.55,p.y);if(w<=0.)return p;p=mix(p,(uSeat*vec4(p,1.)).xyz,w*.85);float u=smoothstep(-.9,-.4,n.y)*min(1.,w*4.);w*=smoothstep(-.9,-.4,n.y);
for(int i=-1;i<2;i++){vec3 r=i==0?vec3(1.46,.84,1.06):vec3(.77,.63,.67),q=((uPel*vec4(p,1.)).xyz-(i==0?vec3(0.,.04,-.03):vec3(.52*float(i),-.3,-.42)))/r;float l=length(q);p+=q*r*mat3(uPel)*(max(0.,1.-l)/max(l,.1)*u);}
for(int i=0;i<2;i++){vec3 a=uHip[i].xyz,b=uKnee[i].xyz-a,q=p-a;float t=clamp(dot(q,b)/dot(b,b),0.,1.);vec3 d=q-b*t;float l=length(d),e=max(0.,mix(uHip[i].w,uKnee[i].w,t)+.08-l);p+=normalize(d/max(l,.08)+n*.7)*(min(e,.7)*w*smoothstep(.45,.72,-b.y/length(b)));}return p;}`;
// What the picture does not show is lit the way the picture is: soft from the front, gold from behind on the left.
const SOLID = {
  vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec4 tone;attribute float kind;varying vec3 vN,vP;varying vec4 vT;varying float vK;
#ifdef COLLAR
${GIVE}
${DRAPE}
#endif
void main(){vec3 objectNormal=normal.xyz,transformed=position;
#ifdef COLLAR
transformed=kind<.5?nape(transformed):drape(give(transformed),normal);
#endif
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vN=normalMatrix*objectNormal;vP=position;vT=tone;vK=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
  fragmentShader: `#include <common>
varying vec3 vN,vP;varying vec4 vT;varying float vK;${FILM}
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  float arm=step(3.5,vK),skin=max(1.-step(.5,vK),arm),knit=step(.5,vK)*(1.-step(1.5,vK)),jean=step(1.5,vK)*(1.-step(2.5,vK)),ao=vT.a*mix(1.,.12+.88*(1.-smoothstep(-1.42,-.98,vP.y)),arm);
  vec3 n=normalize(vN),base=pow(max(vT.rgb,0.),vec3(2.2));float px=fwidth(vP.x)+fwidth(vP.y)+fwidth(vP.z),fine=clamp(1.-px*9.,0.,1.);
  if(knit>.5){float g=n3(vP*46.)*.6+n3(vP*23.)*.4;base*=.84+(g-.5)*.55*fine;n=normalize(n+(vec3(n3(vP*46.),n3(vP*46.+7.),.5)-.5)*.35*fine);}
  if(jean>.5){float g=n3(vP*vec3(60.,26.,60.));base*=1.+(g-.5)*.5*fine;base*=.86+.3*n3(vP*2.3);}
  float f=dot(n,normalize(vec3(.22,.4,.89)))*.5+.5,l=smoothstep(.22,.98,f),e=clamp(1.-n.z,0.,1.),occ=mix(.35,1.,ao);
  vec3 c=mix(base*mix(vec3(.34,.33,.4),vec3(.47,.3,.2),skin),base*mix(1.12,1.04,skin),l*mix(ao,1.,.25*skin));c*=mix(vec3(1.),occ*vec3(1.),.75);
  c+=skin*base*vec3(.32,.05,.0)*smoothstep(.0,.35,l)*(1.-smoothstep(.3,.75,l))*ao;
  float hi=pow(max(dot(n,normalize(vec3(.12,.46,.88))),0.),mix(9.,26.,skin));c+=hi*ao*(skin*vec3(.10,.075,.05)+step(2.5,vK)*(1.-arm)*vec3(.08)+jean*vec3(.012,.016,.028));
  float gold=smoothstep(.0,.95,dot(n,normalize(vec3(-.88,.42,-.05))))*pow(e,1.7),far=smoothstep(.2,1.,dot(n,normalize(vec3(.9,.38,-.1))))*pow(e,2.2);
  gold*=mix(pow(e,.8),1.,skin);c+=(gold*mix(vec3(1.,.52,.34)*.6,vec3(1.,.56,.2)*.95,skin)+far*vec3(.62,.3,.16)*mix(.2,.55,skin))*mix(ao,1.,.3*skin);
  c+=knit*(pow(e,3.)*vec3(.016,.012,.01)+smoothstep(.45,1.,dot(n,normalize(vec3(-.7,.7,.12))))*smoothstep(2.3,3.1,vP.y)*vec3(.034,.0145,.0085))*ao;
  gl_FragColor=vec4(film(c),1.);
  #include <colorspace_fragment>
}`
};

export async function createMe() {
  const m = await json('data/me.json'), load = f => new THREE.TextureLoader().loadAsync('data/' + f).catch(() => { throw Error('data/' + f); });
  const [bin, map, edge, round] = await Promise.all([fetch('data/me.bin').then(r => { if (!r.ok) throw Error('me.bin ' + r.status); return r.arrayBuffer(); }), load('me.webp'), load('me-edge.png'), load('core.webp')]);
  map.colorSpace = round.colorSpace = THREE.SRGBColorSpace; round.wrapS = THREE.RepeatWrapping; map.anisotropy = edge.anisotropy = 8;
  const U = { ...filmUniforms(), uJaw: { value: new THREE.Matrix4() }, uNeck: { value: new THREE.Matrix4() }, uSeat: { value: new THREE.Matrix4() }, uPel: { value: new THREE.Matrix4() }, uFace: { value: 1 }, uHip: { value: [0, 1].map(() => new THREE.Vector4()) }, uKnee: { value: [0, 1].map(() => new THREE.Vector4()) } }, short = ([o, n, s]) => Float32Array.from(new Int16Array(bin, o, n), v => v * s), at = (a, n) => new THREE.BufferAttribute(a, n);
  // Slimmer than the picture, like the face: the neck with the collar around it, and the shirt from the chest down, with the hips and the upper legs inside it.
  const NECK = .14, WAIST = .08, trim = (p, [ox, oy, oz]) => { for (let i = 0; i < p.length; i += 3) { const y = p[i + 1] + oy, w = WAIST * (1 - smooth(1.6, 3, y)) * smooth(-.1, 1.4, y); p[i] -= (p[i] - ox) * w; p[i + 2] -= (p[i + 2] - oz) * w; const d = p[i] + .1, u = Math.abs(d); p[i] -= Math.sign(d) * NECK * smooth(3, 3.9, y) * Math.min(u, 1.05) * (1 - smooth(1.2, 2, u)); } return p; };
  const thigh = p => { for (let i = 0; i < p.length; i += 3) { const k = 1 - .08 * smooth(-1.5, -.3, p[i + 1]); p[i] *= k; p[i + 2] *= k; } return p; };
  const geo = name => { const p = m.parts[name], g = new THREE.BufferGeometry(), v = short(p.position); g.setAttribute('position', at(/shirt|throat|torso/.test(name) ? trim(v, m.body.at) : name === 'hips' ? trim(v, m.body.waist) : name === 'leg' ? thigh(v) : v, 3)); g.setIndex(at(new Uint16Array(bin.slice(p.index[0], p.index[0] + p.index[1] * 2)), 1)); return g; };

  // ---- the parts that wear the picture --------------------------------------
  const drawn = name => { const g = geo(name); g.setAttribute('uv', at(short(m.parts[name].uv), 2)); g.computeVertexNormals(); return g; };
  const paint = ({ thin, neck, ...o } = {}) => { // thin: a sheet that must not be seen from its edge; neck: the upper end belongs to the head
    const x = new THREE.MeshBasicMaterial({ map, ...o }); x.customProgramCacheKey = () => thin ? 'me2' : neck ? 'me3' : 'me';
    x.onBeforeCompile = s => { // the light is already in the picture; turning only makes it a little stronger or weaker
      Object.assign(s.uniforms, U); if (neck) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GIVE).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=nape(transformed);'); if (thin) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 soft;varying float vF;' + GIVE + DRAPE).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=drape(give(transformed),soft);').replace('#include <project_vertex>', '#include <project_vertex>\nvF=dot(normalize(normalMatrix*soft),normalize(-mvPosition.xyz));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF;uniform float uFace;').replace('#include <alphatest_fragment>', 'diffuseColor.a*=smoothstep(.22,.5,vF)*uFace;\n#include <alphatest_fragment>'); } const v = (a, b) => s.vertexShader = s.vertexShader.replace(a, a + '\n' + b), f = (a, b) => s.fragmentShader = s.fragmentShader.replace(a, a + '\n' + b);
      v('#include <common>', 'varying float vL;'); v('#include <begin_vertex>', 'vec3 L=normalize(vec3(.35,.4,.85));vL=dot(normalize(normalMatrix*normal),L)-dot(normal,L);');
      f('#include <common>', 'varying float vL;' + FILM); f('#include <map_fragment>', 'diffuseColor.rgb*=(1.+.42*min(vL,.9))*(gl_FrontFacing?1.:.6);'); s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor.rgb=film(gl_FragColor.rgb);\n#include <colorspace_fragment>');
    }; return x;
  };
  // root > hips > spine > torso > neck > head: the hips carry everything, the legs hang from them, the back bends in the waist
  const root = new THREE.Group(), hips = new THREE.Group(), spine = new THREE.Group(), torso = new THREE.Group(), neck = new THREE.Group(), hd = new THREE.Group(), inner = new THREE.Group(), pivot = V(...m.pivot), base = V(pivot.x, pivot.y - .55, pivot.z - .25);
  const B = m.body, REST = V(...B.waist).applyAxisAngle(UP, B.turn).add(V(...B.at)); hips.rotation.order = spine.rotation.order = 'YXZ'; hips.position.copy(REST); hips.rotation.y = B.turn; hips.add(spine); root.add(hips); spine.position.set(0, .12, -.12);
  spine.add(torso); torso.quaternion.setFromAxisAngle(UP, -B.turn); torso.position.copy(REST).negate().applyQuaternion(torso.quaternion).sub(spine.position); // at rest the chest is exactly where the picture has it
  torso.add(neck); neck.add(hd); hd.add(inner); neck.position.copy(base); hd.position.copy(pivot).sub(base); inner.position.copy(pivot).negate();
  const grey = (g, a, k) => { const c = new Float32Array(a.length * k).fill(1); a.forEach((v, i) => k === 4 ? c[i * 4 + 3] = v : c.fill(v, i * 3, i * 3 + 3)); g.setAttribute('color', at(c, k)); return g; };
  const head = await createHead(U); inner.add(head.group);
  // The whole head once more as one closed shape, baked from all the angles: it lies just under them, closes the gaps between them, and
  // takes over behind the ears, where nobody drew anything.
  const core = (() => { const { at: o, w, h } = m.core, r = short(m.parts.core.r), n = (w + 1) * (h + 1), p = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = []; for (let j = 0, i = 0; j <= h; j++) for (let k = 0; k <= w; k++, i++) { const a = (k / w - .5) * Math.PI * 2, b = (.5 - j / h) * Math.PI, c = Math.cos(b) * r[i]; p[i * 3] = Math.sin(a) * c; p[i * 3 + 1] = Math.sin(b) * r[i]; p[i * 3 + 2] = Math.cos(a) * c; uv[i * 2] = k / w; uv[i * 2 + 1] = 1 - j / h; if (j < h && k < w) ix.push(i, i + w + 1, i + 1, i + 1, i + w + 1, i + w + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', at(slimmer(p, o), 3)); g.setAttribute('uv', at(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const x = new THREE.Mesh(g, paint({ map: round })); x.position.set(...o); inner.add(x); return head.core = x; })();
  // which way each part of a sheet faces, without its folds
  const soften = g => { const ix = g.index.array; let n = g.attributes.normal.array; for (let k = 0; k < 10; k++) { const s = new Float32Array(n.length); for (let i = 0; i < ix.length; i += 3) for (let c = 0; c < 3; c++) { const v = n[ix[i] * 3 + c] + n[ix[i + 1] * 3 + c] + n[ix[i + 2] * 3 + c]; for (let j = 0; j < 3; j++) s[ix[i + j] * 3 + c] += v; } for (let i = 0; i < s.length; i += 3) { const l = Math.hypot(s[i], s[i + 1], s[i + 2]) || 1; s[i] /= l; s[i + 1] /= l; s[i + 2] /= l; } n = s; } g.setAttribute('soft', at(n, 3)); return g; };
  // The drawn front of the shirt shows only where there is body behind it: the modelled chest and the neck leave a mark for it.
  const MARK = { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }, MARKED = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc };
  const shirt = new THREE.Mesh(soften(grey(drawn('shirt'), short(m.parts.shirt.fade), 4)), paint({ alphaMap: edge, transparent: true, vertexColors: true, alphaTest: .02, thin: true, ...MARKED })); shirt.renderOrder = 1; torso.add(shirt, new THREE.Mesh(drawn('throat'), paint({ neck: true, ...MARK })));

  // ---- the modelled parts ---------------------------------------------------
  const solidM = new THREE.ShaderMaterial({ ...SOLID, uniforms: U });
  const solid = (name, flip = 1) => { const p = m.parts[name], g = geo(name), nk = new Int8Array(bin, p.normal[0], p.normal[1]), c = nk.length / 4, no = new Float32Array(c * 3), kd = new Float32Array(c); for (let i = 0; i < c; i++) { for (let k = 0; k < 3; k++) no[i * 3 + k] = nk[i * 4 + k] / 127; kd[i] = Math.round(nk[i * 4 + 3] / 31); } g.setAttribute('normal', at(no, 3)); g.setAttribute('kind', at(kd, 1)); g.setAttribute('tone', new THREE.BufferAttribute(new Uint8Array(bin, p.tone[0], p.tone[1]), 4, true)); if (flip < 0) { g.scale(-1, 1, 1); const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } } return g; };
  const chest = new THREE.Mesh(solid('torso'), new THREE.ShaderMaterial({ ...SOLID, uniforms: U, defines: { COLLAR: '' }, ...MARK })); torso.add(chest); root.updateMatrixWorld(true); const seat = hips.matrixWorld.clone().invert().multiply(torso.matrixWorld), chestInv = new THREE.Matrix4(), look = head.update;
  head.update = from => { // what the cloth has to know before it is drawn
    chestInv.copy(torso.matrixWorld).invert(); U.uNeck.value.copy(U.uJaw.value.copy(inner.matrixWorld).invert().multiply(torso.matrixWorld)).invert(); U.uSeat.value.multiplyMatrices(U.uPel.value.multiplyMatrices(chestInv, hips.matrixWorld), seat); U.uPel.value.invert();
    legs.forEach((l, i) => { l.thigh.getWorldPosition(e).applyMatrix4(chestInv); U.uHip.value[i].set(e.x, e.y, e.z, .73); l.knee.getWorldPosition(e).applyMatrix4(chestInv); U.uKnee.value[i].set(e.x, e.y, e.z, .55); });
    e.copy(from).applyMatrix4(chestInv); e.y -= 3; U.uFace.value = smooth(.2, .55, e.z / (e.length() || 1)); look(from); // seen from the side, the drawn front of the shirt gives way to the modelled one
  }; hips.add(new THREE.Mesh(solid('hips'), solidM));
  const frame = new THREE.Group(); frame.position.set(...B.at); frame.rotation.y = B.turn; torso.add(frame);
  const skinned = (name, s, bones, rest, parent) => { const g = solid(name, s), p = m.parts[name]; g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bin, p.bone[0], p.bone[1]), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin, p.weight[0], p.weight[1]), 4, true)); const x = new THREE.SkinnedMesh(g, solidM); x.frustumCulled = false; parent.add(x); x.bind(new THREE.Skeleton(bones, rest.map(v => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z))), new THREE.Matrix4()); return x; };
  const A = B.upper, F = B.fore, down = V(0, -1, 0), LEAN = [-.17, -.055, .06, .2];
  const arms = [-1, 1].map((s, k) => {
    const bones = B.bones.map(() => new THREE.Bone()), rest = B.bones.map(b => V(b.at[0] * s, b.at[1], b.at[2])); B.bones.forEach((b, i) => { const par = b.p < 0 ? null : bones[b.p]; bones[i].position.copy(rest[i]); if (par) bones[i].position.sub(rest[b.p]); (par || frame).add(bones[i]); });
    skinned('arm', s, bones, rest, frame); bones[0].add(new THREE.Mesh(solid('sleeve', s), solidM));
    const [up, fore, mid, hand, ...fg] = bones; return { s, up, fore, mid, hand, fg: [0, 1, 2, 3].map(i => fg.slice(i * 3, i * 3 + 3)), th: fg.slice(12), S: V(...B.shoulders[k]), t: V(2.2 * s, 1, 1.75), pole: V(s, -.5, -.4), n: V(0, -1, .2), flex: 0, curl: .3, point: 0 };
  });
  // a leg: thigh, the knee half way between, shin, and the foot with its shoe
  const TH = B.thigh, SH = B.shin, legs = [-1, 1].map(s => {
    const bones = [0, 1, 2, 3].map(() => new THREE.Bone()), [thigh, knee, shin, foot] = bones; hips.add(...bones); skinned('leg', s, bones, [V(), V(0, -TH, 0), V(0, -TH, 0), V(0, -TH - SH, 0)], hips); foot.add(new THREE.Mesh(solid('shoe', s), solidM));
    return { s, thigh, knee, shin, foot, H: V(B.hip[0] * s, B.hip[1], 0), t: V(B.hip[0] * s, -TH - SH, 0), pole: V(.12 * s, 0, 1), q: new THREE.Quaternion(), bent: 0 };
  });
  const ax = V(), ay = V(), az = V(), m4 = new THREE.Matrix4(), basis = (o, y) => { ay.copy(y).negate(); az.crossVectors(ax, ay).normalize(); o.quaternion.setFromRotationMatrix(m4.makeBasis(ax, ay, az)); };
  const e = V(), dir = V(), pp = V(), w = V(), f = V(), z = V(), d = V(), q = new THREE.Quaternion();
  function bend(a) { // shoulder, elbow and wrist from where the hand has to be, then the palm towards where it should face
    dir.subVectors(a.t, a.S); const L = clamp(dir.length(), .7, A + F - .03); dir.normalize(); const c = (A * A + L * L - F * F) / (2 * A * L), k = Math.sqrt(Math.max(0, 1 - c * c)); pp.copy(a.pole).addScaledVector(dir, -a.pole.dot(dir)).normalize();
    e.copy(dir).multiplyScalar(A * c).addScaledVector(pp, A * k); w.copy(dir).multiplyScalar(L); a.up.position.copy(a.S); f.copy(e).normalize(); a.up.quaternion.setFromUnitVectors(down, f); e.add(a.S); w.add(a.S); a.fore.position.copy(e); d.subVectors(w, e).normalize(); a.fore.quaternion.setFromUnitVectors(f, d).multiply(a.up.quaternion);
    z.set(0, 0, 1).applyQuaternion(a.fore.quaternion); f.copy(a.n).addScaledVector(d, -a.n.dot(d)).normalize(); const roll = Math.atan2(pp.crossVectors(z, f).dot(d), z.dot(f));
    a.mid.quaternion.setFromAxisAngle(down, roll * .5); a.hand.position.copy(w); a.hand.quaternion.copy(q.setFromAxisAngle(d, roll)).multiply(a.fore.quaternion).multiply(q.setFromAxisAngle(pp.set(1, 0, 0), a.flex));
    a.fg.forEach((j, i) => { const c = -a.curl * (i ? 1 : 1 - a.point), close = clamp(-c * .5 + .25, 0, .8); j[0].rotation.set(c * .8, 0, -LEAN[i] * a.s * close); j[1].rotation.x = c * 1.05; j[2].rotation.x = c * .7; }); a.th[0].rotation.set(0, a.curl * .55 * a.s, 0); a.th[1].rotation.set(-a.curl * .3, a.curl * .35 * a.s, 0);
  }
  function step(l) { // hip, knee and ankle from where the foot has to be (t and q in the space of the hips)
    dir.subVectors(l.t, l.H); const L = clamp(dir.length(), .62, TH + SH - .012); dir.normalize(); pp.copy(l.pole).addScaledVector(dir, -l.pole.dot(dir)); if (pp.lengthSq() < 1e-5) pp.set(0, 0, 1).addScaledVector(dir, -dir.z); pp.normalize();
    const c = (TH * TH + L * L - SH * SH) / (2 * TH * L), k = Math.sqrt(Math.max(0, 1 - c * c)); ax.crossVectors(pp, dir).normalize(); e.copy(dir).multiplyScalar(TH * c).addScaledVector(pp, TH * k); w.copy(dir).multiplyScalar(L);
    f.copy(e).normalize(); d.subVectors(w, e).normalize(); l.thigh.position.copy(l.H); basis(l.thigh, f); l.bent = Math.acos(clamp(f.dot(d), -1, 1)); z.addVectors(f, d).normalize(); basis(l.knee, z); az.multiplyScalar(.07 * l.bent); l.knee.position.copy(l.H).add(e).add(az); basis(l.shin, d); l.shin.position.copy(l.H).add(e); l.foot.position.copy(l.H).add(w); l.foot.quaternion.copy(l.q);
  }
  arms.forEach(bend); legs.forEach(step);
  return { root, hips, spine, torso, neck, hd, head, core, arms, bend, U, legs, step, shirt, frame, REST, turn: B.turn, SOLE: B.sole, TH, SH };
}
