// The card made of pieces. Lying there it is a business card, 8.5 x 5.5 cm; turned over, it breaks up and its pieces make sense again as Shimul.
// Both sides are cut into small squares once (big where the picture is calm, small in the face), each square is one box that carries its bit of both pictures.
// Everything in centimetres; the business card looks to +z, Shimul to -z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const CARD = [8.5, 5.5], ME = [6.6, 9.24];
const { min, max, abs, sin, floor, atan2, hypot, PI } = Math, ease = (v) => { v = max(0, min(1, v)); return v * v * v * (v * (v * 6 - 15) + 10); };
/** Where the "?" shines: on the card, in the face. */
const ASK = [new THREE.Vector3(2.25, 0, 0.5), new THREE.Vector3(-0.1, 2.3, -1)], BEVEL = 0.07;

/** Cuts a picture into squares. cols, rows: the finest grid; fine(x, y): where the smallest squares are; loose(x, y): how far a square has come off, 0 to 1. */
function cut(img, [w, h], cols, rows, { fine, smallest, loose, lit, sign = () => false, rnd }) {
  const g = Object.assign(document.createElement('canvas'), { width: cols, height: rows }).getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, cols, rows);
  const px = g.getImageData(0, 0, cols, rows).data, out = [], cw = w / cols, ch = h / rows;
  const square = (x, y, n) => {
    let cover = 0, light = 0, light2 = 0; const sum = [0, 0, 0];
    for (let j = y; j < min(rows, y + n); j++) for (let i = x; i < min(cols, x + n); i++) { const k = (j * cols + i) * 4, a = px[k + 3] / 255, l = (px[k] + px[k + 1] + px[k + 2]) / 765; cover += a; light += l * a; light2 += l * l * a; for (const c of [0, 1, 2]) sum[c] += px[k + c] * a; }
    const part = cover / (n * n), mid = light / (cover || 1), busy = light2 / (cover || 1) - mid * mid, X = x + n / 2, Y = y + n / 2, tiny = fine(X, Y), off = loose(X / cols, Y / rows); if (part < 0.03) return;
    if (n > (tiny ? 2 : smallest) && (tiny || part < 0.97 || busy > 0.006 || n > 16 || (off > 0 && n > 4) || (n > 8 && rnd() < 0.45))) { const m = n / 2; square(x, y, m); square(x + m, y, m); square(x, y + m, m); square(x + m, y + m, m); return; }
    if (part > 0.45 && off < 1) out.push({ x: X * cw - w / 2, y: h / 2 - Y * ch, s: n * cw, uv: [x / cols, 1 - (y + n) / rows, n / cols, n / rows], tint: sum.map((v) => v / cover / 255), near: sign(X, Y) ? 0.02 : tiny ? 0.10 : 0.8, gap: sign(X, Y) ? 0 : 1, off: max(0, off), lit: mid > 0.72 && lit(X, Y), order: h / 2 - Y * ch + (rnd() - 0.5) * 5 }); };
  for (let y = 0; y < rows; y += 32) for (let x = 0; x < cols; x += 32) square(x, y, 32); return out.sort((p, q) => p.order - q.order);
}

const VERTEX = `uniform float m, burst, t, far, open; uniform vec3 pull; uniform vec2 sparks[8]; varying float vGlow; varying vec2 vAt; attribute vec3 a, b, ta, tb, dir; attribute vec4 ua, ub, seed, more; varying vec3 vT, vN, vE, vL; varying vec2 vA, vB; varying float vQ;
  mat3 turn(vec3 k, float w) { float c = cos(w), s = sin(w); return mat3(c + k.x * k.x * (1. - c), k.y * k.x * (1. - c) + k.z * s, k.z * k.x * (1. - c) - k.y * s, k.x * k.y * (1. - c) - k.z * s, c + k.y * k.y * (1. - c), k.z * k.y * (1. - c) + k.x * s, k.x * k.z * (1. - c) + k.y * s, k.y * k.z * (1. - c) - k.x * s, c + k.z * k.z * (1. - c)); }
  void main() {
    float q = smoothstep(seed.y * .35, .65 + seed.y * .35, m), la = more.y * open * (1. - q), lb = more.z * open * q, crack = max(smoothstep(0., .10, m), smoothstep(0., .15, la)) * mix(1., more.w, smoothstep(.8, 1., q)); // crack 0: the squares touch, the card is whole
    vec3 pa = vec3(a.xy, 0.) + la * (vec3(.30 + .18 * sin(t * .7 + seed.x * 6.3), .20 * sin(t * .9 + seed.z * 6.3), .55 + .5 * sin(t * .6 + seed.w * 6.3)) + vec3(max(pull.x, -.3), pull.y, pull.z * .4) * (.5 + seed.z)); // what has come off falls where the ground is, but not back over the text
    float z = (seed.x - .5) * 3.2 * more.x, k = (far + z) / far; vec3 pb = vec3(-b.x * k, b.y * k, z) + lb * vec3(.18 * sin(t * .8 + seed.x * 6.3), -.16 - .18 * sin(t * .5 + seed.w * 6.3), 0.) + lb * vec3(pull.x, min(pull.y, .3), pull.z * .4) * (.25 + .5 * seed.z); // spread in depth, but seen from the front every piece is where it belongs
    vec3 p = mix(pa, pb, q) + dir * vec3(2.6, 2., 3.4) * burst * (.35 + seed.z); p.y += sin(t * 1.3 + seed.z * 20.) * .12 * burst;
    vGlow = 0.; for (int i = 0; i < 8; i++) vGlow += sparks[i].y * step(abs(seed.x - sparks[i].x), .0035); // the pieces that ring
    float s = mix(a.z, b.z * k, q), r = ${BEVEL} * crack; vec3 l = (position - normal * ${BEVEL}) * (.5 - r) / (.5 - ${BEVEL}) + normal * r; vA = ua.xy + (l.xy + .5) * ua.zw; vB = ub.xy + vec2(.5 - l.x, l.y + .5) * ub.zw;
    mat3 w = turn(dir, burst * (1.5 + 4. * seed.y) + la * (.5 + .7 * sin(t * .5 + seed.x * 6.3)) + lb * .6 * sin(t * .6 + seed.z * 6.3)); vec4 e = modelViewMatrix * vec4(p + w * (l * vec3(vec2(s * mix(1.004, .975, crack)), mix(.09, max(.10, s * .55), q))), 1.);
    vAt = (p + w * (l * s)).xy; vE = -e.xyz; vN = normalMatrix * (w * normal); vL = normal; vT = mix(ta, tb, q); vQ = q; gl_Position = projectionMatrix * e; }`;
const FRAGMENT = `uniform sampler2D mapA, mapB; uniform float burst; uniform vec3 ask; uniform vec2 wave; varying float vGlow; varying vec2 vAt; varying vec3 vT, vN, vE, vL; varying vec2 vA, vB; varying float vQ;
  float lamp(vec3 r, vec3 d, float k) { return pow(max(0., dot(r, normalize(d))), k); }
  void main() {
    vec3 n = normalize(vN), e = normalize(vE), r = reflect(-e, n), tint = pow(vT, vec3(2.2)), c; float side = step(abs(vL.z), .6), f = pow(1. - max(0., dot(n, e)), 4.);
    if (vL.z > .6) c = texture2D(mapA, vA).rgb; else if (vL.z < -.6) { vec4 k = texture2D(mapB, vB); c = mix(tint, k.rgb, k.a); c *= 1. + .5 * smoothstep(.75, 1., max(c.r, c.g)); } else c = mix(vec3(.62, .27, .06), tint * .34 + vec3(.004, .006, .012), vQ); // the edge of the card is painted in the colour of the lamp
    vec3 shine = vec3(1., .80, .55) * lamp(r, vec3(-.8, .5, .6), 26.) * 1.6 + vec3(.45, .62, 1.) * lamp(r, vec3(.9, -.1, .5), 18.) * 1.1 + vec3(1., .95, .88) * lamp(r, vec3(.1, 1., .5), 40.) * 1.6;
    float ring = (distance(vAt, ask.xy) - wave.x) / (.35 + .12 * wave.x), light = wave.y * exp(-ring * ring); // the light that runs out from the "?"
    c += vGlow * (c * .8 + mix(vec3(.14, .09, .04) * min(1., burst * 2.), vec3(.62, .36, .12), side)) + light * (c * 1.1 + vec3(.060, .040, .020) + side * vec3(.5, .3, .1));
    gl_FragColor = vec4(c + shine * (mix(.016, .05, vQ) + .55 * side + .35 * burst + .6 * f), 1.);
    #include <colorspace_fragment>
  }`;

export async function Pieces(canvas, { path = 'assets/' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 200), card = new THREE.Group(); card.rotation.order = 'ZXY'; scene.add(card);
  const load = async (src) => { const t = await new THREE.TextureLoader().loadAsync(path + src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, [front, back] = await Promise.all([load('pieces-card.webp'), load('pieces-me.webp')]);
  let s = 7; const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const A = cut(front.image, CARD, 192, 124, { rnd, smallest: 4, fine: () => false, loose: (x) => (x - 0.90 + (rnd() - 0.5) * 0.10) / 0.16, lit: (x) => x > 120 });
  const B = cut(back.image, ME, 160, 224, { rnd, smallest: 4, fine: (x, y) => ((x - 82) / 25) ** 2 + ((y - 50) / 27) ** 2 < 1, loose: (x, y) => (y - 0.86 + (rnd() - 0.5) * 0.14) / 0.16, lit: (x, y) => hypot(x - 82, y - 55) < 22, sign: (x, y) => hypot((x - 82) / 15, (y - 57) / 19) < 1 });
  // who becomes what: the light of one "?" becomes the other "?", everything else goes to about the same height. Where one side has more pieces, the others are there but have no size.
  const pairs = []; for (const lit of [false, true]) { const p = A.filter((o) => o.lit === lit), q = B.filter((o) => o.lit === lit), n = max(p.length, q.length), pick = (l, i) => { const k = floor(i * l.length / n), again = i > 0 && floor((i - 1) * l.length / n) === k; return again ? { ...l[k], s: 0 } : l[k]; }; if (p.length && q.length) for (let i = 0; i < n; i++) pairs.push([pick(p, i), pick(q, i)]); }
  const geo = new THREE.InstancedBufferGeometry().copy(new RoundedBoxGeometry(1, 1, 1, 2, BEVEL)); geo.deleteAttribute('uv'); geo.instanceCount = pairs.length; const put = (name, size, f) => { const d = new Float32Array(pairs.length * size); pairs.forEach((p, i) => d.set(f(...p), i * size)); geo.setAttribute(name, new THREE.InstancedBufferAttribute(d, size)); };
  put('a', 3, (p) => [p.x, p.y, p.s]); put('b', 3, (p, q) => [q.x, q.y, q.s]); put('ua', 4, (p) => p.uv); put('ub', 4, (p, q) => q.uv); put('ta', 3, (p) => p.tint); put('tb', 3, (p, q) => q.tint); put('more', 4, (p, q) => [q.near, p.off, q.off, q.gap]); put('seed', 4, () => [rnd(), rnd(), rnd(), rnd()]); put('dir', 3, () => new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().toArray());
  const u = { m: { value: 0 }, burst: { value: 0 }, t: { value: 0 }, far: { value: 24 }, open: { value: 0 }, pull: { value: new THREE.Vector3() }, ask: { value: new THREE.Vector3() }, wave: { value: [9, 0] }, sparks: { value: new Float32Array(16) }, mapA: { value: front }, mapB: { value: back } }, mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTEX, fragmentShader: FRAGMENT })); mesh.frustumCulled = false; card.add(mesh);
  // the light of the "?" in the air. It only adds light, so the page behind it stays as it is
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 p; uniform float k; void main() { float r = length(p), n = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5; gl_FragColor = vec4(max(vec3(0.), vec3(1., .78, .50) * k * (exp(-r * r * 9.) * .16 + exp(-r * r * 30.) * .16) * smoothstep(1., .6, r) + n / 255.), 0.); }' })); glow.renderOrder = 5; scene.add(glow);
  let broken = false; renderer.debug.onShaderError = (gl, p, v, f) => { broken = true; console.warn(gl.getProgramInfoLog(p), gl.getShaderInfoLog(v), gl.getShaderInfoLog(f)); }; await renderer.compileAsync(scene, camera); for (const t of [front, back]) renderer.initTexture(t);
  const api = {
    pieces: pairs.length, renderer,
    /** w, h: size of the canvas on the page; far: distance of the eye, unit: one centimetre, all in CSS pixels */
    size(w, h, far, unit, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; u.far.value = camera.position.z = far / unit; camera.fov = 2 * atan2(h / 2, far) * 180 / PI; camera.near = max(0.5, far / unit - 19); camera.far = far / unit + 19; camera.updateProjectionMatrix(); },
    /** The same pose as the transform of the card on the page (y points down there), in centimetres. open: 0 the card is whole, 1 its edge has crumbled. pull: where the ground is (x right, y up, z to the eye), length 1 or 0 for no weight; jolt: 0 to 1, a shake that breaks it up; light: what ring.js says. -> how far it is broken up */
    draw({ x, y, z, turn, rx, ry, t = 0, open = 1, pull = [0, 0, 0], jolt = 0, light }) {
      const k = abs(((ry / PI) % 2 + 2) % 2), m = ease(((k > 1 ? 2 - k : k) - 0.12) / 0.76); u.m.value = m; u.burst.value = max(sin(m * PI) ** 1.4, jolt); u.t.value = t; u.open.value = open; card.position.set(x, -y, z); card.rotation.set(-rx, ry, -turn); card.updateMatrixWorld(true); u.pull.value.set(...pull).applyQuaternion(card.quaternion.clone().invert());
      u.ask.value.copy(ASK[0]).lerp(ASK[1], m); if (light) { u.wave.value = light.wave; u.sparks.value = light.sparks; } glow.position.copy(u.ask.value); card.localToWorld(glow.position); glow.scale.setScalar(5.2 - 1.2 * m); glow.material.uniforms.k.value = (1 + 0.07 * sin(t * 1.7) + 0.04 * sin(t * 4.3)) * (1 + 0.5 * u.burst.value + 0.7 * m) * (1 + 0.8 * u.wave.value[1] * Math.exp(-u.wave.value[0]));  renderer.render(scene, camera); return u.burst.value;
    },
  }; api.size(300, 300, 832, 37, 1); for (const ry of [PI, 0]) api.draw({ x: 0, y: 0, z: 0, turn: 0, rx: 0, ry }); if (broken || renderer.getContext().isContextLost()) throw new Error('this browser cannot draw it'); return api;
}
