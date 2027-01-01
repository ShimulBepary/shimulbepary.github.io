// The deck: what the cards look like, and where they are at every beat of the freestyle (free.js says where, act.js moves Shimul by the same clock).
// The light in the cards is a second drawing (ace.js, lit). Waves run through it on every beat, and a card that flies glows more. The heart of the ace is an open
// window to a black hole that bends the light of the real room behind the card, and out of it comes the QR code: every light square is a small piece of light that spirals out and stops
// in front of the card. The squares give way when they are touched. The copper is a grating: it splits the light of the visitor's lamp into its colours, as the foil of a real card does.
import * as THREE from 'three';
import { F, N } from './body.js';
import { add, sub, rot, times, about, back as undo, between, aim, lerp } from './rig.js';
import { real } from './light.js';
import { signs, NUMBERS } from './code.js';
import { W, H, SIDE, AT, ace, face, back } from './ace.js';
import { T, COUNT, CHOSEN, KEYS, card, hands } from './free.js';

import { drawing, S, FIELD, K, MANY } from './heartcode.js';

const { sin, cos, PI, min, max, sqrt, abs, ceil, exp } = Math, clamp = (x) => max(0, min(1, x)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : { p: lerp(a.p, b.p, k), q: between(a.q, b.q, k) });
const FACES = [['K', 'spade'], ['7', 'club'], ['Q', 'diamond'], ['5', 'heart'], ['J', 'club'], ['9', 'spade'], ['3', 'diamond'], ['K', 'heart']], OUT = 1.15, PLATE = 3.2;      // OUT: how far in front of the card the code stands; PLATE: how wide it is

/** One card: rounded corners, a real edge, and enough rows to bend. +z is its back. */
function shape() {
  const R = 0.36, rows = []; for (let i = 0; i <= 5; i++) rows.push(-H / 2 + R * (1 - cos(i / 5 * PI / 2))); for (let i = 1; i < 16; i++) rows.push(-H / 2 + R + (H - 2 * R) * i / 16); for (let i = 0; i <= 5; i++) rows.push(H / 2 - R * (1 - sin(i / 5 * PI / 2)));
  const half = rows.map((y) => { const d = max(0, abs(y) - (H / 2 - R)); return W / 2 - R + sqrt(max(0, R * R - d * d)); }), pos = [], nor = [], uv = [], edge = [], idx = [], vert = (x, y, z, n, e) => { pos.push(x, y, z); nor.push(...n); uv.push(0, 0); edge.push(e); return pos.length / 3 - 1; };
  for (const s of [1, -1]) rows.forEach((y, j) => { const a = [-1, 1].map((k) => vert(k * half[j], y, s * T / 2, [0, 0, s], 0)); if (j) { const [p, q] = [a[0] - 2, a[1] - 2]; idx.push(...(s > 0 ? [p, q, a[1], p, a[1], a[0]] : [p, a[1], q, p, a[0], a[1]])); } });
  const ring = [...rows.map((y, j) => [half[j], y]), ...rows.map((y, j) => [-half[j], y]).reverse()], first = pos.length / 3; ring.forEach((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0], u = vert(...p, T / 2, n, 1), d = vert(...p, -T / 2, n, 1), v = i + 1 < ring.length ? d + 1 : first; idx.push(u, d, v + 1, u, v + 1, v); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1)); g.setIndex(idx); return g;
}
// how: how far the card bends, how much it glows, which face it has. The sheet is a table of cells: the back first, then the faces
const VERTEX = `vEdge = edge; vGlow = how.y; vFace = normal.z > 0. ? 0. : 1.; vCard = vec2(vFace > .5 ? -position.x : position.x, position.y);
  { vec2 l_ = vCard / vec2(${W}, ${H}) + .5; float n_ = vFace * (1. + how.z); vMapUv = vec2((mod(n_, uGrid.x) + l_.x) / uGrid.x, 1. - (floor(n_ / uGrid.x) + 1. - l_.y) / uGrid.y); vec3 e_ = (inverse(modelMatrix * instanceMatrix) * vec4(cameraPosition, 1.)).xyz - position; vEye = vFace > .5 ? vec3(-e_.x, e_.y, -e_.z) : e_; }
  if (abs(how.x) > 1e-3) { float a_ = transformed.y * how.x, z_ = transformed.z; transformed.y = sin(a_) / how.x - z_ * sin(a_); transformed.z = (1. - cos(a_)) / how.x + z_ * cos(a_); vec3 n_ = vec3(normal.x, normal.y * cos(a_) - normal.z * sin(a_), normal.y * sin(a_) + normal.z * cos(a_)); vNormal = normalize(normalMatrix * mat3(instanceMatrix) * n_); }`;
const Y = (H / 2 - AT[1]).toFixed(3), HOLE = `
  float in_(vec2 p) { p.x = abs(p.x); return min((p.x + p.y * sign(p.y)) * .7071, length(p - vec2(${(SIDE * 0.35355).toFixed(4)}))) - ${(SIDE / 2).toFixed(3)}; }
  float r1_(float n) { return fract(sin(n) * 43758.5453); } float n2_(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float a = dot(i, vec2(1., 57.)); return mix(mix(r1_(a), r1_(a + 1.), f.x), mix(r1_(a + 57.), r1_(a + 58.), f.x), f.y); }
  /** What is seen through the heart. p: where on the card, v: towards the eye. */
  vec3 hole_(vec2 p, vec3 v, float t, float code) {
    // light that passes at h comes from h - E * E / h (a point lens): the room behind the card, turned inside out and wound around the shadow
    if (code > .99 && abs(p.x) + abs(p.y) < 1.7) return vec3(0.);      // behind the code nobody sees it
    float d = in_(p); vec2 deep = -v.xy / max(v.z, .35); vec3 c = vec3(0.);
    // matter falls in along the edge: bright at the rim, gone after a centimetre
    float a = atan(p.y, p.x), in1 = -d; float s1 = n2_(vec2(a * 5.0 + 2.5 * log(in1 + .05) + t * 1.3, in1 * 5. + t * .7)), s2 = n2_(vec2(a * 14. + 5. * log(in1 + .05) + t * 2.6, in1 * 9. + t * 1.6)); float fall = s1 * s1 * 1.4 + pow(s2, 4.) * 2.6;
    c += vec3(1., .30, .10) * fall * exp(-in1 * 8.) * .9 + vec3(1., .62, .34) * exp(-pow((in1 - .06) * 20., 2.)) * 1.5;
    // stars far behind, pushed away from the middle
    vec2 q = p + deep * 7.; float l = length(p + deep * 2.2); q += normalize(q + 1e-4) * .9 / (l + .4); vec2 g = floor(q * 2.6); float r = r1_(dot(g, vec2(12.9, 78.2))); vec2 o = fract(q * 2.6) - .5 - .3 * (vec2(r1_(r * 91.), r1_(r * 37.)) - .5); c += vec3(.75, .85, 1.) * step(.86, r) * exp(-dot(o, o) * 160.) * (.5 + .5 * sin(t * 2. + r * 40.)) * .8 * smoothstep(.75, 1.3, l) * (1. - code * .8);
    // the shadow with its bent light, and the disc
    vec2 h0_ = p + deep * 2.2, h = mat2(.95, .31, -.31, .95) * h0_; float m = length(h), e = length(h * vec2(1., 3.6)), w = atan(h.y * 3.6, h.x), band = exp(-pow((e - 1.32) * 2.1, 2.)) * (.45 + .9 * n2_(vec2(w * 3. - t * 2.2, e * 7.))) * (1. + .55 * h.x / (m + .2)); float front = step(h.y, 0.);
    vec2 far_ = h0_ * (1. - 19. / max(dot(h0_, h0_), .3)) - deep * 2.2; vec4 s_ = uCard * vec4(-far_.x, far_.y + ${((H / 2 - AT[1])).toFixed(3)}, 0., 1.); vec2 uv = s_.xy / s_.w * .5 + .5; uv = 1. - abs(1. - mod(uv, 2.)); c += min(textureLod(uBehind, uv, 0.).rgb, 3.) * 1.5 * smoothstep(.62, .95, m) * uLens;
    float dark = smoothstep(.60, .70, m); vec3 fire = mix(vec3(1., .26, .07), vec3(1., .80, .56), clamp(band, 0., 1.)); c = mix(c * dark, c, .0) + fire * (band * max(front, dark) * 1.5 + exp(-pow((m - .70) * 13., 2.)) * 1.9 + exp(-pow((m - .80) * 4., 2.)) * .28) * (1. - .985 * code);
    return c;
  }`;
/** What a grating does with white light. g: the grooves run around the middle, m: where on the card; l and e: towards the lamp and the eye. Every colour leaves in its own direction: groove * sin = n * wavelength. */
const FOIL = `
  vec3 colour_(float w) { return exp(-vec3((w - 612.) * (w - 612.) / 2600., (w - 546.) * (w - 546.) / 1900., (w - 455.) * (w - 455.) / 1100.)) + vec3(.22, 0., 0.) * exp(-(w - 432.) * (w - 432.) / 500.); }
  vec3 grating_(vec2 m, vec3 l, vec3 e, float tight) { vec2 t = normalize(m + 1e-4), s = l.xy + e.xy; float u = abs(dot(s, t)) * 1900., along = dot(s, vec2(-t.y, t.x)); vec3 c = vec3(0.); for (int n = 1; n < 4; n++) c += colour_(u / float(n)) / float(n); return c * exp(-along * along * tight); }`;
const HEAD = 'varying float vEdge, vGlow, vFace; varying vec2 vCard; varying vec3 vEye;', PAINT = (one) => `
  if (vEdge > .5) { diffuseColor.rgb = vec3(.62, .34, .17); totalEmissiveRadiance += mix(vec3(.30, .48, 1.), vec3(1., .36, .16), .5 + .5 * sin(uTime * .8 + vPw.y * 30.)) * vGlow * 1.1; }
  else {
    vec3 l_ = texture2D(lit, vMapUv).rgb, e_ = normalize(vEye); vec2 m_ = vCard - vec2(0., vFace * ${one ? Y : '0.'}); float r_ = length(m_), wave_ = uBeat.y * exp(-pow((r_ - uBeat.x) * 1.25, 2.));
    float turn_ = pow(.5 + .5 * cos(atan(m_.y, m_.x) - uTime * 2.4), 12.);
    totalEmissiveRadiance += l_ * (.30 + .85 * vGlow + 1.5 * wave_ + .55 * turn_);
    float rim_ = smoothstep(.27, .24, min(${W / 2} - abs(vCard.x), ${H / 2} - abs(vCard.y))); vec3 foil_ = .5 + .5 * cos(6.2832 * (dot(vCard, vec2(.13, .09)) + e_.x * 2.3 + e_.y * 1.7 + vec3(0., .33, .67)));
    diffuseColor.rgb *= mix(vec3(1.), .55 + foil_ * .9, rim_ * ${one ? '.2' : '.7'}); totalEmissiveRadiance += foil_ * foil_ * (rim_ * (.05 + .16 * vGlow) + .006)${one ? ' * .4' : ''};
    ${one ? `if (uLamp.z > 0. && vFace > .5 && in_(m_) > 0.) { vec3 k_ = normalize(uLamp - vec3(m_, 0.)); float ring_ = .5 + .5 * sin(length(m_) * 42.); vec3 g_ = grating_(m_, k_, e_, 26.); if (rim_ > .01) g_ += .6 * grating_(vec2(m_.y, -m_.x) + m_ * .4, k_, e_, 60.); totalEmissiveRadiance += g_ * (rim_ * .34 + (1. - rim_) * (.05 + .16 * dot(l_, vec3(.4))) * (.6 + .4 * ring_)) * uGleam; }` : ''}
    ${one ? 'if (vFace > .5 && in_(m_) < 0.) { diffuseColor.rgb = vec3(0.); hollow_ = 1.; totalEmissiveRadiance = hole_(m_, e_, uTime, uCode) * (.55 + .5 * uBeat.y); }' : ''}
  }`;

/** The code of light. k: how far it is out of the hole. In centimetres; z points out of the face. */
function Light(uniforms) {
  const U = PLATE / S, cells = []; for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) cells.push(a - (S - 1) / 2, (S - 1) / 2 - b, (sin(a * 12.9898 + b * 78.233) * 43758.5453 % 1 + 1) % 1);
  const add_ = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, uniforms }, group = new THREE.Group();
  const square = (name, size, list) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list), size)); g.instanceCount = list.length / size; return g; };
  // the drawing (heartcode.js), cut into its squares; what is dark covers the light behind it
  const sheet = Object.assign(document.createElement('canvas'), { width: FIELD * K, height: FIELD * K }), tex = new THREE.CanvasTexture(sheet), up = Object.assign(document.createElement('canvas'), { width: FIELD * K, height: FIELD * K }), texUp = new THREE.CanvasTexture(up), own = { ...uniforms, sheet: { value: tex }, sheetUp: { value: texUp }, letters: { value: new THREE.CanvasTexture(signs()) } }; own.letters.value.flipY = false; for (const t of [tex, texUp]) { t.anisotropy = 8; t.premultiplyAlpha = true; t.colorSpace = THREE.SRGBColorSpace; }
  const TURN = 'float turn_ = -.7854 * (1. - uBig), size_ = 1. + .78 * uBig;', code = new THREE.Mesh(square('cell', 3, cells), new THREE.ShaderMaterial({ ...add_, depthWrite: true, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, blendAlpha: 0.1, uniforms: own, vertexShader: `attribute vec3 cell; uniform float uCode, uTime, uBig; uniform vec4 uTap; uniform vec3 uHand; varying vec2 vS, vF; varying float vY, vG, vN, vId;
    void main() { ${TURN} float g = clamp((uCode * 1.75 - length(cell.xy) / 25. * .85 - cell.z * .30) / .60, 0., 1.); g = g * g * (3. - 2. * g); float a = turn_ - (1. - g) * (3.2 + 3. * cell.z); mat2 r_ = mat2(cos(a), sin(a), -sin(a), cos(a)); vec2 at = r_ * cell.xy * ${U.toFixed(5)} * size_ * mix(.10, 1., g), p = at + r_ * position.xy * mix(1.6, 1.0, g) * ${U.toFixed(5)} * size_ * mix(.10, 1., g);
      // a touch sends one wave through the squares; under the pointer they rise towards it, and there they are numbers again
      float far = distance(at, uTap.xy), front = uTap.z * 6.5 - far, wave = front > 0. ? exp(-front * 1.5) * exp(-far * .22) * uTap.w : 0., near = distance(at, uHand.xy), pull = exp(-near * near * 5.) * uHand.z; vN = max(smoothstep(.25, .6, wave), smoothstep(.45, .8, exp(-near * near * 9.) * uHand.z)); vId = fract(cell.z * 7.31) * 10.;
      vY = p.y; vG = g; vF = r_ * position.xy * vec2(1.35, 1.12) + .5; vS = vec2(cell.x + position.x + ${S.toFixed(1)}, cell.y + position.y + ${(FIELD - S).toFixed(1)}) / ${FIELD.toFixed(1)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, (${OUT} + .5 * uBig) * g + (1.4 + 1.6 * cell.z) * sin(3.1416 * g) + .03 * sin(uTime * 1.7) * g + .42 * pull + .55 * wave * cos(front * 4.), 1.); }`,
    // light runs down over the code like the beam of a scanner; dark squares stay dark
    fragmentShader: NUMBERS + 'uniform sampler2D sheet, sheetUp; uniform float uTime, uBig, uCode; varying vec2 vS, vF; varying float vY, vG, vN, vId; void main() { vec4 s = uBig > .5 ? texture2D(sheetUp, vS) : texture2D(sheet, vS); float beam_ = (2.9 - fract(uTime * .22) * 9.) - vY; vec3 c = s.rgb * (.62 + .22 * exp(-beam_ * beam_ * 9.) * step(.99, uCode)) + vec3(1.6, .34, .10) * (1. - vG) * s.a; if (vN > .01) { float k = sign_(mod(floor(vId + uTime * (4. + vId)), 10.), vec2(vF.x, 1. - vF.y), 0.); c = mix(c, vec3(.012, .003, .008) + k * mix(vec3(1.3, .52, .26), vec3(1.5, 1.15, .9), step(5., vId)), vN); } if (s.a * vG < .02) discard; gl_FragColor = vec4(c, s.a * vG); }' }));      // it has a depth of its own, so the lens keeps it sharp; 0.1 is the mark for no bloom over it (light.js)
  // the light that streams out of both halves of the heart into the code
  const many = MANY >> 1, flow = new THREE.Mesh(square('dice', 4, Array.from({ length: many * 4 }, (_, i) => (i % 4 === 3 ? i >> 2 & 1 : (sin((i + 1) * 78.233) * 43758.5453 % 1 + 1) % 1))), new THREE.ShaderMaterial({ ...add_, vertexShader: `attribute vec4 dice; uniform float uCode, uTime, uBig; varying vec2 vP; varying vec3 vC;
    void main() { float far = 1. - fract(dice.x + uTime * (.05 + .05 * dice.y)), R = ${(S / 2).toFixed(1)}, u = (dice.z * 2. - 1.) * R * .97 * sqrt(1. - far * far * .9), e = pow(far, 1.5) * R * .95; vec2 q = dice.w > .5 ? vec2(u, R + e) : vec2(-R - e, u); float s = mix(.95, .24, far) * (.5 + .5 * dice.y); vP = position.xy * 2.; vC = mix(vec3(1., .85, .68), vec3(1., .20, .05), far) * min(1., (1. - far) * 5.) * (1. - .6 * far) * smoothstep(.55, 1., uCode) * .8 * (1. - uBig);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(mat2(.7071, -.7071, .7071, .7071) * (q + position.xy * s) * ${U.toFixed(5)}, ${OUT} * (1. - far * .96), 1.); }`, fragmentShader: 'varying vec2 vP; varying vec3 vC; void main() { float d = length(vP); gl_FragColor = vec4(vC * smoothstep(1., .6, d), 1.); }' }));
  // light from behind: four walls of rays between the heart and the code, and a glow around the code that leaves its dark squares dark
  const rays = [], wall = [], tri = [], half = PLATE * 0.5, corner = (i, s) => { const a = i * PI / 2; return [cos(a) * s * Math.SQRT2, sin(a) * s * Math.SQRT2]; }; for (let i = 0; i < 4; i++) { const j = rays.length / 3, [p, q] = [corner(i, half * 0.70), corner(i + 1, half * 0.70)], [r, s] = [corner(i, half * 1.03), corner(i + 1, half * 1.03)]; rays.push(...p, 0.03, ...q, 0.03, ...s, OUT, ...r, OUT); wall.push(i, 0, i + 1, 0, i + 1, 1, i, 1); tri.push(j, j + 1, j + 2, j, j + 2, j + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rays, 3)); g.setAttribute('wall', new THREE.Float32BufferAttribute(wall, 2)); g.setIndex(tri);
  const beams = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add_, vertexShader: 'attribute vec2 wall; varying vec2 vW; void main() { vW = wall; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uCode, uTime, uBig; uniform vec2 uBeat; varying vec2 vW; float n(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(fract(sin(i) * 43758.5), fract(sin(i + 1.) * 43758.5), f); } void main() { float r = n(vW.x * 17. + uTime * .6) * n(vW.x * 43. - uTime * .9); gl_FragColor = vec4(vec3(1., .42, .24) * (.03 + .55 * r) * mix(1., .15, vW.y) * smoothstep(0., .7, uCode) * (1. - uBig) * (.55 + .5 * uBeat.y), 1.); }' }));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ ...add_, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, .5, 1.); }', fragmentShader: `uniform float uCode, uBig; uniform vec2 uBeat; varying vec2 vP; void main() { ${TURN} vec2 q = abs(mat2(cos(turn_), -sin(turn_), sin(turn_), cos(turn_)) * vP); float d = max(q.x, q.y) - ${half.toFixed(3)} * size_; if (d < 0.) discard; gl_FragColor = vec4(vec3(1., .34, .22) * exp(-d * 7.) * uCode * (.16 + .16 * uBeat.y), 1.); }` }));
  for (const o of [glow, beams, flow, code]) { o.frustumCulled = false; group.add(o); } glow.renderOrder = 5; beams.renderOrder = flow.renderOrder = 6; code.renderOrder = 7; group.userData.paint = () => { for (const [cv, t, d] of [[sheet, tex, drawing(PI / 4)], [up, texUp, drawing(0)]]) { const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#050104'; c.beginPath(); c.roundRect(S * K / 2, S * K / 2, S * K, S * K, 2 * K); c.fill(); for (const s of [d.dark, d.light]) c.drawImage(s, 0, 0); t.needsUpdate = true; } }; group.matrixAutoUpdate = false; return group;
}

/** group belongs into the body, in centimetres. */
export function Deck({ probe }) {
  const group = new THREE.Group(), g = shape(), shared = { uBeat: { value: new THREE.Vector2() }, uCode: { value: 0 }, uTime: { value: 0 }, uBig: { value: 0 }, uTap: { value: new THREE.Vector4(0, 0, 9, 0) }, uHand: { value: new THREE.Vector3() }, uBehind: { value: null }, uCard: { value: new THREE.Matrix4() }, uLens: { value: 0 }, uLamp: { value: new THREE.Vector3() }, uGleam: { value: 0 } }, sheet = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: ceil(w), height: ceil(h) }).getContext('2d', { willReadFrequently: true }), t = new THREE.CanvasTexture(c.canvas); c.fillStyle = '#0a0c16'; c.fillRect(0, 0, w, h); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, t }; };
  const make = (n, K, cols, rows, one) => {
    const [print, lit] = [0, 1].map(() => sheet(W * K * cols, H * K * rows)), h = g.clone(), how = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); h.setAttribute('how', how); lit.c.fillStyle = '#000'; lit.c.fillRect(0, 0, 9999, 9999);
    const mat = new THREE.MeshPhysicalMaterial({ map: print.t, emissive: 0, roughness: 0.36, metalness: 0.15, clearcoat: one ? 0.35 : 1, clearcoatRoughness: one ? 0.24 : 0.12 }); mat.userData.uniforms = { lit: { value: lit.t }, uGrid: { value: new THREE.Vector2(cols, rows) }, uBeat: shared.uBeat, uCode: shared.uCode, ...(one && { uBehind: shared.uBehind, uCard: shared.uCard, uLens: shared.uLens, uLamp: shared.uLamp, uGleam: shared.uGleam }) };
    const m = new THREE.InstancedMesh(h, real(mat, { probe, vertexHead: `attribute float edge; attribute vec3 how; uniform vec2 uGrid; ${HEAD}`, vertex: VERTEX, fragmentHead: `uniform sampler2D lit; uniform vec2 uBeat; uniform float uCode; ${HEAD}${one ? `float hollow_ = 0.; uniform sampler2D uBehind; uniform mat4 uCard; uniform float uLens, uGleam; uniform vec3 uLamp;${HOLE}${FOIL}` : ''}`, fragment: PAINT(one), last: one ? 'if (hollow_ > .5) outgoingLight = totalEmissiveRadiance;' : '', dark: one ? 'hollow_ > .5' : '' }), n); m.frustumCulled = false; m.castShadow = true; group.add(m);
    return { m, how, draw(i, f) { for (const [s, on] of [[print, false], [lit, true]]) { const { c } = s; c.save(); c.scale(K, K); c.translate(W * (i % cols), H * Math.floor(i / cols)); c.beginPath(); c.rect(0, 0, W, H); c.clip(); f(c, on); c.restore(); } }, done() { print.t.needsUpdate = lit.t.needsUpdate = true; } };
  };
  const rest = make(COUNT - 1, 58, 3, 3, false), one = make(1, 150, 2, 1, true), light = Light(shared), m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), flip = new THREE.Matrix4().makeRotationY(PI).setPosition(0, H / 2 - AT[1], -T / 2 - 0.01), half_ = new THREE.Matrix4().makeRotationY(PI); group.add(light); group.visible = false; light.visible = false; const face_ = new THREE.Matrix4(), held = new THREE.Matrix4(), back_ = new THREE.Matrix4(), o = new THREE.Vector3(), d = new THREE.Vector3();
  // the whole deck in the left hand, wherever that hand is: on its way out of the pocket and back
  const inHand = (rig, j, k) => { const h = hands(KEYS[k][0]).armL, f = KEYS[k][1][1], was = aim(F, N, h.fingers, h.palm), i = rig.id.handL, d = times(rig.q[i], undo(was)), put = add(rig.p[i], rot(d, sub(f.p, h.wrist))), at = times(d, f.q); return { p: add(put, rot(at, [0, 0, (j - (COUNT - 1) / 2) * T])), q: k === 0 && j >= COUNT / 2 ? times(at, about([0, 0, 1], PI)) : at }; };
  return {
    group, light, probe,
    /** Draws the cards, a little at a time. */
    async paint(breathe) {
      const portrait = new Image(); portrait.src = 'assets/portrait.webp'; await portrait.decode().catch((e) => console.warn(e)); const own = portrait.naturalWidth ? portrait : null;
      for (const [k, i, f] of [[rest, 0, (c, on) => back(c, on, own)], ...FACES.map(([a, b], j) => [rest, j + 1, (c, on) => face(c, on, a, b)]), [one, 0, (c, on) => back(c, on, own)], [one, 1, ace]]) { k.draw(i, f); await breathe?.(); } rest.done(); one.done(); light.userData.paint();
    },
    /** A place on the chosen card: x and y from -1 to 1, as it is seen from its face. */
    spot(v, x, y) { one.m.getMatrixAt(0, m4); return v.set(-x * W / 2, y * H / 2, -T).applyMatrix4(m4).applyMatrix4(group.matrixWorld); },
    /** Where the shown card rests, without its sway: a matrix whose x, y and z are right, up and out of its face, with the middle of the card. */
    rest(to) { const c = card(CHOSEN, 34); return to.compose(p.set(...c.p), q.set(...c.q), s).multiply(half_).premultiply(group.matrixWorld); },
    /** Where a ray from the eye meets the shown card: x and y from the middle of the heart in centimetres, or null beside the card. */
    hit(ray) { one.m.getMatrixAt(0, m4); back_.multiplyMatrices(group.matrixWorld, m4).multiply(half_).invert(); o.copy(ray.origin).applyMatrix4(back_); d.copy(ray.direction).transformDirection(back_); if (d.z > -0.05) return null; const k = -o.z / d.z, x = o.x + d.x * k, y = o.y + d.y * k; return Math.abs(x) > W / 2 || Math.abs(y) > H / 2 ? null : [x, y - (H / 2 - AT[1])]; },
    /** What the card has to know about the picture: the camera, the room behind it (a blurred picture), how close the camera is (0 to 1), and the lamp of the visitor in the room. */
    see(camera, behind, close, lamp) { one.m.getMatrixAt(0, m4); held.multiplyMatrices(group.matrixWorld, m4); shared.uCard.value.copy(camera.projectionMatrix).multiply(face_.copy(camera.matrixWorld).invert()).multiply(held); shared.uBehind.value = behind; shared.uLens.value = close; shared.uGleam.value = close; if (lamp) { shared.uLamp.value.copy(lamp).applyMatrix4(face_.copy(held).multiply(half_).invert()); shared.uLamp.value.y -= H / 2 - AT[1]; } },
    /** The pointer on the code (what hit() answers, or null), and a press. */
    touch(at, dt) { const h = shared.uHand.value; if (at) { h.x = at[0]; h.y = at[1]; } h.z += ((at ? 1 : 0) - h.z) * (1 - exp(-dt * 9)); shared.uTap.value.z += dt; }, press(at, power = 1) { shared.uTap.value.set(at[0], at[1], 0, power); }, set big(k) { shared.uBig.value = k; }, get big() { return shared.uBig.value; },
    /** Half the side of the code in centimetres. */ get side() { return PLATE / 2 * (1 + 0.78 * shared.uBig.value); }, /** Corner i of the code in the room. */ corner(v, i) { const b = shared.uBig.value, a = (i + 0.5 - (1 - b) * 0.5) * PI / 2, r = PLATE / 2 * (1 + 0.78 * b) * Math.SQRT2; return v.set(cos(a) * r, sin(a) * r, OUT + 0.5 * b).applyMatrix4(light.matrix).applyMatrix4(group.matrixWorld); },
    /** u: the beat; hold: 0 the deck is still in the hand that brings it, 1 it is in play; away: 0 to 1, back into the hand; lean: [yaw, pitch] of the shown card; pulse: 0 to 1 since the last beat. */
    step(rig, u, { hold = 1, away = 0, lean = [0, 0], pulse = 1, time = 0, code = 0 } = {}) {
      let n = 0; const start = u < 0 ? 0 : KEYS.length - 1; shared.uTime.value = time; shared.uBeat.value.set(pulse * 7.5, exp(-pulse * 2.2) * (pulse < 1 ? 1 : 0)); shared.uCode.value = code;
      for (let i = 0; i < COUNT; i++) {
        let c = card(i, u, 0, lean); const { bend, glow } = c, home = hold < 1 || away > 0 ? inHand(rig, i, away > 0 ? KEYS.length - 1 : start) : null; if (home) c = away > 0 ? mix(c, home, ease(away)) : home; m4.compose(p.set(...c.p), q.set(...c.q), s);
        if (i === CHOSEN) { one.m.setMatrixAt(0, m4); one.how.setXYZ(0, bend * (1 - away), glow * (1 - away) + 0.1, 0); light.matrix.copy(m4).multiply(flip); light.matrixWorldNeedsUpdate = true; } else { rest.m.setMatrixAt(n, m4); rest.how.setXYZ(n++, bend * (1 - away), glow * (1 - away) + 0.06, i % FACES.length); }
      }
      light.visible = code > 0.002; for (const k of [rest, one]) { k.m.instanceMatrix.needsUpdate = true; k.how.needsUpdate = true; }
    },
  };
}

