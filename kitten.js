// The kitten's bones and postures. Centimetres, standing on y = 0, facing +z, its left is +x. Used by the page and by tools/sculpt.mjs.
import { Rig, add, sub, rot, times, euler } from './rig.js';
const side = (s, [x, y, z]) => [x * s, y, z];
export const TAIL = [[0, 12.4, -10.4], [0, 13.1, -13.2], [0, 13.6, -16.0], [0, 13.9, -18.8], [0, 14.1, -21.6], [0, 14.2, -24.4]], SPINE = [[0, 10.8, -7], [0, 11.2, -3.5], [0, 11.2, 0], [0, 10.8, 3.4]], NECK = [0, 13.2, 5.2], HEAD = [0, 16, 7], EAR = [4.0, 22.2, 8.2], FORE = [[2.4, 9.8, 4.4], [2.7, 5.8, 3.4], [2.7, 1.9, 4.6]], HIND = [[2.8, 9.4, -7.2], [3.5, 5.9, -4.9], [3.3, 3.0, -8.6]], PAW = [3.3, 1.2, -6.9];
const bones = { pelvis: ['', SPINE[0]], spine: ['pelvis', SPINE[1]], back: ['spine', SPINE[2]], chest: ['back', SPINE[3]], neck: ['chest', NECK], head: ['neck', HEAD] };
for (const [k, s] of [['L', 1], ['R', -1]]) { bones['ear' + k] = ['head', side(s, EAR)]; bones['arm' + k] = ['chest', side(s, FORE[0])]; bones['fore' + k] = ['arm' + k, side(s, FORE[1])]; bones['paw' + k] = ['fore' + k, side(s, FORE[2])]; bones['thigh' + k] = ['pelvis', side(s, HIND[0])]; bones['shin' + k] = ['thigh' + k, side(s, HIND[1])]; bones['foot' + k] = ['shin' + k, side(s, HIND[2])]; }
TAIL.slice(0, 5).forEach((p, i) => { bones['tail' + i] = [i ? 'tail' + (i - 1) : 'pelvis', p]; });
export const Kitten = () => Rig(bones);

/** hip: place of the pelvis; tilt, bend, neck: pitch, yaw, roll; head: the same, seen from outside; ears: how far back; tail: pitch and yaw of five joints; per leg [x, y, z of the paw, pitch]. */
export const pose = (r, o) => {
  r.p[0] = [...o.hip]; r.q[0] = euler(o.tilt); const third = euler(o.bend.map((v) => v / 3)); r.turn('spine', times(r.q[0], third)); r.turn('back', times(r.q[r.id.spine], third)); r.turn('chest', times(r.q[r.id.back], third)); const c = r.q[r.id.chest]; r.turn('neck', times(c, euler(o.neck))); const h = euler(o.head); r.turn('head', h);
  let t = r.q[0]; o.tail.forEach(([p, y], i) => { t = times(t, euler([p, y, 0])); r.turn('tail' + i, t); });
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    r.turn('ear' + k, times(h, euler([-0.5 * o.ears, -0.35 * o.ears * s, 0.30 * o.ears * s])));
    const f = o['fore' + k], b = o['hind' + k]; r.reach('arm' + k, 'fore' + k, 'paw' + k, f, rot(c, [0.25 * s, 0, -1]), [0, 0, -1]); r.q[r.id['paw' + k]] = euler([f[3], 0.12 * s, 0]);
    const q = euler([b[3], 0.2 * s, 0]); r.reach('thigh' + k, 'shin' + k, 'foot' + k, add(b, rot(q, sub(side(s, HIND[2]), side(s, PAW)))), [0.35 * s, 0.5, 1], [0, 0, 1]); r.q[r.id['foot' + k]] = q;
  } return r;
};
const legs = (f, b) => ({ foreL: f, foreR: [-f[0], ...f.slice(1)], hindL: b, hindR: [-b[0], ...b.slice(1)] }), low = [0, 0, 0];
export const POSES = {
  stand: { hip: [0, 10.8, -7], tilt: low, bend: [0, 0, 0], neck: [0.05, 0, 0], head: [0, 0, 0], ears: 0, tail: [[0.55, 0], [0.45, 0], [0.30, 0], [0.12, 0], [-0.35, 0]], ...legs([2.6, 1.9, 4.7, 0], [3.2, 1.2, -6.9, 0]) },
  sit: { hip: [0, 5.4, -5.2], tilt: [-0.42, 0, 0], bend: [-0.42, 0, 0], neck: [0.55, 0, 0], head: [0, 0, 0], ears: 0, tail: [[-0.05, -0.75], [0.18, -0.75], [0.12, -0.70], [0.05, -0.62], [0, -0.35]], ...legs([1.95, 1.9, 4.4, 0], [4.7, 1.2, 0.4, -0.95]) },
  /** Asleep on the sill: chin on the paws, face to the room, the tail over the edge. */
  sleep: { hip: [0.2, 4.9, -6.2], tilt: [0.02, 0, 0], bend: [0.06, 0.35, 0], neck: [1.25, 0.18, 0], head: [0.10, 0.85, 0.16], ears: 0.25, tail: [[-0.35, -1.15], [-0.10, -0.42], [-0.62, 0.05], [-0.70, 0], [0.10, 0]], ...legs([3.4, 1.8, 9.6, 0], [4.8, 1.2, -1.6, -0.95]) },
  crouch: { hip: [0, 7.6, -7], tilt: [0.10, 0, 0], bend: [0.10, 0, 0], neck: [-0.10, 0, 0], head: [0.20, 0, 0], ears: 0.2, tail: [[0.10, 0], [0.05, 0], [0, 0], [0.1, 0], [0.2, 0]], ...legs([2.7, 1.9, 5.2, 0], [3.5, 1.2, -4.6, 0]) },
  /** In the air, stretched out. */
  leap: { hip: [0, 10.5, -8], tilt: [0, 0, 0], bend: [0, 0, 0], neck: [-0.05, 0, 0], head: [0.10, 0, 0], ears: 0.6, tail: [[0.35, 0], [0.12, 0], [0.05, 0], [0, 0], [-0.1, 0]], ...legs([2.2, 8.2, 11.6, 0.9], [2.9, 6.0, -13.4, 1.5]) },
  stretch: { hip: [0, 12.2, -8], tilt: [0.36, 0, 0], bend: [0.18, 0, 0], neck: [-0.75, 0, 0], head: [-0.10, 0, 0], ears: 0.5, tail: [[0.80, 0], [0.50, 0], [0.30, 0], [0.05, 0], [-0.4, 0]], ...legs([2.5, 1.7, 10.6, 0], [3.2, 1.2, -8.4, 0]) },
};
