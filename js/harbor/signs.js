// Paper name tags and a small paper sign for each of the twelve buildings.
import * as THREE from '../../vendor/three.module.js';
import { V, C, TAU, cut, svgish, polyShape, merge, mesh, tinted, dressPaper } from '../kit.js';

const disc = (r, x = 0, y = 0, n = 26) => svgish(p => p.absarc(x, y, r, 0, TAU)), hole = (s, ...h) => { for (const q of h) s.holes.push(new THREE.Path(q.getPoints(24))); return s; };
const box = (x0, y0, x1, y1) => polyShape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), D = .34, one = (s, c = '#ffd06a', z = 0) => tinted(cut(s, D, 14).translate(0, 0, z), c);
const DRAW = {
  campuscenter: () => [one(svgish(p => { p.moveTo(0, -1); p.bezierCurveTo(-1.6, .1, -1, 1.15, 0, .45); p.bezierCurveTo(1, 1.15, 1.6, .1, 0, -1); }), '#ff8fa0')],
  healey: () => [one(svgish(p => { p.moveTo(-1.15, .62); p.quadraticCurveTo(-.5, .95, 0, .55); p.quadraticCurveTo(.5, .95, 1.15, .62); p.lineTo(1.15, -.68); p.quadraticCurveTo(.5, -.35, 0, -.75); p.quadraticCurveTo(-.5, -.35, -1.15, -.68); }), '#fff6df'), one(box(-.06, -.85, .06, .58), '#ffb13d', .08)],
  isc: () => [one(svgish(p => { p.moveTo(-.28, 1.05); p.lineTo(.28, 1.05); p.lineTo(.28, .3); p.lineTo(.92, -.72); p.quadraticCurveTo(1.02, -1, .68, -1); p.lineTo(-.68, -1); p.quadraticCurveTo(-1.02, -1, -.92, -.72); p.lineTo(-.28, .3); }), '#d8f6ff'), one(polyShape([[-.5, -.3], [.5, -.3], [.78, -.86], [-.78, -.86]]), '#45d6c8', .08)],
  mccormack: () => [one(hole(disc(1), disc(.84))), one(hole(svgish(p => p.absellipse(0, 0, .5, 1, 0, TAU)), svgish(p => p.absellipse(0, 0, .36, .9, 0, TAU)))), one(box(-.95, -.07, .95, .07)), one(box(-.82, .43, .82, .55)), one(box(-.82, -.55, .82, -.43))],
  wheatley: () => [one(svgish(p => { p.moveTo(-.95, -1.1); p.lineTo(-.6, -.62); p.quadraticCurveTo(-.95, .35, .1, .85); p.quadraticCurveTo(.6, 1.1, 1.05, 1.1); p.quadraticCurveTo(1.05, .3, .45, -.25); p.quadraticCurveTo(0, -.66, -.46, -.66); }), '#fff6df'), one(polyShape([[-1, -1.16], [-.9, -1.18], [.75, .82], [.68, .88]]), '#ffb13d', .08)],
  quinn: () => [one(polyShape([[-.8, -1.05], [.8, -1.05], [.8, .6], [.35, 1.05], [-.8, 1.05]]), '#fff6df'), one(polyShape([[-.48, -.05], [-.3, .13], [-.08, -.12], [.42, .46], [.58, .3], [-.08, -.46]]), '#25a884', .1)],
  uhall: () => [one(svgish(p => { p.moveTo(-.36, -.42); p.bezierCurveTo(-.42, -.1, -.78, .05, -.78, .42); p.absarc(0, .36, .78, Math.PI, 0, true); p.bezierCurveTo(.78, .05, .42, -.1, .36, -.42); }), '#ffe07a'), one(box(-.34, -.7, .34, -.52), '#cfe0f0'), one(box(-.28, -.92, .28, -.76), '#cfe0f0'), one(box(-.16, -1.1, .16, -.98), '#cfe0f0')],
  clark: () => [one(disc(1), '#ff9a4a'), one(box(-1, -.05, 1, .05), '#4a2a1a', .06), one(box(-.05, -1, .05, 1), '#4a2a1a', .06), ...[-1, 1].map(s => one(hole(svgish(p => p.absarc(s * 1.25, 0, .86, 0, TAU)), svgish(p => p.absarc(s * 1.25, 0, .76, 0, TAU))), '#4a2a1a', .06))].slice(0, 3),
  garage: () => [one(svgish(p => { p.moveTo(-1.2, -.35); p.lineTo(-1.2, .1); p.quadraticCurveTo(-1.1, .25, -.75, .28); p.lineTo(-.45, .72); p.lineTo(.4, .72); p.lineTo(.8, .28); p.quadraticCurveTo(1.2, .22, 1.2, -.05); p.lineTo(1.2, -.35); }), '#6fc6ff'), one(polyShape([[-.42, .28], [-.24, .56], [.3, .56], [.5, .28]]), '#fff6df', .08), one(disc(.27, -.62, -.38), '#1c2c50', .08), one(disc(.27, .65, -.38), '#1c2c50', .08)],
  jfk: () => [one(svgish(p => { p.moveTo(-1.05, -.55); p.lineTo(1.05, -.55); p.quadraticCurveTo(.75, -1, .4, -1); p.lineTo(-.5, -1); p.quadraticCurveTo(-.85, -.95, -1.05, -.55); }), '#ffb13d'), one(svgish(p => { p.moveTo(.06, -.42); p.lineTo(.06, 1.15); p.quadraticCurveTo(.85, .5, .95, -.42); }), '#ffffff'), one(svgish(p => { p.moveTo(-.08, -.42); p.lineTo(-.08, .85); p.quadraticCurveTo(-.65, .3, -.8, -.42); }), '#cfe6ff')],
  westres: () => [one(svgish(p => { p.absarc(0, 0, 1, 1.15, TAU - .55, false); p.absarc(.5, .22, .78, -1.0, 1.75, true); }), '#ffe9a8')],
  eastres: () => [one(disc(.56), '#ffd257'), ...Array.from({ length: 8 }, (_, i) => tinted(cut(polyShape([[-.13, .7], [.13, .7], [0, 1.12]]), D).rotateZ(i / 8 * TAU), '#ffab3d'))],
};
const paperMat = dressPaper(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0 }), .14, .5); { const was = paperMat.onBeforeCompile; paperMat.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.55;'); }; paperMat.customProgramCacheKey = () => 'emblem'; }

export function createSigns() {
  const made = new Map(), group = new THREE.Group();
  return {
    group,
    /** the paper sign of a building */
    emblem(k) { if (!DRAW[k]) return null; if (!made.has(k)) { const m = mesh(merge(DRAW[k]()), paperMat); m.visible = false; m.receiveShadow = false; group.add(m); made.set(k, m); } return made.get(k); },
    get emblems() { return made; },
  };
}

/** A name on a strip of paper that always faces the visitor and keeps its size on the screen. */
export function createTag() {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 160; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: '#ccc', transparent: true, depthTest: false, depthWrite: false, fog: false })); s.center.set(.5, 0); s.renderOrder = 12; s.visible = false; let said = '', w = 1, a = 0, want = 0; const at = V();
  return {
    sprite: s, get shown() { return want; },
    say(text, p, tone = '#fff6e4') {
      want = text ? 1 : 0; if (!text) return; at.copy(p); if (text + tone === said) return; said = text + tone; x.clearRect(0, 0, 1024, 160); x.font = "600 58px 'Anek Latin', sans-serif"; w = Math.min(980, x.measureText(text).width + 64); const l = 512 - w / 2, r = 512 + w / 2;
      x.fillStyle = 'rgba(4,12,40,.35)'; x.beginPath(); x.moveTo(l + 4, 22); x.lineTo(r + 4, 22); x.lineTo(r + 4, 112); x.lineTo(532, 112); x.lineTo(516, 146); x.lineTo(496, 112); x.lineTo(l + 4, 112); x.fill(); x.fillStyle = tone; x.beginPath(); x.moveTo(l + 12, 12); x.lineTo(r - 12, 12); x.lineTo(r, 24); x.lineTo(r, 92); x.lineTo(r - 12, 104); x.lineTo(530, 104); x.lineTo(512, 136); x.lineTo(494, 104); x.lineTo(l + 12, 104); x.lineTo(l, 92); x.lineTo(l, 24); x.fill(); x.fillStyle = '#10224a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 512, 62); t.needsUpdate = true;
    },
    update(dt, cam, eye) { a += (want - a) * (1 - Math.exp(-9 * dt)); s.visible = a > .02; if (!s.visible) return; s.position.copy(at); const k = at.distanceTo(eye) * Math.tan(cam.fov * Math.PI / 360) * 2 / innerHeight * (innerWidth < 600 ? .43 : .5); s.scale.set(1024 * k, 160 * k * (.6 + .4 * a), 1); s.material.opacity = a; },
  };
}
