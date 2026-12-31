// Shimul's bones and postures. Centimetres, standing on y = 0, facing +z; the left side is +x. Used by the page and by tools/sculpt.mjs.
import { Rig, add, sub, cross, unit, rot, back, euler, about, times, aim, between, mixed } from './rig.js';
export const S = [14.3, 131.2, 0.6], E = [29.8, 109.1, 1.4], W = [42.7, 89.8, 4.9], HIP = [7.4, 89, 0], KNEE = [9.4, 48.4, 1.6], ANKLE = [9.9, 8.4, -1], LIFT = 78.6, CHEST = [0, 114, 0], NECK = [0, 138.6, 2.6];
// a hand has its own directions: f along the fingers, b towards the thumb, n out of the palm
export const F = unit(sub(W, E)), B = unit(sub([0, 0, 1], F.map((v) => v * F[2]))), N = cross(F, B), inHand = ([b, f, n]) => add(add(add(W, B, b), F, f), N, n);
/** Joints of the fingers, from the knuckle to the tip, in the hand's own directions. */
export const FINGERS = { thumb: [[2.2, 2.3, 0.7], [4.4, 5.5, 1.5], [5.6, 8.3, 1.9], [6.3, 10.8, 2.1]], index: [[2.95, 9.3, -0.1], [3.35, 13.0, 0.25], [3.5, 15.3, 0.75], [3.55, 17.2, 1.35]], middle: [[1.0, 9.6, -0.2], [1.1, 13.9, 0.15], [1.12, 16.6, 0.7], [1.12, 18.7, 1.35]], ring: [[-0.95, 9.3, -0.1], [-1.15, 13.2, 0.25], [-1.25, 15.8, 0.8], [-1.3, 17.8, 1.45]], pinky: [[-2.8, 8.6, 0.1], [-3.2, 11.5, 0.4], [-3.45, 13.3, 0.8], [-3.6, 14.9, 1.3]] };
const side = (s, [x, y, z]) => [x * s, y, z], bones = { pelvis: ['', [0, 89, 0]], spine: ['pelvis', [0, 101, 0]], chest: ['spine', CHEST], neck: ['chest', NECK] };
for (const [k, s] of [['L', 1], ['R', -1]]) { bones['collar' + k] = ['chest', side(s, [2.5, 134, 1])]; bones['arm' + k] = ['collar' + k, side(s, S)]; bones['fore' + k] = ['arm' + k, side(s, E)]; bones['hand' + k] = ['fore' + k, side(s, W)]; for (const n in FINGERS) FINGERS[n].slice(0, 3).forEach((j, i) => { bones[n + i + k] = [i ? n + (i - 1) + k : 'hand' + k, side(s, inHand(j))]; }); bones['thigh' + k] = ['pelvis', side(s, HIP)]; bones['shin' + k] = ['thigh' + k, side(s, KNEE)]; bones['foot' + k] = ['shin' + k, side(s, ANKLE)]; }
export const BONES = bones, Body = () => Rig(bones);

// --- fingertips that really lie on something. Worked out for the left hand; the right one is its mirror image
const flat3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], AXES = Object.fromEntries(Object.keys(FINGERS).map((n) => [n, n === 'thumb' ? unit(add(add(N, B, 0.75), F, -0.35)) : B])), BENDS = (n) => (n === 'thumb' ? [0.55, 0.6, 0.7] : [0.95, 1.15, 0.75]), LINKS = Object.fromEntries(Object.entries(FINGERS).map(([n, l]) => { const p = l.map((j) => sub(inHand(j), W)); return [n, { root: p[0], links: [1, 2, 3].map((i) => sub(p[i], p[i - 1])) }]; }));
export const tipOf = (n, c) => { let q = [0, 0, 0, 1], p = [0, 0, 0]; LINKS[n].links.forEach((l, m) => { q = times(q, about(AXES[n], -c * BENDS(n)[m])); p = add(p, rot(q, l)); }); return p; };
/** How far a finger bends and which way its first joint turns, so that its tip is at a point of the hand (left, measured from the wrist). */
export const touch = (n, to) => { const way = sub(to, LINKS[n].root), d = Math.hypot(...way); let lo = -0.12, hi = n === 'thumb' ? 1.3 : 1.72; for (let i = 0; i < 13; i++) { const c = (lo + hi) / 2; if (Math.hypot(...tipOf(n, c)) > d) lo = c; else hi = c; } const c = (lo + hi) / 2, a = unit(tipOf(n, c)), b = unit(way), x = cross(a, b), w = 1 + flat3(a, b), l = Math.hypot(...x, w) || 1; return { c, miss: Math.abs(Math.hypot(...tipOf(n, c)) - d), turn: [x[0] / l, x[1] / l, x[2] / l, w / l] }; };
/** Where a fingertip is from the wrist when the finger bends that much. */
export const fingertip = (n, c) => add(LINKS[n].root, tipOf(n, c));
const flipQ = (s, q) => (s > 0 ? q : [q[0], -q[1], -q[2], q[3]]);

// --- a posture. hip: where the pelvis is; tilt, bend: pitch, yaw, roll of pelvis and back; per arm: wrist, elbow direction, fingers, palm, curl (thumb and four fingers), shrug; per leg: ankle, toes, top of the foot, knee direction. touch: { L, R: { tips: five places in the space of the body, k: how much they count } }
const POLE = { arm: [0.3, 0, -1], leg: [0, 0, 1] };
export const pose = (r, o) => {
  r.p[0] = [...o.hip]; r.q[0] = euler(o.tilt); const half = euler(o.bend.map((v) => v / 2)); r.turn('spine', times(r.q[0], half)); r.turn('chest', times(r.q[r.id.spine], half)); const c = r.id.chest, turnC = r.q[c]; r.turn('neck', turnC);
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const a = o['arm' + k], l = o['leg' + k]; r.turn('collar' + k, times(turnC, about([0, 0, 1], s * a.shrug))); const f = rot(turnC, a.fingers), n = rot(turnC, a.palm), hand = aim(side(s, F), side(s, N), f, n); r.reach('arm' + k, 'fore' + k, 'hand' + k, r.at(c, a.wrist), rot(turnC, a.elbow), side(s, POLE.arm));
    const i = r.id['fore' + k], h = r.id['hand' + k], follow = times(aim(rot(r.q[i], side(s, F)), rot(r.q[i], side(s, N)), rot(r.q[i], side(s, F)), rot(hand, side(s, N))), r.q[i]); r.q[i] = between(r.q[i], follow, 0.55); r.q[h] = hand;      // the forearm shares the twist of the hand
    Object.keys(FINGERS).forEach((n_, j) => { const thumb = n_ === 'thumb', ax = side(s, thumb ? unit(add(add(N, B, 0.75), F, -0.35)) : B).map((v) => v * -s * (thumb ? 1 : 1)); let q = hand; const goal = o.touch?.[k], hold = goal?.tips[j] && goal.k > 0.002 ? touch(n_, side(s, rot(back(hand), sub(goal.tips[j], r.p[h])))) : null; let g = hold && times(hand, flipQ(s, hold.turn)); BENDS(n_).forEach((w, m) => { const spread = m || thumb ? 0 : (a.spread ?? 0) * [0, 1, 0.25, -0.45, -1.15][j] * 0.16; q = times(q, times(about(side(s, N).map((v) => v * s), -spread), about(ax, a.curl[j] * w))); if (hold) g = times(g, about(ax, hold.c * w)); r.turn(n_ + m + k, hold ? between(q, g, goal.k) : q); }); });
    r.reach('thigh' + k, 'shin' + k, 'foot' + k, l.ankle, l.knee, POLE.leg); r.q[r.id['foot' + k]] = aim([0, 0, 1], [0, 1, 0], l.toes, l.top);
  } return r;
};
/** Arms are kept relative to the chest, so that they go with the body. Postures below are written in plain space and turned into that here. */
const fix = (o) => { const r = Body(); pose(r, o); const c = r.id.chest, q = back(r.q[c]), into = (v) => rot(q, v); for (const k of ['armL', 'armR']) { const a = o[k]; o[k] = { spread: 0, ...a, wrist: add(CHEST, into(sub(a.wrist, r.p[c]))), elbow: into(unit(a.elbow)), fingers: into(unit(a.fingers)), palm: into(unit(a.palm)) }; } return o; };
const both = (a) => ({ L: a, R: { ...a, wrist: side(-1, a.wrist), elbow: side(-1, a.elbow), fingers: side(-1, a.fingers), palm: side(-1, a.palm) } }), pair = (a, f = (v) => v) => { const { L, R } = both(a); return { armL: f(L), armR: f(R) }; };
const stood = (x = 9.9, z = -1) => ({ legL: { ankle: [x, 8.4, z], toes: [0.12, 0, 1], top: [0, 1, 0], knee: [0.12, 0, 1] }, legR: { ankle: [-x, 8.4, z], toes: [-0.12, 0, 1], top: [0, 1, 0], knee: [-0.12, 0, 1] } });
const HANG = { wrist: [22.5, 82.5, 4.5], elbow: [0.45, 0, -1], fingers: [-0.06, -1, 0.16], palm: [-1, 0, -0.25], curl: [0.25, 0.32, 0.38, 0.45, 0.5], shrug: -0.02 };
const SITLEGS = { legL: { ankle: [-6.2, 7.5, 36.3], toes: [-1, 0.02, 0.05], top: [0, 0.55, -0.835], knee: [1, 0.10, 0.25] }, legR: { ankle: [7.4, 7.1, 27.2], toes: [1, 0.02, 0.02], top: [0, 0.55, -0.835], knee: [-1, 0.10, 0.12] } };
export const POSES = {
  /** On the floor, legs crossed, typing on the laptop. */
  sit: fix({ hip: [0, 10.6, 0], tilt: [-0.09, 0, 0], bend: [0.27, 0, 0], ...pair({ wrist: [9.9, 18.0, 20.6], elbow: [1, -0.35, -0.55], fingers: [-0.20, -0.02, 1], palm: [-0.05, -1, -0.10], curl: [0.20, 0.42, 0.42, 0.44, 0.48], shrug: 0 }), ...SITLEGS }),
  /** Rolling forward onto the feet, hands on the floor in front. */
  crouch: fix({ hip: [0, 30, -4], tilt: [0.62, 0, 0], bend: [0.35, 0, 0], ...pair({ wrist: [17, 33, 33], elbow: [1, 0.2, -0.3], fingers: [-0.1, -0.75, 0.6], palm: [-0.5, -0.4, -0.6], curl: [0.2, 0.25, 0.28, 0.3, 0.35], shrug: 0 }), legL: { ankle: [9, 9.2, 9], toes: [0.25, -0.12, 1], top: [0, 1, 0.12], knee: [0.55, 0.3, 1] }, legR: { ankle: [-9, 9.2, 3], toes: [-0.25, -0.12, 1], top: [0, 1, 0.12], knee: [-0.55, 0.3, 1] } }),
  stand: fix({ hip: [0, 88.4, 0], tilt: [0.02, 0, 0], bend: [0.03, 0, 0], ...pair(HANG), ...stood() }),
};
/** Changes some parts of a posture. Everything stays relative to the chest. */
export const change = (o, more) => fix({ ...plain(o), ...more });
const plain = (o) => { const r = Body(); pose(r, o); const c = r.id.chest, q = r.q[c]; const out = { ...o }; for (const k of ['armL', 'armR']) { const a = o[k]; out[k] = { ...a, wrist: r.at(c, a.wrist), elbow: rot(q, a.elbow), fingers: rot(q, a.fingers), palm: rot(q, a.palm) }; } return out; };
export { HANG, side, mixed };

/** Lays hands given in the space of the body over a posture o, k: how much. */
export const Hands = (rig, o, h, k) => { const c = rig.id.chest, q = back(rig.q[c]), out = { touch: h.touch }; for (const s of ['L', 'R']) { const g = h['arm' + s], a = o['arm' + s]; if (!g) continue; out['arm' + s] = { ...a, wrist: mixed(a.wrist, add(CHEST, rot(q, sub(g.wrist, rig.p[c]))), k), fingers: unit(mixed(a.fingers, rot(q, g.fingers), k)), palm: unit(mixed(a.palm, rot(q, g.palm), k)), ...(g.elbow ? { elbow: unit(mixed(a.elbow, rot(q, g.elbow), k)) } : {}) }; if (h.touch?.[s]) out.touch = { ...out.touch, [s]: { ...h.touch[s], k: h.touch[s].k * k } }; } return out; };

// --- both hands on a cube, the way people hold one: thumbs on the side towards the body, the other fingers behind it. In the cube's own directions, for the left hand.
const TIP = 0.62, H_ = 2.88 + TIP, HOLDS = { wrist: [9.0, -4.0, -8.3], fingers: unit([-0.50, 0.30, 0.81]), palm: unit([-0.82, 0.10, -0.52]), tips: [[1.75, 0.25, -H_], [1.55, 1.95, H_], [1.25, 0.15, H_], [1.75, -1.85, H_], [2.55, -H_, 1.3]] };
/** cube: { p, q: where it is in the space of the body, in centimetres; turning: { axis, layer, angle } or null; open: 0 closed, 1 let go }. Gives wrists, directions and fingertips. */
export const onCube = ({ p, q, turning: t, open = 0, ease = [0, 0] }) => {
  const out = { touch: {} }, half = 2.88; let own = 0; if (t) own = t.axis === 0 && t.layer ? t.layer : t.angle * (t.axis === 1 ? 1 : -1) > 0 ? 1 : -1;
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    // the hand that turns goes with the side it turns, less than the side itself; what is left of that turn dies away afterwards (ease)
    const mine = own === s, give = ease[s > 0 ? 0 : 1], R = about([+(give.axis === 0), +(give.axis === 1), +(give.axis === 2)], give.angle), w = (v) => rot(q, rot(R, side(s, v)));
    const tips = HOLDS.tips.map((v, i) => { let c = side(s, v), free = open * 1.5 + (give.loose ?? 0) * 0.7; if (t && Math.round(c[t.axis] / 2.3) === t.layer) { if (mine && (i || t.axis === 0)) c = rot(about([+(t.axis === 0), +(t.axis === 1), +(t.axis === 2)], t.angle * (t.axis === 0 ? 1 : 0.8)), c); else free = Math.max(free, half * Math.SQRT2 * Math.cos(Math.PI / 4 - Math.abs(t.angle) % (Math.PI / 2)) - half); } else if (!t) c = rot(R, c); const out_ = Math.max(...c.map(Math.abs)), n = c.map((x) => (Math.abs(x) > out_ - 0.3 ? Math.sign(x) : 0)); return add(p, rot(q, add(c, n, free))); });
    out['arm' + k] = { wrist: add(p, w(HOLDS.wrist)), fingers: w(HOLDS.fingers), palm: w(HOLDS.palm) }; out.touch[k] = { tips, k: 1 };
  } return out;
};
