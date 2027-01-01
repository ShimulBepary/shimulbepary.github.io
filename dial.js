// How to walk, without a word: a small plan of the room, turned so that up is where the visitor looks, with a dot in the middle.
// Pull the dot and you go that way. It comes when somebody tries to move, and leaves again.
import { D, L, R, DESK, BED, SHELF, HIM, ENTRY, BALCONY } from './furniture.js';
const { min, max, hypot, sin, cos, exp, PI } = Math, SIZE = 144, C = SIZE / 2, RING = 50, REACH = 30, METRE = 19;
const WALLS = [[ENTRY.x0, 0, L, 0, L, D, BALCONY.x0, D], [BALCONY.x1, D, R, D, R, 0, ENTRY.x1, 0], [0.4, D, 0.4, 4.7, 2.5, 4.7, 2.5, D]], DOORS = [[ENTRY.x0, 0, ENTRY.x1, 0], [BALCONY.x0, D, BALCONY.x1, D]], THINGS = [[DESK.x0, 0.08, DESK.x1, DESK.z1], [BED.x0, BED.z0, BED.x1, BED.z1], [SHELF.x - 0.15, SHELF.z0, R - 0.04, SHELF.z1]], KEYS = [['W', 'f', 0, -1], ['A', 'l', -1, 0], ['S', 'b', 0, 1], ['D', 'r', 1, 0]];
/** el: holds a canvas and a line of text; onUse: the visitor took the dot. */
export function Dial({ el, walk, calm, touch, onUse }) {
  const c = el.querySelector('canvas'), g = c.getContext('2d', { willReadFrequently: true }), text = el.querySelector('p'), knob = [0, 0], v = [0, 0], pull = [0, 0], known = { walk: 0, look: 0 }; let id = null, rest = 9, dpr = 0, shown = false, said = null, drawn = '';
  const lesson = () => known.walk < 0.7 ? (touch ? 'Pull the dot to walk' : 'Pull the dot, or hold W A S D') : known.look < 0.5 ? 'Drag the room to look around' : '';
  const wake = () => { rest = 0; }, at = (e) => { const b = c.getBoundingClientRect(), k = SIZE / b.width, x = (e.clientX - b.left) * k - C, y = (e.clientY - b.top) * k - C, l = max(1, hypot(x, y) / REACH); pull[0] = x / l; pull[1] = y / l; };
  const let_ = (e) => { if (e.pointerId !== id) return; id = null; pull[0] = pull[1] = 0; walk.push(0, 0); el.classList.remove('held'); };
  c.addEventListener('pointerdown', (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; c.setPointerCapture(id); at(e); wake(); el.classList.add('held'); onUse(); });
  c.addEventListener('pointermove', (e) => { if (e.pointerId === id) at(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, let_);
  const box = ([x0, z0, x1, z1]) => g.strokeRect(x0, z0, x1 - x0, z1 - z0), path = (p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const draw = () => {
    const key = [walk.at.x, walk.at.z, walk.yaw, ...knob, walk.to.x, walk.to.z].map((n) => n.toFixed(3)).join() + (id === null) + [...walk.held] + devicePixelRatio; if (key === drawn) return; drawn = key; if (dpr !== min(3, devicePixelRatio)) { dpr = min(3, devicePixelRatio); c.width = c.height = SIZE * dpr; } g.setTransform(dpr, 0, 0, dpr, C * dpr, C * dpr); g.clearRect(-C, -C, SIZE, SIZE); const { x, z } = walk.at, yaw = walk.yaw, s = sin(yaw), k = cos(yaw), spot = (a, b) => [(k * (a - x) - s * (b - z)) * METRE, (s * (a - x) + k * (b - z)) * METRE];
    g.beginPath(); g.arc(0, 0, RING, 0, 7); g.fillStyle = '#0a0e18d9'; g.fill(); g.save(); g.clip();
    const beam = g.createRadialGradient(0, 0, 6, 0, 0, RING); beam.addColorStop(0, '#f3ead63d'); beam.addColorStop(1, '#f3ead600'); g.fillStyle = beam; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, RING, -PI / 2 - 0.62, -PI / 2 + 0.62); g.fill();      // what the visitor sees
    g.save(); g.rotate(yaw); g.scale(METRE, METRE); g.translate(-x, -z); g.lineWidth = 1 / METRE; g.strokeStyle = '#8fb0ff80'; THINGS.forEach(box); g.lineWidth = 1.6 / METRE; g.strokeStyle = '#a9b8dc'; WALLS.forEach(path); g.lineWidth = 2.4 / METRE; g.strokeStyle = '#ffd66e'; DOORS.forEach(path); g.restore();
    const goal = walk.to, [gx, gz] = spot(goal.x, goal.z); if (id === null && hypot(gx, gz) > 9) { g.strokeStyle = '#ffd66e'; g.lineWidth = 1.5; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(0, 0); g.lineTo(gx, gz); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(gx, gz, 3.5, 0, 7); g.stroke(); }
    { let [a, b] = spot(HIM.x, HIM.z); const l = max(1, hypot(a, b) / (RING - 10)); a /= l; b /= l; g.font = '700 14px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f3ead6'; if (hypot(a, b) > 14) g.fillText('?', a, b); } g.restore();      // Shimul, at the rim when far away
    g.lineWidth = 1.5; g.strokeStyle = id === null ? '#f3ead680' : '#f3ead6'; g.beginPath(); g.arc(0, 0, RING, 0, 7); g.stroke();
    if (touch) { g.strokeStyle = '#f3ead6b0'; for (const [, , a, b] of KEYS) { g.beginPath(); g.moveTo(a * (RING + 5), b * (RING + 5)); g.lineTo(a * (RING + 10), b * (RING + 10)); g.stroke(); } }
    else { g.font = '700 12px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [n, key, a, b] of KEYS) { const on = walk.held.has(key), X = a * (RING + 12), Y = b * (RING + 12); g.fillStyle = on ? '#ffd66e' : '#0a0e18d9'; g.fillRect(X - 9, Y - 9, 18, 18); g.fillStyle = on ? '#0b0f1e' : '#f3ead6'; g.fillText(n, X, Y + 0.5); } }
    if (hypot(...knob) > 3) { g.strokeStyle = '#ffd66e'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(...knob); g.stroke(); } g.beginPath(); g.arc(...knob, id === null ? 8 : 10, 0, 7); g.fillStyle = '#ffd66e'; g.fill(); g.strokeStyle = '#0a0e18'; g.lineWidth = 2; g.stroke();
  };
  return {
    wake, /** The visitor looked around by dragging. */ looked(d) { known.look += d; wake(); },
    /** can: whether walking is possible now. */
    step(dt, can) {
      if (!can && id !== null) let_({ pointerId: id }); rest += dt; const keys = walk.held, walking = id !== null || keys.has('f') || keys.has('b') || keys.has('l') || keys.has('r'); if (keys.size || id !== null) rest = 0; if (walking) known.walk += dt; if (keys.has('tl') || keys.has('tr')) known.look += dt;
      const on = can && (touch || rest < 6), full = rest < 3.5; if (on !== shown) { shown = on; el.classList.toggle('on', on); } el.classList.toggle('quiet', !full); const say = rest < 6 ? lesson() : ''; if (say !== said) { said = say; if (say) text.textContent = say; el.classList.toggle('talks', !!say); }
      if (!on) return; const goal = id !== null ? pull : [['r', 'l'], ['b', 'f']].map(([a, b]) => (keys.has(a) - keys.has(b)) * REACH * 0.8), w = 24; for (const i of [0, 1]) { if (id !== null || calm) { knob[i] = goal[i]; v[i] = 0; } else { v[i] += ((goal[i] - knob[i]) * w * w - v[i] * w * 1.1) * min(dt, 0.02); knob[i] += v[i] * min(dt, 0.02); } }
      if (id !== null) { const l = hypot(...pull) / REACH, far = max(0, (l - 0.18) / 0.82); walk.push(l ? pull[0] / REACH / l * far : 0, l ? -pull[1] / REACH / l * far : 0); } draw();
    },
  };
}
