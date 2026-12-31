// Shimul's nails. Each one is laid on the real skin of its fingertip once, at rest, and then moves with the last bone of the finger, like the skin around it.
import * as THREE from 'three';
import { F, B, N, FINGERS } from './body.js';
import { add, sub, cross, unit, dot } from './rig.js';
import { real } from './light.js';
import { keep } from './kept.js';
const WIDE = { thumb: 1.36, index: 1.06, middle: 1.12, ring: 1.04, pinky: 0.84 }, X = 11, Y = 13, WRIST = [42.7, 89.8, 4.9], inHand = ([b, f, n]) => add(add(add(WRIST, B, b), F, f), N, n), { abs, min, max, hypot, sqrt } = Math, step = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** skin: the skinned shape of the hands. The nails belong into the same parent. */
export function Nails(skin, probe) {
  const n = keep('nails', () => { const g = skin.geometry, P = g.attributes.position, idx = g.index, at = (i) => [P.getX(i), P.getY(i), P.getZ(i)], n3 = idx ? idx.count : P.count, vert = (i) => (idx ? idx.getX(i) : i), I = g.attributes.skinIndex, Wt = g.attributes.skinWeight, pos = [], col = [], on = [], weight = [], tri = [], A = P.array;
  for (const s of [1, -1]) for (const [name, joints] of Object.entries(FINGERS)) {
    const side = ([x, y, z]) => [x * s, y, z], [a, b] = [inHand(joints[2]), inHand(joints[3])], d = unit(sub(b, a)), axis = name === 'thumb' ? unit(add(add(N, B, 0.75), F, -0.35)) : B, up = side(unit(cross(axis, d))), along = side(d), across = unit(cross(side(d), up)), tip = side(b), w = WIDE[name], l = w * 1.22, near = [], far = (i) => (A[i * 3] - tip[0]) ** 2 + (A[i * 3 + 1] - tip[1]) ** 2 + (A[i * 3 + 2] - tip[2]) ** 2;
    for (let i = 0; i < n3; i += 3) if (far(vert(i)) < 4) near.push([at(vert(i)), at(vert(i + 1)), at(vert(i + 2))]);
    let bone = 0, best = 81; for (let i = 0; i < P.count; i++) { const q = far(i); if (q < best) { best = q; let k = 0; for (let j = 1; j < 4; j++) if (Wt.getComponent(i, j) > Wt.getComponent(i, k)) k = j; bone = I.getComponent(i, k); } }
    /** How high the skin is over a place of the nail, measured from the tip along up. */
    const high = (u, v) => { const o = add(add(tip, across, u), along, v); let top = null; for (const [p, q, r] of near) { const e1 = sub(q, p), e2 = sub(r, p), h = cross(up, e2), k = dot(e1, h); if (abs(k) < 1e-9) continue; const t = sub(o, p), m = dot(t, h) / k; if (m < 0 || m > 1) continue; const c = cross(t, e1), n = dot(up, c) / k; if (n < 0 || m + n > 1) continue; const z = dot(e2, c) / k; if (top === null || z > top) top = z; } return top; };
    if (!near.length) continue; const first = pos.length / 3, middle = high(0, -0.35) ?? 0.5;
    for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
      const u = i / (X - 1) * 2 - 1, v = j / (Y - 1), round = v < 0.3 ? sqrt(1 - ((0.3 - v) / 0.3) ** 2 * 0.72) : v > 0.82 ? sqrt(1 - ((v - 0.82) / 0.18) ** 2 * 0.62) : 1, x = u * w / 2 * round, y = (v - 0.80) * l + (v > 0.6 ? -u * u * 0.10 * step(0.6, 1, v) : u * u * 0.10 * (1 - step(0, 0.4, v))), skinAt = high(x, y) ?? middle - 0.35 * abs(u);
      const flat = middle - 0.30 * u * u * w * 0.5 - 0.04 * (v - 0.4) ** 2, edge = max(abs(u) ** 4, 1 - step(0, 0.16, v)), z = max(skinAt, flat - 0.10) + 0.030 - 0.045 * edge + 0.02 * step(0.8, 1, v);      // the plate is stiffer than the skin, and dips under it at the sides and at the root
      pos.push(...add(add(add(tip, across, x), along, y), up, z)); const moon = (1 - step(0.18, 0.30, v + u * u * 0.12)) * 0.5, free = step(0.86, 0.91, v), c = [0.46 + 0.10 * moon + 0.20 * free, 0.265 + 0.11 * moon + 0.24 * free, 0.205 + 0.11 * moon + 0.21 * free], dark = 1 - 0.45 * step(0.80, 1, abs(u)) - 0.35 * (1 - step(0, 0.10, v)); col.push(...c.map((q) => q * dark)); on.push(bone, 0, 0, 0); weight.push(1, 0, 0, 0);
      if (i && j) { const q = first + j * X + i, quad = s > 0 ? [q - X - 1, q - X, q, q - X - 1, q, q - 1] : [q - X - 1, q, q - X, q - X - 1, q - 1, q]; tri.push(...quad); }
    }
  }
  const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); n.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(on, 4)); n.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4)); n.setIndex(tri); n.computeVertexNormals(); return n; });
  const m = new THREE.SkinnedMesh(n, real(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.28, side: THREE.DoubleSide }), { probe })); m.bindMode = skin.bindMode; m.bind(skin.skeleton, skin.bindMatrix); m.frustumCulled = false; m.receiveShadow = true; return m;
}
