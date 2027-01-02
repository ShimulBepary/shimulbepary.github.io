// Dandelions in a planter on the balcony. The clocks breathe light, and every seed is really there: the brown seed, its stalk and its
// parachute of fine hairs. Whatever the pointer passes through bends on springs; seeds come loose and sail away over the railing.
// Every plant has a whole life (L): 0 seed, 1 sprout, 2 leaves and stem, 3 bud, 4 yellow flower, 5 shut again, 6 clock. Blown empty it dries,
// falls over and is gone, while one of its own seeds sails to another free place in the soil and starts again there. A seed that has left never
// comes back, and no plant looks like the one before it: another kind, height, bend, rosette and flower every time (sow, dress).
import * as THREE from 'three';
const R = 0.14, SEEDS = 112, HAIRS = 14, PIVOT = R * 0.6, FLY = 420, V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0);
const { sin, cos, min, max, exp, sqrt, hypot, floor, PI } = Math, clamp = (x, a, b) => max(a, min(b, x)), ease = (k) => k * k * (3 - 2 * k), ss = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1)), mix = (a, b, k) => a + (b - a) * k;
const DIRS = Array.from({ length: SEEDS }, (_, i) => { const y = 1 - (i + 0.5) / SEEDS * 1.9, r = sqrt(1 - y * y), t = i * 2.39996; return V(cos(t) * r, y, sin(t) * r); });      // evenly spread, open at the bottom for the stem

function seedGeometry(dirs) {
  const a = [], b = [], info = [], seed = [], idx = [], index = [];
  const line = (p, q, width, heatP, heatQ, dir, rnd, i) => { const n = a.length / 3; for (const [end, side] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { a.push(...p.toArray()); b.push(...q.toArray()); info.push(end, side, width, end ? heatQ : heatP); seed.push(dir.x, dir.y, dir.z, rnd); idx.push(i); } index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); };
  dirs.forEach((dir, i) => {
    const rnd = (i * 0.61803) % 1, u = V(0, 1, 0).cross(dir); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); const v = dir.clone().cross(u), out = (d, s, f) => dir.clone().multiplyScalar(d).addScaledVector(u, cos(f) * s).addScaledVector(v, sin(f) * s), tip = R * (0.62 + rnd * 0.06);
    line(out(R * 0.15, 0, 0), out(R * 0.29, 0, 0), 0.0021, 0, 0.05, dir, rnd, i); line(out(R * 0.29, 0, 0), out(tip, 0, 0), 0.0006, 0.1, 0.55, dir, rnd, i);
    for (let k = 0; k < HAIRS; k++) { const f = k / HAIRS * 6.2832 + rnd * 6, l = R * (0.36 + 0.07 * ((k * 7 + i) % 5) / 5), mid = out(tip + l * 0.32, l * 0.42, f), end = out(tip + l * 0.5, l * 0.92, f); line(out(tip, 0, 0), mid, 0.0005, 0.6, 0.8, dir, rnd, i); line(mid, end, 0.0004, 0.8, 1, dir, rnd, i); }
  });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('b', new THREE.Float32BufferAttribute(b, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 4)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4)); g.setAttribute('idx', new THREE.Float32BufferAttribute(idx, 1)); g.setIndex(index); return g;
}
// iData: size, glow, near, and the clock's row of seeds (for one that flies: how much of it is left to see). iLife: how far the seeds have grown, and how far the clock is open
const vertex = `
attribute vec3 b, iPos, iTint; attribute vec4 info, seed, iQuat, iData; attribute vec2 iLife; attribute float idx; uniform sampler2D state; uniform vec2 res, lens; uniform sampler2D sharp; varying vec2 line; varying vec3 tint; varying float heat, fade, rnd, front, glow, near;
vec3 turn(vec3 v) { return v + 2. * cross(iQuat.xyz, cross(iQuat.xyz, v) + iQuat.w * v); }
vec3 aim(vec3 v, vec3 p, vec3 q) { vec3 c = cross(p, q); return v + cross(c, v) + cross(c, cross(c, v)) / (1. + dot(p, q)); }      // the turn that brings p to q
void main() {
#ifdef FLY
  float g = 1., left = iData.w; vec3 pa = position - vec3(0., ${PIVOT.toFixed(4)}, 0.), pb = b - vec3(0., ${PIVOT.toFixed(4)}, 0.);
#else
  // shut, the clock is a small white brush on top of the dried flower. It opens like umbrellas: the stalks swing out, the lowest first, then the hairs spread
  float g = texelFetch(state, ivec2(int(idx), int(iData.w)), 0).r * iLife.x, left = smoothstep(0., .4, g), o = clamp(iLife.y * 1.5 - (seed.y + 1.) * .2 - seed.w * .1, 0., 1.), s = g * g * (3. - 2. * g), wide = .1 + .9 * smoothstep(.45, 1., o); vec3 d0 = seed.xyz, d = normalize(mix(vec3(0., 1., 0.), d0, .1 + .9 * o)), base = d0 * ${(R * 0.15).toFixed(4)}, pa = mix(base, position, s), pb = mix(base, b, s);
  vec3 ca = d0 * dot(pa, d0), cb = d0 * dot(pb, d0); pa = aim(ca + (pa - ca) * wide, d0, d); pb = aim(cb + (pb - cb) * wide, d0, d); left *= .35 + .65 * o;
#endif
  vec4 A = projectionMatrix * modelViewMatrix * vec4(iPos + turn(pa * iData.x), 1.), B = projectionMatrix * modelViewMatrix * vec4(iPos + turn(pb * iData.x), 1.), P = info.x < .5 ? A : B;
  vec2 n = normalize((B.xy / B.w - A.xy / A.w) * res + 1e-5); float real = info.z * iData.x * projectionMatrix[1][1] / P.w * res.y * .5, px = max(real, 1.1);
  // a hair is thinner than anything the lens knows about: in focus it is drawn after the lens (FINE), out of focus before it, together with what is behind it
  float d_ = texture2D(sharp, vec2(.5)).r + 1. / (modelViewMatrix * vec4(iPos, 1.)).z, here = 1. - smoothstep(.7, 2.4, max(0., abs(d_) - .07) * lens.x * lens.y);
#ifdef FINE
  P.xy += vec2(-n.y, n.x) * info.y * (px + 1.) / res * P.w; line = vec2(info.y * (px + 1.), px) * .5;
#else
  here = 1. - here; P.xy += vec2(-n.y, n.x) * info.y * px / res * P.w; line = vec2(0., 1.);
#endif
  gl_Position = here < .01 ? vec4(2., 2., 2., 1.) : P; heat = info.w; rnd = seed.w; glow = iData.y; near = iData.z; tint = iTint;
#ifdef FLY
  front = .85;
#else
  front = smoothstep(-.7, .75, (modelViewMatrix * vec4(turn(d), 0.)).z);
#endif
  fade = mix(.03, 1., pow(clamp(real / 1.1, 0., 1.), 1.1)) * left * here;
}`;
const fragment = `
varying vec2 line; varying vec3 tint; varying float heat, fade, rnd, front, glow, near;
void main() {
  float g = clamp(glow * 1.25 - heat * .25 + (rnd - .5) * .16, 0., 1.);       // light starts in the heart and reaches the hairs last
  vec3 seed = vec3(.42, .22, .08), stalk = vec3(1., .66, .26), hair = vec3(1., .86, .62), c = heat < .06 ? seed : mix(stalk, hair, smoothstep(.1, .75, heat));
  float knot = 1. + 1.6 * exp(-pow((heat - .58) * 16., 2.));      // where the hairs meet
  gl_FragColor = vec4(c * tint * (.055 + g * .25 + near * .09) * knot * mix(.16, 1., front) * fade * clamp(line.y + .5 - abs(line.x), 0., 1.), 1.);
  #include <colorspace_fragment>
}`;
// a dandelion leaf: teeth that point back to the root, "lion's teeth"
function leaf(length) {
  const edge = [[0, 0.012]]; for (let k = 0; k < 5; k++) { const x = 0.16 + k * 0.135, w = 0.05 + k * 0.018; edge.push([x - 0.02, 0.018], [x - 0.045, w], [x + 0.06, w * 0.55]); } edge.push([0.8, 0.04], [0.77, 0.12], [0.9, 0.085], [1, 0]);
  const s = new THREE.Shape(); edge.forEach(([x, w], i) => (i ? s.lineTo(x, w) : s.moveTo(x, w))); for (const [x, w] of [...edge].reverse().slice(1)) s.lineTo(x, -w); const g = new THREE.ShapeGeometry(s), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), w = p.getY(i); p.setXYZ(i, x * length, (sin(x * 2.4) * 0.5 - x * x * 0.3 + Math.abs(w) * 0.5) * length, w * length); } g.computeVertexNormals(); return g;
}
/** A narrow pointed strip from the origin along +x, bowed upwards: a blade of grass, a petal, a bract. */
function strip(len, wide, bow, seg = 4, blunt = 3) {
  const p = [], at = (k, s) => [len * k, bow * len * k * (1.6 - k), s * wide * (1 - k ** blunt) * 0.5];
  for (let i = 0; i < seg; i++) { const a = i / seg, b = (i + 1) / seg; p.push(...at(a, -1), ...at(b, 1), ...at(b, -1), ...at(a, -1), ...at(a, 1), ...at(b, 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

// x, z on the soil; h: stem height; s: size of the clock; lean: how the stem curves by itself; clock: seconds of one breath of light; f: size of the flower; kind: see KINDS; at: where in its life it stands when the visitor comes
const PLANTS = [
  { x: -0.80, z: 0.01, h: 0.25, s: 0.55, lean: [-0.05, 0.02], clock: 4.3 }, { x: -0.50, z: -0.02, h: 0.40, s: 0.74, lean: [0.03, -0.03], clock: 6.1 }, { x: -0.17, z: 0.03, h: 0.23, s: 0.5, lean: [-0.04, -0.02], clock: 5.2 },
  { x: 0.09, z: 0.00, h: 0.50, s: 0.85, lean: [0.02, 0.02], clock: 5.7 }, { x: 0.39, z: 0.02, h: 0.33, s: 0.64, lean: [0.07, -0.01], clock: 7.3 },
  { x: -0.63, z: -0.05, h: 0.225, s: 0.5, lean: [0.04, -0.03], clock: 5.5, f: 1, at: 4 }, { x: 0.26, z: -0.06, h: 0.19, s: 0.46, lean: [-0.03, -0.04], clock: 6.6, f: 0.9, at: 4, kind: 3 }, { x: -0.31, z: -0.04, h: 0.24, s: 0.5, lean: [-0.05, -0.01], clock: 4.9, at: 3, kind: 2 },
];
/** All of them grow somewhere on this planet: the common yellow one, a pale one, an orange one, the white one of Japan (Taraxacum albidum) and the pink one of the Tian Shan (T. pseudoroseum).
 * outer, inner: its petals. glow: the light of its clock, red, green and blue against the common one. */
const KINDS = [{ outer: 0xd9ae1c, inner: 0xb97e0c, glow: [1, 1, 1] }, { outer: 0xe2d678, inner: 0xc4a02a, glow: [0.95, 1.05, 1.15] }, { outer: 0xcb6416, inner: 0x9c3f0a, glow: [1.12, 0.78, 0.5] }, { outer: 0xdcd8d0, inner: 0xd2ab30, glow: [0.66, 0.92, 1.6] }, { outer: 0xc96f90, inner: 0xcfa948, glow: [1.12, 0.66, 1.15] }];
const TAKES = [1.3, 2.2, 1.5, 1.5, 1.8, 2.7], REST = 2.6, RINGS = 14, DRY = new THREE.Color(0x6b5230), TAN = new THREE.Color(0x8a6a3a);      // seconds for each part of the life, and in full flower
const SPROUT = 0.065, tall = (l, h) => SPROUT / h * ss(0.1, 1, l) + (0.48 - SPROUT / h) * ss(1, 2.1, l) + 0.29 * ss(2, 3.1, l) + 0.08 * ss(3, 4, l) + 0.15 * ss(4, 5, l);      // a real one grows longer once more after the flower

/** hear: told when a seed lands, a sprout comes up, a flower and a clock open. */
/** breathe: a break between two plants, so that the picture goes on. */
export async function Dandelion(dot, real, probe, calm, hear = () => {}, breathe) {
  let s0 = 7; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647, group = new THREE.Group(), head = new THREE.Object3D(); head.position.set(0.02, 0.5, -0.09); group.add(head);      // head: where the light of the flowers comes from

  // ---- springs: one for every stem, rosette and tuft
  const bends = [], bender = (x, z, h, w, damp, samples, r) => { const b = { x, z, h, w, damp: calm ? 1 : damp, samples, r, off: new THREE.Vector2(), v: new THREE.Vector2(), ph: rnd() * 6, sent: 0 }; bends.push(b); return b; };

  // ---- everything green, the buds and the yellow flowers: one object whose points are moved here
  const rest = [], nor = [], col = [], tint = new THREE.Color(), tone = new THREE.Color(), v = V(), m = new THREE.Matrix4(), blades = [];
  /** Puts a piece in and says where its points are. x, y, z in rest: as the piece needs them (see shape). */
  const add = (g, color, more = {}, old = null) => {
    const f = g.index ? g.toNonIndexed() : g, p = f.attributes.position, n = f.attributes.normal, from = rest.length; tint.set(color).multiplyScalar(0.85 + rnd() * 0.3);
    if (old) { const N = green.attributes.normal, C = paint.array; for (let i = 0, j = old.from; j < old.to; i++, j += 3) { rest[j] = p.getX(i); rest[j + 1] = p.getY(i); rest[j + 2] = p.getZ(i); N.array[j] = n.getX(i); N.array[j + 1] = n.getY(i); N.array[j + 2] = n.getZ(i); C[j] = col[j] = tint.r; C[j + 1] = col[j + 1] = tint.g; C[j + 2] = col[j + 2] = tint.b; } N.needsUpdate = paint.needsUpdate = true; return Object.assign(old, more); }      // the next plant takes the points of the last one
    for (let i = 0; i < p.count; i++) { rest.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(tint.r, tint.g, tint.b); }
    return { from, to: rest.length, shown: true, ...more };
  };
  const placed = (g, pos, yaw, pitch = 0, roll = 0) => g.applyMatrix4(m.compose(V(...pos), Q().setFromEuler(new THREE.Euler(roll, yaw, pitch, 'YZX')), V(1, 1, 1)));
  /** A strip on a hinge at the head: yaw around the stem, pitch as it opens and shuts. Its light is that of the open one. */
  const hinged = (g, color, yaw, open, more, old) => { const n = g.attributes.normal, c = cos(open), k = sin(open), cy = cos(yaw), sy = sin(yaw); for (let i = 0; i < n.count; i++) { const x = n.getX(i) * c - n.getY(i) * k, y = n.getX(i) * k + n.getY(i) * c, z = n.getZ(i); n.setXYZ(i, x * cy + z * sy, y, z * cy - x * sy); } return add(g, color, { cy, sy, open, ...more }, old); };
  const stiff = (h) => 7.5 + (0.55 - h) * 18, thick = (s) => 0.0026 + s * 0.0022, topple = (x, h) => V((x - h < -0.9 || (x + h < 0.5 && rnd() < 0.5) ? 1 : -1), 0, (rnd() - 0.5) * 0.24).normalize();      // it falls to a side where there is soil
  /** Gives a plant its body. Called again when a new one takes its place: then every piece is made anew, a little different. */
  const dress = (o) => {
    const { f, petal } = o, K = KINDS[o.kind], a = rnd() * 6, was = o.stem ? o : null, turn = rnd() * 6; o.glowing = K.glow; o.painted = '';
    o.stem = add(new THREE.CylinderGeometry(1, 1, 1, 6, RINGS, true).translate(0, 0.5, 0), o.red ? 0x85704f : 0x6f8a55, {}, was?.stem);      // some have a reddish stem
    o.first = [0, PI].map((t, k) => add(placed(strip(0.042, 0.017, 0.1, 4, 2), [0, 0, 0], a + t, 0.35), 0x7c9c58, {}, was?.first[k]));      // the two round leaves of a sprout
    o.ball = add(new THREE.SphereGeometry(0.014, 8, 6).scale(1, 1.55, 1).translate(0, 0.016, 0), 0x4f6d38, {}, was?.ball);
    o.bracts = Array.from({ length: 10 }, (_, k) => hinged(strip(0.034, 0.008, -0.2), 0x46663a, k * 0.628, -0.45, { back: -0.7 - 0.2 * rnd() }, was?.bracts[k]));
    let i = 0; const petals = []; for (const [all, len, up, y] of [[38, 0.036, 0.1, 0], [34, 0.03, 0.4, 0.003], [28, 0.023, 0.75, 0.006], [18, 0.015, 1.15, 0.008]]) { const n = Math.round(all * petal.full); for (let k = 0; k < all; k++) petals.push(hinged(strip(k < n ? len * f * petal.long * (0.8 + 0.3 * rnd()) : 1e-4, petal.wide, petal.curl, 3, 10), y > 0.004 ? K.inner : K.outer, k / n * 6.2832 + rnd() * 0.3, up + petal.up + rnd() * 0.3 - 0.1, { y, shut: 1.38 + rnd() * 0.12 }, was?.petals[i++])); } o.petals = petals;
    // a toothed rosette at the foot
    const n = 6 + (o.i % 3); o.leaves = Array.from({ length: n }, (_, k) => { const g = leaf((0.085 + rnd() * 0.075) * o.leaf.long).rotateX((rnd() - 0.5) * 0.7); return add(placed(g, [0, 0.002 + rnd() * 0.006, 0], turn + k * 6.283 / n + rnd() * 0.6, o.leaf.up + rnd() * 0.65 - 0.1), [0x35572f, 0x41663a, 0x2d4a2a, 0x4b6b37][floor(rnd() * 4)], { late: k / n, ph: k * 1.7 }, was?.leaves[k]); });
    return o;
  };

  const plants = []; for (const [i, p] of PLANTS.entries()) { await breathe?.();
    const b = bender(p.x, p.z, p.h, stiff(p.h), 0.11, [0.5, 0.75, 1], 0.05), f = p.f ?? 0.85 + 0.55 * p.s, L = p.at ?? 6;
    plants.push(dress({ kind: 0, petal: { full: 1, long: 1, wide: 0.0062, curl: 0.22, up: 0 }, leaf: { long: 1, up: 0 }, wave: 0.008, curl: 5, bias: i, tilt: 0, ...p, i, b, foot: bender(p.x, p.z, 0.1, 13 + rnd() * 3, 0.22, [1], 0.09), f, next: null, L, goal: L, dead: -1, go: 0, fresh: 0, pace: 0.92 + rnd() * 0.16, rush: 0, hold: 0, until: 0, shutV: L === 4 ? 0 : 1, shutW: 0, lean: new THREE.Vector2(...p.lean), fall: topple(p.x, p.h), thick: thick(p.s), c: Array.from({ length: RINGS + 1 }, () => V()), n: Array.from({ length: RINGS + 1 }, () => V()), e: Array.from({ length: RINGS + 1 }, () => V()), q: Q(), at: V() }));
  }
  bends.sort((a, b) => plants.some((p) => p.foot === a) - plants.some((p) => p.foot === b));      // the stems first: touchAll counts on it
  // grass between them
  for (let i = 0; i < 24; i++) { if (i % 6 === 0) await breathe?.();
    const x = -0.9 + i * 0.061 + (rnd() - 0.5) * 0.03, z = (rnd() - 0.5) * 0.12, h = 0.06 + rnd() * 0.09, b = bender(x, z, h, 12 + rnd() * 6, 0.14, [1], 0.045), color = [0x44603a, 0x55703d, 0x35502f][i % 3];
    for (let k = 0; k < 12; k++) { const l = h * (0.6 + rnd() * 0.8); blades.push(add(placed(strip(l, 0.0065, -0.22), [x + (rnd() - 0.5) * 0.04, 0, z + (rnd() - 0.5) * 0.035], rnd() * 6.3, 1.5 - rnd() * 0.55), color, { b })); }
  }
  const green = new THREE.BufferGeometry(), where = new THREE.BufferAttribute(new Float32Array(rest), 3).setUsage(THREE.DynamicDrawUsage); green.setAttribute('position', where); green.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); const paint = new THREE.BufferAttribute(new Float32Array(col), 3).setUsage(THREE.DynamicDrawUsage); green.setAttribute('color', paint); green.boundingSphere = new THREE.Sphere(V(-0.2, 0.3, 0), 1.1);
  const leafy = new THREE.Mesh(green, real(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, forceSinglePass: true }), { probe })); group.add(leafy);

  // ---- seeds: the clocks' own, and the ones in the air
  const N = plants.length, there = new Float32Array(SEEDS * N).fill(1), due = new Float32Array(SEEDS * N).fill(-1);      // there: 1 while the seed is still on its clock
  const state = new THREE.DataTexture(there, SEEDS, N, THREE.RedFormat, THREE.FloatType); state.needsUpdate = true;
  const uniforms = { state: { value: state }, res: { value: new THREE.Vector2(1, 1) }, lens: { value: new THREE.Vector2() }, sharp: { value: null } }, shine = { uniforms, vertexShader: vertex, fragmentShader: fragment, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide, forceSinglePass: true };
  const instanced = (g, n) => { const a = {}; for (const [name, size] of [['iPos', 3], ['iTint', 3], ['iQuat', 4], ['iData', 4], ['iLife', 2]]) g.setAttribute(name, a[name] = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(V(0, 1, 0.5), 4); return a; };
  const own = seedGeometry(DIRS), ownA = instanced(own, N), loose = seedGeometry([UP]), looseA = instanced(loose, FLY);
  group.add(new THREE.Mesh(own, new THREE.ShaderMaterial(shine)), new THREE.Mesh(loose, new THREE.ShaderMaterial({ ...shine, defines: { FLY: '' } }))); loose.instanceCount = 0;
  const fine = new THREE.Scene(); fine.add(new THREE.Mesh(own, new THREE.ShaderMaterial({ ...shine, defines: { FINE: '' } })), new THREE.Mesh(loose, new THREE.ShaderMaterial({ ...shine, defines: { FLY: '', FINE: '' } }))); fine.focus = uniforms; fine.visible = false;
  const hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(R * 0.15, 16, 10), new THREE.MeshBasicMaterial(), N); hearts.frustumCulled = false; for (let i = 0; i < N; i++) hearts.setColorAt(i, tint.set(0)); group.add(hearts);
  const halo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), haloA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage), haloP = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage); halo.setAttribute('iData', haloA); halo.setAttribute('iPos', haloP); const haloT = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage); halo.setAttribute('iTint', haloT); halo.instanceCount = N; halo.boundingSphere = own.boundingSphere;
  group.add(new THREE.Mesh(halo, new THREE.ShaderMaterial({ uniforms: { map: { value: dot }, color: { value: new THREE.Color(0xffb45a) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 iPos, iTint; attribute vec4 iData; varying vec3 tint; varying vec2 v; varying float k; void main() { v = uv; k = iData.y; tint = iTint; vec4 p = modelViewMatrix * vec4(iPos, 1.); p.xy += position.xy * iData.x; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform sampler2D map; uniform vec3 color; varying vec3 tint; varying vec2 v; varying float k; void main() { vec4 t = texture2D(map, v); gl_FragColor = vec4(color * tint * t.rgb, t.a * k);\n#include <colorspace_fragment>\n}' })));
  for (const c of plants) Object.assign(c, { flare: 0, shed: 0, count: SEEDS, power: 0.5, glow: 0 });

  const flying = [], q = Q(), q2 = Q(), a = V(), b = V(), dir = V(), away = V(), queue = [];
  let now = 0, power = 0.5, last = null, dirty = false;

  const full = (p) => p.dead < 0 && p.L >= 6;
  /** What the next plant will be and where: of forty ideas the one with the most air around it, away from where the last one stood and never of its kind. */
  const sow = (p) => {
    let best = null, most = -9; const left = min(-0.27, max(-0.82, p.x - 0.25)); for (let n = 0; n < 40; n++) {      // further left the wall hides it from the usual place, unless it grew there before
      const h = 0.19 + rnd() * 0.32, s = 0.29 + h * 1.05 + rnd() * 0.1, x = left + rnd() * (0.49 - left), z = (h > 0.35 ? 0.03 : -0.04) + (rnd() - 0.5) * 0.07, turn = rnd() * 2 * PI, far = h * (0.05 + rnd() * 0.3), lean = new THREE.Vector2(cos(turn) * far, sin(turn) * far * 0.4);      // the tall ones stand behind
      let air = 1; for (const q of plants) { if (q === p) continue; const o = q.next ?? q; air = min(air, hypot(x + lean.x - o.x - o.lean.x, h - o.h, z + lean.y - o.z - o.lean.y) - R * 0.8 * (s + o.s), hypot(x - o.x, z - o.z) - 0.07); }
      const good = min(air, 0.06) + min(Math.abs(x - p.x) * 0.5, 0.15) + min(Math.abs(h - p.h), 0.1) * 0.3 + rnd() * 0.02; if (good > most) { most = good; best = { x, z, h, s, lean }; }
    }
    return { ...best, kind: (p.kind + 1 + floor(rnd() * (KINDS.length - 1))) % KINDS.length, f: 0.8 + rnd() * 0.55, clock: 4.2 + rnd() * 3.2, pace: 0.9 + rnd() * 0.25, wave: 0.004 + rnd() * 0.02, curl: 3.4 + rnd() * 3.6, bias: rnd() * 6, tilt: (rnd() - 0.5) * 1.1, red: rnd() < 0.35, fall: topple(best.x, best.h), thick: thick(best.s),
      petal: { full: 0.72 + rnd() * 0.28, long: 0.85 + rnd() * 0.45, wide: 0.0052 + rnd() * 0.0036, curl: 0.05 + rnd() * 0.5, up: (rnd() - 0.4) * 0.45 }, leaf: { long: 0.75 + rnd() * 0.65, up: rnd() * 0.55 - 0.1 } };
  };
  /** The seed is in the soil: from here on this is another plant. */
  const begin = (p) => { Object.assign(p, p.next ?? sow(p), { next: null }); for (const b of [p.b, p.foot]) { b.x = p.x; b.z = p.z; b.off.set(0, 0); b.v.set(0, 0); } p.b.h = p.h; p.b.w = stiff(p.h); dress(p); };
  /** Seed i of clock c lets go: it starts exactly where it was, and from there it is the wind's. The heir sails to its own place in the soil. */
  const release = (c, i, push) => {
    const k = c.i * SEEDS + i; if (!there[k]) return; there[k] = 0; due[k] = -1; c.count--; dirty = true; if (calm) return;
    dir.copy(DIRS[i]).applyQuaternion(c.q); const p = V().copy(c.at).addScaledVector(dir, PIVOT * c.s), heir = i === c.heir;
    flying.push({ p, v: V().copy(dir).multiplyScalar(0.1 + rnd() * 0.12).addScaledVector(push, 0.3 + rnd() * 0.3), q: c.q.clone().multiply(q2.setFromUnitVectors(UP, DIRS[i])), s: c.s, age: 0, life: heir ? 4.1 : 4.5 + rnd() * 3.5, ph: rnd() * 6.28, r: rnd(), r2: rnd(), tint: c.glowing, ...(heir ? { from: p.clone(), to: V(c.next.x, 0.45 * R * c.s, c.next.z), far: hypot(c.next.x - p.x, c.next.z - p.z), c } : {}) });
    if (flying.length > FLY) flying.splice(flying.findIndex((o) => !o.to), 1);
  };
  const shake = (c, n, push) => { const free = []; for (let i = 0; i < SEEDS; i++) if (there[c.i * SEEDS + i]) free.push(i); for (let i = 0; i < n && free.length; i++) release(c, free.splice(floor(rnd() * free.length), 1)[0], push); if (c.count < 24) empty(c, push, 0.5); };
  /** The last seeds go, from the near side to the far side, and the plant has done its work. */
  const empty = (c, push, slow = 1) => {
    if (!full(c)) return; c.dead = 0; c.push = push.clone(); c.next = sow(c); c.heir = -1; let best = 9;
    for (let i = 0; i < SEEDS; i++) { const k = c.i * SEEDS + i; if (!there[k]) continue; due[k] = now + (0.08 + (dir.copy(DIRS[i]).applyQuaternion(c.q).dot(push) + 1) * 0.42 + rnd() * 0.14) / slow; const d = Math.abs(due[k] - now - 0.5) - DIRS[i].y * 0.2; if (d < best) { best = d; c.heir = i; } }
  };
  const later = (t, fn) => queue.push({ at: now + t, fn });
  const shutFlower = (p) => (p.until = now + 2.2);
  /** A push on one spring, and a moment later on those around it, as in a gust. */
  const gust = (from, vx, vz) => { for (const o of bends) { if (o === from) continue; const d = hypot(o.x - from.x, o.z - from.z); if (d < 0.4) later(0.05 + d / 1.3, () => { const k = 0.35 * exp(-d * 4); o.v.x += vx * k; o.v.y += vz * k; }); } };

  // where the pointer passes: everything is seen on the screen, so finger and mouse push the same way
  const touchAll = (dt, camera, at, w, h) => {
    if (!at) { last = null; return; } const x = at.x, y = at.y; if (!last) { last = { x, y }; return; }
    const dx = x - last.x, dy = y - last.y, px = last.x, py = last.y, len = dx * dx + dy * dy, speed = sqrt(len) / max(dt, 0.008) / min(w, h); last.x = x; last.y = y;
    const right = a.setFromMatrixColumn(camera.matrixWorld, 0).clone(), up = b.setFromMatrixColumn(camera.matrixWorld, 1).clone(), fwd = V().setFromMatrixColumn(camera.matrixWorld, 2).negate(), f = h / (2 * Math.tan(camera.fov * PI / 360));
    for (let j = 0; j < bends.length; j++) {
      const o = bends[j], p = j < plants.length ? plants[j] : null; let hit = 0, k = 0;
      for (const t of o.samples) {
        if (p) v.copy(p.c[floor(t * RINGS)]); else v.set(o.x + o.off.x, o.h * 0.5, o.z + o.off.y);
        v.add(group.position); const d = camera.position.distanceTo(v); v.project(camera); if (v.z > 1) continue;
        const sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h, u = len ? clamp(((sx - px) * dx + (sy - py) * dy) / len, 0, 1) : 0, gap = hypot(px + dx * u - sx, py + dy * u - sy), r = max(14, (p && full(p) ? R * p.s * 0.85 : o.r) * f / d * (t === 1 ? 1 : 0.45)), s = (1 - gap / r) * t;
        if (s > hit) { hit = s; k = f / d; }
      }
      if (hit <= 0) continue;
      const c = p && full(p) ? p : null; if (c) c.flare = max(c.flare, min(1, 0.45 + speed * 0.5)); if (p && !c) shutFlower(p); if (len < 1) continue;
      a.copy(right).multiplyScalar(dx / k).addScaledVector(up, -dy / k).addScaledVector(fwd, sqrt(len) / k * 0.35).multiplyScalar(0.55 / max(dt, 0.008)); a.y = 0; a.clampLength(0, 1.5);
      const pull = min(1, hit * 2.5) * min(1, dt * 14); o.v.x += (a.x - o.v.x) * pull; o.v.y += (a.z - o.v.y) * pull;
      if (a.length() > 0.25 && now - o.sent > 0.3 && p) { o.sent = now; gust(o, a.x, a.z); }
      if (c && !calm && speed > 1 && now > c.shed) { c.shed = now + 0.7; shake(c, 3 + floor(rnd() * 6), a); }
    }
  };

  /** The line of a stem from the soil to the head, with a direction and two sides at every ring. droop: the head hangs; down: the whole stem lies on the soil. */
  const bow = (p) => {
    const { x, y } = p.b.off, t0 = p.dead, droop = ss(1.1, 2.5, t0), f = clamp((t0 - 2.1) / 0.95, 0, 1), down = f * f - (f === 1 && t0 < 3.4 ? 0.05 * sin((t0 - 3.05) / 0.35 * PI) : 0), k = p.tall = tall(p.L, p.h), up = 1 - down, H = p.h * k / RINGS, drop = (x * x + y * y) / (2 * p.h) * k, nod = calm ? 0 : 0.014 * p.go * k, turn_ = now * 4.6 + p.i * 2;
    let sx = 0, sy = 0; for (let j = 0; j <= RINGS; j++) {
      const t = j / RINGS, q = t * t, c = p.c[j]; if (j) { const u = (j - 0.5) / RINGS, bend = droop * 2.1 * u * u * (1 - 0.7 * down) + down * 1.52; sx += sin(bend) * H; sy += cos(bend) * H; }
      c.set(p.x + p.fall.x * sx + up * k * ((p.lean.x + x) * q + p.wave * (sin(t * p.curl + p.bias) - sin(p.bias))) + nod * q * sin(turn_), max(sy - drop * q, 0.004) - 0.02 * ss(3.6, 4.6, t0), p.z + p.fall.z * sx + up * k * ((p.lean.y + y) * q + 0.7 * p.wave * (sin(t * p.curl * 0.8 + p.bias * 2) - sin(p.bias * 2))) + nod * q * cos(turn_));
    }
    for (let j = 0; j <= RINGS; j++) { a.subVectors(p.c[min(RINGS, j + 1)], p.c[max(0, j - 1)]); if (a.lengthSq() < 1e-12) a.copy(UP); a.normalize(); p.n[j].set(0, 0, 1).addScaledVector(a, -a.z).normalize(); p.e[j].crossVectors(a, p.n[j]); }
    p.at.copy(p.c[RINGS]); if (p.L < 5.5) { a.z -= 0.75 * ss(2.2, 3.6, p.L) * (1 - ss(4.3, 5.5, p.L)); } a.x += p.tilt * ss(2.2, 3.6, p.L) * (1 - 0.55 * ss(4.3, 5.5, p.L)); a.normalize(); p.q.setFromUnitVectors(UP, a);      // the flower turns to the visitor, each one with its own tilt
  };
  const shape = (p) => {
    const P = where.array, L = p.L, gone = 1 - ss(3.6, 4.6, p.dead), dry = ss(0.9, 3, p.dead), shut = p.shutV, { off } = p.foot, E = m.makeRotationFromQuaternion(p.q).elements, { at } = p, first = ss(0.05, 0.7, L) * (1 - ss(1.7, 2.7, L));
    const hide = (o, small) => { if (!small) { o.shown = true; return false; } if (o.shown) { o.shown = false; for (let i = o.from; i < o.to; i += 3) { P[i] = p.x; P[i + 1] = -0.03; P[i + 2] = p.z; } } return true; };
    const thick = p.thick * ss(0, 0.3, L) * (0.5 + 0.5 * ss(0.8, 3, L)) * (1 - 0.4 * dry) * gone; if (!hide(p.stem, thick < 1e-5)) for (let i = p.stem.from; i < p.stem.to; i += 3) { const j = Math.round(rest[i + 1] * RINGS), c = p.c[j], n = p.n[j], e = p.e[j], x = rest[i] * thick, z = rest[i + 2] * thick; P[i] = c.x + n.x * z + e.x * x; P[i + 1] = c.y + n.y * z + e.y * x; P[i + 2] = c.z + n.z * z + e.z * x; }
    const low_ = p.c[Math.round(RINGS * min(1, SPROUT / (p.h * p.tall + 1e-6)))]; for (const o of p.first) if (!hide(o, first < 0.01)) for (let i = o.from; i < o.to; i += 3) { P[i] = low_.x + rest[i] * first; P[i + 1] = low_.y + rest[i + 1] * first * (2.4 - 1.4 * ss(0.3, 1, L)); P[i + 2] = low_.z + rest[i + 2] * first; }
    for (const o of p.leaves) {      // each leaf comes a little after the one before; dry ones sink and curl in
      const g = ss(0.35 + 0.7 * o.late, 1.5 + 0.9 * o.late, L) * gone; if (hide(o, g < 0.01)) continue; const flat = g * (1 - 0.28 * dry), beat = calm ? 0 : 0.16 * p.go * sin(now * 6 + o.ph);
      for (let i = o.from; i < o.to; i += 3) { const x = rest[i], z = rest[i + 2], d = hypot(x, z), k = min(1, d / 0.14) ** 2 * 0.6 * g; P[i] = p.x + x * flat + off.x * k; P[i + 1] = max(0.002, rest[i + 1] * g * (1 - 0.75 * dry) + d * ((1 - g) * 0.7 * g + beat * g) - (off.x * off.x + off.y * off.y) * 5 * k) - 0.012 * (1 - gone); P[i + 2] = p.z + z * flat + off.y * k; }
    }
    const put = (i, x, y, z) => { P[i] = at.x + E[0] * x + E[4] * y + E[8] * z; P[i + 1] = max(at.y + E[1] * x + E[5] * y + E[9] * z, 0.001 - 0.03 * (1 - gone)); P[i + 2] = at.z + E[2] * x + E[6] * y + E[10] * z; };
    const bud = ss(1.1, 3, L) * p.f * gone, ball = bud * (1 - ss(5, 5.8, L)) * (1 - 0.62 * (1 - shut) * ss(3, 3.4, L)), low = 1 - 0.4 * (1 - shut) * ss(3, 3.4, L); if (!hide(p.ball, ball < 0.01)) for (let i = p.ball.from; i < p.ball.to; i += 3) put(i, rest[i] * ball, rest[i + 1] * ball * low, rest[i + 2] * ball);
    const back = ss(5, 5.8, L), long = bud * mix(1, 1.2 * p.s, back); for (const o of p.bracts) if (!hide(o, bud < 0.01)) { const pitch = mix(mix(o.open, 1.35, shut), o.back, back), c = cos(pitch), k = sin(pitch), r = 0.012 * shut * (1 - back) * bud; for (let i = o.from; i < o.to; i += 3) { const x = rest[i] * long, y = rest[i + 1] * long, z = rest[i + 2] * long, u = r + x * c - y * k; put(i, u * o.cy + z * o.sy, x * k + y * c + 0.006 * shut * bud, z * o.cy - u * o.sy); } }
    const petal = mix(0.35, 1, ss(2.3, 3.3, L)) * (1 - 0.95 * ss(4.6, 5.2, L)) * gone, none = L < 2.3 || L > 5.2 || !gone; for (const o of p.petals) if (!hide(o, none)) { const pitch = mix(o.open, o.shut, shut), c = cos(pitch), k = sin(pitch), r = 0.006 * shut, arch = 1 - 1.18 * shut, slim = petal * (1 - 0.27 * shut); for (let i = o.from; i < o.to; i += 3) { const x = rest[i] * petal, y = rest[i + 1] * petal * arch, z = rest[i + 2] * slim, u = r + x * c - y * k; put(i, u * o.cy + z * o.sy, o.y * ss(3, 4, L) + 0.004 + x * k + y * c, z * o.cy - u * o.sy); } }
    // green turns to straw, yellow to brown
    const old = ss(4.2, 4.9, L), key = `${Math.round(dry * 40)} ${Math.round(old * 24)}`; if (key === p.painted) return; p.painted = key; const C = paint.array, dye = (o, to, k) => { for (let i = o.from; i < o.to; i += 3) { C[i] = mix(col[i], to.r, k); C[i + 1] = mix(col[i + 1], to.g, k); C[i + 2] = mix(col[i + 2], to.b, k); } };
    for (const o of [p.stem, p.ball, ...p.bracts, ...p.leaves]) dye(o, DRY, dry * 0.9); for (const o of p.petals) dye(o, TAN, old * 0.85); paint.needsUpdate = true;
  };
  const pose = () => {
    const P = where.array; for (const o of blades) { const { x, y } = o.b.off, d = (x * x + y * y) / (2 * o.b.h); for (let i = o.from; i < o.to; i += 3) { const k = min(1, rest[i + 1] / o.b.h) ** 2; P[i] = rest[i] + x * k; P[i + 1] = rest[i + 1] - d * k; P[i + 2] = rest[i + 2] + y * k; } }
    for (const p of plants) { bow(p); shape(p); } where.needsUpdate = true;
  };
  /** Time passes for one plant. */
  const live = (p, dt) => {
    if (p.dead >= 0) {
      p.dead += dt; if (p.dead < 4.6 || flying.some((o) => o.c === p && o.to)) return;
      p.dead = p.heir = -1; p.L = 0; p.goal = 6; p.rush = p.hold = 0; p.shutV = 1; p.shutW = 0; p.count = SEEDS; const k = p.i * SEEDS; there.fill(1, k, k + SEEDS); due.fill(-1, k, k + SEEDS); dirty = true; begin(p); return;
    }
    const grows = p.L < p.goal && now >= p.hold; p.go += ((grows ? 1 : 0) - p.go) * (1 - exp(-dt * 3)); if (!grows) return;
    const was = floor(p.L); p.L = min(p.goal, p.L + dt * (now < p.rush ? 2.6 : 1) * p.pace / TAKES[was]); const is = floor(p.L); if (is === was) return;
    if (is === 1) { hear('sprout'); for (const o of plants) if (o !== p) later(hypot(o.x - p.x, o.z - p.z) / 0.5, () => { o.flare = max(o.flare, 0.55); }); }      // a new one is up: the others light up, the nearest first
    if (is === 4) { hear('flower'); p.hold = now + (now < p.rush ? 0.5 : REST); } if (is === 6) { hear('clock'); p.flare = 0.7; p.fresh = now + 0.9; }
  };
  /** The plant the visitor means: the one whose head or stem is nearest to the ray; without a ray the biggest that is alive. */
  const nearest = (ray) => { let c = null, best = 1e9; for (const p of plants) { let d = p.dead < 0 ? -p.s : 1; if (ray) { d = 1e9; for (const j of [4, 9, RINGS]) d = min(d, sqrt(ray.distanceSqToPoint(a.copy(p.c[j]).add(group.position))) - (j === RINGS && full(p) ? R * p.s * 0.7 : 0.01)); } if (d < best) { best = d; c = p; } } return c; };
  const view = new THREE.Frustum(), around = new THREE.Sphere(), pv = new THREE.Matrix4();
  pose();
  return {
    group, head, plants, /** The hairs once more, for the camera to draw after its lens (light.js). */ fine, get power() { return power; }, get flying() { return flying.length; },
    /** What a tap would do to the plant this ray meets. */
    word(ray) { const p = nearest(ray); return full(p) ? 'blow' : p.dead < 0 ? 'help it grow' : 'watch the soil'; },
    /** A tap. A clock is blown: it bows away, its seeds let go from the near side to the far side, its neighbours feel it, and its life ends. A younger plant goes on with its life, faster. Gives 'blow', 'grow' or ''. */
    tap(ray) {
      const c = nearest(ray); if (c.dead >= 0 || now < c.fresh) return '';      // fresh: the last tap that helped it grow must not blow it away
      if (!full(c)) { c.goal = 6; c.rush = now + 1.8; c.hold = min(c.hold, now + 0.25); if (!calm) { c.b.v.x += (rnd() - 0.5) * 0.5; c.foot.v.x += (rnd() - 0.5) * 0.8; } return 'grow'; }
      c.flare = 1.6; away.copy(c.at).add(group.position); if (ray) away.sub(ray.origin); else away.set(0, 0, 1); away.y = 0; away.normalize(); const push = away.clone(); empty(c, push); if (calm) return 'blow';
      c.b.v.x += push.x * 1.6; c.b.v.y += push.z * 1.6;
      for (const o of plants) { if (o === c) continue; const d = hypot(o.x - c.x, o.z - c.z), k = exp(-d * 2.2); later(0.1 + d / 1.4, () => { o.b.v.x += push.x * 1.1 * k; o.b.v.y += push.z * 1.1 * k; if (full(o)) { o.flare = max(o.flare, k); if (d < 0.5) shake(o, 1 + floor(rnd() * 5 * k), push); } else shutFlower(o); }); }
      for (const o of bends) if (!plants.some((p) => p.b === o)) { const d = hypot(o.x - c.x, o.z - c.z); later(0.1 + d / 1.4, () => { const k = 0.7 * exp(-d * 2.5); o.v.x += push.x * k; o.v.y += push.z * k; }); }
      return 'blow';
    },
    /** at: the pointer in CSS pixels, or null. rw, rh: the picture's own pixels, for the width of the hairs. */
    step(dt, time, camera, at, w, h, rw, rh) {
      now = time; uniforms.res.value.set(rw, rh);
      let sum = 0; for (const c of plants) {
        const glow = ease(0.5 - 0.5 * cos(time * 2 * PI / c.clock + c.i * 2.3)), ripe = ss(5, 6, c.L) * (1 - ss(1, 3, c.dead)); c.flare *= exp(-dt * 1.3);
        c.glow = min(1.3, glow + c.flare) * (0.35 + 0.65 * ripe); c.power = (0.12 + 0.88 * c.count / SEEDS) * (0.16 + 0.84 * glow + c.flare * 0.7) * ripe + 0.3 * c.go * (1 - ripe); sum += c.power * (0.09 + 0.35 * max(0, (c.s - 0.45) / 0.4) ** 3);      // the big ones light the balcony
      }
      power = min(1.4, sum);
      // nothing below is needed while the balcony is out of the picture
      around.center.set(-0.2, 0.4, 0).add(group.position); around.radius = 1; view.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const seen = view.intersectsSphere(around); fine.visible = seen || flying.length > 0; fine.position.copy(group.position);
      if (!seen && !flying.length && !queue.length && plants.every((p) => p.dead < 0 && p.L >= p.goal)) { last = null; return; }
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].at <= now) queue.splice(i, 1)[0].fn();
      touchAll(dt, camera, at, w, h);
      for (const o of bends) {
        const breeze = calm ? 0 : (sin(time * 1.1 + o.x * 3 + o.ph) + 0.5 * sin(time * 2.3 + o.x * 7)) * 0.0045;
        for (let n = 0; n < 2; n++) { const d = dt / 2; o.v.x += ((breeze - o.off.x) * o.w * o.w - o.v.x * 2 * o.damp * o.w) * d; o.v.y += ((breeze * 0.4 - o.off.y) * o.w * o.w - o.v.y * 2 * o.damp * o.w) * d; o.off.x += o.v.x * d; o.off.y += o.v.y * d; }
        o.off.clampLength(0, o.h * 0.55);
      }
      for (const p of plants) { live(p, dt); const open = p.L < 4.5 ? ss(3, 3.9, p.L) * (1 - ss(4, 4.5, p.L)) : 0, to = max(1 - open, now < p.until && p.L > 3.5 ? 0.9 : 0); p.shutW += (to - p.shutV) * 60 * dt - p.shutW * (calm ? 15 : 8) * dt; p.shutV = clamp(p.shutV + p.shutW * dt, -0.08, 1); }
      pose();
      for (let k = 0; k < due.length; k++) if (due[k] >= 0 && now >= due[k]) { const c = plants[floor(k / SEEDS)]; release(c, k % SEEDS, c.push); }
      if (dirty) { state.needsUpdate = true; dirty = false; }
      let r = 0; plants.forEach((c, i) => {
        const heart = ss(5, 5.7, c.L), dead = ss(0.9, 3, c.dead), size = c.s * heart * (1 - ss(3.6, 4.6, c.dead)), young = c.go * (1 - ss(3, 4, c.L)); a.copy(UP).applyQuaternion(c.q).multiplyScalar(0.02 * c.f * (1 - ss(5, 5.8, c.L))).add(c.at);
        if (c.count && c.L > 4.5) { ownA.iPos.setXYZ(r, a.x, a.y, a.z); ownA.iTint.setXYZ(r, ...c.glowing); ownA.iQuat.setXYZW(r, c.q.x, c.q.y, c.q.z, c.q.w); ownA.iData.setXYZW(r, c.s, c.glow, c.flare, c.i); ownA.iLife.setXY(r, 0.42 * ss(4.5, 5.2, c.L) + 0.58 * ss(5, 5.9, c.L), ss(5.05, 6, c.L)); r++; }
        hearts.setMatrixAt(i, m.compose(a, c.q, v.setScalar(size))); const lit = (0.5 + 0.5 * c.count / SEEDS) * (1 - 0.88 * dead); hearts.setColorAt(i, tint.setRGB(0.42 + 0.58 * c.power, 0.24 + 0.36 * c.power, 0.08 + 0.14 * c.power).multiply(tone.setRGB(...c.glowing)).multiplyScalar(lit)); haloT.setXYZ(i, ...c.glowing);
        haloP.setXYZ(i, a.x, a.y + 0.01 * young, a.z); haloA.setXY(i, max(0.62 * c.s * heart, 0.2 * young), 0.17 * c.power * heart + 0.13 * young);      // while a plant grows, the light climbs with its tip
      });
      own.instanceCount = r; for (const g of [ownA.iPos, ownA.iTint, ownA.iQuat, ownA.iData, ownA.iLife, haloT, haloP, haloA, hearts.instanceMatrix, hearts.instanceColor]) g.needsUpdate = true;
      let n = 0;
      for (let i = flying.length - 1; i >= 0; i--) if ((flying[i].age += dt) > flying[i].life) flying.splice(i, 1);
      for (const s of flying) {
        if (s.to) {      // the heir: up, then slowly down in small swings, upright, and into the soil
          const u = min(1, s.age / 2.6), k = ease(u), sway = sin(PI * u); s.p.lerpVectors(s.from, s.to, k); s.p.y = mix(s.from.y, s.to.y, u * u) + (0.10 + 0.3 * s.far) * sway * (1 - u); s.p.x += 0.035 * sin(s.age * 3.1 + s.ph) * sway; s.p.z += 0.07 * sway;
          s.q.slerp(q.setFromEuler(new THREE.Euler(0.22 * sin(s.age * 3.1) * (1 - u), s.ph + s.age * 0.5, 0.25 * cos(s.age * 3.1 + s.ph) * (1 - u), 'YXZ')), 1 - exp(-dt * 2.5)); const sunk = ss(2.7, 3.6, s.age); s.p.y -= 0.016 * sunk; if (u === 1 && !s.down) { s.down = true; hear('seed'); }
          looseA.iPos.setXYZ(n, s.p.x, s.p.y, s.p.z); looseA.iQuat.setXYZW(n, s.q.x, s.q.y, s.q.z, s.q.w); looseA.iTint.setXYZ(n, ...s.tint); looseA.iData.setXYZW(n, s.s, 1.2, 0.8, 1 - ss(3.1, 4, s.age)); n++; continue;
        }
        const t = s.age, rise = min(1, t / 0.7);      // up first, so that they clear the rail, then out over the town
        b.set(0.05 + 0.14 * s.r + 0.07 * sin(t * 1.3 + s.ph), (0.23 - 0.13 * min(1, t / 3) + 0.08 * s.r2) * rise + 0.04 * sin(t * 2.1 + s.ph * 2), (0.07 + 0.2 * min(1, t / 2.5)) * (0.6 + 0.8 * s.r2) + 0.05 * cos(t * 1.1 + s.ph));
        s.v.lerp(b, 1 - exp(-dt * 1.4)); s.p.addScaledVector(s.v, dt);
        q.setFromEuler(new THREE.Euler(0.3 * sin(t * 1.7 + s.ph), t * (s.r - 0.5) * 2.4 + s.ph, 0.3 * cos(t * 1.4 + s.ph), 'YXZ')); s.q.slerp(q, 1 - exp(-dt * 1.7));
        const left = min(1, (s.life - t) / 1.5);
        looseA.iPos.setXYZ(n, s.p.x, s.p.y, s.p.z); looseA.iQuat.setXYZW(n, s.q.x, s.q.y, s.q.z, s.q.w); looseA.iTint.setXYZ(n, ...s.tint); looseA.iData.setXYZW(n, s.s, 0.45 + 0.5 * exp(-t), 0.6 * exp(-t * 0.6), left); n++;
      }
      loose.instanceCount = n; if (n) for (const g of [looseA.iPos, looseA.iTint, looseA.iQuat, looseA.iData]) { g.clearUpdateRanges(); g.addUpdateRange(0, n * g.itemSize); g.needsUpdate = true; }
    },
  };
}
