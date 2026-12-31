// The QR code as a drawing: a heart of light that streams out of the black hole of the ace. A camera needs four things, and they stay exact: every square is dark or light
// in its middle, the three eyes keep their 1:1:3:1:1 (also seen across the corner: round eyes could not be read), dark stands on light, and three squares of quiet light run
// all round. The rest is free: squares that touch flow together like a liquid, lonely ones are the four suits, hearts lie in the eyes, and in the middle is Shimul's face. It covers 5 % of the squares; the code repairs up to 15 %.
// Unit: one square. 0, 0 is the middle of the code, y points down. On the card the code stands on its corner, so its upper two sides open into the two halves of the heart.
import { qr } from './qr.js';
import { heart, SUITS } from './ace.js';
import { PAGE } from './me.js';
const { sin, cos, PI, hypot, sqrt, floor } = Math, MASK = 2, m = qr(PAGE, MASK), n = m.length, QUIET = 3, FACE = 3.05;
/** S: side of the light square; FIELD: side of the whole drawing, the square lies in its lower right two thirds; MANY: lights in the stream. */
export const S = n + 2 * QUIET, FIELD = S * 1.5, K = 16, MANY = 420;
const own = (a, b) => (a < 7 && (b < 7 || b > n - 8)) || (a > n - 8 && b < 7) || (a > 19 && a < 25 && b > 19 && b < 25) || hypot(a - n / 2 + 0.5, b - n / 2 + 0.5) < FACE + 0.55, on = (a, b) => !!m[b]?.[a], wet = (a, b) => on(a, b) && !own(a, b), box = (c, x, y, w, r) => c.roundRect(x, y, w, w, r);

/** Everything dark. turn: how far the hearts and the face are turned back, so that they stand upright on the card. */
function ink(c, turn, red) {
  c.save(); c.translate(-n / 2, -n / 2); c.beginPath();
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
    const [l, r, u, d] = [wet(a - 1, b), wet(a + 1, b), wet(a, b - 1), wet(a, b + 1)];
    if (wet(a, b)) { if (l || r || u || d) c.roundRect(a - 0.01, b - 0.01, 1.02, 1.02, [l || u ? 0 : 0.5, r || u ? 0 : 0.5, r || d ? 0 : 0.5, l || d ? 0 : 0.5]); }
    else if (!own(a, b)) for (const [p, q, x, y] of [[l, u, -1, -1], [r, u, 1, -1], [r, d, 1, 1], [l, d, -1, 1]]) if (p && q && wet(a + x, b + y)) { const X = a + (x + 1) / 2, Y = b + (y + 1) / 2, k = 0.4; c.moveTo(X, Y); c.lineTo(X - x * k, Y); c.quadraticCurveTo(X, Y, X, Y - y * k); c.closePath(); }
  } c.fill('nonzero');
  for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) { c.beginPath(); box(c, x, y, 7, 0.6); box(c, x + 1, y + 1, 5, 0.4); c.fill('evenodd'); c.beginPath(); box(c, x + 2, y + 2, 3, 0.4); c.fill(); if (red) { c.save(); c.translate(x + 3.5, y + 3.5); c.rotate(-turn); c.translate(0, 0.1); c.fillStyle = red; heart(c, 1.55); c.fill(); c.restore(); } }
  c.beginPath(); box(c, 20, 20, 5, 1.7); box(c, 21, 21, 3, 1); c.fill('evenodd'); const lone = (a, b, s, kind) => { c.save(); c.translate(a + 0.5, b + 0.5); c.rotate(-turn); c.scale(s, s); if (red && (kind === 'heart' || kind === 'diamond')) c.fillStyle = red; SUITS[kind](c); c.fill(); c.restore(); }; lone(22, 22, 0.80, 'diamond');
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) if (wet(a, b) && !wet(a - 1, b) && !wet(a + 1, b) && !wet(a, b - 1) && !wet(a, b + 1)) lone(a, b, 0.64, ['heart', 'diamond', 'spade', 'club'][(a * 7 + b * 3) % 4]);
  c.restore(); c.beginPath(); c.arc(0, 0, FACE, 0, 7); c.fill();
}
/** The face in the middle: a ring of fire and the question mark. */
function face(c, turn) { c.save(); c.rotate(-turn); c.lineWidth = 0.2; c.strokeStyle = '#ff8a4c'; c.shadowColor = '#ff6a3c'; c.shadowBlur = 0.7 * K; c.beginPath(); c.arc(0, 0, FACE - 0.36, 0, 7); c.stroke(); c.shadowColor = '#ffb98a'; c.fillStyle = '#fff6ea'; c.font = '800 4.1px "JetBrains Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 0.22); c.restore(); }
const sheet = () => { const s = Object.assign(document.createElement('canvas'), { width: FIELD * K, height: FIELD * K }), c = s.getContext('2d'); c.setTransform(K, 0, 0, K, S * K, S * K); return [s, c]; };
const made = {};
/** The finished drawing in two layers, as canvases: light (with holes where it is dark) and dark. */
export function drawing(turn = PI / 4) {
  return made[turn] ??= (() => {
    const [light, l] = sheet(), [dark, d] = sheet(), g = l.createRadialGradient(0, 0, 2, 2, 2, S * 0.72); for (const [k, v] of [[0, '#fffaf2'], [0.55, '#ffeedd'], [0.85, '#ffd3b5'], [1, '#ffb797']]) g.addColorStop(k, v);
    l.fillStyle = g; l.beginPath(); l.roundRect(-S / 2, -S / 2, S, S, [0.6, 2.2, 2.6, 2.2]); l.fill(); l.globalCompositeOperation = 'destination-out'; ink(l, turn); l.globalCompositeOperation = 'source-over'; face(l, turn);
    const h = d.createRadialGradient(0, 0, 2, 0, 0, S * 0.68); for (const [k, v] of [[0, '#050104'], [0.4, '#2a0410'], [0.7, '#4a0a2a'], [1, '#141a50']]) h.addColorStop(k, v); d.fillStyle = h; ink(d, turn, '#a8102a'); return { light, dark };
  })();
}
