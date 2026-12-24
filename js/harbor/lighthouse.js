// Beacon, the lighthouse mascot from Manik's campus website, standing in the bay: blue with white stripes, a gold lamp, two eyes and a smile.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, clamp, damp, lerp, smooth, cut, svgish, merge, mesh, tinted, paper, put, glow, shader, rng, NOISE } from '../kit.js';
import { LENS, night, dress } from './light.js';

export function createLighthouse() {
  const root = new THREE.Group(), r = rng(17), rock = [], base = V(LENS.x, 0, LENS.z); root.position.copy(base);
  for (const [i, c] of ['#35688f', '#4b7f9c', '#6d8fa6', '#94a7b4'].entries()) { const n = 11, R = 6.6 - i * 1.15, p = Array.from({ length: n }, (_, j) => { const a = j / n * TAU + i, q = R * (.86 + r() * .26); return [Math.cos(a) * q, Math.sin(a) * q]; }); const g = cut(new THREE.Shape(p.map(q => new THREE.Vector2(...q))), .75); g.rotateX(-Math.PI / 2); g.translate(0, .15 + i * .62, 0); rock.push(tinted(g, c)); }
  // the tower: rings of paper, so that the stripes are real sheets and not paint
  const H = LENS.y, foot = 2.4, wide = y => lerp(2.75, 1.62, (y - foot) / (H - 2.4 - foot)), rings = 12, step = (H - 2.4 - foot) / rings, tower = [];
  for (let i = 0; i < rings; i++) { const y = foot + i * step, white = i === 0 || i === 3 || i === 6, a = wide(y) + (white ? .12 : 0), b = wide(y + step) + (white ? .12 : 0); tower.push(tinted(new THREE.CylinderGeometry(b, a, step * (white ? .82 : 1), 18).translate(0, y + step / 2, 0), white ? '#f4f0e6' : '#2a83c4')); }
  tower.push(tinted(new THREE.CylinderGeometry(3.15, 3.4, .7, 18).translate(0, foot, 0), '#16548a'), tinted(new THREE.CylinderGeometry(2.35, 1.75, .5, 18).translate(0, H - 2.2, 0), '#16548a'));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; tower.push(tinted(new THREE.CylinderGeometry(.05, .05, .9, 4).translate(Math.cos(a) * 2.2, H - 1.55, Math.sin(a) * 2.2), '#d9e6f2')); }
  tower.push(tinted(new THREE.TorusGeometry(2.2, .07, 5, 28).rotateX(Math.PI / 2).translate(0, H - 1.1, 0), '#d9e6f2'));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; tower.push(tinted(new THREE.CylinderGeometry(.08, .08, 2.9, 4).translate(Math.cos(a) * 1.42, H, Math.sin(a) * 1.42), '#16548a')); }
  const dome = new THREE.SphereGeometry(1.75, 18, 8, 0, TAU, 0, Math.PI / 2).scale(1, 1.05, 1).translate(0, H + 1.4, 0); tower.push(tinted(dome, '#2a83c4'), tinted(new THREE.SphereGeometry(.42, 12, 8).translate(0, H + 3.4, 0), '#ffb431'));
  const mat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { scale: .7, grain: .2 }), body = mesh(merge([...rock, ...tower]), mat); root.add(body);

  // the lamp: a lens of ribs, burning
  const lens = new THREE.Mesh(merge([0, 1, 2, 3, 4].map(i => new THREE.CylinderGeometry(1.02 - Math.abs(i - 2) * .16, 1.02 - Math.abs(i - 2) * .16, .36, 12).translate(0, H - .92 + i * .46, 0))), new THREE.MeshBasicMaterial({ color: C('#ffd48a').multiplyScalar(1.9) })); root.add(lens);
  const halo = glow('#ffc266', 19, .55); halo.position.y = H; root.add(halo); const wideHalo = halo.scale.x;

  // ---- a face that looks at whoever is here
  const face = new THREE.Group(), fy = H - 5.3, fz = wide(fy) + .08, eyes = []; face.position.y = fy; root.add(face); const flat = (rx, ry, d) => new THREE.CylinderGeometry(1, 1, d, 22).rotateX(Math.PI / 2).scale(rx, ry, 1);
  for (const s of [-1, 1]) {
    const e = new THREE.Group(), white = mesh(flat(.64, .74, .12), paper('#ffffff', { emissive: '#9fb6d8', ei: .5 })), pupil = new THREE.Group(); e.position.set(s * .78, 0, fz - .08); e.rotation.y = s * .3;
    pupil.add(mesh(flat(.35, .38, .1), paper('#0a1f44')), mesh(flat(.11, .11, .1), paper('#ffffff', { emissive: '#ffffff', ei: .7 }), .13, .15, .04)); pupil.position.z = .08; e.add(white, pupil); face.add(e); eyes.push({ e, pupil, s });
  }
  const smile = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-.66, -1.32, fz - .1), V(0, -2.02, fz + .12), V(.66, -1.32, fz - .1)), 14, .095, 6), paper('#ffffff', { emissive: '#9fb6d8', ei: .5 })); face.add(smile);
  const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * (wide(fy - 2.6) - .1), -2.6, .2); g.add(mesh(new THREE.CapsuleGeometry(.24, 1.9, 4, 8).translate(0, -1.1, 0), paper('#2a83c4', { emissive: '#0e3a66', ei: .4 })), mesh(new THREE.SphereGeometry(.42, 10, 8).translate(0, -2.25, 0), paper('#ffb431', { emissive: '#8a4a00', ei: .6 }))); face.add(g); return { g, s }; });

  // ---- the beam: two long cones of light with dust in them
  const LONG = 170, cone = new THREE.CylinderGeometry(.55, 7.5, LONG, 40, 1, true).translate(0, -LONG / 2, 0).rotateZ(Math.PI / 2), uA = { value: 1 };
  const beamMat = shader({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { uA }, vertexShader: `varying float vU,vE,vN;varying vec3 vP;void main(){vU=position.x/${LONG.toFixed(1)};vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vE=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));vN=smoothstep(6.,60.,-m.z);gl_Position=projectionMatrix*m;}`, fragmentShader: `varying float vU,vE,vN;varying vec3 vP;uniform float uTime,uA;${NOISE}void main(){float d=.55+.75*vnoise(vP*vec3(.10,.42,.42)+vec3(-uTime*.9,0.,uTime*.2));float a=pow(max(0.,vE),2.2)*(pow(max(0.,1.-vU),3.)*.75+pow(max(0.,1.-vU),18.)*.8)*d*vN*uA;gl_FragColor=vec4(vec3(1.,.70,.32)*a*.62,1.);
  #include <colorspace_fragment>
  }` });
  const beams = [0, Math.PI].map(a => { const m = new THREE.Mesh(cone, beamMat); m.position.y = H; m.rotation.y = a; m.renderOrder = 6; m.frustumCulled = false; m.userData.a = 1; m.onBeforeRender = () => { uA.value = m.userData.a; beamMat.uniformsNeedUpdate = true; }; root.add(m); return m; });

  let angle = 2.4, want = null, wave = 0, blink = 2, lid = 9; const q = V(), look = { x: 0, y: 0 }, uB = night.uBeam;
  return {
    root, solid: [body, lens, halo, face, ...beams], lens: V(LENS.x, H, LENS.z), get angle() { return angle; }, set angle(v) { angle = v; },
    /** turn the lamp to a place and keep it there; nothing lets it wander again */
    aim(p) { want = p; }, hello() { wave = 2.6; }, get aimed() { return want; },
    update(t, dt, cam, here, turn) { // cam: where the visitor's eye is, in the harbor's own space
      if (want) { const a = Math.atan2(want.z - LENS.z, want.x - LENS.x); let d = ((a - angle + Math.PI * 5) % TAU) - Math.PI; angle += d * (1 - Math.exp(-3.4 * dt)); } else angle += turn * dt;
      uB.value = angle; beams.forEach((b, i) => { b.rotation.y = -angle + i * Math.PI; b.rotation.z = -.05; b.visible = i === 0 || night.uOther.value > .02; }); night.uOther.value = damp(night.uOther.value, want ? 0 : 1, 3, dt); lens.rotation.y = -angle;
      // an eye inside the beam would see nothing but light: there the beam fades, and the lamp flares instead
      let flash = 0; q.set(cam.x - LENS.x, cam.y - H, cam.z - LENS.z); const D = q.length(); beams.forEach((b, i) => { const a = angle + i * Math.PI, u = q.x * Math.cos(a) + q.z * Math.sin(a), R = 1 + Math.max(0, u) * .045, side = Math.sqrt(Math.max(0, D * D - u * u)); b.userData.a = u < 0 ? 1 : smooth(R * 1.1, R * 3.6, side); if (u > 0 && b.visible) flash = Math.max(flash, smooth(R * 3.2, 0, side)); });
      halo.material.opacity = .42 + .12 * Math.sin(t * 2.1) + (want ? .14 : 0) + flash * .3; halo.scale.setScalar(wideHalo * (1 + flash * .8));
      // the face turns to the visitor, the eyes follow the light when it points somewhere
      const yaw = Math.atan2(cam.x - LENS.x, cam.z - LENS.z); let d = ((yaw - face.rotation.y + Math.PI * 5) % TAU) - Math.PI; face.rotation.y += d * (1 - Math.exp(-2.4 * dt));
      let gx = Math.sin(t * .5) * .3, gy = .1; if (want) { q.set(want.x - LENS.x, 0, want.z - LENS.z).applyAxisAngle(V(0, 1, 0), -face.rotation.y); gx = clamp(q.x / 22, -1, 1); gy = -.25; } look.x = damp(look.x, gx, 6, dt); look.y = damp(look.y, gy, 6, dt);
      if ((blink -= dt) < 0) { blink = 1.8 + (Math.sin(t * 51) * .5 + .5) * 3; lid = 0; } lid += dt; const open = lid < .16 ? Math.max(.08, Math.abs(lid - .08) / .08) : 1; for (const { e, pupil } of eyes) { e.scale.y = open; pupil.position.x = look.x * .24; pupil.position.y = look.y * .3; }
      wave = Math.max(0, wave - dt); for (const { g, s } of arms) { const up = s > 0 && wave > 0 ? 2.5 + Math.sin(t * 11) * .35 : want && Math.sign(look.x || 1) === s ? 1.45 : .42 + Math.sin(t * 1.4 + s) * .06; g.rotation.z = damp(g.rotation.z, s * up, 8, dt); }
    }
  };
}
