// The cuts of the introduction (show.js) and of the cards (free.js). Every one is something that really happens in the picture and says what comes next: the
// camera dives into the question mark, through the laptop, through a frame of fingers; the picture becomes a drawing board, a sheet of paper, a cube.
// All of them go fastest exactly on the drum and come to rest one beat later. The old picture is kept (film.keep, light.js); the last pass bends both.
import { SONGS } from './songs.js';
const { min, max, exp } = Math, clamp = (x) => max(0, min(1, x)), soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const UP = [0, 1], LEFT = [-1, 0], RIGHT = [1, 0], IN = [0, 0];
/** Seconds in a bar of the introduction; in a beat of the cards. */
const BAR = 480 / SONGS.intro.bpm / (SONGS.intro.speed ?? 1), BEAT = 60 / SONGS.cards.bpm / (SONGS.cards.speed ?? 1);
/** How long the way is before the drum and after it, and how long the shutter is open, in seconds. The cards are quicker. */
const BEFORE = 0.22, AFTER = 0.46, SHUTTER = 0.018, QUICK = [0.20, 0.42];
/** The camera is in the new place this many bars before the drum. */
export const LEAD = BEFORE / BAR;
/** The kinds: CARRY, the camera goes on in one direction. DIVE, into a letter. SCREEN, into anything with four corners. BOARD, from one drawing board to the next. PEEL, a sheet comes off. TURN, three layers turn. */
export const CARRY = 0, DIVE = 1, SCREEN = 2, BOARD = 3, PEEL = 4, TURN = 5;
/** [bar, kind, which way or what it goes into (show.js, doors)]. Bar 2 has the eyes; the posters (5 to 6) are plain cuts; at 8.5 the camera itself swings round. */
export const CUTS = [[1, DIVE, 'face'], [2.5, SCREEN, 'laptop'], [3, SCREEN, 'fingers'], [4, BOARD], [6, PEEL], [7, TURN], [8, DIVE, 'letter']];
/** The picture shrinks to a board on this drum, before the camera leaves it: [bar, how long that takes in bars]. */
const SHRINK = [3.75, 0.10];
/** The eyes: [bar, how far they are shut]. */
const LIDS = [[1.80, 0], [1.90, 1], [1.985, 1], [2.07, 0]];

/** x: seconds from the drum. Quicker and quicker until it, where the way is half done; then it settles. The speed never jumps: s is what the camera brings along at the start (1: it goes on just as fast), and it leaves the drum as fast as it came. */
const way = (x, [b, a], s = 0) => { const n = 2.1, t = clamp(1 + x / b); return x < 0 ? 0.5 * (s * t + (1 - s) * t ** n) : 1 - 0.5 * (1 - clamp(x / a)) ** ((s + (1 - s) * n) * a / b); }, turn = (x, [dx, dy], t = QUICK, s = 0) => (x < -t[0] || x > t[1] ? null : [dx, dy, way(x, t, s), way(x - SHUTTER, t, s)]), LONG = [BEFORE, AFTER];
/** What share of that start speed the camera has already: rate, how fast the door grew before the cut, per second. */
const brought = (kind, rate, corners) => clamp(rate * BEFORE / 0.5 / (kind === DIVE ? 9.6 : 1.9 * Math.max(0.3, -Math.log(size(corners))))) * 0.95;
/** The cut that is under way at bar b: { go: [which way, x and y, how far, how far a moment ago], kind, door }, or null. door: { corners, rate }, as the camera saw it last. */
export function cutAt(b, door) { const c = CUTS.findLast(([t]) => b >= t - LEAD), go = c && turn((b - c[0]) * BAR, IN, LONG, door && c[2] ? brought(c[1], door.rate, door.corners) : 0); return go ? { go, kind: c[1], door: c[2] } : null; }
export const lidAt = (b) => { const i = LIDS.findLastIndex(([t]) => b >= t); if (i < 0 || i === LIDS.length - 1) return 0; const [t0, a] = LIDS[i], [t1, z] = LIDS[i + 1]; return a + (z - a) * soft((b - t0) / (t1 - t0)); };
/** How far the picture is a board already: 0 it fills the screen, 1 it lies on the table. */
export const boardAt = (b) => { const x = (b - SHRINK[0]) / SHRINK[1]; return x < 0 || b > 4 + AFTER / BAR ? 0 : 1 - (1 - clamp(x)) ** 3 * (1 + 0.6 * clamp(x)); };

// --- the cards, in beats of their song. On four drums the camera goes somewhere else, the way the cards go
export const EARLY = QUICK[0] / BEAT;
/** [beat, kind, which way, where the camera is then: how far round Shimul, how far away, how high it looks, how far beside Shimul; the same on a phone held upright]. */
export const VIEWS = [[8, CARRY, RIGHT, [0.36, 1.16, 1.20], [0.36, 1.50, 1.62]], [16, CARRY, IN, [-0.06, 0.96, 1.20], [-0.06, 1.28, 1.44]], [20, CARRY, LEFT, [-0.52, 1.30, 1.30], [-0.45, 1.60, 1.70]], [24, CARRY, UP, [-0.15, 1.72, 1.40], [-0.12, 2.02, 1.75]]];
/** The lens moves in a little with a hit and lets go: [beat, how much]. */
const HITS = [[0, 1], [4, 0.7], [6, 0.6], [10, 0.5], [12, 0.7], [13, 0.6], [14.5, 0.7], [18, 0.5], [19.25, 0.5], [22, 0.5], [28, 0.6], [32, 1]];
export const lensAt = (b) => { const h = HITS.findLast(([t]) => b >= t); return h ? h[1] * exp(-(b - h[0]) * BEAT * 7) : 0; };
/** view: the view the camera really went to, -1 for none. */
export const dealt = (b, view) => { const v = VIEWS[view], go = v && turn((b - v[0]) * BEAT, v[2]); return go ? { go, kind: v[1] } : null; };

/** Sets the 3 by 3 matrix m: from the unit square to four corners (lower left, lower right, upper right, upper left). */
export function square(m, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) { const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1 || 1e-9, g = (dx3 * dy2 - dx2 * dy3) / d, h = (dx1 * dy3 - dx3 * dy1) / d; return m.set(x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1); }
const FULL = [[0, 0], [1, 0], [1, 1], [0, 1]], size = (c) => { let a = 0; c.forEach(([x, y], i) => { const [p, q] = c[(i + 1) % 4]; a += x * q - p * y; }); return Math.sqrt(max(1e-5, Math.abs(a) / 2)); };
/** The corners of a door on the way to the corners of the picture. As fast as if the camera flew: every moment it grows by the same share. */
const grown = (c, k) => { const s = size(c), g = (s ** ((1 - k) ** 1.9) - s) / (1 - s + 1e-6); return c.map(([x, y], i) => [x + (FULL[i][0] - x) * g, y + (FULL[i][1] - y) * g]); };
/** u: the uniforms of the last pass. drift: where the corners of the kept picture would be by now, had its camera gone on. cut: what cutAt or dealt say, and for a door: corners (on the picture, 0 to 1), for a letter also map, cell, wide (where the next width of the font is, and how much of it), edge, heart. lid: how far the eyes are shut. board: boardAt. */
export function put(u, cut, lid = 0, board = 0, drift = null) {
  if (drift) square(u.drift_.value, drift).invert(); else u.drift_.value.identity();
  if (cut?.kind === DIVE || cut?.kind === SCREEN) { const D = cut.at; if (!D) cut = { ...cut, kind: CARRY }; else { square(u.back_.value, D.corners); if (cut.kind === SCREEN) { square(u.door_.value, grown(D.corners, cut.go[2])).invert(); square(u.was_.value, grown(D.corners, cut.go[3])).invert(); } else { u.door_.value.copy(u.back_.value).invert(); u.letters_.value = D.map; u.cell_.value.set(...D.cell); u.wide2_.value.set(...(D.wide ?? [0, 0])); u.heart_.value.set(...D.heart, D.edge); } } }
  if (cut) { u.turn_.value.set(...cut.go); u.kind_.value = cut.kind; } else u.turn_.value.z = -1; u.lid_.value = lid; u.board_.value = board;
}
/** The uniforms this needs, for light.js. */
export const doors = ({ Matrix3, Vector2, Vector3, Vector4 }) => ({ wide2_: { value: new Vector2() }, letters_: { value: null }, cell_: { value: new Vector4(0, 0, 1, 1) }, heart_: { value: new Vector3(0.5, 0.5, 0.5) }, door_: { value: new Matrix3() }, was_: { value: new Matrix3() }, back_: { value: new Matrix3() }, drift_: { value: new Matrix3() }, kind_: { value: 0 }, board_: { value: 0 } });
export const TURNS = `uniform sampler2D old, letters_; uniform vec4 turn_, cell_; uniform float lid_, kind_, board_; uniform mat3 door_, was_, back_, drift_; uniform vec3 heart_; uniform vec2 wide2_;
  vec2 mirror_(vec2 p) { return 1. - abs(1. - mod(p, 2.)); }
  vec2 thr_(mat3 m, vec2 p) { vec3 q = m * vec3(p, 1.); return q.xy / (abs(q.z) < 1e-5 ? 1e-5 : q.z); }
  /* the kept picture; its camera goes on as it was going, so nothing on the screen ever stops */
  vec3 old_(vec2 p) { return textureLod(old, mirror_(thr_(drift_, p)), 0.).rgb; }
  float in_(vec2 q) { vec2 s = step(vec2(0.), q) * step(q, vec2(1.)); return s.x * s.y; }
  float step3_(float a, float b, float x) { return smoothstep(a, b, x); }
  /* into a letter (letters_, cell_): it comes at us, the next picture stands inside it, and it has thick walls when we pass */
  float letter_(vec2 q) { return in_(q) > .5 ? mix(texture2D(letters_, cell_.xy + q * cell_.zw).r, texture2D(letters_, cell_.xy + q * cell_.zw + vec2(0., wide2_.x)).r, wide2_.y) - heart_.z : -.5; }
  vec3 dive_(vec2 v, float k) { float s = exp(-mix(9.6, 7.2, step3_(.3, .9, length(thr_(back_, vec2(.5, 1.)) - thr_(back_, vec2(.5, 0.))))) * k); /* a small opening needs more speed to be open on the drum */ vec2 c = thr_(back_, heart_.xy), at = mix(c, vec2(.5), step3_(0., .45, k)), p = c + (v - at) * s, d = c + (v - mix(at, vec2(.5), .5)) * s * 1.22; float w = .015 + .10 * s, end = step3_(.60, .76, k), m = max(step3_(-w, w, letter_(thr_(door_, p))), end), deep = max(step3_(-w, w, letter_(thr_(door_, d))), end);
    vec3 in3 = texture2D(a, mirror_(.5 + (v - .5) * mix(.70, 1., k))).rgb, wall = mix(vec3(.98, .94, .86), vec3(.42, .36, .30), step3_(.1, .7, k)); return mix(texture2D(old, mirror_(p)).rgb, mix(wall, in3, deep * step3_(.04, .22, k)), m); }
  /* into a screen or a frame: its corners become the corners of the picture. j: where between the two moments of the shutter */
  vec3 screen_(vec2 v, float k, float j) { vec2 q = mix(thr_(door_, v), thr_(was_, v), j), p = thr_(back_, q); float on = in_(q); vec3 o = texture2D(old, mirror_(p)).rgb; return mix(o, mix(o * .5, texture2D(a, clamp(q, 0., 1.)).rgb, step3_(.0, .16, k)), on); }
  /* the drawing board: a dark table with a grid of dots, the picture is one board on it and the next one lies to the right */
  vec3 table_(vec2 v, float k, float z) { float wide = px.y / px.x, s = 1. + .36 * z, u = px.y * s; vec2 p = (v - .5) * s + .5; p.x += k * 1.12; float n = step(1.06, p.x), r = .020 * z; vec2 q = p - vec2(n * 1.12, 0.), d = (abs(q - .5) - .5) * vec2(wide, 1.) + r, dots = fract(p * vec2(wide, 1.) * 24.) - .5; float e = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
    vec3 c = (vec3(.085, .088, .098) + .13 * step3_(.10, .05, length(dots))) * (1. - .6 * exp(-max(e, 0.) * 16.)), pic = n > .5 || turn_.z < 0. ? texture2D(a, clamp(q, 0., 1.)).rgb : old_(clamp(q, 0., 1.)); c = mix(c, pic, step3_(u, -u, e)); if (z < .02) return c;
    vec2 h = abs(abs(q - .5) - .5) * vec2(wide, 1.); float far = max(h.x, h.y); c = mix(c, vec3(1., .82, .40), z * max(step3_(u * 1.8, u * .8, abs(max(d.x, d.y) - r)), step(far, .0105))); return mix(c, vec3(.05, .06, .10), z * step(far, .0065)); }
  /* a sheet of paper comes off, from the lower right corner, rolled back over itself */
  vec3 peel_(vec2 v, float k) { float wide = px.y / px.x; vec2 s = vec2(wide, 1.), dir = normalize(vec2(-.90, .44)), p = v * s; float R = .11, t = dot(p - vec2(wide, 0.), dir), T = dot(vec2(-wide, 1.), dir), c = k * (T + R) * 1.04, x = (c - t) / R, shade = 1., on = 0.; vec2 q;
    if (x > 1.) return texture2D(a, v).rgb * (1. - .62 * exp(-(x - 1.) * 1.1) * step3_(1., .8, k));
    float bow = asin(clamp(x, -1., 1.)), u = x > 0. ? R * (3.14159 - bow) : R * (3.14159 - x); q = (p + dir * (c - u - t)) / s; if (in_(q) > .5 && k > 0.) { float up = x > 0. ? bow / 1.5708 : 0.; return mix(vec3(.90, .87, .80), old_(q), .07) * (.96 - .62 * up * up); }
    if (x > 0.) { q = (p + dir * (c - R * bow - t)) / s; if (in_(q) > .5) return old_(q) * (1. - .45 * bow / 1.5708); return texture2D(a, v).rgb * .8; }
    vec2 l = (p + dir * (2. * c - R * 3.14159 - 2. * t + .05)) / s; return old_(v) * (1. - .35 * step3_(-.05, .02, min(min(l.x, 1. - l.x), min(l.y, 1. - l.y))) * step(.001, k)); }
  /* the picture is the front of a cube, and its three layers turn one after the other to the next side */
  vec3 cube_(vec2 v, float k) { float h = px.y / px.x, f = 3.0, best = 1e6; vec3 c = texture2D(a, mirror_(.5 + (v - .5) * .8)).rgb * .16 + .008, ray = vec3((v * 2. - 1.) * vec2(h, 1.), -f); float back = f + h * (1. + .34 * sin(3.14159 * clamp(k, 0., 1.)));
    for (int i = 0; i < 3; i++) { float n = float(i), l = clamp(k * 1.7 - (2. - n) * .35, 0., 1.), t = l * l * (3. - 2. * l) * 1.5708 * (i == 1 ? -1. : 1.), C = cos(t), S = sin(t); vec2 o = vec2(-S, C) * back, w = vec2(C * ray.x - S * ray.z, S * ray.x + C * ray.z); w += step(abs(w), vec2(1e-5)) * 1e-5; vec2 t1 = (-h - o) / w, t2 = (h - o) / w, lo = min(t1, t2), hi = max(t1, t2); float hit = max(lo.x, lo.y); if (hit > min(hi.x, hi.y) || hit > best) continue;
      float y = (ray.y * hit + 1.) * .5 * 3. - n; if (y < 0. || y > 1.) continue; best = hit; vec2 P = o + w * hit, q = vec2(0., (n + y) / 3.); bool front = lo.y > lo.x; q.x = front ? .5 + .5 * P.x / h : .5 + .5 * P.y / h * (P.x > 0. ? -1. : 1.); float in3 = min(min(q.x, 1. - q.x) * h * 2., min(y, 1. - y) * .667), live = 4. * l * (1. - l), edge = mix(1., step3_(.006, .022, in3), min(1., live * 3.) + (k > .02 && k < .98 ? .0 : 0.)), lit = front ? abs(C) : abs(S); c = (front ? old_(q) : texture2D(a, q).rgb) * mix(1., .25 + .75 * lit, min(1., live * 2.)) * mix(.06, 1., edge); }
    return c; }
  vec3 turned_(vec2 v, float k, float j) {
    if (kind_ > 4.5) return cube_(v, k); if (kind_ > 3.5) return peel_(v, k); if (kind_ > 2.5) return table_(v, step3_(.04, .96, k), board_ * (1. - step3_(.55, 1., k))); if (kind_ > 1.5) return screen_(v, k, j); if (kind_ > .5) return dive_(v, k);
    if (turn_.x == 0. && turn_.y == 0.) return mix(old_(.5 + (v - .5) / (1. + 1.1 * k)), texture2D(a, mirror_(.5 + (v - .5) * (1. + .55 * (1. - k)))).rgb, smoothstep(.43, .57, k));      // forward: out of the old picture, into the new one
    vec2 p = v + turn_.xy * k, q = p - turn_.xy; return p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1. ? texture2D(a, q).rgb : old_(p); }
  vec3 lids_(vec3 c, vec2 p) { if (lid_ <= 0.) return c; float x = (p.x - .5) * 2., q = 1. - x * x, R = .90 * (1. - lid_), m = mix(.5, .40, lid_) - .07 * q * lid_, e = min(m + R * (.66 + .34 * q) - p.y, p.y - m + R * (.66 + .34 * q)); vec3 thru = vec3(0.); for (int i = 0; i < 5; i++) thru += min(textureLod(a, .5 + .3 * vec2(cos(float(i) * 1.257), sin(float(i) * 1.257)), 0.).rgb, vec3(1.4)); thru *= .2; /* closed eyes are not black: light comes through the lids, soft and red */
    return mix(vec3(.022, .013, .013) + dot(thru, vec3(.3, .5, .2)) * vec3(.21, .090, .060), c * (1. - .45 * lid_), smoothstep(0., .05 + .12 * R, e)); }`;
