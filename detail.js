// The small things that make a room lived in. One idea holds them together: the pointer moves the air. Steam bends, leaves and paper answer, dust is
// carried along, and on the cold window a finger can write in the fog.
import * as THREE from 'three';
import { gust, real, keys } from './light.js';
import { DESK } from './furniture.js';
const { min, max, exp, sin, cos, PI, random, hypot, abs } = Math, V = (...a) => new THREE.Vector3(...a), clamp = (x, a, b) => max(a, min(b, x)), canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };

/** The fog on the window by the desk: two panes, the second one slides. Lines stay for a while, drops run down and take the fog with them. */
function Fog({ scene, slide }) {
  const W = 256, H = 752, PANE = [[0.232, -0.0555], [0.578, -0.0195]], size = [0.318, 0.938], Y = 1.56, [cv, c] = canvas(W * 2, H), [cold, b] = canvas(W * 2, H), [wet, b2] = canvas(W * 2, H), map = new THREE.CanvasTexture(wet), drops = []; let dirty = true, since = 0, last = null, rest = 5, still = 0;
  // breath of a warm room on cold glass: thick at the bottom and in the corners, thin in the middle
  { const im = b.createImageData(W * 2, H), row = (f) => Float64Array.from({ length: W * 2 }, (_, x) => f(x)), side = row((x) => abs((x % W) / W * 2 - 1) ** 5), s1 = row((x) => sin(x * 0.021)), c1 = row((x) => cos(x * 0.021)), s2 = row((x) => sin(x * 0.034 + 1.7)), c2 = row((x) => cos(x * 0.034 + 1.7)); for (let y = 0; y < H; y++) { const v = y / H, top = (1 - v) ** 9, low = clamp((v - 0.30) / 0.62, 0, 1), a = 2 * sin(y * 0.013), sa = sin(a), ca = cos(a), sb = sin(y * 0.017), cb = cos(y * 0.017); for (let x = 0; x < W * 2; x++) { const edge = max(side[x], top), cloud = 0.5 + 0.25 * (s1[x] * ca + c1[x] * sa) + 0.25 * (s2[x] * cb + c2[x] * sb), k = clamp(0.30 + 0.52 * low * low * (3 - 2 * low) + 0.45 * edge + 0.22 * (cloud - 0.5), 0, 1), i = (y * W * 2 + x) * 4; im.data[i] = k * 235; im.data[i + 3] = 255; } } b.putImageData(im, 0, 0); }
  c.drawImage(cold, 0, 0); c.lineCap = c.lineJoin = 'round';
  const wipe = (x0, y0, x1, y1, r, k = 1) => { for (const [w, a] of [[r * 2.1, 0.35 * k], [r * 1.35, 0.85 * k]]) { c.strokeStyle = `rgba(0,0,0,${a})`; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1 + 0.01); c.stroke(); } dirty = true; }, drop = (x, y, r = 2 + random() * 2) => { if (drops.length < 26) drops.push({ x, y, r, v: 0, wait: random() * 1.6, side: x < W ? 0 : 1 }); };
  { c.strokeStyle = 'rgba(0,0,0,.9)'; for (const w of [17, 11]) { c.lineWidth = w; c.beginPath(); c.moveTo(338, 268); c.bezierCurveTo(334, 206, 428, 200, 426, 262); c.bezierCurveTo(425, 304, 384, 300, 384, 350); c.stroke(); c.beginPath(); c.moveTo(384, 388); c.lineTo(384, 389); c.stroke(); } drop(341, 272, 3); drop(424, 270, 3.4); drop(385, 392, 3); }      // somebody was here before
  const u = { map: { value: map }, moon: { value: V(1, 0.42, 0.06).normalize() } }, look = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 t; varying vec3 w; void main() { t = uv; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `
    varying vec2 t; varying vec3 w; uniform sampler2D map; uniform vec3 moon; float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec4 m = texture2D(map, t); vec2 e = vec2(1.5 / 512., 1.5 / 752.); float f = m.r, bead = m.g, nx = texture2D(map, t + vec2(e.x, 0.)).g - texture2D(map, t - vec2(e.x, 0.)).g, ny = texture2D(map, t + vec2(0., e.y)).g - texture2D(map, t - vec2(0., e.y)).g; vec3 d = normalize(w - cameraPosition);
      float fine = h(floor(w.zy * 900.)), haze = f * (.80 + .20 * fine), toMoon = max(0., dot(d, -moon)); vec3 c = vec3(.036, .046, .072) * (.75 + .5 * smoothstep(1.1, 2.0, w.y)) + vec3(.55, .62, .75) * pow(toMoon, 14.) * .42; float spark = bead * smoothstep(.05, .5, ny * .8 - nx * .5);
      gl_FragColor = vec4(c * haze * .75 + vec3(.55, .65, .85) * spark, haze * .66 + bead * .22); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const pane = (i) => { const g = new THREE.PlaneGeometry(...size).translate(PANE[i][0], Y, PANE[i][1]), q = g.attributes.uv; for (let k = 0; k < 4; k++) q.setX(k, (q.getX(k) + i) / 2); const m = new THREE.Mesh(g, look); m.renderOrder = 4.5; m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrix.copy(slide.home); scene.add(m); return m; }, panes = [pane(0), pane(1)], put = slide.put; slide.put = (m) => { put(m); panes[1].matrix.copy(m); panes[1].matrixWorldNeedsUpdate = true; };
  const inv = new THREE.Matrix4(), o = V(), d = V();
  return {
    /** Where a ray meets the glass: [x, y] on the fog picture and how far away, or null. */
    at(ray, far) { for (const i of [1, 0]) { inv.copy(panes[i].matrix).invert(); o.copy(ray.origin).applyMatrix4(inv); d.copy(ray.direction).transformDirection(inv); const t = (PANE[i][1] - o.z) / d.z; if (!(t > 0) || t > far + 0.12 || d.z > 0) continue; const x = (o.x + d.x * t - PANE[i][0]) / size[0] + 0.5, y = 0.5 - (o.y + d.y * t - Y) / size[1]; if (x > 0 && x < 1 && y > 0 && y < 1) return [(x + i) * W, y * H, t, i]; } return null; },
    draw(p) { if (!p) { last = null; return false; } const go = last && last[3] === p[3] ? hypot(p[0] - last[0], p[1] - last[1]) : 0; if (last && last[3] === p[3] && go < 1.5) return false; if (go) { wipe(last[0], last[1], p[0], p[1], 6.5); if (random() < go / 90) drop(p[0], p[1] + 7); } last = p; return go > 0; },
    step(dt) {
      since += dt; rest -= dt; if (since > 0.4) { since = 0; c.globalAlpha = 0.012; c.drawImage(cold, 0, 0); c.globalAlpha = 1; dirty = true; } if (rest < 0) { rest = 5 + random() * 7; drop(20 + random() * (W * 2 - 40), 60 + random() * 300, 2.4 + random() * 1.4); }
      for (let i = drops.length; i--;) { const q = drops[i]; q.wait -= dt; if (q.wait > 0) continue; if (random() < dt * 1.1) q.wait = random() * 1.3; q.v += (40 + q.r * 42 - q.v) * min(1, dt * 2.2); const x = clamp(q.x + (random() - 0.5) * dt * 46, q.side * W + 5, q.side * W + W - 5), y = q.y + q.v * dt; wipe(q.x, q.y, x, y, q.r * 0.8, 0.8); q.x = x; q.y = y; if (y > H - 6) drops.splice(i, 1); }
      still -= dt; if (dirty && still < 0) { dirty = false; still = 0.07; /* sending this picture to the graphics chip takes a quarter of a frame: often enough for drops, not every time */ b2.clearRect(0, 0, W * 2, H); b2.drawImage(cv, 0, 0); for (const q of drops) { const g = b2.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r * 1.7); g.addColorStop(0, 'rgba(0,255,0,1)'); g.addColorStop(0.6, 'rgba(0,220,0,.9)'); g.addColorStop(1, 'rgba(0,60,0,0)'); b2.fillStyle = g; b2.beginPath(); b2.ellipse(q.x, q.y, q.r * 1.5, q.r * 2, 0, 0, 7); b2.fill(); } map.needsUpdate = true; }
    },
  };
}

/** Notes on the wall over the desk: sketches of screens, not words. They lift in a draught; a tap takes one off, and it sails down like paper does. */
function Notes({ scene, calm, on }) {
  const S = 0.074, SKETCH = [
    ['#e9cf6a', (c) => { c.strokeRect(74, 34, 108, 188); c.strokeRect(88, 56, 80, 62); line(c, [[88, 138], [150, 138]]); line(c, [[88, 154], [168, 154]]); c.fillRect(88, 182, 80, 20); }],
    ['#e08e6d', (c) => { line(c, [[36, 196], [36, 56]]); line(c, [[36, 196], [220, 196]]); c.beginPath(); c.moveTo(36, 196); c.bezierCurveTo(90, 196, 84, 44, 214, 66); c.stroke(); c.beginPath(); c.arc(214, 66, 8, 0, 7); c.fill(); }],
    ['#a9c3b1', (c) => { line(c, [[128, 40], [204, 82], [204, 168], [128, 212], [52, 168], [52, 82], [128, 40]]); line(c, [[52, 82], [128, 124], [204, 82]]); line(c, [[128, 124], [128, 212]]); for (const [x0, y0, x1, y1] of [[77, 96, 77, 182], [103, 110, 103, 197], [52, 110, 128, 153], [52, 139, 128, 182], [153, 110, 153, 197], [179, 96, 179, 182], [128, 153, 204, 110], [128, 182, 204, 139]]) line(c, [[x0, y0], [x1, y1]]); }],
    ['#d9d2c0', (c) => { c.beginPath(); c.arc(92, 128, 54, 0, 7); c.stroke(); c.beginPath(); c.arc(152, 128, 54, 0, 7); c.stroke(); c.globalAlpha = 0.5; for (let i = 0; i < 6; i++) line(c, [[104 + i * 6, 96 + i * 3], [100 + i * 8, 160 - i * 3]]); }],
  ], PLACE = [[-0.330, 1.322, -0.05], [-0.243, 1.312, 0.03], [-0.322, 1.228, 0.04], [-0.232, 1.220, -0.03]];
  function line(c, p) { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x + (random() - 0.5) * 3, y + (random() - 0.5) * 3) : c.moveTo(x, y))); c.stroke(); }
  const all = SKETCH.map(([tone, draw], i) => {
    const [cv, c] = canvas(256, 256); c.fillStyle = tone; c.fillRect(0, 0, 256, 256); const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(0,0,0,.10)'); g.addColorStop(0.16, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,255,255,.10)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${random() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; c.fillRect(random() * 256, random() * 256, 1 + random() * 5, 1); } c.strokeStyle = c.fillStyle = '#23262e'; c.lineWidth = 4.5; c.lineCap = c.lineJoin = 'round'; draw(c);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map, color: new THREE.Color(1.35, 1.35, 1.35), roughness: 0.92, side: THREE.DoubleSide }), lift = { value: 0.3 }; m.userData.uniforms = { uLift: lift };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(S, S, 1, 12).translate(0, -S / 2, 0), real(m, { probe: true, vertexHead: 'uniform float uLift;', vertex: `{ float t_ = -position.y / ${S}, a_ = uLift * t_ * t_ * 1.25; transformed.z += sin(a_) * -position.y * .62; transformed.y = position.y * (1. - .30 * (1. - cos(a_))); }` })), [x, y, turn] = PLACE[i]; mesh.castShadow = false; mesh.position.set(x, y + S / 2, 0.0016); mesh.rotation.z = turn; scene.add(mesh);
    return { name: 'note', mesh, lift, home: mesh.position.clone(), turn, v: 0, rest: 0.22 + 0.2 * random(), mode: 'on', p: V(), t: 0, seed: random() * 9 };
  }), q = V();
  return {
    all,
    /** Off the wall, or back up again. */
    tap(n) { if (n.mode === 'on') { n.mode = calm ? 'lies' : 'falls'; n.t = 0; n.v0 = [0.05, 0, 0.42]; if (calm) { n.mesh.position.set(n.home.x, DESK.y + 0.0012, 0.30); n.mesh.rotation.set(-PI / 2, 0, n.turn); n.lift.value = 0.1; } on.off(); } else if (n.mode === 'lies') { n.mode = 'back'; n.t = 0; n.p.copy(n.mesh.position); n.from = n.mesh.rotation.clone(); on.back(); } },
    step(dt, time) {
      for (const n of all) {
        const m = n.mesh, d = q.copy(m.position).sub(gust.at).length(), near = exp(-d * d * 34); n.v += ((n.rest + 0.035 * sin(time * 0.9 + n.seed) - n.lift.value) * 90 - n.v * 5.5) * dt + near * gust.speed * 34 * dt; n.lift.value = clamp(n.lift.value + n.v * dt, 0.02, 1.7);
        if (n.mode === 'falls') {      // a sheet slides on the air to one side, tips up, and slides back: lift grows with its speed along the sheet
          n.t += dt; const w = 5.2, a = 0.95 * sin(n.t * w + n.seed) * min(1, n.t * 2.4), down = 0.50 + 0.42 * cos(2 * (n.t * w + n.seed)); m.position.x += (cos(n.t * w + n.seed) * 0.42 + 0.05) * dt; m.position.z = min(DESK.z1 + 0.1, m.position.z + n.v0[2] * exp(-n.t * 1.4) * dt); m.position.y -= down * min(1, n.t * 3) * dt; const flat_ = min(1, n.t * 2.2); m.rotation.set(-PI / 2 * flat_, a * 0.55, n.turn + 0.7 * n.t, 'YXZ');
          const over = m.position.x < DESK.x1 && m.position.z < DESK.z1, floor = over ? DESK.y + 0.0012 : m.position.x > 0.27 && m.position.z > 0.3 ? 0.0135 : 0.0014; if (m.position.y - 0.03 * abs(a) <= floor) { m.position.y = floor; n.mode = 'lies'; m.rotation.set(-PI / 2, 0, m.rotation.z, 'YXZ'); n.rest = 0.12; on.land(); }
        } else if (n.mode === 'back') { n.t = min(1, n.t + dt / 0.7); const e = 1 - (1 - n.t) ** 3; m.position.lerpVectors(n.p, n.home, e); m.position.z += sin(e * PI) * 0.12; m.rotation.set(n.from.x * (1 - e), 0, n.from.z + (n.turn - n.from.z) * e, 'YXZ'); if (n.t === 1) { n.mode = 'on'; n.rest = 0.3; n.v = 6; } }
      }
    },
  };
}

/** Marks that a desk gets from being used: rings from the mug, pencil dust, fine scratches. They darken the wood, nothing more. */
function Marks(scene) {
  const [cv, c] = canvas(1860, 700); c.fillStyle = '#fff'; c.fillRect(0, 0, 1860, 700); const ring = (x, y, r, k) => { for (let i = 0; i < 200; i++) { const a = i / 200 * 2 * PI, s = k * (0.45 + 0.55 * sin(a * 1.5 + x) ** 2) * (0.7 + 0.5 * sin(a * 7 + y)); c.strokeStyle = `rgba(58,28,10,${clamp(s, 0, 1)})`; c.lineWidth = 2.4 + 1.6 * sin(a * 3 + x); c.beginPath(); c.arc(x, y, r + sin(a * 5) * 0.8, a, a + 0.036); c.stroke(); } c.fillStyle = `rgba(80,45,20,${k * 0.10})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  ring(118, 560, 40, 0.55); ring(346, 372, 40, 0.42); ring(362, 398, 40, 0.20); ring(1642, 610, 39, 0.26); for (let i = 0; i < 90; i++) { const x = random() * 1860, y = 60 + random() * 620, a = (random() - 0.5) * 1.4, l = 20 + random() * 130; c.strokeStyle = `rgba(20,10,4,${0.05 + random() * 0.14})`; c.lineWidth = 0.7 + random() * 0.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + cos(a) * l / 2, y + sin(a) * l / 2 + (random() - 0.5) * 12, x + cos(a) * l, y + sin(a) * l); c.stroke(); }
  for (let i = 0; i < 500; i++) { const a = random() * 2 * PI, r = random() ** 2 * 90; c.fillStyle = `rgba(16,14,14,${0.2 + random() * 0.4})`; c.fillRect(520 + cos(a) * r * 1.7, 560 + sin(a) * r, 1 + random() * 1.6, 1 + random()); }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(DESK.x1 - DESK.x0 - 0.014, DESK.z1 - 0.034).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true })); m.position.set((DESK.x0 + DESK.x1) / 2, DESK.y + 0.0005, (DESK.z1 + 0.02) / 2); m.renderOrder = 3; scene.add(m);
}

const NOISE = 'float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }';
/** Coffee in a mug. The surface stays level and sways like 3.6 cm of liquid do (about 3.5 times a second); tipped over, it runs out and leaves a puddle, and a mug that is put back is full again. */
function Coffee(scene, mug, high) {
  const R = 0.0356, G = 9.81, W = Math.sqrt(1.84 * G / R), u = { uWave: { value: V() } }, coffee = new THREE.MeshPhysicalMaterial({ color: 0x1a0b05, roughness: 0.08, clearcoat: 0.8, clearcoatRoughness: 0.03 }); coffee.userData.uniforms = u;
  const m = new THREE.Mesh(new THREE.CircleGeometry(R, 48).rotateX(-PI / 2), real(coffee, { probe: true, vertexHead: 'varying vec2 vC;', vertex: `vC = position.xz / ${R};`, fragmentHead: `varying vec2 vC; uniform vec3 uWave; ${NOISE}`, fragment: 'float r_ = length(vC), foam_ = smoothstep(.80, .97, r_ + .10 * n(vC * 6.)) * (.55 + .45 * n(vC * 21.)), film_ = smoothstep(.52, .80, n(vC * 2.6 + 4.)) * .30; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .165, .07), max(foam_, film_ * n(vC * 30.)));', bump: '(.00035 * smoothstep(.86, 1., length(vC)) + uWave.x * .0011 * cos(length(vC) * 11. - uWave.y) * (1. - .6 * length(vC)))' }));
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34).rotateX(-PI / 2), real(new THREE.MeshPhysicalMaterial({ color: 0x160904, roughness: 0.10, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), { probe: true, vertexHead: 'varying vec2 vC;', vertex: 'vC = position.xz / .17;', fragmentHead: `varying vec2 vC; uniform float uGrown; ${NOISE}`, fragment: 'float e_ = (length(vC) + .42 * (n(vC * 2.3 + 7.) - .5) + .10 * (n(vC * 8.) - .5)) / max(.001, uGrown); diffuseColor.a = smoothstep(1., .90, e_) * .88;' })); pool.material.userData.uniforms = { uGrown: { value: 0 } };
  for (const o of [m, pool]) { o.receiveShadow = true; o.renderOrder = 2; scene.add(o); } pool.visible = false; const q = new THREE.Quaternion(), up = V(), p = V(), was = V(), v = V(), v0 = V(), s = V(), ds = V(), lean = V(), put = mug.put; let left = 1, first = true; mug.last = mug.home.clone(); mug.put = (x) => { put(x); mug.last.copy(x); };
  return { /** How full it is, 0 to 1, and which way is up. */ get left() { return left; }, up, at: m.position, step(dt) {
    if (dt <= 0) return; p.setFromMatrixPosition(mug.last); up.set(0, 1, 0).applyQuaternion(q.setFromRotationMatrix(mug.last)); if (first) { first = false; was.copy(p); } v.copy(p).sub(was).divideScalar(dt); was.copy(p); if (v.length() > 6) v.set(0, 0, 0);
    // slope of the surface: a pendulum that is pushed by how the mug speeds up
    lean.copy(v).sub(v0).divideScalar(-dt * G).setY(0).clampLength(0, 0.30); v0.copy(v); for (let i = 0; i < 3; i++) { const t = dt / 3; ds.x += (-W * W * (s.x - lean.x) - 0.16 * W * ds.x) * t; ds.z += (-W * W * (s.z - lean.z) - 0.16 * W * ds.z) * t; s.addScaledVector(ds, t); } s.clampLength(0, 0.24); u.uWave.value.x += (min(1, s.length() * 5) - u.uWave.value.x) * min(1, dt * 5); u.uWave.value.y += dt * 26;
    if (up.y < 0.80 && left > 0) { if (!pool.visible) { pool.visible = true; const on = p.y > 0.6 && p.x > DESK.x0 && p.x < DESK.x1 && p.z < DESK.z1; pool.position.set(p.x + up.x * 0.13, on ? DESK.y + 0.0012 : 0.004, p.z + up.z * 0.13); pool.material.userData.uniforms.uGrown.value = 0; } left = max(0, left - dt * 2.6); }
    else if (left < 1 && up.y > 0.98 && hypot(p.x - mug.home.elements[12], p.y - mug.home.elements[13], p.z - mug.home.elements[14]) < 0.02) left = min(1, left + dt * 1.4);
    const g = pool.material.userData.uniforms.uGrown; if (pool.visible) { g.value += ((up.y > 0.98 && left > 0 ? 0 : 0.92 * (1 - left)) - g.value) * min(1, dt * (left > 0 ? 6 : 2.2)); if (left === 1) pool.visible = false; }
    m.visible = left > 0.02; const h = 0.010 + (high - 0.010) * left; m.position.copy(p).addScaledVector(up, h); m.quaternion.setFromUnitVectors(lean.set(0, 1, 0), v.set(-s.x, 1, -s.z).normalize()); } };
}

/** Steam over the hot coffee: a few thin threads that rise from the surface, curl and come apart. They lean away from a moving hand, and are gone with the coffee. */
function Steam(scene, coffee) {
  const u = { time: { value: 0 }, bend: { value: V() }, warm: { value: 1 }, k: { value: 1 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.25, 1, 18).translate(0, 0.125, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: u, vertexShader: 'varying vec2 t; varying float side; uniform vec3 bend; void main() { t = uv; vec3 o = (modelMatrix * vec4(0., 0., 0., 1.)).xyz, r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec3 p = o + r * position.x + vec3(0., position.y, 0.) + bend * uv.y * uv.y; vec3 d = normalize(cameraPosition - o); side = 1. - smoothstep(.55, .92, abs(d.y)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', fragmentShader: `
    varying vec2 t; varying float side; uniform float time, warm, k; ${NOISE}
    float thread(float x, float y, float i) { float c = (n(vec2(y * 2.4 - time * .34, 3.)) - .5) * .95 * y + (n(vec2(y * 4.6 - time * .50, i * 7.3 + 40.)) - .5) * .55 * y + (n(vec2(time * .13, i * 11.)) - .5) * .30 * (1. - .7 * y), w = mix(.010, .060, y) * (.5 + 1. * n(vec2(y * 6. - time * .6, i + 20.))), d = (x - c) / w; return exp(-d * d) * smoothstep(.30, .85, n(vec2(y * 3.1 - time * .42, i * 5. + 60.))) * (.010 / w + .16); }
    void main() { float x = t.x - .5, y = clamp(t.y, 0., 1.), s = 0.;      // at the edge of the plane t can be a hair more than 1
      for (float i = 0.; i < 5.; i++) s += thread(x, y, i); s *= smoothstep(-.04, .22, y) * pow(1. - y, 1.35); s += .10 * exp(-y * 14.) * (1. - smoothstep(.10, .21, abs(x))) * (.5 + .5 * n(vec2(x * 14., time * .7))); s *= 1. - smoothstep(.34, .5, abs(x)); gl_FragColor = vec4((vec3(1., .74, .50) * .20 * warm + vec3(.55, .68, 1.) * .045) * s * k * side, 0.); }` })), v = V(); m.renderOrder = 5; m.frustumCulled = false; scene.add(m);
  return (dt, time, lamp) => { m.position.copy(coffee.at); u.k.value += (+(coffee.up.y > 0.85 && coffee.left > 0.6) - u.k.value) * min(1, dt * (coffee.up.y > 0.85 && coffee.left > 0.6 ? 2 : 16)); u.time.value = time; u.warm.value = lamp; const d = v.copy(m.position).sub(gust.at); d.y -= 0.1; const near = exp(-d.lengthSq() * 26); u.bend.value.lerp(v.copy(gust.wind).multiplyScalar(near * 3.2), min(1, dt * 7)); };
}

/** Everything small. items: the things that move (furnish.js). on: what the room does when something happens. */
export function Details({ scene, items, calm, on }) {
  const slide = items.find((o) => o.name === 'slideE'), mugs = items.filter((o) => o.name === 'mug').sort((a, b) => b.home.elements[13] - a.home.elements[13]), cups = mugs.map((o, i) => Coffee(scene, o, i ? 0.070 : 0.081)); const fog = Fog({ scene, slide }), notes = Notes({ scene, calm, on }), steam = calm ? null : Steam(scene, cups[0]); Marks(scene); const caster = new THREE.Raycaster(), was = V(), hand = V(), speed = V(), acc = V(); let fresh = true, key = '', typed = 0;
  return {
    /** What a ray meets of all this, nearer than far. */
    pick(ray, far) { caster.ray.copy(ray); caster.far = far; const h = caster.intersectObjects(notes.all.map((n) => n.mesh))[0]; return h && { note: notes.all.find((n) => n.mesh === h.object), point: h.point, distance: h.distance }; },
    tap(hit) { notes.tap(hit.note); }, get away() { return notes.all.some((n) => n.mode === 'lies'); }, tidy() { let i = 0; for (const n of notes.all) if (n.mode === 'lies') { notes.tap(n); i++; } return i; },
    /** ray and hit: what the pointer is on, or null. */
    step(dt, time, ray, hit, lamp) {
      if (ray) { const far = min(hit?.distance ?? 3, 5); hand.copy(ray.origin).addScaledVector(ray.direction, far); speed.copy(hand).sub(was).divideScalar(max(dt, 0.004)); if (fresh || speed.length() > 14) speed.set(0, 0, 0); fresh = false; was.copy(hand); } else { fresh = true; speed.set(0, 0, 0); }
      if (!calm) { gust.at.lerp(hand, ray ? min(1, dt * 16) : 0); gust.speed = min(1, speed.length() / 2.4); acc.copy(speed).multiplyScalar(0.022).clampLength(0, 0.055).sub(gust.wind).multiplyScalar(130).addScaledVector(gust.v, -6.5); gust.v.addScaledVector(acc, dt); gust.wind.addScaledVector(gust.v, dt); }
      // a finger over the keys presses them
      const on_ = hit?.item?.name === 'keyboard' && !hit.item.away; keys.w += ((on_ ? 1 : 0) - keys.w) * min(1, dt * 24); if (on_) { keys.x = hit.point.x; keys.y = hit.item.p.y; keys.z = hit.point.z; const k = `${Math.round(hit.point.x / 0.0196)},${Math.round(hit.point.z / 0.0196)}`; if (k !== key && time - typed > 0.045) { key = k; typed = time; on.key(); } } else key = '';
      if (fog.draw(ray && fog.at(ray, hit?.distance ?? 99)) && time - typed > 0.16) { typed = time; on.squeak(); } fog.step(dt); notes.step(dt, time); for (const c of cups) c.step(dt); steam?.(dt, time, lamp);
    },
  };
}
