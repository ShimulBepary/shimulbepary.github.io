// What the card does to the ear and to the light. The sound falls apart with the card and comes together with it.
// The light is always there: pieces that meet light up, and when all are back a wave of light runs out from the "?". The sound comes only after a tap, and never when it is switched off. It is worked out here, so nothing is loaded.
const { exp, min, max, abs, floor, random } = Math;
/** A dark hall. */
const hall = (c, long, to) => { const n = c.createConvolver(), R = c.sampleRate, b = c.createBuffer(2, floor(long * 3 * R), R); for (const k of [0, 1]) { const d = b.getChannelData(k); let soft = 0; for (let i = 0; i < d.length; i++) { const t = i / R; soft += (random() * 2 - 1 - soft) * (0.10 + 0.25 * exp(-t / 0.2)); d[i] = soft * exp(-t / long) * min(1, t / 0.012, (d.length - i) / R / 0.3); } } n.buffer = b; n.connect(to); return n; };
const gain = (c, v, ...to) => { const g = c.createGain(); g.gain.value = v; to.forEach((n) => g.connect(n)); return g; }, low = (c, f, q, to) => { const n = c.createBiquadFilter(); n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
/** One falling tone: the body of a drum or of a bass. */
const fall = (c, t, from, to, quick, v, die, out) => { const o = c.createOscillator(), g = gain(c, 0, out); o.frequency.setValueAtTime(from, t); o.frequency.setTargetAtTime(to, t, quick); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.setTargetAtTime(0, t + 0.012, die); o.connect(g); o.start(t); o.stop(t + die * 8); };
/** The card is a chord of six notes. Broken, every note drifts away on its own; whole, they lock into the next chord of a small tune. */
export function tune(c, out) {
  const CHORDS = [[73.4, 146.8, 174.6, 220, 261.6, 329.6, 440], [58.3, 116.5, 174.6, 220, 293.7, 349.2, 440], [87.3, 130.8, 174.6, 220, 261.6, 329.6, 392], [65.4, 130.8, 164.8, 196, 293.7, 329.6, 392]], TOP = [440, 587.3, 523.3, 659.3], DRIFT = [-700, 500, -400, 800, -900, 600];
  const far = hall(c, 0.55, out), amp = gain(c, 0, out, gain(c, 0.55, far)), one = low(c, 300, 0.9, amp), two = low(c, 300, 0.5, one), notes = CHORDS[0].slice(1).map((f, i) => [-7, 7].map((off, k) => { const o = c.createOscillator(), p = c.createStereoPanner(), g = gain(c, [0.10, 0.13, 0.15, 0.15, 0.13, 0.09][i], p); p.pan.value = (k ? 1 : -1) * 0.5; p.connect(two); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = off; o.connect(g); o.start(); return [o, off]; }));
  const bell = gain(c, 1, out, gain(c, 0.5, far)); let at = -1; const cut = (f, t, slow) => [one, two].forEach((n) => n.frequency.setTargetAtTime(f, t, slow)), clear = (t) => [amp.gain, one.frequency, two.frequency].forEach((p) => p.cancelScheduledValues(t));
  return {
    part(t) { at = (at + 1) % 4; clear(t); notes.forEach((pair, i) => pair.forEach(([o]) => o.frequency.setTargetAtTime(CHORDS[at][i + 1], t, 0.05))); },
    loose(t, burst, wind) { notes.forEach((pair, i) => pair.forEach(([o, off]) => o.detune.setTargetAtTime(off + DRIFT[i] * min(1, burst * 1.3), t, 0.02))); amp.gain.setTargetAtTime(0.5 * min(1, burst * 2.2), t, 0.04); cut(480 + 800 * wind, t, 0.05); },
    whole(t) { clear(t); notes.forEach((pair) => pair.forEach(([o, off]) => o.detune.setTargetAtTime(off, t, 0.012))); amp.gain.setTargetAtTime(0.9, t, 0.012); amp.gain.setTargetAtTime(0, t + 0.14, 0.5); cut(2300, t, 0.014); cut(520, t + 0.08, 0.4); fall(c, t, 140, CHORDS[at][0], 0.02, 0.17, 0.26, out); [[1, 0.13, 0.3], [2, 0.03, 0.12], [3, 0.012, 0.05]].forEach(([k, v, die]) => fall(c, t + 0.02, TOP[at] * k, TOP[at] * k, 1, v, die, bell)); },
    fade(t) { clear(t); amp.gain.setTargetAtTime(0, t, 0.08); },
    hush(t) { amp.gain.cancelScheduledValues(0); amp.gain.setValueAtTime(0, t); },
  };
}
export function Ring() {
  let ctx = null, play, woken = false, muted = false, broken = false, was = 0, turned = 0, wind = 0, peak = 0, wave = 9, next = 0, owed = 0; const sparks = new Float32Array(16);
  const open = (c) => { const press = c.createDynamicsCompressor(), end = gain(c, 0.8, c.destination); press.threshold.value = -12; press.ratio.value = 3; press.attack.value = 0.004; press.connect(end); play = tune(c, press); ctx = c; }, build = () => ctx || open(new (window.AudioContext || window.webkitAudioContext)());
  const sleep = () => { if (!ctx) return; broken = false; owed = 0; play.hush(ctx.currentTime); ctx.suspend(); }; // or a chord cut short would come back on waking
  const spark = () => { sparks[next * 2] = random(); sparks[next * 2 + 1] = 0.55 + 0.2 * random(); next = (next + 1) % 8; };
  const sound = (burst, now) => { const t = ctx.currentTime; if (owed > 0) { owed = 0; if (!broken && burst < 0.1) { play.part(t); play.whole(t); return; } } if (burst > 0.1 && !broken) { broken = true; play.part(t); } if (!broken) return; if (now) { broken = false; play.whole(t); } else if (burst < 0.05) { broken = false; play.fade(t); } else play.loose(t, burst, wind); };
  return {
    get on() { return woken && !muted; },
    /** Builds it ahead, silent and asleep: on a slow phone the first tap would stop the page for half a second. */
    warm() { if (!ctx) try { build(); ctx.suspend(); } catch { /* wake() says so */ } },
    /** Only from a tap or a key: browsers, and manners. -> whether this browser can sound at all */
    wake() { try { build(); woken = true; if (!muted && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => 0); } catch (e) { ctx = null; woken = false; console.warn('The card stays silent:', e); } return !!ctx; },
    mute(yes) { muted = yes; if (yes) sleep(); }, rest: sleep,
    /** Every picture: how far the card is broken up (0 to 1), how fast the loose pieces slide, how far the card has turned (radians). -> the light on the pieces */
    feel(burst, slide, turn, dt) {
      const d = burst - was, v = abs(turn - turned) / max(dt, 0.004); was = burst; turned = turn; peak = max(peak, burst); wave += dt * 9; for (let i = 0; i < 8; i++) sparks[i * 2 + 1] *= exp(-dt * 7);
      for (let n = min(3, abs(d) * 40); n > 0; n--) if (random() < n) spark(); if (burst < 0.2 && random() < max(0, slide - 0.25) * dt * 11) spark();
      wind += (min(1, max(0, v - 2) / 12 + abs(d) / max(dt, 0.004) / 9) - wind) * min(1, dt * 14);
      const whole = peak > 0.35 && burst < 0.05, now = whole && wave > 4.5; if (whole) peak = 0; if (now) wave = 0; // at most twice a second
      owed = now && woken && !muted ? 0.5 : owed - dt; // waking up can take longer than the first turn: its chord then comes a moment late
      if (woken && !muted && ctx.state === 'running') try { sound(burst, now); } catch (e) { muted = true; ctx.suspend(); console.warn('The card falls silent:', e); }
      return { sparks, wave: [wave, wave < 9 ? exp(-wave * 0.28) : 0] };
    },
  };
}
