// The card freestyle, written in beats, so that it fits any song. 0 is the drop. The packets lead: every key says where the packet of each hand is and how it is held;
// the hands are worked out from that (tools/grips.mjs writes grips.js), and the fingertips really lie on the cards (body.js, touch).
// Riffle and bridge, spring, fan, Charlier cut in both hands, flower, a card spinning on a finger, an arch over the head, a boomerang, and the catch with two fingers.
import { add, rot, times, about, between, aim, lerp, unit } from './rig.js';
import { W, H } from './ace.js';
import { REL } from './grips.js';
const { sin, cos, PI, min, max, abs, floor } = Math, clamp = (x) => max(0, min(1, x)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, over = (t) => { t = clamp(t) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };
export const T = 0.042, COUNT = 40, CHOSEN = 17, hw = W / 2, hh = H / 2, FAN = 2.5; const HALF = COUNT / 2;
/** The beats that the room wants to hear about. */
export const CUES = [[0, 'cut'], [1, 'riffle'], [3, 'bridge'], [5, 'spring'], [8, 'fan'], [10, 'turn'], [11.3, 'close'], [13, 'cut'], [14, 'cut'], [15, 'cut'], [16.2, 'fan'], [17.05, 'turn'], [18.05, 'turn'], [19.85, 'spin'], [24.5, 'arch'], [28.6, 'throw'], [31, 'catch'], [33, 'show']], END = 34;

// --- places. A place is a middle and a turn: x is the short side of a card, y the long one, z its back
const at = (p, y, z) => ({ p, q: aim([0, 1, 0], [0, 0, 1], unit(y), unit(z)) }), put = (f, v, turn) => ({ p: add(f.p, rot(f.q, v)), q: turn ? times(f.q, turn) : f.q }), mix = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : { p: lerp(a.p, b.p, k), q: between(a.q, b.q, k) });
/** The same thing in the other half of the body. */
export const mirror = ({ p, q }) => ({ p: [-p[0], p[1], p[2]], q: [q[0], -q[1], -q[2], q[3]] });
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

/** Where the fingertips are on a packet, seen from the left hand: thumb, index, middle, ring, little finger. null: the finger just bends (BENT). R: the radius of a fingertip. */
const R = 0.62, D = 0.45; export const HOLDS = {
  ends: [[0.2, hh + 0.5, 0], [0.3, -0.6, D + R], [0.6, -hh - 0.5, 0], [-1.1, -hh - 0.5, 0], [-2.6, -hh - 0.4, 0]],
  arch: [[0.2, 1.7, 1.5 + R], [1.7, -hh + 0.3, -R], [0.2, -hh - 0.2, -R], [-1.2, -hh - 0.2, -R], [-2.5, -hh, -R]],
  palm: [[-2.0, 1.6, D * 2 + R], [1.7, hh + 0.5, 0], [hw + 0.5, 1.6, 0], [hw + 0.5, -0.2, 0], [hw + 0.5, -1.9, 0]],
  sides: [[-hw - 0.5, 0.6, 0], [0.8, 2.4, -D - R], [hw + 0.5, 1.4, 0], [hw + 0.5, -0.4, 0], [1.0, -hh - 0.5, 0]],
  fan: [[0.1, -hh + 1.5, D * 2 + R], [0.9, -hh + 2.7, -D * 2 - R], [0.2, -hh + 1.3, -D * 2 - R], [-0.4, -hh + 0.2, -D * 2 - R], [-1.0, -hh - 0.6, -D - R]],
  petal: [[2.0, -1.5, -R - 0.3], [1.2, 2.2, -R - 0.3], [-0.6, 2.6, -R - 0.3], [-2.2, 1.6, -R - 0.3], [-3.2, 0, -R - 0.3]],
  two: [null, [0.7, -hh + 1.3, -R], [0.3, -hh + 1.5, R], null, null], tip: [null, [0, 0, -R], null, null, null], open: [null, null, null, null, null],
}, BENT = { ends: [0.3, 0.3, 0.3, 0.32, 0.36], two: [0.75, 0.05, 0.05, 1.35, 1.4], tip: [0.95, 0.05, 1.45, 1.5, 1.5], open: [0.12, 0.16, 0.2, 0.26, 0.34] };

// --- the keys: [beat, left hand: [hold, place], right hand: [hold, place], what the body does]. One entry for both hands: the right one is the mirror image
const both = (u, hold, f, body) => [u, [hold, f], [hold, mirror(f)], body];
export const KEYS = [
  [-3, ['palm', at([9, 101, 30], [-0.45, 0.1, 0.9], [-0.1, 0.9, 0.42])], ['open', at([-20, 98, 26], [0.3, 0.1, 1], [0.2, 1, 0])]],
  [-0.7, ['palm', at([3, 107, 36], [-0.5, 0.1, 0.86], [-0.1, 0.86, 0.5])], ['ends', at([3, 107.6, 36], [0.5, -0.1, -0.86], [-0.1, 0.86, 0.5])]],
  both(0.1, 'ends', at([12, 113, 38], [-0.80, 0.55, 0.05], [0.45, 0.70, 0.50]), { bend: [0.10, 0, 0], drop: 2 }),
  both(1.0, 'ends', at([4.4, 111, 39], [-0.92, 0.36, 0.05], [0.33, 0.80, 0.46])), both(2.35, 'ends', at([4.0, 109, 39], [-1, 0.06, 0], [0.05, 0.9, 0.42])),
  both(2.85, 'arch', at([2.2, 111, 39], [-1, 0.12, 0], [0.10, 0.9, 0.42]), { bend: [0.16, 0, 0], drop: 3 }), both(3.3, 'arch', at([2.4, 111, 39], [-1, 0.10, 0], [0.10, 0.9, 0.42])),
  [4.0, ['palm', at([3, 104, 37], [-0.80, 0.10, 0.55], [-0.12, 0.90, 0.40])], ['ends', at([0, 108.5, 38], [0.30, 0, -1], [0, 0.88, 0.46])], { bend: [0.08, 0, 0], drop: 0 }],
  [4.85, ['palm', at([19, 99, 35], [-0.85, 0.15, 0.45], [-0.30, 0.90, 0.30])], ['ends', at([-17, 137, 36], [-0.2, 0.75, -0.6], [0.72, -0.50, -0.45])], { bend: [0.02, -0.12, -0.10], drop: 0 }],
  [6.9, ['palm', at([21, 97, 35], [-0.85, 0.15, 0.45], [-0.35, 0.88, 0.30])], ['ends', at([-22, 144, 32], [-0.2, 0.75, -0.6], [0.76, -0.46, -0.45])], { bend: [-0.02, -0.16, -0.14], drop: 1 }],
  [7.75, ['fan', at([10, 112, 41], [0.05, 1, 0.05], [0.05, 0.05, 1])], ['open', at([-3, 122, 47], [0.2, 0.9, 0.2], [0.4, 0.1, 1])], { bend: [0.10, 0, 0], drop: 3 }],
  [8.5, ['fan', at([11, 113, 42], [0, 1, 0.05], [0.05, 0.05, 1])], ['open', at([-22, 122, 38], [0.2, 0.9, 0.2], [0.4, 0.1, 1])], { bend: [-0.02, 0.10, 0.05], drop: 0 }],
  [9.8, ['fan', at([12, 115, 42], [0, 1, 0.05], [0.10, 0.05, 1])], ['open', at([-26, 118, 32], [0.2, 0.9, 0.2], [0.4, 0.1, 1])]],
  [10.35, ['fan', at([13, 116, 40], [0, 1, 0.05], [-0.15, 0.05, -1])], ['open', at([-27, 114, 30], [0.2, 0.9, 0.2], [0.4, 0.1, 1])], { bend: [0.02, -0.12, -0.04], drop: 2 }],
  [11.2, ['fan', at([12, 114, 41], [0, 1, 0.05], [-0.10, 0.05, -1])], ['open', at([-18, 112, 38], [0.2, 0.9, 0.2], [0.4, 0.1, 1])]],
  [12.0, ['sides', at([1.5, 108, 40], [-0.30, 0.15, 0.94], [0.10, 0.92, 0.36])], ['sides', at([1.5, 108.6, 40], [0.30, 0.15, 0.94], [-0.10, 0.92, 0.36])], { bend: [0.10, 0, 0], drop: 0 }],
  both(12.7, 'sides', at([14, 112, 41], [-0.25, 0.30, 0.90], [-0.12, 0.90, 0.38]), { bend: [0.02, 0.06, 0], drop: 3 }), both(13.9, 'sides', at([16, 116, 41], [-0.25, 0.30, 0.90], [-0.12, 0.90, 0.38]), { bend: [0.02, -0.06, 0], drop: 0 }), both(15.2, 'sides', at([14, 112, 42], [-0.25, 0.30, 0.90], [-0.12, 0.90, 0.38]), { bend: [0.06, 0, 0], drop: 3 }),
  both(16.1, 'petal', at([4.5, 116, 41.2], [-0.45, 0.88, 0], [0.05, 0, 1]), { bend: [0.06, 0, 0], drop: 0 }), both(18.9, 'petal', at([5.5, 118, 43], [-0.45, 0.88, 0], [0.05, 0, 1]), { bend: [-0.02, 0, 0], drop: 0 }),
  [19.9, ['palm', at([15, 105, 34], [-0.80, 0.10, 0.55], [-0.12, 0.90, 0.40])], ['tip', at([-14, 131, 42], [0, -0.55, 0.83], [0, 0.83, 0.55])], { bend: [0.02, 0.06, 0], drop: 2 }],
  [22.9, ['palm', at([17, 103, 33], [-0.80, 0.10, 0.55], [-0.12, 0.90, 0.40])], ['tip', at([-17, 139, 42], [0, -0.55, 0.83], [0, 0.83, 0.55])], { bend: [-0.02, 0.10, 0.03], drop: 0 }],
  [23.9, ['open', at([4, 104, 37], [-0.45, 0.1, 0.9], [-0.1, 0.9, 0.42])], ['palm', at([-5, 104, 37], [0.80, 0.10, 0.55], [0.12, 0.92, 0.36])], { bend: [0.16, 0, 0], drop: 6 }],
  [24.5, ['palm', at([27, 104, 30], [-0.75, 0.15, 0.60], [-0.20, 0.95, 0.15])], ['palm', at([-26, 114, 32], [0.75, 0.15, 0.60], [0.20, 0.95, 0.15])], { bend: [-0.05, 0.05, 0.05], drop: 0 }],
  [26.6, ['palm', at([29, 105, 30], [-0.75, 0.15, 0.60], [-0.22, 0.95, 0.15])], ['open', at([-29, 120, 30], [0.4, 0.3, 0.8], [0.3, 0.9, 0.2])], { bend: [-0.08, 0.08, 0.08], drop: 0 }],
  [27.7, ['palm', at([14, 103, 34], [-0.80, 0.10, 0.55], [-0.12, 0.92, 0.36])], ['two', at([4, 106, 40], [0.95, 0.1, 0.3], [-0.1, 0.92, 0.38])], { bend: [0.08, 0.04, 0], drop: 3 }],
  [28.3, ['palm', at([15, 101, 33], [-0.80, 0.10, 0.55], [-0.12, 0.92, 0.36])], ['two', at([-2, 124, 40], [0.7, 0.3, 0.6], [0.1, 0.92, 0.38])], { bend: [0.04, 0.24, 0], drop: 2 }],
  [28.75, ['palm', at([17, 100, 31], [-0.80, 0.10, 0.55], [-0.12, 0.92, 0.36])], ['two', at([-22, 128, 60], [-0.2, 0.2, 1], [0.1, 0.96, 0.26])], { bend: [0.10, -0.16, 0], drop: 0 }],
  [30.6, ['palm', at([17, 100, 31], [-0.80, 0.10, 0.55], [-0.12, 0.92, 0.36])], ['two', at([-20, 130, 50], [-0.1, 0.5, 0.85], [0.1, 0.86, -0.5])], { bend: [0, -0.02, 0], drop: 2 }],
  [31.0, ['palm', at([18, 99, 30], [-0.80, 0.10, 0.55], [-0.12, 0.92, 0.36])], ['two', at([-19, 130, 44], [-0.1, 0.95, 0.3], [0.1, 0.25, 0.95])], { bend: [-0.04, 0, 0], drop: 0 }],
  [32.6, ['palm', at([19, 97, 27], [-0.80, 0.10, 0.55], [-0.12, 0.92, 0.36])], ['two', at([-13, 136, 47], [0, 1, 0.05], [0.1, 0, 1])], { bend: [0.02, 0.05, 0], drop: 0 }],
  [33.2, ['palm', at([19, 96, 26], [-0.80, 0.10, 0.55], [-0.12, 0.92, 0.36])], ['two', at([-10, 139, 54], [0, 1, 0.03], [-0.05, 0, -1])], { bend: [0.06, 0.08, 0], drop: 0 }],
  [34, ['palm', at([19, 96, 26], [-0.80, 0.10, 0.55], [-0.12, 0.92, 0.36])], ['two', at([-10, 139, 54], [0, 1, 0.03], [-0.05, 0, -1])], { bend: [0.06, 0.08, 0], drop: 0 }],
];

// --- between the keys
const seek = (u) => { let i = 0; while (i < KEYS.length - 2 && u >= KEYS[i + 1][0]) i++; return [i, ease((u - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]))]; };
const place = (u, h) => { const [i, k] = seek(u); return mix(KEYS[i][h + 1][1], KEYS[i + 1][h + 1][1], k); };
/** The hands at a beat, in the space of the body, for Hands (body.js). */
export function hands(u) {
  const [i, k] = seek(u), out = { touch: {} };
  for (const [h, s, n] of [[0, 1, 'L'], [1, -1, 'R']]) { const f = mix(KEYS[i][h + 1][1], KEYS[i + 1][h + 1][1], k), a = REL[i][h], b = REL[i + 1][h], m = lerp(a.w, b.w, k), q = between(a.q, b.q, k), to = (v) => rot(f.q, v); out['arm' + n] = { wrist: add(f.p, to(m)), fingers: to(rot(q, Y)), palm: to(rot(q, Z)) }; out.touch[n] = { tips: a.tips.map((v, j) => add(f.p, to(lerp(v, b.tips[j], k)))), k: 1 }; }
  return out;
}
const IDLE = { bend: [0.03, 0, 0], drop: 0 }; let last_ = IDLE; const BODY = KEYS.map((k) => (last_ = k[3] ?? last_));
/** What the back and the knees do. */
export const stance = (u) => { const [i, k] = seek(u); return { bend: lerp(BODY[i].bend, BODY[i + 1].bend, k), drop: BODY[i].drop + (BODY[i + 1].drop - BODY[i].drop) * k }; };

// --- the cards
const lies = (j, n = COUNT) => (j - (n - 1) / 2) * T, noise = Array.from({ length: COUNT }, (_, i) => { const x = sin(i * 12.9898 + 4) * 43758.5453; return x - floor(x) - 0.5; }), LOW = -hh + 1.1;
const inFan = (f, o, k) => { const a = (o / (COUNT - 1) - 0.5) * FAN * k; return put(f, [sin(a) * LOW, LOW - cos(a) * LOW, lies(o)], about(Z, a)); };
/** Card i (its place in the deck) at beat u: { p, q, bend, glow }. away: 0 to 1, the shown card goes back into the deck; lean: how it is turned between the fingers. */
export function card(i, u, away = 0, lean = [0, 0]) {
  const on = (a, b) => ease((u - a) / (b - a)), L = place(u, 0), Rr = place(u, 1), n = noise[i], left = i < HALF, lane = i % HALF, one = i === CHOSEN; let c, bend = 0, glow = 0;
  if (u < 4.4) {      // cut, riffle, bridge
    const o = lane * 2 + !left, s = left ? 1 : -1, off = on(-0.6, 0), M = at([0, 107 + 4 * on(2.3, 2.85) - 4 * on(3.3, 4), 39], [-1, 0, 0], [0, 0.9, 0.42]);
    const flat = lies(i) * (1 - off) + lies(lane, HALF) * off; c = left ? put(L, [n * 0.1, n * 0.1, flat]) : mix(put(L, [n * 0.1, n * 0.1, flat], about(Z, PI)), put(Rr, [n * 0.1, n * 0.1, flat]), on(-0.72, -0.55)); bend = 0.055 * on(0.3, 1);
    const t = u - 1 - o / COUNT * 1.1, fall = ease(t / 0.32), push = on(2.35, 2.85), arch = push * (1 - ease((u - 3 - o / COUNT * 0.55) / 0.30)); glow = 0.8 * sin(PI * clamp(t / 0.5)) + 0.9 * arch;
    if (fall) { const m = { p: add(M.p, rot(M.q, [n * 0.3 * (1 - push), -s * 3.7 * (1 - push), lies(o) + 2.6 * arch])), q: times(M.q, about(Z, left ? 0 : PI)) }; c = mix(c, m, fall); bend = bend * (1 - fall) - 0.15 * arch; }
    const square = on(3.9, 4.35); if (square) c = mix(c, put(Rr, [0, 0, lies(o)], about(Z, left ? 0 : PI)), square);
  } else if (u < 11.7) {      // spring, fan
    const o = lane * 2 + !left, t = (u - 5 - (1 - o / COUNT) * 1.35) / 0.55, k = clamp(t), spin = about(Z, left ? 0 : PI), end = put(L, [n * 0.2 * (1 - on(7, 7.6)), 0, lies(o)], about(Z, (left ? 0 : PI) * (1 - on(7.05, 7.7))));
    c = put(Rr, [0, 0, lies(o)], spin); bend = 0.07 * on(4.5, 5); if (k) { const w = 4 * k * (1 - k); c = mix(c, end, k); c = { p: add(c.p, [0, 9 * w, 8 * w]), q: c.q }; bend = 0.07 * (1 - k) - 0.10 * w; glow = 1.2 * w; }
    const open = over((u - 8) / 0.75) * (1 - on(11.1, 11.6)); if (u > 7.6) { c = mix(c, inFan(L, o, open), on(7.6, 7.75)); glow = 0.9 * open + 0.8 * on(8, 8.2) * (1 - on(8.4, 9.4)); }
  } else if (u < 16) {      // the Charlier cut, in both hands at once
    const o = lane * 2 + !left, whole = inFan(L, o, 0), mine = o < HALF ? L : Rr, j = o % HALF, low = j < HALF / 2; const cuts = floor(clamp((u - 12.75) / 3) * 3 + 1e-6), t = clamp(((u - 12.75) % 1) / 0.80), busy = u > 12.75 && u < 15.75, turn = busy ? ease(t) : 0, under = low !== (cuts % 2 === 1), h = j % (HALF / 2), q = HALF / 2, zLow = lies(h, HALF), zHigh = lies(h + q, HALF), s = o < HALF ? 1 : -1;
    const lift = sin(PI * turn), swing = under ? 1.75 * lift : 0.12 * lift, z = under ? zLow + (zHigh - zLow) * ease((turn - 0.45) / 0.55) : zHigh + (zLow - zHigh) * ease(turn / 0.5), hinge = under ? s * hw : -s * hw, a = under ? -s * swing : s * swing, rx = cos(a), rz = sin(a);
    c = { p: add(mine.p, rot(mine.q, [hinge - hinge * rx, 0, z + hinge * rz + (under ? 0 : 1.6 * lift)])), q: times(mine.q, about(Y, a)) }; c = mix(whole, c, on(11.75, 12.1)); glow = 0.35 + 0.9 * lift * under;
  } else if (u < 19.95) {      // the flower: five packets that open and turn on the beat
    const o = lane * 2 + !left, g = floor(o / 8), h = o % 8, mine = o < HALF ? L : Rr, from = put(mine, [0, 0, lies(o % HALF, HALF)]), open = over((u - 16.15) / 0.6) * (1 - on(19.1, 19.7)), step = u < 17 ? 0 : floor(u - 17 + 1e-6) + over(((u - 17) % 1) / 0.6), a = g * 2 * PI / 5 + (u < 17 ? 0 : min(step, 3)) * 2 * PI / 5 + 0.35 * on(16, 17), C = at([0, 117 + on(16, 19), 43], Y, [0, 0.05, 1]);
    c = put(C, [-sin(a) * 5.6 * open, cos(a) * 5.6 * open, lies(o) * 1.5 + 0.28 * sin(a + 1) * open], about(Z, a * open + 0.10 * (h - 3.5) * open)); c = mix(from, c, on(15.9, 16.25)); c = mix(c, put(L, [0, 0, lies(o)]), on(19.35, 19.9)); glow = 1.1 * open;
  } else {
    const o = lane * 2 + !left, me = o === 0, deck = put(L, [n * 0.15, 0, lies(o)]), deckR = put(Rr, [n * 0.1, 0, lies(o)]); c = deck;
    if (u < 24.4) { c = mix(deck, deckR, on(23.6, 23.95)); if (one) { const up = on(19.75, 20.05), S = { p: Rr.p, q: times(times(Rr.q, about(X, 0.13 * sin(u * 7))), about(Z, 9 * PI * (u - 19.8))) }; c = mix(c, S, up * (1 - on(23.2, 23.8))); if (u > 23.1 && u < 23.9) c.p = add(c.p, [0, 13 * sin(PI * clamp((u - 23.1) / 0.75)), 0]); glow = 1.6 * up * (1 - on(23.2, 23.8)); } }
    else if (u < 27.65) {      // the arch over the head: thrown up with one hand, caught with the other
      const t = (u - 24.5 - o / COUNT * 1.15) / 1.7, k = clamp(t), a = place(24.6, 1), q = mix(deckR, deck, ease(k)); c = k <= 0 ? deckR : k >= 1 ? deck : { p: [a.p[0] + (deck.p[0] - a.p[0]) * k, a.p[1] + (deck.p[1] - a.p[1]) * k + 4 * 76 * k * (1 - k), a.p[2] + (deck.p[2] - a.p[2]) * k + 5 * sin(PI * k)], q: times(q.q, times(about(X, 2 * PI * k), about(Y, 0.5 * n * sin(PI * k)))) }; glow = 1.6 * sin(PI * k);
    }
    if (one && u > 27.4) {      // drawn with two fingers, thrown, back again, caught
      const k = clamp((u - 28.62) / 2.35), held = Rr; c = mix(c, held, on(27.4, 27.75)); if (k > 0 && k < 1) { const a = place(28.62, 1), b = place(30.97, 1), w = sin(PI * k), f = mix(a, b, ease(k)); c = { p: add(f.p, [-10 * sin(2 * PI * k), 10 * w, 88 * w]), q: times(times(f.q, about(X, 0.25 * w)), about(Z, 14 * PI * k)) }; glow = 1.5; }
      if (u > 31) { c = { p: held.p, q: times(held.q, times(about(Y, lean[0] * on(33, 34)), about(X, lean[1] * on(33, 34)))) }; glow = 0.25 + 1.6 * sin(PI * clamp((u - 32.2) / 1.6)); } if (away) c = mix(c, deck, ease(away));
    }
    void me;
  }
  c.bend = bend; c.glow = glow; return c;
}
