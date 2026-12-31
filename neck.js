// Shimul's neck, from a photo: the long muscle from behind the ear to the throat, the soft line of the throat, the hollow at its base. Below the collar it gets thinner, so that it stays inside the sweater in every posture.
import * as THREE from 'three';
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (x, w) => Math.exp(-(x * x) / (2 * w * w)), AXIS = -2.5;
/** How far the skin moves outwards at a point of the head shape, in cm, and how much light the place keeps. o: { k: strength, twist: degrees the chest is turned against the head } */
function neck(x, y, z, o) {
  if (y > -6 || (y > -12.6 && z > 2.6)) return [0, 1];
  const r = Math.hypot(x, z - AXIS), base = step(-9, -16, y), phi = Math.atan2(x, z - AXIS) * 57.3 - o.twist * base; let d = 0, dark = 0;
  for (const s of [-1, 1]) {
    const t = Math.min(1, (-6.5 - y) / 9.6), mid = 108 - 97 * Math.pow(Math.max(0, t), 0.92), off = (phi * s - mid) * r / 57.3, on = step(-8.5, -13, y) * step(-18.5, -16.5, y), pull = s === o.side ? 1.15 : 0.85;
    if (Math.abs(phi * s) > 175) continue; const thin = (0.95 - 0.22 * step(0.55, 1, t)) * (s === o.side ? 1 : 1.3), wide = s === o.side ? 1.1 : 1.45;
    d += pull * on * (0.50 * bell(off, thin) - 0.20 * bell(off + 1.8 * wide, 0.8 * wide) - 0.30 * step(0.35, 0.85, t) * bell(off - 2.0 * wide, 0.95 * wide)); dark += pull * on * (0.34 * bell(off + 1.7 * wide, 0.85 * wide) + 0.38 * step(0.35, 0.85, t) * bell(off - 2.0 * wide, 0.95 * wide));
  }
  const across = phi * r / 57.3; d += 0.40 * bell(across, 0.8) * bell(y + 13.6, 0.85) - 0.56 * bell(across, 0.9) * bell(y + 16.2, 0.95); dark += 0.8 * bell(across, 0.85) * bell(y + 16.2, 0.9);
  return [o.k * d - 1.4 * step(-16.4, -18.4, y), 1 - 0.30 * o.k * Math.min(1, dark)];
}
const HEAD = { chin: 0.15, jaw: 0.065, neck: 0.045 }, NECK = { k: 0.6, twist: -18, side: -1 }, COLLAR = { front: 1.3, back: 0, tight: 0.85 };
/** Shimul's head: a little shorter towards the chin, a slim jaw, and the neck. Changes the shape it is given. */
export function shape(g) {
  const p = g.attributes.position, was = p.array.slice(), a = p.array; g.attributes.color = g.attributes.color.clone();
  for (let i = 0; i < a.length; i += 3) { const y = was[i + 1]; a[i] = was[i] * (1 + HEAD.jaw * Math.min(1, Math.max(0, (-1 - y) / 6)) * step(-15, -8, y) - HEAD.neck * step(-8, -14, y)); a[i + 1] = y + HEAD.chin * Math.max(0, Math.min(-1 - y, 9.5)) * (1 - Math.min(1, Math.max(0, (-13 - y) / 5))); }
  g.setAttribute('normal', new THREE.BufferAttribute(sculpt(g, was, NECK), 3)); return g;
}
/** Moves the points of a shape along the neck and returns normals that lean with the slope of the new skin, so light follows it without ripples from the mesh. was: the points before anything was changed. */
function sculpt(g, was, o) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, out = new Float32Array(p.count * 3), H = 0.2;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [0, 1, 2].map((k) => was[i * 3 + k]), [d, light] = neck(x, y, z, o), r = Math.hypot(x, z - AXIS) || 1, rx = x / r, rz = (z - AXIS) / r, at = (s, t) => neck(x + rz * s, y + t, z - rx * s, o)[0], a = d ? (at(H, 0) - at(-H, 0)) / (2 * H) : 0, b = d ? (at(0, H) - at(0, -H)) / (2 * H) : 0;
    if (d) p.setXYZ(i, p.getX(i) + rx * d, p.getY(i), p.getZ(i) + rz * d); if (light < 1) c.setXYZ(i, c.getX(i) * light, c.getY(i) * light * (0.96 + 0.04 * light), c.getZ(i) * light * (0.94 + 0.06 * light));
    const v = [n.getX(i) - rz * a, n.getY(i) - b, n.getZ(i) + rx * a], l = Math.hypot(...v) || 1; for (let k = 0; k < 3; k++) out[i * 3 + k] = v[k] / l;
  }
  return out;
}
/** Lowers the collar of the sweater, most at the front, and draws it in so it sits on the neck (tight, in cm). */
export function collar(g, o = COLLAR) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i) - 2.4, r = Math.hypot(x, z), f = (z / (r || 1) + 1) / 2; p.setY(i, y - (o.back + (o.front - o.back) * f * f) * step(124, 139, y) * step(19, 9, r)); const k = 1 - (o.tight ?? 0) * step(133.5, 139, y) * step(13, 8, r) / (r || 1); p.setX(i, x * k); p.setZ(i, z * k + 2.4); } p.needsUpdate = true; return g; }
