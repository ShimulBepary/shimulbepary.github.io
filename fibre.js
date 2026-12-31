// Fibre optics: bundles of thin glass strands that leave the things in the room, plug into Shimul's back and open behind them like wings.
// Light runs through each strand and comes out at its tip. The whole shape is worked out on the graphics chip from a few numbers per picture.
import * as THREE from 'three';
import { SHINE } from './trace.js';
const V = (...a) => new THREE.Vector3(...a), { sin, cos, PI, sqrt } = Math;
/** How much of a strand lies between the thing and the plug. */
export const PLUG = 0.7;

const SHAPE = `
  attribute vec4 seed, tip; attribute float which; attribute vec3 hue;
  uniform vec3 A[5], X[5], B[5], plug, right, up, rear, drag; uniform float grow[5], lit[5], open, time; uniform vec4 at[5], hard[5], finger; uniform vec2 px;
  vec3 way(float u) { vec3 p;
    int b = int(which + .5); vec3 a = A[b] + X[b] * (seed.x * 2. - 1.);
    if (u <= ${PLUG.toFixed(2)}) {
      float s = u / ${PLUG.toFixed(2)}, q = 1. - s; vec3 c = plug + rear * .40 - vec3(0., .30, 0.), p = q * q * q * a + 3. * q * q * s * B[b] + 3. * q * s * s * c + s * s * s * plug, t = normalize(q * q * (B[b] - a) + 2. * q * s * (c - B[b]) + s * s * (plug - c) + 1e-4), n = normalize(cross(t, vec3(.02, 1., .01))), m = cross(t, n);
      float turn = seed.y * 6.2832 + s * 8., r = .034 * sqrt(seed.z) * (1. - .7 * s);
      p += (n * cos(turn) + m * sin(turn)) * r + (n * sin(s * 7. + seed.w * 6.28 + time * .6) + m * cos(s * 5. + seed.y * 6.28 + time * .5)) * .030 * sin(3.1416 * s); p.y = max(p.y, .02 + .012 * seed.z); return p;
    }
    float q = (u - ${PLUG.toFixed(2)}) / ${(1 - PLUG).toFixed(2)}, L = tip.w * open, l = 1. - q, side = sign(tip.x); vec3 far = plug + (right * tip.x + up * tip.y + rear * tip.z) * L, bow = plug + (up * .62 + rear * .30 + right * side * .20) * L;
    far += drag * (.5 + seed.w) + vec3(sin(time * 1.1 + seed.x * 40.), cos(time * .9 + seed.y * 40.), sin(time * .8 + seed.z * 40.)) * .012 * open; vec3 to = finger.xyz - far; far += to * exp(-dot(to, to) * 26.) * .55 * finger.w;
    return l * l * plug + 2. * l * q * bow + q * q * far;
  }`;

export function Fibres({ small }) {
  const STRANDS = small ? 26 : 46, S = small ? 34 : 52, n = STRANDS * 5, group = new THREE.Group(), seed = new Float32Array(n * 4), tip = new Float32Array(n * 4), which = new Float32Array(n), hue = new Float32Array(n * 3); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, c = new THREE.Color();
  const HUES = [[0xa9c4ff], [0x5f90ff], [0xffd9a0], [0xbcd0ff], [0xf01836, 0x10c050, 0xffc920, 0x3a68ff, 0xff7a14, 0xdfe6ff]];      // the name, the monitor, the clock, the window, the cube
  for (let i = 0; i < n; i++) {
    const b = i % 5, side = (i / 5 | 0) % 2 ? 1 : -1, a = 0.30 + 1.62 * rnd(), long = (0.70 + 0.34 * sin(a * 1.5)) * (0.72 + 0.36 * sqrt(rnd()));      // a: from nearly straight up to a little below the shoulder; the upper strands are the long ones, like feathers
    seed.set([rnd(), rnd(), rnd(), rnd()], i * 4); tip.set([side * sin(a), cos(a) + 0.10, 0.10 + 0.34 * rnd(), long], i * 4); which[i] = b; c.set(HUES[b][(rnd() * HUES[b].length) | 0]); hue.set([c.r, c.g, c.b], i * 3);
  }
  const u = { A: { value: [] }, X: { value: [] }, B: { value: [] }, plug: { value: V() }, right: { value: V(1, 0, 0) }, up: { value: V(0, 1, 0) }, rear: { value: V(0, 0, -1) }, drag: { value: V() }, grow: { value: [0, 0, 0, 0, 0] }, lit: { value: [0, 0, 0, 0, 0] }, open: { value: 0 }, time: { value: 0 }, at: { value: Array.from({ length: 5 }, () => new THREE.Vector4(-9, -9, -9, -9)) }, hard: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, finger: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2(1, 1) } };
  const mesh = (geo, vertexShader, fragmentShader) => { const g = new THREE.InstancedBufferGeometry(); g.instanceCount = n; for (const [k, a, s] of [['seed', seed, 4], ['tip', tip, 4], ['which', which, 1], ['hue', hue, 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); g.setAttribute('position', new THREE.Float32BufferAttribute(geo.at, 3)); g.setIndex(geo.index); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SHAPE + vertexShader, fragmentShader: SHINE + fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 5; group.add(m); return m; };
  // a strand: a flat band that always faces the eye, never thinner than a pixel (then it gets fainter instead)
  const band = { at: [], index: [] }; for (let i = 0; i <= S; i++) band.at.push(i / S, -1, 0, i / S, 1, 0); for (let i = 0; i < S; i++) band.index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  mesh(band, `varying float vU, vS, vThin; varying vec3 vHue; flat varying vec4 vAt, vHard; flat varying vec2 vGrow;
    void main() { int b = int(which + .5); float g = grow[b], u = position.x * g, e = u < g - .01 ? .008 : -.008; vec3 p = way(u); vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.), d = projectionMatrix * viewMatrix * vec4(way(u + e), 1.); vec2 t = (d.xy / d.w - c.xy / c.w) * sign(e) / px; t = normalize(t + 1e-5);
      float R = .00105 * projectionMatrix[1][1] / px.y / max(.05, c.w), w = max(.75, R); vThin = min(1., R / w); c.xy += vec2(-t.y, t.x) * position.y * (w + .6) * px * c.w; vU = u; vS = position.y * (w + .6) / w; vHue = hue; vAt = at[b]; vHard = hard[b] * (.55 + .9 * seed.w); vGrow = vec2(g, lit[b] * (.35 + seed.z)); gl_Position = c; }`,
    `varying float vU, vS, vThin; varying vec3 vHue; flat varying vec4 vAt, vHard; flat varying vec2 vGrow;
    void main() { vec4 d = vAt - vU, k = mix(exp(-d * d * 7000.), exp(-max(d, 0.) * 11.), step(0., d)) * vHard; float x = dot(k, vec4(1.)) + .8 * exp(-(vGrow.x - vU) * 40.) * step(vGrow.x, .995), q = max(0., (vU - ${PLUG.toFixed(2)}) / ${(1 - PLUG).toFixed(2)}); x += vGrow.y * q * q * .55; float body = 1. - smoothstep(.4, 1., abs(vS));
      gl_FragColor = shine((vHue * (.035 + x * 1.5) + vec3(.8, .9, 1.) * x * x * .35) * body * vThin); }`);
  // its tip: a small round light, brighter each time some arrives
  mesh({ at: [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], index: [0, 1, 2, 0, 2, 3] }, `varying vec2 vC; varying vec3 vHue; varying float vK;
    void main() { int b = int(which + .5); float g = grow[b], out_ = smoothstep(${PLUG.toFixed(2)}, 1., g), l = lit[b]; vec4 c = projectionMatrix * viewMatrix * vec4(way(g), 1.); float R = (.0042 + .0050 * seed.z + .0035 * min(l, 2.)) * projectionMatrix[1][1] / px.y / max(.08, c.w), w = max(1.6, R); vK = min(1., R / w) * step(.004, g) * mix(1.1, .32 + l * (.5 + 1.1 * seed.x) + .22 * sin(time * (1. + seed.y * 2.) + seed.w * 40.), out_); vC = position.xy; vHue = hue; c.xy += position.xy * w * px * c.w; gl_Position = c; }`,
    'varying vec2 vC; varying vec3 vHue; varying float vK; void main() { float r = dot(vC, vC), k = max(0., 1. - r); k *= k; gl_FragColor = shine((vHue * 2.2 + vec3(1.3) * k * k) * k * max(0., vK) * 1.6); }');
  group.visible = false; return { group, u };
}
