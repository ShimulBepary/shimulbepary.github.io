// The way a person solves a Rubik's cube, layer by layer, as pure logic. Yellow stays on top the whole time, white at the bottom.
// A state says for every piece on which side each of its colours shows: { UF: 'DL', ... } means the white-green edge shows white on the yellow side.
// Sides are called by the colour of their centre: U white, D yellow, F green, B blue, L orange, R red. "Local" moves are the ones a
// person thinks in: U is the top, F the side in front, R the side on the right.
import { FACES } from './turns.js';
export const RING = ['F', 'L', 'B', 'R'];      // the four sides, clockwise from above when yellow is on top
export const TRICK = ['R', 'U', "R'", "U'"], LEFT = ["L'", "U'", 'L', 'U'];
const CYCLE = { U: 'FLBR', D: 'FRBL', F: 'URDL', B: 'ULDR', R: 'UBDF', L: 'UFDB' }, N = { undefined: 1, 2: 2, "'": 3 }, HOW = ['', '', '2', "'"];
const PETALS = ['UF', 'UL', 'UB', 'UR'], CORNERS = ['UFR', 'URB', 'UBL', 'ULF'], MIDDLE = ['FR', 'FL', 'BR', 'BL'], TOP = ['DF', 'DL', 'DB', 'DR'], ROOF = ['DRF', 'DFL', 'DLB', 'DBR'];
export const ALL = [...PETALS, ...CORNERS, ...MIDDLE, ...TOP, ...ROOF];
const ring = (i) => RING[((i % 4) + 4) % 4];

/** What a cube of turns.js looks like as such a state. */
export const read = (cube) => { const c = Object.entries(cube.centres()), side = (d) => c.find(([, v]) => v.every((x, i) => x === d[i]))[0]; return Object.fromEntries(ALL.map((h) => { const home = [0, 1, 2].map((i) => [...h].reduce((s, k) => s + FACES[k][i], 0)), p = cube.all.find((q) => q.home.every((x, i) => x === home[i])); return [h, [...h].map((k) => side(cube.now(p, FACES[k]))).join('')]; })); };
const one = (at, m) => { const c = CYCLE[m[0]]; return at.includes(m[0]) ? [...at].map((x) => { const i = c.indexOf(x); return i < 0 ? x : c[(i + N[m[1]]) % 4]; }).join('') : at; };
/** A state after some moves (sides by colour). */
export const after = (s, moves) => moves.reduce((t, m) => Object.fromEntries(Object.entries(t).map(([h, at]) => [h, one(at, m)])), s);
/** A local move, said by colours, for someone who has side number i of the ring in front. */
export const real = (m, i) => ({ U: 'D', D: 'U', F: ring(i), R: ring(i + 1), B: ring(i + 2), L: ring(i + 3) })[m[0]] + (m[1] ?? '');
const top = (n) => (n = ((n % 4) + 4) % 4) ? ['U' + HOW[n]] : [];

const ok = (s, list) => list.every((h) => s[h] === h), good = (at, h) => at === h || at[0] === 'D', cross = (s) => TOP.every((h) => s[h][0] === 'D');
const sides = (s) => [0, 1, 2, 3].map((r) => ok(after(s, top(r).map((m) => real(m, 0))), TOP)).indexOf(true), placed = (at, h) => [...h].every((k) => at.includes(k));
/** The first goal that is not reached yet: 0 petals, 1 white cross, 2 white corners, 3 middle ring, 4 yellow cross, 5 its sides, 6 corners in place, 7 corners twisted, 8 solved. */
export const stage = (s) => !ok(s, PETALS) ? (PETALS.every((h) => good(s[h], h)) ? 1 : 0) : !ok(s, CORNERS) ? 2 : !ok(s, MIDDLE) ? 3 : !cross(s) ? 4 : !ok(s, TOP) ? 5 : !ROOF.every((h) => placed(s[h], h)) ? 6 : !ok(s, ROOF) ? 7 : 8;
/** Which side is in front when the corner between these two sides is front right. */
const corner = (at) => RING.findIndex((k, i) => at.includes(k) && at.includes(ring(i + 1)));

// each answer: { say, piece, parts: [{ front, moves, left?, times? }] }; a part is one hold of the cube
const petal = (s) => { const at = PETALS.map((h) => s[h]), had = PETALS.map((h) => good(s[h], h)), seen = new Set([at.join()]); let row = [{ at, way: [] }];
  for (let depth = 0; depth < 6; depth++) { const next = []; for (const { at, way } of row) for (const f of 'DFLBR') { if (way.at(-1)?.[0] === f) continue; for (const how of ['', "'", '2']) { const m = f + how, now = at.map((x) => one(x, m)), key = now.join(); if (seen.has(key)) continue; seen.add(key); const w = [...way, m], fine = now.map((x, i) => good(x, PETALS[i])); if (fine.every((x, i) => x || !had[i]) && fine.some((x, i) => x && !had[i])) { const local = (i) => w.map((m) => ['U', 'F', 'R', 'B', 'L'].find((k) => real(k, i) === m[0]) + (m[1] ?? '')), i = [0, 1, 2, 3].sort((a, b) => cost(local(a)) - cost(local(b)))[0]; return { say: 'petal', piece: PETALS[fine.findIndex((x, j) => x && !had[j])], parts: [{ front: i, moves: local(i) }] }; } next.push({ at: now, way: w }); } } row = next; } };
const cost = (w) => w.reduce((n, m) => n + ({ B: 9, L: 2 }[m[0]] ?? 0), 0);      // hold the cube so that everything happens in sight
const down = (s) => { const h = PETALS.filter((h) => s[h] !== h).sort((a, b) => turns(a) - turns(b))[0]; function turns(h) { const n = (RING.indexOf(s[h][1]) - RING.indexOf(h[1]) + 4) % 4; return n === 3 ? 1 : n; } const i = RING.indexOf(h[1]), n = RING.indexOf(s[h][1]) - i; return { say: 'down', piece: h, parts: [{ front: i, moves: [...top(n), 'F2'] }] }; };
const repeat = (s, moves, i, done, most = 6) => { let n = 0, t = s; const real_ = moves.map((m) => real(m, i)); while (!done(t)) { if (++n > most) return null; t = after(t, real_); } return n; };
const whiteCorner = (s) => { const up = CORNERS.filter((h) => s[h] !== h && s[h].includes('D'));
  if (!up.length) { const h = CORNERS.find((h) => s[h] !== h); return { say: 'stuck', piece: h, parts: [{ front: corner(s[h]), moves: TRICK, times: 1 }] }; }
  const ways = up.map((h) => { const i = corner(h), first = top(corner(s[h]) - i), t = after(s, first.map((m) => real(m, i))), done = (t) => t[h] === h, a = repeat(t, TRICK, i, done), b = repeat(t, LEFT, i + 1, done), left = b < a; return { h, i, first, n: left ? b : a, left }; }).sort((a, b) => a.n * 4 + a.first.length - b.n * 4 - b.first.length), { h, i, first, n, left } = ways[0], front = left ? i + 1 : i;
  return { say: 'corner', piece: h, parts: [...(first.length ? [{ front, moves: first, left }] : []), { front, moves: left ? LEFT : TRICK, times: n, left }] }; };
const right = (i) => [{ front: i, moves: ['U', ...TRICK] }, { front: i + 1, moves: LEFT, left: true }], left = (i) => [{ front: i, moves: ["U'", ...LEFT], left: true }, { front: i - 1, moves: TRICK }];
const middle = (s) => { const up = MIDDLE.filter((h) => s[h].includes('D')); if (!up.length) { const h = MIDDLE.find((h) => s[h] !== h); return { say: 'stuckEdge', piece: h, parts: right(corner(s[h])) }; }
  const ways = up.map((h) => { const k = s[h][0] === 'D' ? 1 : 0, i = RING.indexOf(h[k]), first = top(RING.indexOf(s[h][k]) - i), to = h[1 - k]; return { h, i, first, right: to === ring(i + 1) }; }).sort((a, b) => a.first.length - b.first.length), w = ways[0]; return { say: w.right ? 'edgeRight' : 'edgeLeft', piece: w.h, parts: [...(w.first.length ? [{ front: w.i, moves: w.first, left: !w.right }] : []), ...(w.right ? right(w.i) : left(w.i))] }; };
const CROSS = ['F', ...TRICK, "F'"], yellow = (s) => { const need = (t, n) => cross(t) ? 0 : n ? 1 + Math.min(...[0, 1, 2, 3].map((i) => need(after(t, CROSS.map((m) => real(m, i))), n - 1))) : 9, i = [0, 1, 2, 3].map((i) => need(after(s, CROSS.map((m) => real(m, i))), 2)), up = TOP.filter((h) => s[h][0] === 'D').map((h) => RING.indexOf(s[h][1])); return { say: !up.length ? 'dot' : (up[1] - up[0]) % 2 ? 'hook' : 'line', piece: null, parts: [{ front: i.indexOf(Math.min(...i)), moves: CROSS }] }; };
const SWAP = ['R', 'U', "R'", 'U', 'R', 'U2', "R'"], match = (s) => { const r = sides(s); if (r >= 0) return { say: 'align', piece: null, parts: [{ front: 0, moves: top(r) }] };
  let best = null; for (const r of [0, 1, 3, 2]) { const t = after(s, top(r).map((m) => real(m, 0))), fit = TOP.filter((h) => t[h] === h).length; for (let i = 0; i < 4; i++) { const u = after(t, SWAP.map((m) => real(m, i))), q = sides(u), n = (q < 0 ? 100 : 0) + (fit === 2 ? 0 : 10) + top(r).length + (q > 0 ? 1 : 0); if (!best || n < best.n) best = { n, r, i, q }; } }
  return { say: best.q < 0 ? 'swapTwice' : 'swap', piece: null, parts: [...(best.r ? [{ front: best.i, moves: top(best.r) }] : []), { front: best.i, moves: SWAP }, ...(best.q > 0 ? [{ front: best.i, moves: top(best.q) }] : [])] }; };
const ROUND = ['U', 'R', "U'", "L'", 'U', "R'", "U'", 'L'], places = (s) => { const all = (t) => ROOF.every((h) => placed(t[h], h)), h = ROOF.find((h) => placed(s[h], h)); if (!h) return { say: 'noCorner', piece: null, parts: [{ front: 0, moves: ROUND }] }; const i = corner(h); return { say: 'oneCorner', piece: h, parts: [{ front: i, moves: ROUND, times: repeat(s, ROUND, i, all, 3) }] }; };
export const TWIST = ["R'", "D'", 'R', 'D']; const twist = (s) => { const i = corner(ROOF.find((h) => s[h] !== h)), parts = []; let t = s; const go = (moves, times) => { parts.push({ front: i, moves, ...(times && { times }) }); for (let n = 0; n < (times ?? 1); n++) t = after(t, moves.map((m) => real(m, i))); };
  const here = () => ROOF.find((h) => corner(t[h]) === i && t[h].includes('D') || (corner(t[h]) === i && !CORNERS.includes(h))); for (let n = 0; n < 4; n++) { const h = here(); if (t[h][0] !== 'D') go(TWIST, repeat(t, TWIST, i, (t) => t[h][0] === 'D' && corner(t[h]) === i)); let r = 0; for (let k = 1; k < 4 && !r; k++) { const u = after(t, top(k).map((m) => real(m, i))), g = ROOF.find((h) => corner(u[h]) === i); if (u[g][0] !== 'D') r = k; } if (!r) break; go(top(r)); }
  for (let k = 1; k < 4; k++) if (stage(after(t, top(k).map((m) => real(m, i)))) === 8) { go(top(k)); break; } return { say: 'twist', piece: null, parts }; };

/** What a person would do next, or null when the cube is solved. */
export const next = (s) => { const n = stage(s); return n > 7 ? null : { stage: n, ...[petal, down, whiteCorner, middle, yellow, match, places, twist][n](s) }; };
/** All moves of an answer, by the colours of the sides. */
export const moves = (answer) => answer.parts.flatMap((p) => Array.from({ length: p.times ?? 1 }, () => p.moves).flat().map((m) => real(m, p.front)));
