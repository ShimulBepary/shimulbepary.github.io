// The motion demonstration: Shimul's jump written into the air. Every limb leaves the surface it moved through, a line for each pose on the music's
// grid, and a bright path for hands and feet, as in the first photographs of movement. Next to it: the real curves of the jump.
import * as THREE from 'three';
const { min, max } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), LONG = 420, CHAINS = [['armL', 'foreL', 'handL'], ['armR', 'foreR', 'handR'], ['thighL', 'shinL', 'footL'], ['thighR', 'shinR', 'footR'], ['pelvis', 'chest', 'neck']], HUES = [[1, 0.62, 0.22], [1, 0.62, 0.22], [0.36, 0.58, 1], [0.36, 0.58, 1], [0.95, 0.92, 0.82]], JOINTS = CHAINS.flat(), N = JOINTS.length;
/** GLSL: light that is added to the picture and stays over the numbers. The fourth number says how strong it is, in whole steps, because its fraction says who is Shimul (matrix.js). Needs premultipliedAlpha. */
export const SHINE = 'vec4 shine(vec3 c) { return vec4(c, floor(.5 + 12. * max(c.r, max(c.g, c.b)))); }\n';
export function Trace() {
  const g = new THREE.BufferGeometry(), at = new Float32Array(LONG * N * 3), when = new Float32Array(LONG * N), along = new Float32Array(LONG * N), hue = new Float32Array(LONG * N * 3), index = [];
  for (let i = 0; i < LONG; i++) for (let j = 0; j < N; j++) { along[i * N + j] = (j % 3) / 2; hue.set(HUES[j / 3 | 0], (i * N + j) * 3); if (i && j % 3) { const a = (i - 1) * N + j - 1, b = a + 1, c = i * N + j - 1, d = c + 1; index.push(a, b, c, b, d, c); } }
  for (const [k, a, s] of [['position', at, 3], ['when', when, 1], ['along', along, 1], ['hue', hue, 3]]) g.setAttribute(k, new THREE.BufferAttribute(a, s)); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.when.setUsage(THREE.DynamicDrawUsage); g.setIndex(index); g.setDrawRange(0, 0);
  const u = { now: { value: 0 }, k: { value: 0 } }, mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, premultipliedAlpha: true, vertexShader: 'attribute float when, along; attribute vec3 hue; varying float w, s; varying vec3 h; void main() { w = when; s = along; h = hue; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: SHINE + 'uniform float now, k; varying float w, s; varying vec3 h; float line(float x, float wide) { return 1. - smoothstep(wide - .5, wide + .5, abs(fract(x + .5) - .5) / max(fwidth(x), 1e-5)); } void main() { float age = now - w, new_ = exp(-age * 9.), pose = line(w * 24., .7), path = 1. - smoothstep(.6, 1.6, (1. - s) / max(fwidth(s), 1e-5)); vec3 c = h * (.008 + .05 * s * s * s + .10 * new_ + pose * (.05 + .45 * s * s + .6 * new_)) + mix(h, vec3(1.), .5) * path * (1.6 + 2. * new_); gl_FragColor = shine(c * k); }' })); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false;
  let n = 0, log = [], last = null; const v = new THREE.Vector3(), lerp = (a, b, k) => a + (b - a) * k;
  return {
    mesh, now: [0, 0], start() { n = 0; log = []; last = null; }, get log() { return log; },
    /** Adds how Shimul stands at bar b. root: { y, spin } of the jump. */
    add(rig, matrix, b, root) {
      this.now = [Math.max(0, root.y), Math.max(0, root.spin ?? 0)]; if (last && b - last.b < 0.004) return; const c = matrix.elements, spin = root.spin ?? 0, S = Math.sin(spin), C = Math.cos(spin), now = { b, spin, c: [c[12], c[14]], p: JOINTS.map((name) => { v.set(...rig.p[rig.id[name]]).applyMatrix4(matrix); const x = v.x - c[12], z = v.z - c[14]; return [x * C - z * S, v.y, x * S + z * C]; }) };
      // between two pictures the turn goes on: the curve stays round on a slow computer too
      const from = last ?? now, steps = last ? clamp(Math.ceil(Math.abs(spin - from.spin) / 0.10), 1, 14) : 1; for (let i = 1; i <= steps && n < LONG; i++, n++) { const k = i / steps, a = lerp(from.spin, spin, k), s = Math.sin(a), o = Math.cos(a); now.p.forEach((q, j) => { const w = from.p[j], x = lerp(w[0], q[0], k), z = lerp(w[2], q[2], k); at.set([lerp(from.c[0], now.c[0], k) + x * o + z * s, lerp(w[1], q[1], k), lerp(from.c[1], now.c[1], k) - x * s + z * o], (n * N + j) * 3); when[n * N + j] = lerp(from.b, b, k); }); }
      last = now; log.push([b, max(0, root.y), max(0, spin)]); g.attributes.position.needsUpdate = g.attributes.when.needsUpdate = true; g.setDrawRange(0, max(0, n - 1) * (N - 5) * 6); },
    show(b, k) { u.now.value = b; u.k.value = k; mesh.visible = k > 0.003 && n > 1; },
    /** The curves, as they are being made: height and turn over one bar. x, y, w, h: where. */
    graph(c, x, y, w, h, b0, b, k) {
      c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(10,14,24,.80)'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(243,234,214,.16)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= 16; i++) { const a = x + 14 + (w - 28) * i / 16; c.moveTo(a, y + 26); c.lineTo(a, y + h - 12 + (i % 4 ? -4 : 0)); } c.stroke();
      const X = (t) => x + 14 + (w - 28) * clamp(t - b0), base = y + h - 14, tall = h - 46, tops = [max(40, ...log.map((l) => l[1])), Math.PI * 4]; c.font = '500 11px "JetBrains Mono", monospace'; c.textBaseline = 'middle';
      [['#ffd66e', 1, 'height'], ['#8fb0ff', 2, 'turn']].forEach(([colour, i, name], row) => { c.strokeStyle = c.fillStyle = colour; c.lineWidth = 2; c.beginPath(); log.forEach((l, j) => c[j ? 'lineTo' : 'moveTo'](X(l[0]), base - tall * l[i] / tops[row])); c.stroke(); const l = log.at(-1); if (l) { c.beginPath(); c.arc(X(l[0]), base - tall * l[i] / tops[row], 3.5, 0, 7); c.fill(); c.textAlign = row ? 'right' : 'left'; c.fillText(`${name} ${row ? Math.round(this.now[1] * 180 / Math.PI) + '°' : Math.round(this.now[0]) + ' cm'}`, row ? x + w - 14 : x + 14, y + 14); }
        for (let q = 0; q <= 16; q += 2) { const t = b0 + q / 16, p = log.findIndex((m) => m[0] >= t); if (p < 0 || t > b) continue; const a = X(t), d = base - tall * log[p][i] / tops[row]; c.fillStyle = '#0a0e18'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(a, d - 4.5); c.lineTo(a + 4.5, d); c.lineTo(a, d + 4.5); c.lineTo(a - 4.5, d); c.closePath(); c.fill(); c.stroke(); c.fillStyle = colour; } });
      c.strokeStyle = '#f3ead6'; c.lineWidth = 1; c.beginPath(); c.moveTo(X(b), y + 24); c.lineTo(X(b), y + h - 8); c.stroke(); c.restore();
    },
  };
}
