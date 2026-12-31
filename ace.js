// What is printed on the cards, and the light that lives in them. The front of the chosen one is an ace of hearts whose heart is a hole in the card:
// a black hole, and the QR code comes out of it as light. The back is Shimul twice, the right way up from both ends, like the king of a real deck.
// Everything is drawn in centimetres, twice: once as print (lit = false) and once with only the parts that shine, on black (lit = true). cards.js sends waves through the light.
import { SHOW } from './me.js';
export const W = 6.6, H = 9.24;
const { sin, cos, PI, sqrt, min, max, atan2 } = Math, FONT = '"JetBrains Mono", monospace', COPPER = [[0, '#5e2f17'], [0.18, '#e9a56c'], [0.34, '#a45a2c'], [0.5, '#ffdcb0'], [0.66, '#9c5227'], [0.84, '#e7a067'], [1, '#6b361b']];
const metal = (c, x0, y0, x1, y1, stops = COPPER) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [k, v] of stops) g.addColorStop(k, v); return g; }, box = (c, gap, r) => { c.beginPath(); c.roundRect(gap, gap, W - 2 * gap, H - 2 * gap, r); };

/** A heart around a square with side s that stands on its tip, middle at 0, 0; d: that much bigger all round. */
export const heart = (c, s, d = 0) => { const q = s * 0.35355, r = s / 2 + d, e = d * 0.7071, top = atan2(-sqrt(max(0, r * r - q * q)), q); c.beginPath(); c.moveTo(0, 2 * q + 2 * e); c.lineTo(-2 * q - e, e); c.arc(-q, -q, r, PI * 0.75, top + 2 * PI, false); c.arc(q, -q, r, PI - top, PI * 0.25, false); c.closePath(); };
export const SUITS = {
  heart: (c) => heart(c, 1.13), diamond: (c) => { c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(0.3, -0.4, 0.74, 0); c.quadraticCurveTo(0.3, 0.4, 0, 1); c.quadraticCurveTo(-0.3, 0.4, -0.74, 0); c.quadraticCurveTo(-0.3, -0.4, 0, -1); c.closePath(); },
  spade: (c) => { c.beginPath(); c.moveTo(0, -1); c.bezierCurveTo(0.25, -0.45, 0.95, -0.2, 0.92, 0.32); c.bezierCurveTo(0.9, 0.78, 0.35, 0.82, 0.1, 0.42); c.quadraticCurveTo(0.12, 0.8, 0.36, 1); c.lineTo(-0.36, 1); c.quadraticCurveTo(-0.12, 0.8, -0.1, 0.42); c.bezierCurveTo(-0.35, 0.82, -0.9, 0.78, -0.92, 0.32); c.bezierCurveTo(-0.95, -0.2, -0.25, -0.45, 0, -1); c.closePath(); },
  club: (c) => { c.beginPath(); c.moveTo(-0.36, 1); c.quadraticCurveTo(-0.12, 0.8, -0.11, 0.44); c.arc(-0.5, 0.2, 0.45, 0.56, -1.02, false); c.arc(0, -0.52, 0.45, 2.45, 0.69, false); c.arc(0.5, 0.2, 0.45, -2.12, 2.58, false); c.quadraticCurveTo(0.12, 0.8, 0.36, 1); c.closePath(); },
};
/** A line of light: a soft halo and a bright core. */
const beam = (c, path, ink, wide = 0.03, power = 1) => { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = ink; c.lineJoin = 'round'; for (const [w, a] of [[9, 0.10], [4.5, 0.20], [1, 1]]) { c.globalAlpha = a * power; c.lineWidth = wide * w; path(c); c.stroke(); } c.restore(); };
const pip = (c, kind, x, y, s, fill) => { c.save(); c.translate(x, y); c.scale(s, s); SUITS[kind](c); c.fillStyle = fill; c.fill(); c.restore(); };
/** The two corners: rank and suit, the second pair upside down. */
const corners = (c, rank, kind, ink) => { for (const turn of [0, PI]) { c.save(); c.translate(W / 2, H / 2); c.rotate(turn); c.translate(-W / 2, -H / 2); c.fillStyle = ink; c.font = `800 0.95px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(rank, 0.80, 1.16); pip(c, kind, 0.80, 1.52, 0.19, ink); c.restore(); } };
/** Copper edge with a dark smoked window; lit: only a thin line of light around the window. */
const body = (c, lit, tint, ink) => { if (lit) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); beam(c, (g) => box(g, 0.27, 0.30), ink, 0.035, 0.9); return; } c.fillStyle = metal(c, 0, 0, W, H); c.fillRect(0, 0, W, H); c.lineWidth = 0.02; c.strokeStyle = '#3a1a0b'; box(c, 0.10, 0.36); c.stroke(); box(c, 0.27, 0.30); const g = c.createRadialGradient(W / 2, H * 0.45, 0.4, W / 2, H * 0.5, H * 0.62); g.addColorStop(0, tint); g.addColorStop(1, '#060409'); c.fillStyle = g; c.fill(); };
/** A magic circle: rings, ticks, a star and a line of signs. seed: which signs. */
const circle = (c, lit, r, ink, seed, points = 8) => {
  const line = (path, w, power) => (lit ? beam(c, path, ink, w, power) : (c.save(), c.globalAlpha = 0.5 * power, c.strokeStyle = ink, c.lineWidth = w, path(c), c.stroke(), c.restore())), ring = (q) => (g) => { g.beginPath(); g.arc(0, 0, q, 0, 7); };
  line(ring(r), 0.035, 1); line(ring(r * 0.955), 0.014, 0.8); line(ring(r * 0.80), 0.022, 0.9); line((g) => { g.beginPath(); for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * PI, q = i % 6 ? 0.935 : 0.90; g.moveTo(cos(a) * r * 0.955, sin(a) * r * 0.955); g.lineTo(cos(a) * r * q, sin(a) * r * q); } }, 0.014, 0.8);
  const skip = points % 3 ? 3 : 4; line((g) => { g.beginPath(); for (let i = 0; i <= points; i++) { const a = i * skip / points * 2 * PI - PI / 2; g.lineTo(cos(a) * r * 0.80, sin(a) * r * 0.80); } }, 0.016, 0.7);
  c.save(); c.globalCompositeOperation = lit ? 'lighter' : 'source-over'; c.fillStyle = ink; c.globalAlpha = lit ? 0.95 : 0.5; c.font = `700 ${r * 0.088}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = 44; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; c.save(); c.rotate(a); c.translate(0, -r * 0.853); if (i % 11 === 0) pip(c, ['heart', 'spade', 'diamond', 'club'][i / 11 % 4], 0, 0, r * 0.05, ink); else c.fillText('01?+<>/*{}'[(i * 7 + seed * 3) % 10], 0, 0); c.restore(); } c.restore();
};
const spark = (c, n, ink, seed) => { let r = seed * 7919 + 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = ink; for (let i = 0; i < n; i++) { const x = 0.45 + rnd() * (W - 0.9), y = 0.45 + rnd() * (H - 0.9), s = 0.012 + 0.03 * rnd() ** 3; c.globalAlpha = 0.25 + 0.75 * rnd(); c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); if (s > 0.028) { c.globalAlpha *= 0.6; c.fillRect(x - s * 5, y - 0.006, s * 10, 0.012); c.fillRect(x - 0.006, y - s * 5, 0.012, s * 10); } } c.restore(); };
const small = (c, text, y, ink) => { c.fillStyle = ink; c.font = `500 0.2px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '0.05px'; c.fillText(text, W / 2, y); c.letterSpacing = '0px'; };

/** Micro print, as on a banknote: what Shimul does, once around the window and too small to read until the card is close. */
const micro = (c, lit, gap, size) => { const text = SHOW.slice(2, 10).join(' · ').toLowerCase() + ' · ', step = size * 0.66, w = W - 2 * gap - 0.36, h = H - 2 * gap - 0.36; let i = 0; c.save(); c.fillStyle = lit ? '#8a4a2a' : '#f0b98a'; c.font = `600 ${size}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; for (const [x, y, a, l] of [[gap + 0.18, gap, 0, w], [W - gap, gap + 0.18, PI / 2, h], [W - gap - 0.18, H - gap, PI, w], [gap, H - gap - 0.18, -PI / 2, h]]) { c.save(); c.translate(x, y); c.rotate(a); for (let q = 0; q + step < l; q += step) c.fillText(text[i++ % text.length], q, 0); c.restore(); } c.restore(); };

/** The heart of the ace: the side of its square, and where its middle is. Inside it is a black hole; cards.js opens it in the room. */
export const SIDE = 3.5, AT = [W / 2, 4.74];
export function ace(c, lit) {
  const [x, y] = AT; body(c, lit, '#3d0c18', '#ff9a5c'); c.save(); box(c, 0.29, 0.28); c.clip(); c.translate(x, y); circle(c, lit, 3.55, '#ff7a4f', 1, 12);
  // the heart again and again, further and further out, like waves
  for (let i = 0; i < 30; i++) { const d = 0.28 + i * 0.15, strong = i % 5 === 0; if (lit) beam(c, (g) => heart(g, SIDE, d), strong ? '#ff4d5e' : '#c8283c', strong ? 0.026 : 0.012, (strong ? 0.95 : 0.55) * (1 - i / 34)); else { heart(c, SIDE, d); c.strokeStyle = '#c9743f'; c.globalAlpha = 0.25 * (1 - i / 34); c.lineWidth = 0.016; c.stroke(); } } c.restore(); if (lit) spark(c, 70, '#ffb07a', 3);
  c.save(); c.translate(x, y); if (lit) beam(c, (g) => heart(g, SIDE, 0.08), '#ff3d55', 0.08, 1); else { heart(c, SIDE, 0.12); c.fillStyle = metal(c, -2.6, -2.4, 2.6, 2.4); c.fill(); } heart(c, SIDE, 0); c.fillStyle = '#000'; c.fill(); c.restore();
  micro(c, lit, 0.385, 0.125); corners(c, 'A', 'heart', lit ? '#ff9f6e' : '#ffd2a6'); if (!lit) { small(c, 'Shimul Bepary', 0.62, '#e0a06f'); }
}
const PIPS = { heart: ['#ff5a68', '#2f0a14'], diamond: ['#ffb24d', '#2c1608'], spade: ['#7ea6ff', '#0f1a36'], club: ['#b18cff', '#190f33'] };
/** Any other card: its sign in a magic circle. */
export function face(c, lit, rank, kind) {
  const [ink, tint] = PIPS[kind]; body(c, lit, tint, ink); c.save(); c.translate(W / 2, H / 2); circle(c, lit, 2.72, ink, rank.charCodeAt(0), 8); c.save(); c.scale(1.18, 1.18);
  if (lit) { SUITS[kind](c); c.fillStyle = '#000'; c.fill(); const g = c.createRadialGradient(0, -0.1, 0, 0, 0, 1.1); g.addColorStop(0, ink); g.addColorStop(1, '#000'); c.fillStyle = g; c.fill(); beam(c, SUITS[kind], ink, 0.05, 1); } else { SUITS[kind](c); c.fillStyle = metal(c, -1, -1, 1, 1); c.fill(); c.lineWidth = 0.04; c.strokeStyle = '#ffe2c4'; c.stroke(); } c.restore(); c.restore(); if (lit) spark(c, 40, ink, rank.charCodeAt(0)); corners(c, rank, kind, lit ? ink : '#ffdcb8');
}
/** The back: the portrait from both ends in front of a magic circle, cut by a slanting line of light. */
export function back(c, lit, portrait) {
  body(c, lit, '#1a2348', '#7ea6ff'); const slope = 0.5, tilt = -atan2(slope * 0.5, 1); c.save(); box(c, 0.29, 0.28); c.clip();
  for (const turn of [0, PI]) { c.save(); c.translate(W / 2, H / 2); c.rotate(turn); c.beginPath(); c.moveTo(-W, -H); c.lineTo(W, -H); c.lineTo(W, -W * slope * 0.5); c.lineTo(-W, W * slope * 0.5); c.closePath(); c.clip(); c.save(); c.translate(0, -2.45); circle(c, lit, 2.55, turn ? '#ff9a5c' : '#7ea6ff', 5, 12); c.restore(); if (portrait) { const w = 6.1, h = w * portrait.height / portrait.width; c.globalCompositeOperation = lit ? 'multiply' : 'source-over'; c.drawImage(portrait, -w / 2, -H / 2 + 0.34, w, h); } c.restore(); }
  if (lit) { spark(c, 60, '#a9c4ff', 9); if (portrait) for (const turn of [0, PI]) { c.save(); c.translate(W / 2, H / 2); c.rotate(turn); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, -2.0, 0, 0, -2.0, 1.1); g.addColorStop(0, '#6a6560'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(-1.2, -3.2, 2.4, 2.4); c.restore(); } }
  c.translate(W / 2, H / 2); c.rotate(tilt); if (lit) beam(c, (g) => { g.beginPath(); g.moveTo(-W, 0); g.lineTo(W, 0); }, '#ffb27a', 0.07, 1); else { c.fillStyle = metal(c, -W / 2, 0, W / 2, 0); c.fillRect(-W, -0.08, 2 * W, 0.16); } c.restore();
  c.save(); c.translate(W / 2, H / 2); c.fillStyle = lit ? '#000' : metal(c, -0.6, -0.6, 0.6, 0.6); c.beginPath(); c.arc(0, 0, 0.60, 0, 7); c.fill(); c.fillStyle = lit ? '#000' : '#0a0c16'; c.beginPath(); c.arc(0, 0, 0.50, 0, 7); c.fill(); if (lit) { beam(c, (g) => { g.beginPath(); g.arc(0, 0, 0.55, 0, 7); }, '#ffb27a', 0.04, 1); c.save(); c.scale(0.27, 0.27); beam(c, SUITS.heart, '#ff4d5e', 0.16, 1); c.restore(); } c.restore(); pip(c, 'heart', W / 2, H / 2 + 0.03, 0.26, '#ff4d5e');
}
