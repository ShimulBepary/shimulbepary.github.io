// The sound of the opening. It plays on the same beat as the picture (BEAT in start.js): a kick, a low bass and soft ticks, a pluck of glass for every layer that turns,
// a held breath while the cube is open, and a hit when it snaps shut. Browsers allow no sound before the first touch; where one does, it starts by itself.
import { BEAT, landing } from './start.js';
/** Four chords, a bar each: the bass, and what the plucks play. */
const CHORDS = [[73.42, [293.7, 349.2, 440, 523.3, 659.3]], [58.27, [293.7, 349.2, 466.2, 587.3, 698.5]], [87.31, [261.6, 349.2, 440, 523.3, 784]], [65.41, [261.6, 329.6, 392, 587.3, 659.3]]], RUN = [293.7, 329.6, 349.2, 392, 440, 523.3, 587.3, 659.3, 698.5, 784, 880, 1046.5, 1174.7, 1318.5], PLUCKS = [0, 2, 1, 3, 2, 4, 3, 1];
export function Hum(make = () => new (window.AudioContext || window.webkitAudioContext)()) {
  let ctx, out, dry, echo, pad, tone_, air, noise, on = false, timer = 0, zero = null, from = null, next = 0, run = null, solved = false, base = 0, out_ = Infinity, warm = 0, later = [];
  const AHEAD = 1.8 /* seconds: building the room stops the page for longer than half a second */, now = () => ctx.currentTime, slotAt = (n) => zero + n * BEAT.slot;
  const env = (v, long, attack, t, to = dry) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + long); g.connect(to); return g; };
  const play = (n, t, long, ...more) => { n.start(t, ...more); n.stop(t + long + 0.05); later.push([t, n]); };
  const tone = (f, v, long, type = 'sine', to = f, attack = 0.004, t = now(), bus) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long); o.connect(env(v, long, attack, t, bus)); play(o, t, long); };
  const hiss = (f, q, v, long, attack = 0.002, t = now(), to = f) => { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + long); n.connect(b).connect(env(v, long, attack, t)); play(n, t, long, Math.random()); };
  // the voices
  const kick = (t, v = 1) => { tone(150, 0.62 * v, 0.26, 'sine', 43, 0.003, t); hiss(1800, 0.8, 0.10 * v, 0.02, 0.001, t); duck(t, 0.35); };
  const duck = (t, k) => { tone_.gain.cancelScheduledValues(t); tone_.gain.setValueAtTime(k, t); tone_.gain.linearRampToValueAtTime(1, t + 0.24); };
  const boom = (t, v = 1) => { tone(98, 0.75 * v, 1.1, 'sine', 32, 0.003, t); tone(196, 0.16 * v, 0.35, 'triangle', 60, 0.002, t); hiss(520, 0.5, 0.42 * v, 0.55, 0.002, t, 180); hiss(4200, 1.2, 0.15 * v, 0.07, 0.001, t); for (const [f, a] of [[2093, 0.022], [2637, 0.016], [3136, 0.012]]) tone(f * (0.99 + 0.02 * Math.random()), a * v, 0.7, 'sine', f, 0.002, t); duck(t, 0.1); };
  const click = (t, v = 1) => { const f = 0.94 + 0.12 * Math.random(); hiss(3100 * f, 1.6, 0.20 * v, 0.03, 0.001, t); hiss(5600 * f, 3, 0.10 * v, 0.02, 0.001, t + 0.012); };
  const pluck = (f, t, v = 1) => { tone(f, 0.13 * v, 0.42, 'triangle', f, 0.003, t, echo); tone(f * 2, 0.055 * v, 0.24, 'sine', f * 2, 0.002, t, echo); tone(f * 5.4, 0.018 * v, 0.06, 'sine', f * 5.4, 0.001, t, echo); };
  const swell = (t, long) => { hiss(300, 0.7, 0.24, long, long * 0.93, t, 5200); tone(220, 0.05, long, 'sawtooth', 880, long * 0.9, t, pad); };
  /** The question mark: two soft bells. */
  const bell = (t, f) => { for (const [k, a, l] of [[1, 0.10, 1.3], [2.76, 0.035, 0.7], [5.4, 0.012, 0.35]]) tone(f * k, a, l, 'sine', f * k, 0.004, t, echo); };
  const chord = (t, notes, long, v) => notes.forEach((f, i) => { tone(f / 2, v, long, 'sawtooth', f / 2, 0.12, t, pad); tone(f / 2 * 1.004, v * 0.8, long, 'sawtooth', f / 2 * 1.004, 0.16, t, pad); if (i > 2) tone(f, v * 0.5, long, 'triangle', f, 0.2, t, pad); });
  /** In the matrix: half the speed, a deep bass and glass from far away. The first bar belongs to the numbers and the leap of the cube. It goes on for as long as the room needs, and ends on the beat on which the room comes. */
  const matrix = (n, t) => { const k = n - base, bar = Math.floor(k / BEAT.bar), q = k % BEAT.bar, [low, notes] = CHORDS[bar % 4]; if (k <= 0 || n > out_) return; if (n === out_) { boom(t, 1.1); [587.3, 880, 1174.7, 1760].forEach((f, i) => bell(t + 0.02 + i * 0.05, f)); return; } if (!bar) { if (q % 2 === 0) pluck(RUN[13 - q / 2 % 7], t, 0.25 + 0.03 * q); return; }
    if (q === 0) { boom(t, 0.85); chord(t, notes, 2, 0.026); } if (q === 8) { kick(t, 0.7); hiss(1900, 0.7, 0.16, 0.16, 0.001, t); } if (q === 11) kick(t, 0.55); if ([0, 3, 6, 10, 14].includes(q)) tone(low, 0.30, 0.34, 'sine', low * 0.98, 0.006, t, tone_); if (q % 2 === 0 || q > 12) hiss(9000, 1.4, q % 4 === 2 ? 0.05 : 0.022, 0.03, 0.001, t); const i = [0, 3, 6, 9, 12, 14].indexOf(q); if (i >= 0) pluck(notes[(i * 2 + bar) % 5] * (i % 2 ? 2 : 1), t, 0.6); };
  /** What sounds on this sixteenth. */
  const score = (n) => { const t = slotAt(n); if (t < now() - 0.02) return; if (solved) { matrix(n, t); return; }
    if (run && n >= run.from) { const k = n - run.from, all = run.solve - run.from; if (!k) { swell(t, all * BEAT.slot); return; } if (n >= run.solve) { solved = true; base = run.solve; boom(t, 1.1); click(t); [587.3, 880, 1174.7, 1760].forEach((f, i) => bell(t + 0.03 + i * 0.045, f)); chord(t, CHORDS[0][1], 2.1, 0.030); return; }
      pluck(RUN[Math.min(RUN.length - 1, k + 13 - all)] ?? RUN[0], t, 0.8 + 0.5 * k / all); click(t); hiss(2300, 0.8, 0.05 + 0.12 * k / all, 0.07, 0.001, t); if (n % 2 === 0) kick(t, 0.5 + 0.4 * k / all); return; }
    const bar = Math.floor(n / BEAT.bar), q = n % BEAT.bar, [low, notes] = CHORDS[bar % 4], turn = landing(n - 1) === n ? BEAT.turns.indexOf(q) : -1;
    if (q === 0) { if (n) boom(t); chord(t, notes, BEAT.open * BEAT.slot + 0.1, 0.020); } if (q === 4 || q === 8) kick(t);
    if (q < BEAT.open) { if ([0, 3, 6, 8, 11].includes(q)) { tone(low, 0.26, 0.21, 'triangle', low, 0.006, t, tone_); tone(low * 2, 0.045, 0.16, 'sawtooth', low * 2, 0.006, t, pad); } hiss(9000, 1.4, q % 4 === 2 ? 0.075 : 0.026, q % 4 === 2 ? 0.05 : 0.022, 0.001, t); }
    if (turn >= 0) { pluck(notes[PLUCKS[(turn + bar * 3) % PLUCKS.length]], t); click(t, 0.8); }
    if (q === BEAT.open) { hiss(1400, 0.6, 0.16, 0.30, 0.002, t, 260); if (bar % 2) for (let i = 0; i < 4; i++) tone(notes[i] * 2, 0.035, 0.5, 'triangle', notes[i] * 2, 0.002, t + i * 0.05, echo); else { bell(t + 0.02, notes[3] * 2); bell(t + 0.15, notes[4] * 2); } swell(t + 0.08, (BEAT.bar - BEAT.open) * BEAT.slot - 0.10); } };
  const sync = () => { if (from !== null) zero = now() + (from - performance.timeOrigin - performance.now()) / 1000 - (ctx.outputLatency || ctx.baseLatency || 0); };
  /** Hands the browser the notes up to this moment, a little ahead, so that the building of the room cannot make it stumble. */
  const fill = (until) => { if (zero === null) return; next = Math.max(next, Math.ceil((now() - zero) / BEAT.slot)); while (slotAt(next) < until) score(next++); if (later.length > 160) later = later.filter(([t]) => t > now()); if (warm < 1) { warm = Math.min(1, warm + 0.02); pad.frequency.setTargetAtTime(500 + 2600 * warm, now(), 0.3); } };
  const build = () => { if (ctx) return true; try { ctx = make(); } catch { return false; }
    noise = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const long = Math.floor(1.9 * ctx.sampleRate), ir = ctx.createBuffer(2, long, ctx.sampleRate), hall = ctx.createConvolver(), wet = ctx.createGain(), press = ctx.createDynamicsCompressor(); for (let c = 0; c < 2; c++) { const r = ir.getChannelData(c); for (let i = 0; i < long; i++) { const q = 1 - i / long, q2 = q * q; r[i] = d[(i + c * 7919) % d.length] * q2 * q2; } } hall.buffer = ir; wet.gain.value = 0.30;
    out = ctx.createGain(); out.gain.value = 0.0001; press.threshold.value = -16; press.ratio.value = 4; press.attack.value = 0.004; press.release.value = 0.16; out.connect(press).connect(ctx.destination); dry = ctx.createGain(); dry.connect(out); dry.connect(hall).connect(wet).connect(out);
    // the echo of the plucks: three sixteenths later, softer every time
    echo = ctx.createGain(); const back = ctx.createDelay(1), again = ctx.createGain(), dull = ctx.createBiquadFilter(); back.delayTime.value = 3 * BEAT.slot; again.gain.value = 0.36; dull.type = 'lowpass'; dull.frequency.value = 2600; echo.connect(dry); echo.connect(back); back.connect(dull).connect(again).connect(back); again.connect(dry);
    // bass and chords make room for every kick
    tone_ = ctx.createGain(); tone_.connect(dry); pad = ctx.createBiquadFilter(); pad.type = 'lowpass'; pad.frequency.value = 500; pad.Q.value = 1.2; pad.connect(tone_);
    const n = ctx.createBufferSource(); air = { gain: ctx.createGain(), band: ctx.createBiquadFilter() }; n.buffer = noise; n.loop = true; air.band.type = 'bandpass'; air.band.Q.value = 1.1; air.gain.gain.value = 0; n.connect(air.band).connect(air.gain).connect(dry); n.start(); return true; };
  /** Takes back the notes from this moment on. */
  const hush = (t) => { for (const [at, n] of later) if (at >= t) try { n.stop(); } catch { /* it has ended */ } };
  const begin = () => { if (on) return; on = true; out.gain.setTargetAtTime(0.85, now(), 0.02); sync(); if (!timer) timer = setInterval(() => { if (on && ctx.state === 'running') fill(now() + AHEAD); }, 50); };
  return {
    get on() { return on; }, /** For the test (scratch): everything up to a moment, without a clock. */ fill, get ctx() { return ctx; },
    /** Before any touch: a few browsers let a page sound that is visited often. then: tells that it does. */
    arm(then) { if (matchMedia('(pointer: coarse)').matches || !build()) return; ctx.onstatechange = () => { if (ctx.state === 'running' && !on && !timer) { begin(); then(); } }; ctx.onstatechange(); },
    /** Only from a real touch, click or key. */
    start() { if (!build()) return; if (on) { ctx.resume(); return; } if (timer) return; begin(); ctx.resume().then(sync, () => {}); tone(1240, 0.05, 0.3, 'triangle'); click(now(), 0.8); boom(now() + 0.01, 0.5); },
    toggle() { if (!timer) { this.start(); return; } on = !on; if (on) ctx.resume().then(sync, () => {}); else ctx.suspend(); },
    /** When the first sixteenth was, in milliseconds since 1970: the clock of the worker is not the clock of the page. */
    beat(at) { from = at; if (ctx) sync(); },
    /** The room is there: from here every sixteenth is a turn, and with the last one the cube is solved. */
    run(r) { run = r; if (!on || zero === null) return; hush(slotAt(r.from) - 0.01); next = Math.min(next, r.from); fill(now() + AHEAD); },
    /** Fifteen times a second: how fast the cube spins (radians a second), and how much of it is still to be heard. */
    spin([speed, left]) { if (!on) return; const v = Math.min(1, speed / 11); air.band.frequency.setTargetAtTime(220 + 900 * v, now(), 0.06); air.gain.gain.setTargetAtTime(0.16 * v * v * left, now(), 0.05); },
    /** A turn beside the beat: the visitor's own. */
    tap() { if (on) { click(now()); pluck(RUN[5 + Math.floor(Math.random() * 6)], now(), 0.8); } },
    /** Solved before the last run or in the middle of it (Skip). */
    solve() { if (solved || run && !(on && zero !== null && now() < slotAt(run.solve) - 0.1)) return; solved = true; if (!on || zero === null) return; if (run) hush(slotAt(run.from) - 0.01); base = Math.round((now() - zero) / BEAT.slot); boom(now()); },
    grab(mine) { if (on && mine) { click(now(), 0.6); tone(1240, 0.03, 0.3, 'triangle'); } }, let(v) { if (on) hiss(700 + 900 * v, 0.8, 0.05 + 0.12 * v, 0.35, 0.05); }, ring() { if (on) { bell(now(), 880); hiss(2400, 1, 0.05, 0.6, 0.12); } },
    /** The numbers pour out of the cube, and it leaps. */
    leave() { if (!on) return; const t = now(); hiss(420, 0.5, 0.30, 1.5, 0.10, t, 3400); tone(110, 0.12, 1.6, 'sine', 440, 0.5, t); tone(164.8, 0.05, 1.55, 'triangle', 659.3, 0.6, t); },
    /** It lands on the wooden desk. */
    land() { if (!on) return; const t = now(); hiss(1500, 1.4, 0.34, 0.05, 0.002, t); tone(196, 0.40, 0.16, 'sine', 92, 0.003, t); hiss(2300, 2, 0.12, 0.03, 0.002, t + 0.095); tone(240, 0.10, 0.09, 'sine', 130, 0.003, t + 0.095); },
    /** The room comes on this sixteenth. */
    out(n) { out_ = n; if (on && zero !== null && slotAt(n) > now()) { hush(slotAt(n) - 0.01); next = Math.min(next, n); fill(now() + AHEAD); } if (on && zero !== null) swell(Math.max(now(), slotAt(n) - 0.75), 0.72); },
    /** The room breathes out. */
    arrive() { if (!on) return; const t = now(); air.gain.gain.setTargetAtTime(0, t, 0.1); [[146.8, 0.055], [220, 0.05], [293.7, 0.045], [349.2, 0.035], [659.3, 0.018]].forEach(([f, v], i) => tone(f, v, 3.2, 'triangle', f, 0.08, t + 0.04 + i * 0.045)); },
    close() { clearInterval(timer); timer = 0; if (ctx) setTimeout(() => ctx.close().catch(() => {}), 3600); }, away(hidden) { if (ctx && on && ctx.state !== 'closed') hidden ? ctx.suspend() : ctx.resume().then(sync, () => {}); },
  };
}
