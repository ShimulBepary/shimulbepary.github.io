// Moving through the room: drag to look, tap the floor or use the keys to walk. Everything eases, nothing jumps.
import * as THREE from 'three';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function Walk(camera, { start, look, bounds, blocks, gates, calm }) {
  const EYE = 1.46, aim = { x: start[0], z: start[1], yaw: 0, pitch: 0 }, at = {}, v = { x: 0, z: 0, yaw: 0, pitch: 0 }, keys = new Set(), pad = [0, 0]; let bob = 0, tilt = [0, 0], moved = 0, route = [], shown = null;
  const facing = ([x, y, z], from = aim) => { const dx = x - from.x, dz = z - from.z; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(y - EYE, Math.hypot(dx, dz)) }; };
  Object.assign(aim, facing(look)); Object.assign(at, aim);
  // keep out of walls and furniture: slide along them
  const free = (p) => {
    const lim = bounds(p);
    for (const b of blocks) {
      if (b.r) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 0.001; if (d < b.r) { p.x = b.x + dx / d * b.r; p.z = b.z + dz / d * b.r; } }
      else if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) { const out = [[p.x - b.x0, 'x', b.x0], [b.x1 - p.x, 'x', b.x1], [p.z - b.z0, 'z', b.z0], [b.z1 - p.z, 'z', b.z1]].filter(([, k, to]) => to > lim[k][0] && to < lim[k][1]).sort((m, n) => m[0] - n[0])[0]; if (out) p[out[1]] = out[2]; }
    }
    p.x = clamp(p.x, ...lim.x); p.z = clamp(p.z, ...lim.z);
    for (const b of blocks) if (b.r && Math.hypot(p.x - b.x, p.z - b.z) < b.r - 0.001) p.z = b.z + Math.sqrt(b.r ** 2 - (p.x - b.x) ** 2);
  };
  const ease = (k, dt, time) => { const w = 2 / (calm ? time * 0.2 : time), x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = at[k] - aim[k], n = (v[k] + w * d) * dt; v[k] = (v[k] - w * n) * e; at[k] = aim[k] + (d + n) * e; };
  return {
    at, get moved() { return moved; },
    get yaw() { return at.yaw; }, turn(dx, dy) { aim.yaw += dx; aim.pitch = clamp(aim.pitch + dy, -1.1, 0.95); moved++; },
    /** Walk to a place and, if given, look at a point from there. */
    go([x, z], point) { route = [[x, z]]; for (const g of gates) if (g.beyond(at.z) !== g.beyond(z)) route.unshift(...(g.beyond(at.z) ? [g.out, g.in] : [g.in, g.out]).filter((_, i) => i || Math.abs(at.x - g.in[0]) > 0.1)); [aim.x, aim.z] = route.shift(); free(aim); moved++; if (point) { const end = { x, z }; free(end); const f = facing(point, end); aim.pitch = clamp(f.pitch, -1, 0.8); aim.yaw = at.yaw + Math.atan2(Math.sin(f.yaw - at.yaw), Math.cos(f.yaw - at.yaw)); } },
    /** Whether somebody can stand there. */ fits([x, z]) { const p = { x, z }; free(p); return Math.hypot(p.x - x, p.z - z) < 0.05; },
    /** Turns the eyes to a point, without a step. */
    watch(point) { const f = facing(point, at); aim.pitch = clamp(f.pitch, -1, 0.8); aim.yaw = at.yaw + Math.atan2(Math.sin(f.yaw - at.yaw), Math.cos(f.yaw - at.yaw)); },
    /** There at once, without walking. */
    put([x, z], point) { route = []; Object.assign(aim, { x, z }); Object.assign(aim, facing(point)); Object.assign(at, aim); Object.assign(v, { x: 0, z: 0, yaw: 0, pitch: 0 }); shown = { x, z }; },
    get goal() { return `${aim.x.toFixed(2)} ${aim.z.toFixed(2)}`; },
    forward(d) { route = []; aim.x = at.x - Math.sin(at.yaw) * d; aim.z = at.z - Math.cos(at.yaw) * d; free(aim); moved++; },
    key(code, down) { const k = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr' }[code]; if (!k) return false; down ? keys.add(k) : keys.delete(k); return true; },
    /** From the dial: right and forward, each -1 to 1. Sideways also turns, the way people walk round a corner. */
    push(right, on) { pad[0] = right; pad[1] = on; if (right || on) route = []; }, get held() { return keys; }, /** Where the feet are heading. */ get to() { return aim; },
    release() { keys.clear(); pad[0] = pad[1] = 0; },
    lean(x, y) { tilt = [x, y]; },
    step(dt) {
      const curve = clamp((pad[1] + 0.5) * 2, 0, 1), f = keys.has('f') - keys.has('b') + pad[1], s = keys.has('r') - keys.has('l') + pad[0] * (1 - 0.45 * curve), t = keys.has('tl') - keys.has('tr') - pad[0] * curve * 0.65;
      if (f || s) { route = []; const l = Math.max(1, Math.hypot(f, s)) / 1.9, sin = Math.sin(at.yaw), cos = Math.cos(at.yaw); aim.x = at.x + (-sin * f + cos * s) / l * 0.32; aim.z = at.z + (-cos * f - sin * s) / l * 0.32; free(aim); moved++; }
      if (t) { aim.yaw += t * 1.9 * dt; moved++; }
      if (route.length && Math.hypot(aim.x - at.x, aim.z - at.z) < 0.35) { [aim.x, aim.z] = route.shift(); free(aim); }
      const far = Math.hypot(aim.x - at.x, aim.z - at.z); ease('x', dt, far > 0.6 || Math.hypot(v.x, v.z) > 0.8 ? 0.88 : 0.46); ease('z', dt, far > 0.6 || Math.hypot(v.x, v.z) > 0.8 ? 0.88 : 0.46); ease('yaw', dt, 0.34); ease('pitch', dt, 0.34);
      const soft = { x: at.x, z: at.z }; free(soft); at.x = soft.x; at.z = soft.z;      // the walker itself slides along things, so the path never cuts through them
      shown ??= { ...soft }; const near = 1 - Math.exp(-dt * 16); shown.x += (soft.x - shown.x) * near; shown.z += (soft.z - shown.z) * near; const before = bob; bob += Math.min(1.6, Math.hypot(v.x, v.z)) * dt * 5.2;
      camera.position.set(shown.x, EYE + (calm ? 0 : Math.sin(bob * 2) * 0.012 * Math.min(1, Math.hypot(v.x, v.z))), shown.z);
      camera.rotation.set(at.pitch - tilt[1] * 0.022, at.yaw - tilt[0] * 0.035, 0, 'YXZ');
      return Math.floor(before / Math.PI) !== Math.floor(bob / Math.PI);      // true on each footstep
    },
  };
}
