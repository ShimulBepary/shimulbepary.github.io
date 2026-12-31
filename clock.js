// The clock: four white LED digits that stand free of the wall and light it from behind. It shows the visitor's own time, 12 or 24 hours as their device does; a tap sends it round a whole day and back to now.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const W = 0.112, HH = 0.215, S = 0.0185, GAP = 0.038, ON = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'], AT = [-1.5 * (W + GAP) - 0.022, -0.5 * (W + GAP) - 0.022, 0.5 * (W + GAP) + 0.022, 1.5 * (W + GAP) + 0.022];
// segments: top, top left, top right, middle, bottom left, bottom right, bottom
const SEG = [[0, HH / 2, 1], [-W / 2, HH / 4, 0], [W / 2, HH / 4, 0], [0, 0, 1], [-W / 2, -HH / 4, 0], [W / 2, -HH / 4, 0], [0, -HH / 2, 1]];

const HALF = new Intl.DateTimeFormat([], { hour: 'numeric' }).resolvedOptions().hour12 ?? true, two = (n) => String(n).padStart(2, '0');
/** Four digits for a minute of the day (0 to 1439). */
export const digits = (minute, half = HALF) => { const h = Math.floor(minute / 60); return two(half ? h % 12 || 12 : h) + two(minute % 60); };

export function Clock(calm) {
  const group = new THREE.Group(), wide = new THREE.InstancedMesh(new RoundedBoxGeometry(W - S * 0.75, S, 0.015, 3, 0.0072), new THREE.MeshBasicMaterial(), 12), tall = new THREE.InstancedMesh(new RoundedBoxGeometry(S, HH / 2 - S * 0.75, 0.015, 3, 0.0072), new THREE.MeshBasicMaterial(), 16), dots = new THREE.InstancedMesh(new RoundedBoxGeometry(S, S, 0.015, 3, 0.0072), new THREE.MeshBasicMaterial(), 2), m = new THREE.Matrix4(), all = [];
  AT.forEach((x, d) => SEG.forEach(([a, b, flat], s) => { const mesh = flat ? wide : tall, i = (flat ? all.filter((q) => q.mesh === wide) : all.filter((q) => q.mesh === tall)).length; mesh.setMatrixAt(i, m.setPosition(x + a, b, 0.032)); all.push({ mesh, i, d, s, x: x + a, y: b, flat, k: 0, to: 0 }); })); [HH * 0.21, -HH * 0.21].forEach((y, i) => { dots.setMatrixAt(i, m.setPosition(0, y, 0.032)); all.push({ mesh: dots, i, d: 4, s: 0, x: 0, y, k: 0, to: 1 }); });
  // the light on the wall behind: every lit piece adds its own, worked out exactly so that it fades without rings
  const lit = { bar: { value: all.map((q) => new THREE.Vector4(q.x, q.y, q.flat ? W * 0.42 : S * 0.4, q.flat || q.d === 4 ? S * 0.4 : HH * 0.21)) }, k: { value: new Float32Array(all.length) } }, halo = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1), new THREE.ShaderMaterial({ uniforms: lit, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 p; uniform vec4 bar[${all.length}]; uniform float k[${all.length}]; void main() { float s = 0.; for (int i = 0; i < ${all.length}; i++) { float d = length(max(abs(p - bar[i].xy) - bar[i].zw, 0.)); s += k[i] * (.26 * exp(-d * 60.) + .026 * exp(-d * 12.)); } vec2 e = smoothstep(vec2(.85, .55), vec2(.40, .20), abs(p)); gl_FragColor = vec4(vec3(1., .96, .90) * s * e.x * e.y, 1.); }` })); halo.position.z = 0.004;
  group.add(halo, wide, tall, dots); const colour = new THREE.Color(); let race = 0, shown = ''; const say = (t) => { if (t === shown) return; shown = t; for (const q of all) if (q.d < 4) q.to = +ON[+t[q.d]][q.s]; }, today = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }; say(digits(today()));
  return {
    group, digits: [wide, tall, dots], level: 1, /** 1, or less while the big words stand in front of it. */ dim: 1, get text() { return `${shown.slice(0, 2)}:${shown.slice(2)}`; }, get racing() { return race > 0; }, race() { if (race > 0) return false; race = 1; return true; },
    step(dt) {
      race = Math.max(0, race - dt / 2.6); const e = calm ? 0 : race * race * (3 - 2 * race), t = today(); say(digits(Math.round(t - e * 1440 + 1440) % 1440));
      const blink = calm || race > 0 || Date.now() % 1000 < 500 ? 1 : 0.12; let moved = false, sum = 0;
      for (const [n, q] of all.entries()) { const to = q.d === 4 ? blink : q.to, k = q.k + (to - q.k) * (1 - Math.exp(-dt * 26)); if (Math.abs(k - q.k) > 0.002) moved = true; q.k = k; lit.k.value[n] = k * this.dim; sum += k * (q.d < 4 ? 1 : 0.3); q.mesh.setColorAt(q.i, colour.setRGB(0.014 + 1.5 * k * this.dim, 0.015 + 1.45 * k * this.dim, 0.017 + 1.38 * k * this.dim)); } this.level = sum / 16.6;
      if (moved) for (const x of [wide, tall, dots]) x.instanceColor.needsUpdate = true;
    },
  };
}
