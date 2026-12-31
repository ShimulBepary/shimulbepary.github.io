// The cube in Shimul's hands: it is thrown over from the desk in an arc, caught, solved with both hands, and thrown back.
import * as THREE from 'three';
import { INFRONT } from './furnish.js';
const { sin, cos, min, max, PI } = Math, clamp = (x) => max(0, min(1, x)), V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
/** act: where the hands are (act.mid, act.hold). physics(): the things of the room. */
export function Hold({ cube, him, act, sound, sparks, physics }) {
  let state = 0, firm = 0, t = 0, long = 1, list = [], pace = 0.3, done = null, still = 0; const from = V(), fromQ = Q(), to = V(), toQ = Q(), body = Q(), axis = V(), spin = V(0.7, 0.35, 0.6).normalize(), at = V(), turnQ = Q(), into = new THREE.Matrix4(), tilt = Q().setFromEuler(new THREE.Euler(0.50, -0.16, 0.03)), tumble = Q(), mats = [...new Set(cube.group.children.flatMap((m) => m.material))];
  const front = (on) => { for (const m of mats) { m.stencilWrite = on; if (on) Object.assign(m, INFRONT); } }, thing = () => physics()?.find('cube'), hand = (time) => { him.body.getWorldQuaternion(body); to.set(...act.mid).applyMatrix4(him.body.matrixWorld); toQ.copy(body).multiply(tilt); return time; };
  const start = (s, seconds) => { state = s; t = 0; long = seconds; from.copy(cube.group.position); fromQ.copy(cube.group.quaternion); };
  return {
    /** 0 on the desk, 1 on its way to the hands, 2 in the hands, 3 on its way back. */ get state() { return state; }, get left() { return list.length; },
    take(seconds = 0.7) { const o = thing(); if (!o || state || cube.inHand) return false; physics().lift(o); start(1, seconds); front(true); sound.cloth(); return true; },
    /** moves: [axis, layer, quarter turns]; every: seconds from one to the next; then() when it is solved. */
    solve(moves, every, then) { list = [...moves]; pace = every; done = then; still = 0.35; },
    turn(move, seconds) { cube.push(move, seconds); },
    give(seconds = 0.7) { if (state === 1 || state === 2) { list = []; done = null; start(3, seconds); sound.cloth(); } },
    /** The cube as the hands feel it, in centimetres from Shimul's feet: where it is, the side that turns, and how firmly it is held. */
    get grip() { if (!firm) return null; const k = cube.turning, g = cube.group; into.copy(him.body.matrixWorld).invert(); const p = at.copy(g.position).applyMatrix4(into), q = turnQ.copy(body).invert().multiply(g.quaternion); return { p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w], turning: state === 2 && k ? { axis: k.axis, layer: k.layer, angle: k.angle } : null, k: firm }; },
    step(dt, time) {
      firm = clamp(firm + (state === 2 || (state === 1 && t > long - 0.09) ? dt / 0.13 : -dt / 0.10)); if (!state) return; const g = cube.group; t += dt; hand();
      if (state === 1 || state === 3) { const o = thing(), k = clamp(t / long), end = state === 1 ? to : o.p, endQ = state === 1 ? toQ : o.q, high = 1.22 * long * long; g.position.lerpVectors(from, end, k); g.position.y += 4 * k * (1 - k) * high; tumble.setFromAxisAngle(spin, k * PI * 2 * (state === 1 ? 1 : -1)); g.quaternion.slerpQuaternions(fromQ, endQ, k).multiply(tumble);
        if (k === 1) { if (state === 1) { state = 2; sound.knock('plastic', 0.8); } else { state = 0; front(false); physics().place(o, o.p, o.q); sound.knock('wood', 0.6); } } }
      else { g.position.copy(to); g.quaternion.copy(toQ).premultiply(tumble.setFromAxisAngle(axis.set(0, 1, 0), 0.12 * sin(time * 0.8))); if (still > 0) still -= dt; else if (!cube.turning && list.length) { cube.push(list.shift(), pace * 0.8); still = pace * 0.2; sound.turn(); } else if (done && !cube.turning && !list.length) { const f = done; done = null; sparks.burst(g.position, 30, 0xffd66e, 0.5); f(); } }
      g.updateMatrixWorld(true);
    },
  };
}
