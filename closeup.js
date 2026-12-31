// The close-up of the last card. The camera goes down to it like a macro lens, the visitor's pointer carries a small lamp over it, a drag turns it between the fingers,
// and a press sends a wave through the code and brings it upright and larger, so that a phone reads it from further away.
import * as THREE from 'three';
import { W, H } from './ace.js';
const { min, max, exp, sin, cos, tan, PI } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), LENS = 30, V = () => new THREE.Vector3();

/** deck: cards.js; ring: where the picture bends (light.js). */
export function Closeup({ deck, camera, ring, calm }) {
  let k = 0, v = 0, big = 0, to = 0, t = 0, wave = 9, power = 0, at = null, scale = 1; const rest = new THREE.Matrix4(), m = new THREE.Matrix4(), c = V(), x = V(), y = V(), z = V(), p = V(), lamp = V(), q = new THREE.Quaternion(), orbit = new THREE.Quaternion(), turn = new THREE.Euler(), twist = [0, 0], lean = [0, 0], shown = V();
  return {
    /** How close the camera is, 0 to 1; how far the visitor has turned the card; the place of the pointer on it, or null; where the lamp is. */ get k() { return k; }, twist, get at() { return at; }, lamp, get big() { return to === 1; },
    /** Before the picture. want: whether the card is to be seen close; area: [left, top, right, bottom], the part of the picture that is free for it, in pixels; pointer: [x, y] in pixels or null; home: the usual angle of the lens. */
    step(dt, want, { area, w, h, home, pointer }) {
      const was = k; t += dt; if (calm) k = +want; else { v += ((want - k) * 27 - 10.4 * v) * dt; k = clamp(k + v * dt); if (k === 0 || k === 1) v = 0; } if (!want) to = 0; big += (to - big) * (calm ? 1 : 1 - exp(-dt * 8)); deck.big = big < 0.001 ? 0 : big;
      if (k < 0.002 && !want) { k = v = 0; at = null; if (was) { camera.fov = home; camera.updateProjectionMatrix(); ring.w = 0; } return; }
      const [l, o, r, b] = area, tall = max(90, min((b - o) * 0.90, (r - l) * 0.80 * H / W)), T = tan(LENS * PI / 360), cx = (l + r) / 2, cy = (o + b) / 2; scale = tall / H; deck.rest(rest); rest.extractBasis(x, y, z); x.normalize(); y.normalize(); z.normalize(); c.setFromMatrixPosition(rest);
      p.set((w / 2 - cx) / scale / 100, (cy - h / 2) / scale / 100, h / scale / 200 / T);      // in metres, as seen from the card
      const [a, e] = pointer ? [clamp((pointer[0] - cx) / w * 2, -1, 1), clamp((cy - pointer[1]) / h * 2, -1, 1)] : calm ? [0, 0] : [0.35 * sin(t * 0.6), 0.25 * cos(t * 0.43)]; lean[0] += (a - lean[0]) * (1 - exp(-dt * 4)); lean[1] += (e - lean[1]) * (1 - exp(-dt * 4)); const [X, Y] = calm ? [0, 0] : lean;
      orbit.setFromEuler(turn.set(-Y * 0.05, X * 0.08, 0)); p.applyQuaternion(orbit); const place = (d) => V().copy(c).addScaledVector(x, d.x).addScaledVector(y, d.y).addScaledVector(z, d.z); q.setFromRotationMatrix(m.makeBasis(x, y, z)).multiply(orbit);
      camera.position.lerp(place(p), k); camera.quaternion.slerp(q, k); camera.fov = home + (LENS - home) * k; camera.updateProjectionMatrix();
      const d = pointer ? [clamp((pointer[0] - cx) / scale, -9, 9), clamp((cy - pointer[1]) / scale, -8, 8)] : [5.5 * lean[0] / 0.35, 4 + 3 * lean[1] / 0.25]; lamp.copy(place(p.set(d[0] / 100, d[1] / 100 + 0.012, 0.085)));
      for (const i of [0, 1]) twist[i] *= exp(-dt * 3.5);
      // space itself shakes when the hole opens
      wave += dt; camera.updateMatrixWorld(); shown.copy(c).project(camera); ring.set(shown.x / 2 + 0.5, shown.y / 2 + 0.5, wave * 1.15, calm ? 0 : power * max(0, 1 - wave / 0.95));
    },
    /** After the camera: what the pointer touches. */
    feel(ray, dt) { at = k > 0.5 && ray ? deck.hit(ray) : null; const s = deck.side; deck.touch(at && max(Math.abs(at[0]), Math.abs(at[1])) < s * 1.45 && !calm ? at : null, dt); return at; },
    drag(dx, dy) { twist[0] = clamp(twist[0] + dx * 0.006, -0.55, 0.55); twist[1] = clamp(twist[1] + dy * 0.006, -0.4, 0.4); },
    press(from = at) { if (!from) return false; to = 1 - to; if (!calm) { deck.press(from); wave = 0; power = 0.012; } return true; }, burst() { wave = 0; power = 0.05; },
    /** The code on the picture: [x, y, half width, half height] in pixels, or null while the camera is on its way. */
    mark(w, h) { if (k < 0.97) return null; const b = [1e4, 1e4, -1e4, -1e4]; for (let i = 0; i < 4; i++) { deck.corner(shown, i).project(camera); const q = [(shown.x + 1) / 2 * w, (1 - shown.y) / 2 * h]; for (const a of [0, 1]) { b[a] = min(b[a], q[a]); b[a + 2] = max(b[a + 2], q[a]); } } return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, (b[2] - b[0]) / 2 + 5, (b[3] - b[1]) / 2 + 5]; },
  };
}
