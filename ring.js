// What happens when the pieces of the card touch: a piece lights up and rings. When they are all back, a wave of light runs out from the "?".
// The light is always there; the sound only after a tap, and never when it is switched off. Every sound is worked out once here, so nothing is loaded and playing costs almost nothing.
const RATE = 44100, { sin, exp, min, max, abs, PI, floor, random, hypot } = Math, make = (secs, f) => { const d = new Float32Array(floor(secs * RATE)), end = 0.02 * RATE; for (let i = 0; i < d.length; i++) d[i] = f(i / RATE) * min(1, i / 30) * min(1, (d.length - i) / end); return d; };
/** Noise through two simple filters: what is left lies between low and high (Hz). */
const air = (low, high) => { let a = 0, b = 0; const ka = 1 - exp(-2 * PI * high / RATE), kb = 1 - exp(-2 * PI * low / RATE); return () => { a += (random() * 2 - 1 - a) * ka; b += (a - b) * kb; return (a - b) * 1.6; }; };
/** Adds a tone that dies away. Each value follows from the two before it, which is some thirty times quicker than asking for a sine. */
const strike = (d, f, v, die, ph = 0) => { const w = 2 * PI * f / RATE, r = exp(-1 / (die * RATE)), c = 2 * r * Math.cos(w), rr = r * r, n = min(d.length, floor(die * 9 * RATE)), end = 0.02 * RATE; let y2 = v * sin(ph - 2 * w) / rr, y1 = v * sin(ph - w) / r; for (let i = 0; i < n; i++) { const y = c * y1 - rr * y2; y2 = y1; y1 = y; d[i] += y * min(1, i / 30) * min(1, (d.length - i) / end); } };
const SCALE = [587.3, 659.3, 880, 987.8, 1174.7, 1318.5, 1760, 1975.5, 2349.3, 2637]; // D E A B: every mix of them sounds right, and it is the key of the room
/** Small tiles of glass: four tones that do not fit each other, the high ones die first, each is two that beat slowly. one: the pieces, low to high; all: they are back together. */
function glass() {
  const tile = (f, long, v) => { const n = air(2500, 9000), d = make(long * 3, (t) => (t < 0.02 ? n() * 0.5 * v * exp(-t / 0.0025) : 0)); for (const [k, a, die] of [[1, 1, 1], [2.756, 0.42, 0.36], [5.404, 0.2, 0.14], [8.93, 0.08, 0.06]]) if (f * k < 15000) { strike(d, f * k, 0.5 * v * a, die * long); strike(d, f * k * 1.0017, 0.3 * v * a, die * long, random() * 6); } return d; };
  const one = SCALE.map((f) => tile(f, 0.34 * (880 / f) ** 0.45, 0.5 * (880 / f) ** 0.5)), deep = make(0.9, (t) => 0.5 * sin(2 * PI * (146.8 * t - 6 * exp(-t * 30) / 30)) * exp(-t / 0.2) + 0.2 * sin(2 * PI * 293.7 * t) * exp(-t / 0.3));
  return { one, all: [[deep, 0, 0.9], [one[0], 0, 0.8], [one[2], 0.03, 0.75], [one[4], 0.06, 0.7], [one[5], 0.1, 0.6], [one[8], 0.16, 0.45]] };
}
export function Ring() {
  let ctx = null, out, hall, k, muted = false, was = 0, peak = 0, wave = 9, next = 0, live = 0; const sparks = new Float32Array(16), store = new Map();
  const open = (c) => { k ??= glass(); const press = c.createDynamicsCompressor(), wet = c.createGain(), echo = c.createConvolver(), tail = c.createBuffer(2, floor(c.sampleRate * 1.3), c.sampleRate); for (const ch of [0, 1]) { const n = air(300, 4200), d = tail.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = n() * exp(-i / c.sampleRate / 0.3) * min(1, i / 400); } echo.buffer = tail; out = c.createGain(); hall = c.createGain(); wet.gain.value = 0.5; press.threshold.value = -14; press.ratio.value = 4; out.connect(press); hall.connect(echo).connect(wet).connect(press); press.connect(c.destination); ctx = c; };
  const sound = (data, t, v, pan = 0, speed = 1) => { if (!store.has(data)) { const b = ctx.createBuffer(1, data.length, RATE); b.copyToChannel(data, 0); store.set(data, b); } const n = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); n.buffer = store.get(data); n.playbackRate.value = speed; g.gain.value = v; p.pan.value = pan; n.connect(g).connect(p); p.connect(out); p.connect(hall); live++; n.onended = () => live--; n.start(t); };
  const play = { one: (t, i, v, pan, speed) => sound(k.one[i], t, v, pan, speed), all: (t, v) => k.all.forEach(([d, after, a]) => sound(d, t + after, a * v)) };
  const say = (name, ...args) => { if (ctx && !muted && ctx.state === 'running') try { play[name](ctx.currentTime + 0.01, ...args); } catch (e) { muted = true; console.warn('The card falls silent:', e); } };
  const touch = (i, v, pan) => { sparks[next * 2] = random(); sparks[next * 2 + 1] = min(1, 0.45 + v); next = (next + 1) % 8; if (live < 40) say('one', max(0, min(9, floor(i))), v, max(-0.8, min(0.8, pan)), 0.997 + 0.006 * random()); };
  return {
    get on() { return !!ctx && !muted; },
    /** Only from a tap or a key: browsers, and manners. -> whether this browser can sound at all */
    wake() { try { if (!ctx) open(new (window.AudioContext || window.webkitAudioContext)()); if (!muted && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => 0); } catch (e) { ctx = null; console.warn('The card stays silent:', e); } return !!ctx; },
    /** Works the sounds out ahead, so that the first tap does not stutter. */
    warm() { k ??= glass(); },
    mute(yes) { muted = yes; if (yes) ctx?.suspend(); }, rest() { ctx?.suspend(); },
    /** Every picture: how far the card is broken up (0 to 1), how fast the loose pieces slide, which way the card looks. -> the light on the pieces */
    feel(burst, slide, side, dt) {
      const d = burst - was, back = d < 0; was = burst; peak = max(peak, burst); for (let i = 0; i < 8; i++) sparks[i * 2 + 1] *= exp(-dt * 7); wave += dt * 9;
      for (let n = min(3, abs(d) * (back ? 44 : 32)); n > 0; n--) if (random() < n) touch((back ? (1 - burst) * 8 : 7 - burst * 5) + random() * 3 - 0.5, 0.10 + 0.16 * random(), (random() - 0.5) * 1.4); // coming back they climb
      if (burst < 0.2 && random() < max(0, slide - 0.25) * dt * 11) touch(4 + side * 8 + random() * 3 - 1.5, min(0.3, 0.08 + slide * 0.06), side * 1.5); // the loose ones, when the phone tips
      if (peak > 0.35 && burst < 0.05) { peak = 0; if (wave > 4.5) { wave = 0; say('all', 0.55); } } // at most twice a second
      return { sparks, wave: [wave, wave < 9 ? exp(-wave * 0.28) : 0] };
    },
  };
}
