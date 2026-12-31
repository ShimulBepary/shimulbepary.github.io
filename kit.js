// A small workshop: makes boxes with softened edges, turned pots, tubes, cloth and cushions, and joins everything of one material into
// one object. Things that can be moved stay separate, each with the solid shapes that the physics needs. The same input always gives the same points in the same order, because the traced light is stored per point.
import * as THREE from 'three';
export const Random = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const V = (...a) => new THREE.Vector3(...a), lines = (a, b, cell, more = []) => { const n = Math.max(1, Math.round((b - a) / cell)), l = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); for (const m of more) if (m > a && m < b) l.push(m); return l.sort((p, q) => p - q).filter((p, i, o) => !i || p - o[i - 1] > 1e-5); };

export function Kit() {
  const bins = new Map(), stack = [new THREE.Matrix4()], c = new THREE.Color(), items = [], solids = [], cloths = [], place = (at, rot) => stack.at(-1).clone().multiply(new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(Array.isArray(rot) ? rot : [0, rot, 0]), 'YXZ')), V(1, 1, 1))); let now = null;
  const hard = (m, shape) => { const p = V(), q = new THREE.Quaternion(); m.decompose(p, q, V()); (now?.shapes ?? solids).push({ at: p.toArray(), turn: q.toArray(), ...shape }); };
  const kit = {
    /** Adds a geometry. color: hex, or a function (x, y, z) => hex-free [r, g, b]. */
    put(mat, g, { color = 0xffffff, rough = 0.7, at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], uv = 1, solid = false, body = null } = {}) {
      const m = stack.at(-1).clone().multiply(new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), V(...(Array.isArray(scale) ? scale : [scale, scale, scale])))); if (solid && solid !== 'hull') hard(m, solid); g.applyMatrix4(m); if (solid === 'hull') hard(new THREE.Matrix4(), { hull: (body?.applyMatrix4(m) ?? g).attributes.position.array.slice() }); const n = g.attributes.position.count, col = new Uint16Array(n * 4); c.set(color); for (let i = 0; i < n; i++) { col[i * 4] = c.r * 65535; col[i * 4 + 1] = c.g * 65535; col[i * 4 + 2] = c.b * 65535; col[i * 4 + 3] = rough * 65535; }
      if (uv !== 1) { const a = g.attributes.uv.array; for (let i = 0; i < a.length; i++) a[i] *= uv; } const to = now?.bins ?? bins; if (!to.has(mat)) to.set(mat, []); to.get(mat).push({ g, col }); return g;
    },
    /** Everything added inside fn is placed relative to this point and turned by rot (around y, or [x, y, z]). */
    frame(at, rot, fn) { stack.push(place(at, rot)); fn(); stack.pop(); },
    /** A thing that can move: what fn adds belongs to it, measured from its own origin. */
    item(name, at, rot, fn, o = {}) { const it = { name, home: place(at, rot), bins: new Map(), shapes: [], ...o }, keep = stack.splice(0, stack.length, new THREE.Matrix4()), was = now; now = it; fn(); now = was; stack.splice(0, 1, ...keep); items.push(it); return it; },
    /** Same, for parts that are written in room coordinates. */
    itemAt(name, at, fn, o) { return kit.item(name, at, 0, () => kit.frame(at.map((v) => -v), 0, fn), o); },
    /** Cloth: f(u, v) is how it hangs, pin(u, v) says where it is held. */
    cloth(name, mat, nu, nv, f, o) { cloths.push({ name, mat, nu, nv, f, home: stack.at(-1).clone(), ...o }); },
    /** Solid but not visible. */
    solid([x0, x1, y0, y1, z0, z1]) { hard(place([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], 0), { half: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] }); },
    /** Box from x0 to x1, y0 to y1, z0 to z1 with softened edges; the grain runs along its longest side. */
    box(mat, [x0, x1, y0, y1, z0, z1], o = {}) {
      const s = [x1 - x0, y1 - y0, z1 - z0], r = Math.min(o.r ?? 0.003, ...s.map((v) => v / 2.02)), cell = o.cell ?? 0.09, long = s.indexOf(Math.max(...s)), shift = [Math.abs(x0 * 7.13 + y0 * 3.7) % 1, Math.abs(z0 * 5.31 + y1 * 9.1) % 1], pos = [], nor = [], uv = [], idx = [], soft = o.soft ? [0.38, 0.72] : [];
      const cut = s.map((v) => { const h = v / 2, i = h - r; return [-h, ...soft.map((k) => -h + r * k), ...lines(-i, i, cell), ...soft.map((k) => h - r * k).reverse(), h]; });
      for (let ax = 0; ax < 3; ax++) for (const sgn of [-1, 1]) { const a = (ax + 1) % 3, b = (ax + 2) % 3, base = pos.length / 3, A = cut[a], B = cut[b], [gu, gv] = a === long ? [a, b] : b === long ? [b, a] : [a, b]; for (const q of B) for (const p of A) { const e = [0, 0, 0], k = [0, 0, 0]; e[ax] = sgn * s[ax] / 2; e[a] = p; e[b] = q; for (let i = 0; i < 3; i++) k[i] = Math.max(-s[i] / 2 + r, Math.min(s[i] / 2 - r, e[i])); const d = e.map((v, i) => v - k[i]), l = Math.hypot(...d) || 1; pos.push(...k.map((v, i) => v + d[i] / l * r)); nor.push(...d.map((v) => v / l)); uv.push(e[gu] + shift[0], e[gv] + shift[1]); } for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < A.length - 1; i++) { const n = base + j * A.length + i, t = [n, n + 1, n + A.length, n + 1, n + A.length + 1, n + A.length]; if (sgn < 0) t.reverse(); idx.push(...t); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return kit.put(mat, g, { solid: Math.max(...s) > 0.022 && mat !== 'art' && { half: s.map((v) => v / 2) }, ...o, at: [(x0 + x1) / 2 + (o.at?.[0] ?? 0), (y0 + y1) / 2 + (o.at?.[1] ?? 0), (z0 + z1) / 2 + (o.at?.[2] ?? 0)] });
    },
    /** Flat wall with openings. axis: the direction it faces; dir: +1 or -1. */
    wall(mat, axis, at, dir, [u0, u1], [v0, v1], { holes = [], cell = 0.08, ...o } = {}) {
      const A = lines(u0, u1, cell, holes.flatMap((h) => [h[0], h[1]])), B = lines(v0, v1, cell, holes.flatMap((h) => [h[2], h[3]])), pos = [], nor = [], uv = [], idx = []; for (const q of B) for (const p of A) { pos.push(...(axis === 'x' ? [at, q, p] : axis === 'y' ? [p, at, q] : [p, q, at])); nor.push(axis === 'x' ? dir : 0, axis === 'y' ? dir : 0, axis === 'z' ? dir : 0); uv.push(p, q); }
      const turn = axis === 'z' ? dir > 0 : dir < 0; for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < A.length - 1; i++) { const x = (A[i] + A[i + 1]) / 2, y = (B[j] + B[j + 1]) / 2; if (holes.some((h) => x > h[0] && x < h[1] && y > h[2] && y < h[3])) continue; const n = j * A.length + i, t = [n, n + 1, n + A.length, n + 1, n + A.length + 1, n + A.length]; idx.push(...(turn ? t : t.reverse())); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return kit.put(mat, g, o);
    },
    /** Something turned on a wheel: profile of [radius, height]. Corners get a small bevel. */
    turn(mat, profile, o = {}) { const p = profile.map((q) => new THREE.Vector2(...q)), out = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1].distanceTo(p[i]), b = p[i].distanceTo(p[i + 1]), k = Math.min(0.002, a * 0.3, b * 0.3); out.push(p[i].clone().lerp(p[i - 1], k / a), p[i].clone().lerp(p[i + 1], k / b)); } out.push(p.at(-1)); const g = new THREE.LatheGeometry(out, o.seg ?? 32); return kit.put(mat, g, { solid: 'hull', body: new THREE.LatheGeometry(p, 12), ...o }); },      // body: a plain 12-sided shape for the physics; with every point of the round one things never come to rest

    tube(mat, points, r, o = {}) { return kit.put(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p)), !!o.closed, 'catmullrom', o.tension ?? 0.5), o.seg ?? points.length * 6, r, o.sides ?? 8, !!o.closed), o); },
    /** Any surface from f(u, v) with u and v from 0 to 1; size is what one sheet measures, for the weave. */
    sheet(mat, nu, nv, f, o = {}) { return kit.put(mat, kit.sheetShape(nu, nv, f, o), o); },
    sheetShape(nu, nv, f, { size = [1, 1], back } = {}) { const pos = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu * size[0], j / nv * size[1]); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const n = j * (nu + 1) + i, t = [n, n + 1, n + nu + 1, n + 1, n + nu + 2, n + nu + 1]; idx.push(...(back ? t.reverse() : t)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; },
    /** A filled cushion, w by h, d thick, lying flat. */
    pillow(mat, w, h, d, o = {}) { const s = o.seed ?? 1, N = o.n ?? 22, f = (side) => (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, e = Math.max(0, (1 - Math.abs(a) ** 2.8) * (1 - Math.abs(b) ** 2.8)) ** 0.48, k = 1 - 0.07 * (1 - Math.abs(a) ** 2) * b * b - 0.0, q = 1 - 0.07 * (1 - Math.abs(b) ** 2) * a * a, crease = 0.10 * Math.sin(a * 9 + s * 3 + b * 4) * Math.sin(b * 8 - a * 3 + s) * (Math.abs(a * b) ** 0.5) + 0.05 * Math.sin(a * 17 + b * 13 + s * 5) * e; return [a * w / 2 * q, side * d / 2 * e * (1 + crease - 0.10 * Math.exp(-(a * a + b * b) * 5)), b * h / 2 * k]; }; const { seed, n, ...more } = o, r = d * 0.24; hard(stack.at(-1), { half: [w * 0.45 - r, d * 0.36 - r, h * 0.45 - r], round: r }); kit.sheet(mat, N, N, f(1), { ...more, size: [w, h], back: true }); kit.sheet(mat, N, N, f(-1), { ...more, size: [w, h] }); },
    /** fixed: one object per material; items: the same for every thing that moves, with home and shapes; solids: what stands still. */
    finish() { return { fixed: join(bins), items: items.map(({ bins: b, ...it }) => ({ ...it, geo: join(b) })), solids, cloths }; },
  };
  return kit;
}
function join(bins) {
      const out = {}; for (const [name, list] of [...bins].sort(([a], [b]) => (a < b ? -1 : 1))) { let n = 0, t = 0; for (const { g } of list) { n += g.attributes.position.count; t += g.index.count; } const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), col = new Uint16Array(n * 4), idx = new Uint32Array(t); let a = 0, b = 0;
        for (const { g, col: q } of list) { const m = g.attributes.position.count, N = g.attributes.normal; pos.set(g.attributes.position.array, a * 3); uv.set(g.attributes.uv.array, a * 2); col.set(q, a * 4); for (let i = 0; i < m; i++) { nor[(a + i) * 4] = Math.round(N.getX(i) * 127); nor[(a + i) * 4 + 1] = Math.round(N.getY(i) * 127); nor[(a + i) * 4 + 2] = Math.round(N.getZ(i) * 127); } const I = g.index.array; for (let i = 0; i < I.length; i++) idx[b + i] = I[i] + a; a += m; b += I.length; g.dispose(); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); out[name] = g; } return out;
}
