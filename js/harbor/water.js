// The harbor: water that really mirrors the town, drawn over like a sea chart.
import * as THREE from '../../vendor/three.module.js';
import { V, C, G, TAU, clamp, shader, NOISE, FOG_FRAG } from '../kit.js';
import { K, here, night, LIGHT, LENS } from './light.js';

export const MOON = V(-.543, .1, -.835).normalize(); // where the moon stands
export const MIRROR = 3, MID = [0, -30], WIDE = 150; // the layer that shows up in the water, and where the calm water lies
const FIELD = 360, CHART = 330; // how much of the harbor the two maps cover, in units

/** Draws everything on the mirror layer as an eye below the surface would see it. Must be asked for while the water itself is being drawn. */
function mirror(share) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(), size = new THREE.Vector2(), p = V(), d = V(), up = V(), plane = new THREE.Plane(), cut = new THREE.Vector4(), q = new THREE.Vector4(), old = C('#000'); eye.layers.set(MIRROR); let busy = false;
  return {
    texture: rt.texture,
    draw(renderer, scene, camera, y) {
      if (busy) return; p.setFromMatrixPosition(camera.matrixWorld); if (p.y < y + .4) return;
      renderer.getDrawingBufferSize(size).multiplyScalar(share).ceil(); if (size.x !== rt.width || size.y !== rt.height) rt.setSize(size.x, size.y);
      camera.getWorldDirection(d); up.set(0, 1, 0).transformDirection(camera.matrixWorld);
      eye.position.set(p.x, 2 * y - p.y, p.z); eye.up.set(up.x, -up.y, up.z); eye.lookAt(p.x + d.x, 2 * y - p.y - d.y, p.z + d.z); eye.updateMatrixWorld(); eye.far = camera.far;
      const m = eye.projectionMatrix.copy(camera.projectionMatrix), e = m.elements; e[8] *= -1; // seen from below, left and right change places
      // the near plane is laid into the surface, so that nothing under water gets into the picture
      plane.normal.set(0, 1, 0); plane.constant = -y; plane.applyMatrix4(eye.matrixWorldInverse); cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      q.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cut.multiplyScalar(2 / cut.dot(q)); e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1 - .003; e[14] = cut.w; eye.projectionMatrixInverse.copy(m).invert();
      const target = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate, alpha = renderer.getClearAlpha(), auto = renderer.autoClear; renderer.getClearColor(old); busy = true;
      renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.autoClear = false; renderer.render(scene, eye);
      renderer.setRenderTarget(target); renderer.setClearColor(old, alpha); renderer.shadowMap.autoUpdate = shadows; renderer.autoClear = auto; busy = false;
    }
  };
}

// How far every spot of water is from land, so that the chart can draw its depth lines round the shore.
function shoreField(coast, extra) {
  const n = 160, a = new Uint16Array(n * n), seg = coast.map((p, i) => [p, coast[(i + 1) % coast.length]]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + .5) / n - .5) * FIELD + MID[0], z = ((j + .5) / n - .5) * FIELD + MID[1]; let d = 1e9, inside = false;
    for (const [s, e] of seg) { const dx = e[0] - s[0], dz = e[1] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz)), q = (s[0] + dx * t - x) ** 2 + (s[1] + dz * t - z) ** 2; if (q < d) d = q; if ((s[1] > z) !== (e[1] > z) && x < (e[0] - s[0]) * (z - s[1]) / (e[1] - s[1]) + s[0]) inside = !inside; }
    d = inside ? 0 : Math.sqrt(d); for (const [cx, cz, r] of extra) d = Math.min(d, Math.max(0, Math.hypot(x - cx, z - cz) - r)); a[j * n + i] = THREE.DataUtils.toHalfFloat(d);
  }
  const t = new THREE.DataTexture(a, n, n, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// The ink of the chart. Red is drawn in teal, green in gold.
function chart(size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), s = size / CHART, X = u => (u - MID[0]) * s + size / 2, Z = v => (v - MID[1]) * s + size / 2; x.fillStyle = '#000'; x.fillRect(0, 0, size, size); x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
  const say = (t, u, v, h, gap, turn = 0, color = '#a00', font = "italic 400") => { x.save(); x.translate(X(u), Z(v)); x.rotate(turn); x.font = `${font} ${h * s}px 'Rozha One',Georgia,serif`; x.fillStyle = color; x.textBaseline = 'middle'; let w = 0; for (const l of t) w += x.measureText(l).width + gap * s; let p = -w / 2; for (const l of t) { x.fillText(l, p, 0); p += x.measureText(l).width + gap * s; } x.restore(); };
  say('Dorchester Bay', 4, 66, 5.4, 2.4, -.04); say('Savin Hill Cove', -54, 33, 3.6, 1.1, .72); say('Old Harbor', 52, -62, 4.6, 2, .5); say('Boston Harbor', 84, 14, 4.4, 1.6, 1.25);
  // soundings: small numbers, deeper the further out
  let k = 5; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 120; i++) { const a = rnd() * TAU, r = 58 + rnd() * 86, u = MID[0] + Math.cos(a) * r, v = MID[1] + 8 + Math.sin(a) * r; if (v < -112 || (Math.abs(u - 4) < 34 && Math.abs(v - 66) < 6) || Math.hypot(u - ROSE[0], v - ROSE[1]) < 22) continue; say(String(Math.round(4 + (r - 50) * .32 + rnd() * 6)), u, v, 1.9, .1, 0, '#700', '400'); }
  // the compass rose, north where north really is
  x.save(); x.translate(X(ROSE[0]), Z(ROSE[1])); const R = 15 * s; x.strokeStyle = x.fillStyle = '#0c0'; for (const [r, w] of [[1, .22], [.93, .1], [.62, .14]]) { x.lineWidth = w * s; x.beginPath(); x.arc(0, 0, R * r, 0, TAU); x.stroke(); } for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; x.lineWidth = .1 * s; x.beginPath(); x.moveTo(Math.sin(a) * R * .93, Math.cos(a) * R * .93); x.lineTo(Math.sin(a) * R * (i % 6 ? .89 : .82), Math.cos(a) * R * (i % 6 ? .89 : .82)); x.stroke(); }
  for (let i = 15; i >= 0; i--) { const L = R * (i % 4 ? i % 2 ? .5 : .66 : 1.16), W = R * (i % 4 ? .07 : .11), order = i; x.save(); x.rotate(order / 16 * TAU); x.beginPath(); x.moveTo(0, -L); x.lineTo(W, -W); x.lineTo(0, 0); x.closePath(); x.fill(); x.beginPath(); x.moveTo(0, -L); x.lineTo(-W, -W); x.lineTo(0, 0); x.closePath(); x.lineWidth = .1 * s; x.stroke(); x.restore(); }
  x.restore(); say('N', ROSE[0], ROSE[1] - 20, 4, 0, 0, '#0d0', '400');
  // the way in for ships
  x.strokeStyle = '#600'; x.setLineDash([1.6 * s, 1.4 * s]); x.lineWidth = .2 * s; for (const o of [-2.4, 2.4]) { x.beginPath(); x.moveTo(X(150), Z(20 + o)); x.bezierCurveTo(X(96), Z(48 + o), X(60), Z(66 + o), X(-20), Z(82 + o)); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; return t;
}
const ROSE = [-46, 62];

export function createWater({ coast, small, scene, group }) {
  const glass = mirror(small ? .4 : .5), res = new THREE.Vector2(1, 1), touches = Array.from({ length: 12 }, () => new THREE.Vector3(0, 0, -99)), uSeen = { value: 0 };
  const geo = new THREE.CircleGeometry(WIDE + 26, 72).rotateX(-Math.PI / 2).translate(MID[0], 0, MID[1]);
  const mat = shader({
    transparent: true, uniforms: { ...night, uMirror: { value: glass.texture }, uShore: { value: shoreField(coast, [[LENS.x, LENS.z, 4.4]]) }, uInk: { value: chart(small ? 1024 : 2048) }, uRes: { value: res }, uTouch: { value: touches }, uSeen, uSkyTop: G.uSkyTop, uSkyMid: G.uSkyMid, uSkyAcc: G.uSkyAcc, uMoon: { value: MOON }, uFar: { value: 0 }, uNames: { value: 1 } },
    vertexShader: `varying vec3 vAt,vW;varying float vD;uniform vec3 uHome;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vAt=w.xyz-uHome;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec3 vAt,vW;varying float vD;uniform sampler2D uMirror,uShore,uInk;uniform vec2 uRes;uniform vec3 uTouch[12],uSkyTop,uSkyMid,uSkyAcc,uMoon;uniform float uTime,uSeen,uFar,uNames;${NOISE}${FOG_FRAG}${LIGHT}
    void main(){
      vec2 at=vAt.xz,c=at-vec2(${MID[0].toFixed(1)},${MID[1].toFixed(1)});float r=length(c),edge=1.-smoothstep(${(WIDE - 26).toFixed(1)},${(WIDE + 24).toFixed(1)},r);if(edge<.004)discard;
      float shore=texture2D(uShore,c/${FIELD.toFixed(1)}+.5).r;vec3 v=normalize(cameraPosition-vW);
      // small waves, finer close by
      vec3 p=vec3(at*.42,uTime*.32);float a=vnoise(p)-.5,b=vnoise(p*vec3(2.3,2.3,1.6)+9.)-.5,f=vnoise(vec3(at*2.6,uTime*.7))-.5;vec2 tilt=vec2(a+b*.7,b-a*.6+f*.35);
      float away=1.-max(0.,v.y),shine=.12+.88*pow(away,3.2);
      // the mirror picture, pulled into streaks the way moving water does it
      vec2 s=gl_FragCoord.xy/uRes;s.x=1.-s.x;vec3 m=vec3(0.);float full=0.,near=clamp(60./vD,.35,1.6);
      for(int i=0;i<5;i++){float k=float(i)-2.;vec4 q=texture2D(uMirror,s+vec2(tilt.x*.011,(tilt.y*.03+k*.0065*(1.+b*1.6)))*near);m+=min(q.rgb,vec3(6.));full+=min(q.a,1.);}m*=.2;full*=.2;
      vec3 deep=mix(vec3(.008,.03,.085),uSkyTop*.6,.45),sky=mix(uSkyMid,uSkyTop,.35+.4*v.y);
      vec3 col=mix(deep,sky*.8,shine*.75);col=mix(col,deep*.8,full*uSeen*.85);col+=m*uSeen*(.34+.62*shine);
      // shallow water over the lower sheets of paper
      col=mix(col,vec3(.05,.42,.46)*(.55+.6*uLamps*.5),exp(-shore*.42)*.62);
      // depth lines, slowly drifting out to sea
      float t=log2(shore*.5+1.)*2.6-uTime*.045+a*.16,w=fwidth(t)*1.1+1e-4,l=abs(fract(t)-.5);float ring=(1.-smoothstep(0.,w,.5-l))*exp(-shore*.028)*smoothstep(.35,1.4,shore);
      col+=vec3(.10,.72,.68)*ring*(.34+.4*exp(-shore*.1));
      col+=vec3(.75,1.,.95)*(1.-smoothstep(.0,.5,abs(shore-.35-.22*sin(uTime*.8+at.x*.6+at.y*.4))))*.35;
      // the ink of the chart
      vec2 ink=texture2D(uInk,c/${CHART.toFixed(1)}+.5+tilt*.0009).rg;col+=(vec3(.12,.78,.74)*ink.r*.75+vec3(1.,.72,.28)*ink.g*.6)*(.75+.5*a)*uNames;
      // moonlight and the beam, broken by the waves
      vec3 h=reflect(-v,normalize(vec3(tilt.x*.10,1.,tilt.y*.10)));vec2 hm=normalize(h.xz),mm=normalize(uMoon.xz);float off=1.-dot(hm,mm),path=exp(-off*150.)*exp(-pow((h.y-uMoon.y)*2.3,2.)),far=smoothstep(90.,230.,vD);
      vec2 al=vec2(dot(at,vec2(-mm.y,mm.x)),dot(at,mm));float g1=vnoise(vec3(al.x*.9+a*2.4,al.y*3.4+b*2.,uTime*.8)),g2=vnoise(vec3(al.x*2.6,al.y*7.5+a*3.,uTime*1.3+4.));
      col+=vec3(.70,.80,1.)*path*mix(smoothstep(.6,.84,g1)*.55+smoothstep(.66,.86,g2)*.6+.05,.40,far);
      float beam=swept(vAt,.075);col+=vec3(1.,.76,.42)*beam*(.10+.9*smoothstep(.12,.42,b+f*.6));
      // touch the water and the small life in it lights up
      vec2 cell=at*2.3+a*.8,ci=floor(cell),co=fract(cell)-.5-(vec2(h21(ci),h21(ci+7.))-.5)*.5;float plankton=(1.-smoothstep(.04,.26,length(co)))*step(.35,h21(ci+3.))*(.55+.45*sin(uTime*5.+h21(ci+11.)*40.));
      for(int i=0;i<12;i++){float age=uTime-uTouch[i].z;if(age<4.){float d=length(at-uTouch[i].xy),R=1.6+age*3.4;float g=exp(-pow(d/R,2.)*3.)*exp(-age*1.5)+exp(-pow(d-R*1.5,2.)*2.)*exp(-age*1.7)*.7;col+=vec3(.08,.95,.85)*g*(.26+1.15*plankton)*.62;}}
      gl_FragColor=vec4(fogged(col,vD),edge*(1.-uFar));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const water = new THREE.Mesh(geo, mat); water.renderOrder = -3; water.position.y = .02; group.add(water); let next = 0; const y = V();
  water.onBeforeRender = (renderer, _, camera) => { renderer.getDrawingBufferSize(res); if (uSeen.value > .004) glass.draw(renderer, scene, camera, water.getWorldPosition(y).y); };
  return {
    water, uSeen, uFar: mat.uniforms.uFar, uNames: mat.uniforms.uNames,
    /** lights up the water at a point, as a finger or a fish does */
    touch(x, z) { touches[next].set(x, z, G.uTime.value); next = (next + 1) % touches.length; },
  };
}
