// The pointer: a matrix with one number in it. The dot is the system's own pointer, so it is never late; the brackets hang on springs around it.
// They hold the brightness of the place under the dot, open for the name of a thing, close in on buttons, and lose digits when they are swung.
const { min, max, exp, hypot, sin, cos, PI, random, round, abs } = Math, clamp = (x, a, b) => max(a, min(b, x)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, POOL = 18;
const fits = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(forced-colors: active)').matches && !matchMedia('(prefers-contrast: more)').matches;
const none = { on: false, say() {}, value() {}, burst() {} };

function Cursor() {
  const root = document.createElement('div'), left = document.createElement('i'), right = document.createElement('i'), text = document.createElement('b'), bits = []; root.id = 'cursor'; root.setAttribute('aria-hidden', 'true'); right.className = 'r'; root.append(left, right, text); for (let i = 0; i < POOL; i++) { const s = document.createElement('span'); bits.push(s); root.append(s); } document.body.append(root); document.documentElement.classList.add('cur');
  const ruler = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); let x = -99, y = -99, seen = false, down = false, hug = null, label = '', number = '', lit = 0, shown = '', since = 0, bit = 0, gone = 0, run = 0, last = 0, still = 0, wide = 0, rx = 0, ry = 0;
  // left, right, top and bottom of the brackets, each on its own spring
  const s = { l: [0, 0], r: [0, 0], t: [0, 0], b: [0, 0] }, spring = (q, to, k, c, dt) => { if (calm) { q[0] = to; q[1] = 0; return; } for (let n = max(1, Math.ceil(dt / 0.008)), h = dt / n; n--;) { q[1] += ((to - q[0]) * k - q[1] * c) * h; q[0] += q[1] * h; } };
  /** A digit that comes off: thrown at vx, vy in pixels per second, then it falls. */
  const shed = (px, py, vx, vy, big = 0) => { if (calm) return; const e = bits[bit++ % POOL], long = 0.75 + 0.35 * random(), g = 900, turn = (random() - 0.5) * 420, at = []; e.textContent = (random() * 10) | 0; e.style.color = random() < 0.3 ? '#ffd66e' : '#dfe8ff'; e.style.fontSize = `${11 + big + random() * 3}px`; for (let i = 0; i <= 6; i++) { const k = i / 6, t = k * long; at.push({ transform: `translate(${px + vx * t * (1 - 0.25 * k)}px, ${py + vy * t + g * t * t / 2}px) rotate(${turn * t}deg)`, opacity: k < 0.45 ? 1 : (1 - k) / 0.55 }); } e.getAnimations().forEach((a) => a.cancel()); e.animate(at, { duration: long * 1000, easing: 'linear' }); };
  const measure = (t, size) => { ruler.font = `500 ${size}px "JetBrains Mono", monospace`; return ruler.measureText(t).width; };
  const frame = (now) => {
    const dt = min(0.05, (now - last) / 1000 || 0.016); last = now; still += dt; lit = max(0, lit - dt * 0.8); const words = hug ? '' : label || (lit > 0 && !down ? number : ''); let to;
    if (words !== shown) { if (!shown || !words || label) since = 0; shown = words; wide = words ? measure(words, label ? 12.5 : 11) + 9 : 0; text.className = label ? 'name' : ''; } since += dt;
    if (hug && !hug.isConnected) hug = null;
    if (hug) { const r = hug.getBoundingClientRect(), g = down ? 1 : 5, mx = clamp((x - (r.left + r.right) / 2) * 0.05, -4, 4), my = clamp((y - (r.top + r.bottom) / 2) * 0.08, -3, 3); to = [r.left - g + mx, r.right + g + mx, r.top - g + my, r.bottom + g + my]; if (!r.width) hug = null; }
    if (!hug) { const g = down ? 7 : 11 + 1.2 * sin(now / 700) * (still > 1), h = down ? 8 : label ? 14 : 12, flip = x + 16 + wide > innerWidth - 8; to = [x - g - (flip ? wide : 0), x + g + (flip ? 0 : wide), y - h, y + h]; }
    // the side that leads is stiff, the other one is dragged along: the brackets stretch into the movement
    const ahead = x > (s.l[0] + s.r[0]) / 2; spring(s.l, to[0], hug ? 420 : ahead ? 330 : 620, hug ? 30 : 27, dt); spring(s.r, to[1], hug ? 420 : ahead ? 620 : 330, hug ? 30 : 27, dt); spring(s.t, to[2], 460, 29, dt); spring(s.b, to[3], 460, 29, dt);
    const L = min(s.l[0], s.r[0] - 6), R = s.r[0], T = s.t[0], H = max(8, s.b[0] - T), lean = clamp((s.l[1] + s.r[1]) * 0.004, -9, 9) * !hug; for (const [e, at] of [[left, L], [right, R]]) { e.style.height = `${H}px`; e.style.transform = `translate(${at}px, ${T}px) skewX(${-lean}deg)`; }
    root.style.setProperty('--k', String(down || hug ? 1 : label ? 1 : 0)); if (words) { const n = calm ? 99 : (since * 52) | 0, t = label ? [...words].map((c, i) => (i < n - 3 || c === ' ' ? c : i < n ? ((since * 60 + i * 3) | 0) % 10 : '')).join('') : words; if (text.textContent !== t) text.textContent = t; rx = to[1] - wide < x ? to[0] + 7 : x + 12; ry = (T + s.b[0]) / 2; text.style.transform = `translate(${s.l[0] - to[0] + rx}px, ${ry}px) translateY(-50%)`; } else if (text.textContent) text.textContent = '';
    const move = abs(s.l[1]) + abs(s.r[1]) + abs(s.t[1]) + abs(s.b[1]); if (!seen || (still > 4 && move < 2 && !hug)) { run = 0; return; } run = requestAnimationFrame(frame);
  }, wake = () => { if (!run) { last = performance.now(); run = requestAnimationFrame(frame); } };
  const over = (e) => { const b = e?.closest?.('a, button'); hug = b && !b.closest('#things') ? b : null; };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; still = 0; if (!seen) { seen = true; root.classList.add('on'); for (const [k, v] of [['l', x - 40], ['r', x + 40], ['t', y - 30], ['b', y + 30]]) s[k] = [v, 0]; } else { const d = hypot(dx, dy); gone += d; if (gone > 85 && d > 9 && !hug) { gone = 0; shed(x - dx * 0.6, y - dy * 0.6, clamp(dx * 9, -320, 320) + (random() - 0.5) * 60, clamp(dy * 7, -260, 160) - 90); } } over(e.target); wake(); }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; root.classList.add('down'); wake(); }, { capture: true, passive: true });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (!down) return; down = false; root.classList.remove('down'); for (const [k, v] of [['l', -260], ['r', 260], ['t', -190], ['b', 190]]) s[k][1] += calm ? 0 : v; wake(); }, { capture: true, passive: true });
  document.documentElement.addEventListener('pointerleave', () => { seen = false; root.classList.remove('on'); });
  return {
    on: true, /** The name of the thing under the pointer, or nothing. */ say(t) { if ((t ?? '') !== label) { label = t ?? ''; wake(); } },
    /** How bright the picture is under the pointer, 0 to 1. */
    value(v) { number = clamp(v, 0, 0.99).toFixed(2); lit = 1; wake(); }, get at() { return [x, y, still]; },
    /** Digits fly off, for a click that hit something. */
    burst(n = 7) { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + random(); shed(x, y, cos(a) * (120 + 120 * random()), sin(a) * 150 - 150, 2); } },
  };
}
export const cursor = fits ? Cursor() : none;
