// The Rubik's cube as pure logic: 26 pieces that remember where they are and how they are turned. solve() runs in a worker and
// finds a real solution in four stages (Thistlethwaite's method, each stage a search from both ends).
export const FACES = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], L: [-1, 0, 0], R: [1, 0, 0] };
const add = (...v) => v.reduce((a, b) => a.map((x, i) => x + b[i])), same = (a, b) => a.every((x, i) => x === b[i]);
/** A quarter turn (or n of them) of a vector around axis 0, 1 or 2, by the right hand rule. */
export const spin = (v, axis, n) => { let r = v; for (let i = 0; i < ((n % 4) + 4) % 4; i++) { const a = (axis + 1) % 3, b = (axis + 2) % 3, q = [...r]; q[a] = -r[b] || 0; q[b] = r[a]; r = q; } return r; };
export function Pieces() {
  const all = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) all.push({ home: [x, y, z], at: [x, y, z], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] });
  const now = (p, d) => add(...p.axes.map((a, i) => a.map((x) => x * d[i]))), me = {
    all, now,
    turn(axis, layer, n) { for (const p of all) if (p.at[axis] === layer) { p.at = spin(p.at, axis, n); p.axes = p.axes.map((a) => spin(a, axis, n)); } },
    /** Where the centre of each colour is now; turning middle layers moves them. */
    centres() { return Object.fromEntries(Object.entries(FACES).map(([k, d]) => [k, all.find((p) => same(p.home, d)).at])); },
    /** The colour that shows at place `at` in direction d. */
    colour(at, d) { const p = all.find((q) => same(q.at, at)); return Object.keys(FACES).find((k) => same(now(p, FACES[k]), d)); },
    /** A move in the usual notation, for example R, U2, F'. */
    move(name) { const d = me.centres()[name[0]], axis = d.findIndex((x) => x), n = name[1] === '2' ? 2 : name[1] === "'" ? 1 : -1; return [axis, d[axis], n * (n === 2 ? 1 : d[axis])]; },
    get solved() { const c = me.centres(); return all.every((p) => Object.keys(FACES).every((k) => { const i = FACES[k].findIndex((x) => x); return p.home[i] !== FACES[k][i] || same(now(p, FACES[k]), c[k]); })); },
    read() { const c = me.centres(); return GOAL.map((s) => { const at = add(...[...s].map((k) => c[k])); return [...s].map((k) => me.colour(at, c[k])).join(''); }); },
  }; return me;
}
const GOAL = ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL', 'UFR', 'URB', 'UBL', 'ULF', 'DRF', 'DFL', 'DLB', 'DBR'], AFFECTED = [[0, 1, 2, 3, 0, 1, 2, 3], [4, 7, 6, 5, 4, 5, 6, 7], [0, 9, 4, 8, 0, 3, 5, 4], [2, 10, 6, 11, 2, 1, 7, 6], [3, 11, 7, 9, 3, 2, 6, 5], [1, 8, 5, 10, 1, 0, 4, 7]], ALLOWED = [0, 262143, 259263, 74943, 74898];
const apply = (move, state) => { let turns = (move % 3) + 1; const face = Math.floor(move / 3); let s = state; while (turns--) { const old = s; s = Uint8Array.from(old); for (let i = 0; i < 8; i++) { const corner = i > 3 ? 1 : 0, target = AFFECTED[face][i] + corner * 12, from = AFFECTED[face][(i & 3) === 3 ? i - 3 : i + 1] + corner * 12, twist = i < 4 ? (face > 1 && face < 4 ? 1 : 0) : face < 2 ? 0 : 2 - (i & 1); s[target] = old[from]; s[target + 20] = (old[from + 20] + twist) % (2 + corner); } } return s; };
const inverse = (m) => m + 2 - 2 * (m % 3);
const id = (s, phase) => { if (phase < 2) { let r = 0; for (let i = 20; i < 32; i++) r = r * 2 + s[i]; return r; } if (phase < 3) { let r = 0; for (let e = 0; e < 12; e++) r |= (s[e] >> 3) << e; for (let i = 32; i < 40; i++) r = r * 3 + s[i]; return r; } if (phase < 4) { let a = 0, b = 0, c = 0; for (let e = 0; e < 12; e++) a |= (s[e] > 7 ? 2 : s[e] & 1) << (2 * e); for (let q = 0; q < 8; q++) b |= ((s[q + 12] - 12) & 5) << (3 * q); for (let i = 12; i < 20; i++) for (let j = i + 1; j < 20; j++) c ^= s[i] > s[j] ? 1 : 0; return (a * 16777216 + b) * 2 + c; } return String.fromCharCode(...s.subarray(0, 20)); };
/** places: what read() returned. Gives moves such as ["R", "U2", ...]. */
export function solve(places) {
  let now = new Uint8Array(40); const goal = Uint8Array.from({ length: 40 }, (_, i) => (i < 20 ? i : 0)), out = [];
  places.forEach((p, i) => { let q = p, n = 0; while (!GOAL.includes(q)) { q = q.slice(1) + q[0]; if (++n > 3) throw new Error('not a cube'); } now[i] = GOAL.indexOf(q); now[i + 20] = n; });
  for (let phase = 1; phase < 5; phase++) {
    const from = id(now, phase), to = id(goal, phase); if (from === to) continue; const seen = new Map([[from, [1, null, 0]], [to, [2, null, 0]]]), queue = [now, goal]; let path = null;
    for (let h = 0; h < queue.length && !path; h++) { const old = queue[h], a = id(old, phase), side = seen.get(a)[0]; for (let m = 0; m < 18; m++) { if (!(ALLOWED[phase] & (1 << m))) continue; const s = apply(m, old), b = id(s, phase), was = seen.get(b); if (was && was[0] !== side) { let x = a, y = b, k = m; if (side > 1) { [x, y] = [b, a]; k = inverse(m); } path = [k]; while (x !== from) { const e = seen.get(x); path.unshift(e[2]); x = e[1]; } while (y !== to) { const e = seen.get(y); path.push(inverse(e[2])); y = e[1]; } break; } if (!was) { queue.push(s); seen.set(b, [side, a, m]); } } }
    if (!path) throw new Error('no way found'); for (const m of path) { now = apply(m, now); out.push(m); }
  }
  // join neighbours that turn the same face
  const short = []; for (const m of out) { const f = Math.floor(m / 3), n = (m % 3) + 1, l = short.at(-1); if (l && l[0] === f) { l[1] = (l[1] + n) % 4; if (!l[1]) short.pop(); } else short.push([f, n]); } return short.map(([f, n]) => 'UDFBLR'[f] + ['', '', '2', "'"][n]);
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = ({ data }) => { try { postMessage(solve(data)); } catch (e) { postMessage({ error: e.message }); } };
