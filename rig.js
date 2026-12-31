// Bones, without a library: used by the page and by the sculpting tools. A bone knows where it sits at rest; its turn is measured from rest.
const { sin, cos, hypot, sqrt, max, min } = Math;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** Turns are [x, y, z, w]. */
export const about = (axis, angle) => { const s = sin(angle / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, cos(angle / 2)]; }, times = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], back = (q) => [-q[0], -q[1], -q[2], q[3]];
export const rot = (q, v) => { const t = cross(q, v).map((c) => c * 2), u = cross(q, t); return [v[0] + q[3] * t[0] + u[0], v[1] + q[3] * t[1] + u[1], v[2] + q[3] * t[2] + u[2]]; };
export const between = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * s - v) * k), l = hypot(...q); return q.map((v) => v / l); };
/** Pitch (nodding forward is positive), yaw, roll. */
export const euler = ([p, y, r]) => times(about([0, 1, 0], y), times(about([1, 0, 0], p), about([0, 0, 1], r)));
/** The turn whose x, y and z axes are these. */
const axes = (x, y, z) => { const t = x[0] + y[1] + z[2]; let q; if (t > 0) { const s = sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } else if (x[0] > y[1] && x[0] > z[2]) { const s = sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } else if (y[1] > z[2]) { const s = sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } else { const s = sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; } return q; };
const frame = (d, n) => { const x = unit(d), z = unit(cross(x, n)), y = cross(z, x); return axes(x, y, z); };
/** The turn that brings direction d0 to d and, as well as it can, n0 to n. */
export const aim = (d0, n0, d, n) => times(frame(d, n), back(frame(d0, n0)));

/** bones: { name: [parent, [x, y, z]] }, parents first. */
export function Rig(bones) {
  const names = Object.keys(bones), rest = names.map((n) => bones[n][1]), parent = names.map((n) => names.indexOf(bones[n][0])), p = rest.map((r) => [...r]), q = rest.map(() => [0, 0, 0, 1]), id = Object.fromEntries(names.map((n, i) => [n, i]));
  const rig = {
    names, rest, parent, p, q, id,
    /** Where a point given at rest is now, when it belongs to bone i. */
    at: (i, x) => add(p[i], rot(q[i], sub(x, rest[i]))),
    /** Sets the turn of a bone; its place follows from its parent. */
    turn(n, t) { const i = id[n], a = parent[i]; if (a >= 0) p[i] = rig.at(a, rest[i]); q[i] = t; return i; },
    /** Two bones (a, b) that end in a joint c: reach for a place, bending towards pole. pole0 is the same direction at rest. */
    reach(a, b, c, to, pole, pole0) {
      const [i, j, k] = [id[a], id[b], id[c]], A = (p[i] = rig.at(parent[i], rest[i])), l1 = len(sub(rest[j], rest[i])), l2 = len(sub(rest[k], rest[j])), way = sub(to, A), d = min(l1 + l2 - 0.05, max(Math.abs(l1 - l2) + 0.05, len(way))), u = unit(way), side = unit(sub(pole, u.map((v) => v * dot(pole, u)))), h = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = sqrt(max(0, l1 * l1 - h * h));
      const B = add(add(A, u, h), side, out), C = add(A, u, d), n = cross(u, side), u0 = unit(sub(rest[k], rest[i])), n0 = cross(u0, unit(sub(pole0, u0.map((v) => v * dot(pole0, u0)))));
      q[i] = aim(sub(rest[j], rest[i]), n0, sub(B, A), n); p[j] = B; q[j] = aim(sub(rest[k], rest[j]), n0, sub(C, B), n); p[k] = C; return n;
    },
  }; return rig;
}
/** One set of numbers between two others: works on numbers, lists and sets of lists. */
export const mixed = (a, b, k) => (typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => mixed(v, b[i], k)) : Object.fromEntries(Object.keys(a).map((n) => [n, mixed(a[n], b[n] ?? a[n], k)])));
