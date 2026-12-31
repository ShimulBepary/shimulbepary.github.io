// The glass line of the opening, drawn on a flat canvas: a dark tube with a bright rim, letters that travel in it, and the small cube that is its dot.
const { sin, cos, PI, min, max, atan2, hypot, floor } = Math, clamp = (x) => max(0, min(1, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const track = (c, p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); };
/** p: x, y, x, y ... in pixels; r: half the width. */
export function tube(c, p, r, lit = 0) {
  c.save(); c.lineCap = c.lineJoin = 'round'; track(c, p);
  for (const [w, style] of [[r * 2 + 12, `rgba(${lit > 0 ? '255,200,120' : '169,194,255'},${0.07 + 0.10 * lit})`], [r * 2, '#d6d0c0'], [r * 2 - 2, '#0a0e18']]) { c.lineWidth = w; c.strokeStyle = style; c.stroke(); }
  c.translate(-r * 0.32, -r * 0.42); track(c, p); c.lineWidth = r * 0.34; c.strokeStyle = 'rgba(226,236,255,.30)'; c.stroke(); c.restore();
}
/** A letter that lies in the tube at s (0 to 1). */
export function letter(c, p, s, char, size, colour) {
  const n = p.length / 2 - 1, f = max(0, min(0.9999, s)) * n, i = Math.floor(f), k = f - i, a = i * 2, b = min(n, i + 1) * 2; let turn = atan2(p[b + 1] - p[a + 1], p[b] - p[a]); if (cos(turn) < 0) turn += PI;      // never upside down
  c.save(); c.translate(p[a] + (p[b] - p[a]) * k, p[a + 1] + (p[b + 1] - p[a + 1]) * k); c.rotate(turn); c.font = `700 ${size}px "JetBrains Mono", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = colour; c.fillText(char, 0, size * 0.06); c.restore();
}
const SIDES = [[[1, 0, 0], '#b8322c'], [[-1, 0, 0], '#d9722a'], [[0, 1, 0], '#d8d2c2'], [[0, -1, 0], '#d3ab33'], [[0, 0, 1], '#2f8f57'], [[0, 0, -1], '#2f56b5']];
/** The dot: a small Rubik's cube, turned by a and b. */
export function dot(c, x, y, size, a, b, alpha = 1) {
  const r = size * 0.5, on = ([u, v, w]) => { const p = u * cos(a) + w * sin(a), q = w * cos(a) - u * sin(a); return [p, v * cos(b) - q * sin(b), v * sin(b) + q * cos(b)]; }; c.save(); c.globalAlpha *= alpha; c.lineJoin = 'round';
  for (const [n, colour] of SIDES) {
    if (on(n)[2] <= 0.02) continue; const u = n[0] ? [0, 1, 0] : [1, 0, 0], v = n[2] ? [0, 1, 0] : [0, 0, 1], at = (s, t) => { const q = on([0, 1, 2].map((i) => n[i] + u[i] * s + v[i] * t)); return [x + q[0] * r * 0.74, y - q[1] * r * 0.74]; }, face = (s0, s1, t0, t1) => { c.beginPath(); [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].forEach(([s, t], i) => c[i ? 'lineTo' : 'moveTo'](...at(s, t))); c.closePath(); c.fill(); };
    c.fillStyle = '#0a0e18'; face(-1, 1, -1, 1); c.fillStyle = colour; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) face(-0.94 + i * 0.64, -0.94 + i * 0.64 + 0.58, -0.94 + j * 0.64, -0.94 + j * 0.64 + 0.58);
  } c.restore();
}
/** Weights that roll along the tube. */
export function weights(c, p, r, time, alpha = 1) {
  let long = 0; for (let i = 2; i < p.length; i += 2) long += hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); const size = r * 1.5, step = size * 3.4, n = Math.floor(long / step); if (size < 7) return; c.save(); c.globalAlpha *= alpha;
  for (let i = 0; i < n; i++) { const s = ((i + time * 0.35) % n) / n, id = Math.floor(i + time * 0.35 >= n ? i - n : i), v = sin(id * 91.7 + Math.floor(time * 0.7 + id * 0.37) * 3.1) * 0.95, text = v.toFixed(2), m = floor(max(0, min(0.99, s)) * (p.length / 2 - 1)) * 2, way = p[m + 2] < p[m] ? -1 : 1; for (let k = 0; k < text.length; k++) letter(c, p, s + (k - 2) * way * size * 0.6 / long, text[k], size, v > 0.1 ? '#ffc766' : '#8fb0ff'); } c.restore();
}
/** A scan box: four corners that close in on something, and a small gold tag that writes itself. mark: [x, y, half width, half height]. */
export function scan(c, mark, k, tag, { warn = false, faint = 1, below = false, calm = false } = {}) {
  if (k <= 0 || !mark) return; const [x, y, rx, ry] = mark, s = 1 + (1 - ease(k)) * 1.4, X = x - rx * s, Y = y - ry * s, W = rx * 2 * s, H = ry * 2 * s, q = min(W, H) * 0.22; c.save(); c.globalAlpha = ease(k * 1.5) * faint; c.strokeStyle = '#f3ead6'; c.lineWidth = 1.5; c.beginPath(); for (const [a, b, i, j] of [[X, Y, 1, 1], [X + W, Y, -1, 1], [X + W, Y + H, -1, -1], [X, Y + H, 1, -1]]) { c.moveTo(a + q * i, b); c.lineTo(a, b); c.lineTo(a, b + q * j); } c.stroke();
  if (tag) { const text = calm ? tag : tag.slice(0, Math.ceil(clamp(k * 2 - 0.8) * tag.length)); c.font = '700 12px "JetBrains Mono", monospace'; const l = c.measureText(text).width + (warn ? 32 : 14), ty = below ? Y + H + 5 : Y - 25; if (text) { c.fillStyle = '#ffd66e'; c.fillRect(X, ty, l, 20); c.fillStyle = '#0b0f1e'; if (warn) { c.beginPath(); c.moveTo(X + 13, ty + 4); c.lineTo(X + 20, ty + 16); c.lineTo(X + 6, ty + 16); c.fill(); c.fillStyle = '#ffd66e'; c.fillRect(X + 12.3, ty + 8, 1.5, 4); c.fillRect(X + 12.3, ty + 13, 1.5, 1.5); c.fillStyle = '#0b0f1e'; } c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, X + (warn ? 25 : 7), ty + 10.5); } } c.restore();
}
