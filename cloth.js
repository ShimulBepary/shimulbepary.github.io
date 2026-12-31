// Curtains and a scarf that hang, swing in the wind, can be pulled, and move aside when somebody walks through them.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), { sin, sqrt, max, min, exp } = Math;
export function Cloth(c) {
  const { nu, nv, mesh } = c, w = nu + 1, h = nv + 1, n = w * h, at = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal, P = at.array, H = P.slice(), Q = P.slice(), held = new Uint8Array(n), links = [], into = c.home.clone().invert(), tall = Math.abs(H[1] - H[(n - 1) * 3 + 1]) || 1, swing = 9.8 / tall, p = V(), q = V(), dir = V(); let awake = 0, met = 0, grab = null, phase = H[0] * 7 + c.home.elements[14] * 3;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i; if (c.pin(i / nu, j / nv)) held[o] = 1; for (const [a, b, k] of [[1, 0, 1], [0, 1, 1], [1, 1, 0.5], [-1, 1, 0.5], [2, 0, 0.35], [0, 2, 0.35]]) { const x = i + a, y = j + b; if (x < 0 || x >= w || y >= h) continue; const m = y * w + x; links.push([o, m, Math.hypot(H[o * 3] - H[m * 3], H[o * 3 + 1] - H[m * 3 + 1], H[o * 3 + 2] - H[m * 3 + 2]), k]); } }
  const A = Uint16Array.from(links, (l) => l[0]), B = Uint16Array.from(links, (l) => l[1]), R = Float32Array.from(links, (l) => l[2]), K = Float32Array.from(links, (l) => l[3] * 0.5); at.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage); mesh.geometry.computeBoundingSphere(); mesh.geometry.boundingSphere.radius *= 1.4; mesh.geometry.boundingBox = null;
  return {
    mesh, name: c.name, get awake() { return awake > 0; }, wake() { awake = 1.5; },
    /** Take the cloth at a world point; pull(point) moves the hand; let() opens it. */
    take(point) { p.copy(point).applyMatrix4(into); let best = 1e9, i = 0; for (let k = 0; k < n; k++) { const d = (P[k * 3] - p.x) ** 2 + (P[k * 3 + 1] - p.y) ** 2 + (P[k * 3 + 2] - p.z) ** 2; if (d < best && !held[k]) { best = d; i = k; } } grab = { i, to: p.clone() }; awake = 1.5; }, pull(point) { grab?.to.copy(point).applyMatrix4(into); awake = 1.5; }, let() { grab = null; },
    /** balls: things that push it, [world point, radius]. wind: 0 to 1, blowing into the room. */
    step(dt, time, wind, balls) {
      const near = balls.map(([b, r]) => [q.copy(b).applyMatrix4(into).clone(), r]).filter(([b, r]) => b.z < 0.6 + r && b.x > min(H[0], H[nu * 3]) - 0.3 && b.x < max(H[0], H[nu * 3]) + 0.3); const here = near.reduce((a, [b]) => a + b.x + b.y * 1.3 + b.z * 1.7, 0); if (wind > 0.02 || Math.abs(here - met) > 0.004) { awake = max(awake, 1); met = here; }      // somebody standing still beside it does not keep it moving
       if (awake <= 0) return false; awake -= dt; dt = min(dt, 1 / 40); const drag = exp(-dt * 1.5), g = dt * dt; let most = 0;
      for (let k = 0; k < n; k++) { if (held[k]) continue; const o = k * 3, d = (H[1] - H[o + 1]) / tall, gust = wind * (0.55 + 0.45 * sin(time * 1.1 + phase) * sin(time * 0.37 + phase * 2)) * (1 + 0.5 * sin(time * 3.1 + H[o] * 9 + H[o + 1] * 4)); for (let a = 0; a < 3; a++) { const x = P[o + a], v = (x - Q[o + a]) * drag; Q[o + a] = x; let f = (H[o + a] - x) * swing * (a === 1 ? 2 : 1); if (a === 2) f += gust * 5.2 * d; else if (a === 0) f += gust * 0.9 * d * sin(time * 0.9 + phase); P[o + a] = x + v + f * g; most = max(most, Math.abs(v)); } }
      for (let r = 0; r < 4; r++) {
        for (let l = 0; l < A.length; l++) { const a = A[l] * 3, b = B[l] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], len = sqrt(x * x + y * y + z * z) || 1e-6, s = (len - R[l]) / len * K[l], u = held[A[l]], v = held[B[l]]; if (u && v) continue; const m = u ? 0 : v ? 2 : 1, t = v ? 0 : u ? 2 : 1; P[a] += x * s * m; P[a + 1] += y * s * m; P[a + 2] += z * s * m; P[b] -= x * s * t; P[b + 1] -= y * s * t; P[b + 2] -= z * s * t; }
        if (grab) for (let k = 0; k < n; k++) { if (held[k]) continue; const o = k * 3, i = grab.i * 3, d = Math.hypot(H[o] - H[i], H[o + 1] - H[i + 1]), f = exp(-d * d * 260) * 0.5; if (f > 0.01) { P[o] += (grab.to.x + H[o] - H[i] - P[o]) * f; P[o + 1] += (grab.to.y + H[o + 1] - H[i + 1] - P[o + 1]) * f; P[o + 2] += (grab.to.z + H[o + 2] - H[i + 2] - P[o + 2]) * f; } }
        for (const [b, r] of near) for (let k = 0; k < n; k++) { const o = k * 3, x = P[o] - b.x, y = P[o + 1] - b.y, z = P[o + 2] - b.z, d = x * x + y * y + z * z; if (d < r * r && !held[k]) { const s = r / (sqrt(d) || 1e-6); P[o] = b.x + x * s; P[o + 1] = b.y + y * s; P[o + 2] = b.z + z * s; } }
        for (let k = 0; k < n; k++) if (P[k * 3 + 2] < 0.006) P[k * 3 + 2] = 0.006;
      }
      if (most > 0.00006) awake = max(awake, 0.5);
      const M = nor.array; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 3, l = (j * w + max(0, i - 1)) * 3, r = (j * w + min(nu, i + 1)) * 3, u = (max(0, j - 1) * w + i) * 3, d = (min(nv, j + 1) * w + i) * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[u] - P[d], by = P[u + 1] - P[d + 1], bz = P[u + 2] - P[d + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, s = 1 / (sqrt(x * x + y * y + z * z) || 1); M[o] = x * s; M[o + 1] = y * s; M[o + 2] = z * s; }
      at.needsUpdate = nor.needsUpdate = true; return true;
    },
  };
}
