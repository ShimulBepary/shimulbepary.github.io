// The introduction is written on one pattern of hits, but every song has its own. This bends the clock of the introduction until its big moves fall on hits
// the song really has. Between two hits the time breathes like in a speed-ramped film: quick into a hit, slow motion high up in a jump.
const { min, max, exp, abs } = Math;
/** The big moves, in bars (act.js, show.js, title.js). */
const MOVES = [0, 0.25, 0.5, 1, 1.375, 1.75, 2, 2.125, 2.5, 2.75, 3, 3.25, 3.375, 3.625, 3.75, 4, 4.25, 4.375, 4.625, 4.75, 5, 5.25, 5.5, 5.625, 5.75, 6, 6.5, 7, 7.75, 8, 8.25, 8.375, 8.5, 8.625, 9];
/** How fast the time runs there: 1.6 on a hit, slow where a jump is highest. */
const FLOAT = { 1.375: 0.4, 4.375: 0.7, 0: 1, 9: 1 };
const PATTERN = Array.from({ length: 9 }, (_, n) => [[0, 1], [0.25, 0.75], [0.375, 1], [0.625, 1], [0.75, 0.75]].map(([f, k]) => [n + f, k, 0])).flat();

/** hits: [[bar of the song, how hard the bass is, how hard the rest is]], from tools/beat.js. Without them it is the pattern the moves were written on. straight: the song has its drums exactly there, so nothing is moved; the hits only light things up. */
export function Flow(hits, straight = false) {
  const own = !!hits?.length; hits = own ? hits : PATTERN; const off = (m) => min(...[16, 24].map((n) => abs(m * n - Math.round(m * n)) / n)) /* straight or swung */, hard = (h) => max(h[1], 0.7 * h[2]) - (off(h[0]) > 0.012 ? 0.3 : 0);      // a hit between the beats feels like a mistake, however hard it is
  // the best place for every move: a hard hit close by, in the same order, and never more than about twice as fast or slow. The posters change the whole
  // picture, so they never come faster than three in a second (people with epilepsy)
  const tries = MOVES.map((a) => [[a, 0], ...(own && !straight ? hits.filter((h) => abs(h[0] - a) < (a % 0.5 ? 0.15 : a > 1 ? 0.035 : 0)).map((h) => [h[0], hard(h) - 30 * (h[0] - a) ** 2]) : [])]), best = tries.map((t) => t.map(() => [-1e9, 0]));
  tries.forEach((t, j) => t.forEach(([m, s], i) => { if (!j) { best[0][i] = [s, 0]; return; } const gap = MOVES[j] - MOVES[j - 1]; tries[j - 1].forEach(([p], q) => { const k = (m - p) / gap, v = best[j - 1][q][0] + s; if (k > (MOVES[j] > 5 && MOVES[j] < 6 ? 0.86 : 0.49) && k < 2.1 && v > best[j][i][0]) best[j][i] = [v, q]; }); }));
  const at = []; let i = best.at(-1).reduce((m, v, k, a) => (v[0] > a[m][0] ? k : m), 0); for (let j = MOVES.length - 1; j >= 0; j--) { at[j] = tries[j][i][0]; i = best[j][i][1]; }
  const run = (j) => (MOVES[j + 1] - MOVES[j]) / (at[j + 1] - at[j]), last = MOVES.length - 1, slope = MOVES.map((a, j) => { const l = j ? run(j - 1) : 1, r = j < last ? run(j) : 1; return min((FLOAT[a] ?? 1.6) * (l + r) / 2, 2.3 * min(l, r)); });      // from three times the straight way on, the time between would run backwards
  const flow = {
    moves: at, hits,
    /** The bar of the introduction at bar m of the song. */
    bar(m) { if (m <= at[0]) return MOVES[0] + m - at[0]; if (m >= at[last]) return MOVES[last] + m - at[last]; const j = at.findLastIndex((x) => m >= x), h = at[j + 1] - at[j], u = (m - at[j]) / h, w = u * u, q = w * u; return (2 * q - 3 * w + 1) * MOVES[j] + (q - 2 * w + u) * h * slope[j] + (3 * w - 2 * q) * MOVES[j + 1] + (q - w) * h * slope[j + 1]; },
    /** The other way round. */
    song(b) { let lo = b - 1, hi = b + 1; for (let k = 0; k < 24; k++) { const c = (lo + hi) / 2; if (flow.bar(c) < b) lo = c; else hi = c; } return (lo + hi) / 2; },
    /** How much of a hit is still felt at bar m: the bass, and the hard notes over it. */
    bass: (m) => hits.reduce((s, h) => (m >= h[0] && m < h[0] + 0.5 ? max(s, h[1] * exp(-(m - h[0]) * 14)) : s), 0), tune: (m) => hits.reduce((s, h) => (h[2] > 0.75 && m >= h[0] && m < h[0] + 0.3 ? max(s, h[2] * exp(-(m - h[0]) * 22)) : s), 0),
  }; return flow;
}
