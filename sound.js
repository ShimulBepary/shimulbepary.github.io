// Quiet sounds of a room at night, made here without files, and the songs of songs.js. Off until the visitor asks for them.
import { tune } from './ring.js';
import { SONGS } from './songs.js'; import { Ramp } from './ramp.js';
/** A clock that runs evenly. The clock of the sound card moves in steps as long as its stock (0.1 s here): six pictures the same, then a jump, so everything that follows the song would move ten times a second.
 * now: the time of this picture, heard: what the sound card says, both in seconds. The newest answer is the largest; the gap between the two clocks changes only slowly. */
export function Even() { let gap = null, goal = 0, was = 0; return (now, heard) => { const o = heard - now, dt = Math.min(0.1, Math.max(0, now - was)); was = now; if (gap === null || Math.abs(o - goal) > 0.25) gap = goal = o; else { goal = Math.max(o, goal - dt * 0.003); gap += (goal - gap) * Math.min(1, dt * 4); } return now + gap; }; }
export function Sound() {
  let ctx, bus, beds, noise, card = null, broken = false, song = null, level = null, reels = {}, turn = null, asked = 0, coming = 0, began = 0, tape = null; const even = Even(); const { max } = Math, hz = (m) => 440 * 2 ** ((m - 69) / 12), SCALE = [69, 71, 74, 76, 78, 81, 83, 86, 88, 90];
  const env = (v, long, attack = 0.004) => { const g = ctx.createGain(), s = ctx.currentTime; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + attack); g.gain.exponentialRampToValueAtTime(0.0001, s + long); g.connect(bus); return g; };
  const tone = (f, v, long, type = 'sine', to = f) => { const o = ctx.createOscillator(), s = ctx.currentTime; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + long); o.connect(env(v, long)); o.start(); o.stop(s + long + 0.05); };
  const hiss = (f, q, v, long, attack) => { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; n.connect(b).connect(env(v, long, attack)); n.start(0, Math.random()); n.stop(ctx.currentTime + long + 0.05); };
  // random numbers for every hiss and for the echo of the room: rolled in a quiet moment, so that the first sound does not make the picture stop
  let dice = null; const roll = () => { if (dice) return; dice = new Float32Array(160000); for (let i = 0; i < dice.length; i++) dice[i] = Math.random() * 2 - 1; }; (window.requestIdleCallback ?? setTimeout)(roll);
  const build = () => {
    roll(); ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 0.09 }) /* a little stock, so that a busy picture cannot tear holes into the music */;
    noise = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i += dice.length) d.set(dice.subarray(0, d.length - i), i);
    const c = ctx.createDynamicsCompressor(), room = ctx.createConvolver(), ir = ctx.createBuffer(2, 1.6 * ctx.sampleRate, ctx.sampleRate), wet = ctx.createGain(); for (let ch = 0; ch < 2; ch++) { const r = ir.getChannelData(ch); const n = r.length, k = 1 / n; for (let i = 0; i < n; i++) { const f = 1 - i * k; r[i] = dice[(i + ch * 50021) % 160000] * f * f * f; } }
    bus = ctx.createGain(); room.buffer = ir; wet.gain.value = 0.25; bus.connect(c); bus.connect(room).connect(wet).connect(c); c.connect(ctx.destination);
    beds = ctx.createGain(); beds.gain.value = 0; beds.connect(bus);      // crickets, only through an open window. Nothing else plays by itself: Shimul found music that never stops annoying
    for (const [f, rate, v] of [[4150, 17, 0.010], [4480, 21, 0.007]]) { const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), la = ctx.createGain(), slow = ctx.createOscillator(), sa = ctx.createGain(), s = ctx.createGain(); o.frequency.value = f; a.gain.value = v / 2; l.frequency.value = rate; la.gain.value = v / 2; l.connect(la).connect(a.gain); slow.frequency.value = rate / 40; sa.gain.value = 0.5; s.gain.value = 0.5; slow.connect(sa).connect(s.gain); o.connect(a).connect(s).connect(beds); o.start(); l.start(); slow.start(); }
  };
  const play = {
    chime: (x, v = 0.05) => { const f = hz(SCALE[Math.max(0, Math.min(9, Math.floor(x * 10)))]); tone(f, v, 1.4, 'triangle'); tone(f * 2, v * 0.3, 0.9); },
    /** The card in the hand, with the same tune as on the links page. loose: how far it is turned, 0 to 1; 0: let go, its six notes lock into the next chord. */
    chord: (loose) => { const t = ctx.currentTime; card ??= tune(ctx, bus); if (!broken) card.part(t); broken = loose > 0; if (broken) card.loose(t, loose, 0.3); else card.whole(t); },
    breath: () => { hiss(700, 0.6, 0.16, 1.3, 0.35); hiss(2600, 0.8, 0.03, 2.4, 0.6); },
    click: () => { hiss(1900, 2.5, 0.22, 0.045); tone(320, 0.07, 0.06, 'square', 180); },
    // things that fall or bump: clay rings, wood knocks, cloth thuds. v: how hard
    knock: (kind, v) => { const r = 0.85 + Math.random() * 0.3; if (kind === 'clay') { tone(1650 * r, 0.05 * v, 0.22); tone(2710 * r, 0.025 * v, 0.14); hiss(3600, 3, 0.10 * v, 0.03); } else if (kind === 'wood') { tone(210 * r, 0.16 * v, 0.10, 'triangle', 120); hiss(950, 1.4, 0.16 * v, 0.045); } else if (kind === 'soft') hiss(260, 0.7, 0.20 * v, 0.14, 0.012); else { tone(430 * r, 0.08 * v, 0.06, 'triangle', 260); hiss(2300, 1.8, 0.16 * v, 0.03); } },
    turn: () => { hiss(2600 + Math.random() * 500, 2.2, 0.10, 0.04); tone(260 + Math.random() * 60, 0.035, 0.05, 'square', 170); },
    slide: () => { hiss(620, 1.6, 0.07, 0.55, 0.08); hiss(240, 1.2, 0.08, 0.5, 0.1); },
    cloth: () => hiss(1500, 0.5, 0.045, 0.45, 0.12),
    /** Playing cards: a run of small snaps. */
    cards: (what) => { const run = (n, long, v, f) => { for (let i = 0; i < n; i++) setTimeout(() => hiss(f + Math.random() * 900, 2.2, v * (0.7 + Math.random() * 0.5), 0.022), (i / n) ** 0.9 * long); }; if (what === 'riffle') run(22, 620, 0.13, 2600); else if (what === 'bridge') run(16, 200, 0.10, 3300); else if (what === 'spring') run(22, 700, 0.09, 2200); else if (what === 'fan' || what === 'close') hiss(2900, 0.8, 0.09, 0.34, 0.10); else if (what === 'arch') { run(40, 900, 0.09, 2400); hiss(900, 0.7, 0.10, 0.8, 0.3); } else if (what === 'spin' || what === 'throw') { hiss(1500, 1.4, 0.12, 0.5, 0.12); tone(330, 0.02, 0.5, 'triangle', 880); } else { hiss(3400, 1.8, 0.16, 0.04); if (what === 'show') tone(1320, 0.03, 0.5, 'triangle'); } },
    rib: (i) => { const f = hz([57, 60, 62, 64, 67, 69, 72, 74, 76, 79][i]); tone(f, 0.12, 1.1, 'triangle'); tone(f * 2.76, 0.035, 0.5); tone(f * 5.4, 0.015, 0.22); hiss(2400, 4, 0.10, 0.02); },
    key: () => { hiss(2100 + Math.random() * 900, 2.5, 0.12, 0.03); tone(150 + Math.random() * 40, 0.05, 0.04, 'square', 110); },
    shutter: () => { hiss(4200, 1.4, 0.20, 0.03); setTimeout(() => hiss(2600, 1.6, 0.16, 0.05), 70); },
    buzz: () => { for (const t of [0, 230]) setTimeout(() => { tone(172, 0.05, 0.16, 'square', 168); }, t); },
    // a kitten: a voice that rises and falls through a small mouth; and the purr, a breath cut into beats
    /** v: how much it wants something. sad: 1 when it cries. */
    meow: (v = 1, sad = 0) => { const s = ctx.currentTime, long = 0.42 + 0.22 * v + 0.30 * sad + Math.random() * 0.08, r = 0.94 + Math.random() * 0.14 + 0.14 * sad, out = env(0.34, long, 0.05), o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(620 * r, s); o.frequency.linearRampToValueAtTime(905 * r, s + long * 0.35); o.frequency.linearRampToValueAtTime((560 - 130 * sad) * r, s + long); const shake = ctx.createOscillator(), deep = ctx.createGain(); shake.frequency.value = 7; deep.gain.value = 14 + 24 * sad; shake.connect(deep).connect(o.frequency); for (const [a, b, c, q, g] of [[750, 1450, 820, 5, 1], [2300, 2900, 2100, 7, 0.45], [4200, 4300, 3900, 6, 0.12]]) { const f = ctx.createBiquadFilter(), k = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, s); f.frequency.linearRampToValueAtTime(b, s + long * 0.4); f.frequency.linearRampToValueAtTime(c, s + long); k.gain.value = g; o.connect(f).connect(k).connect(out); } o.start(); shake.start(); o.stop(s + long + 0.05); shake.stop(s + long + 0.05); },
    cry: () => { for (const [t, v] of [[0, 1], [900, 0.8], [1750, 0.6]]) setTimeout(() => play.meow(v, 1), t); },
    purr: (long = 3.6) => { const s = ctx.currentTime, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), beat = ctx.createGain(), o = ctx.createOscillator(), d = ctx.createGain(); n.buffer = noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 1.2; beat.gain.value = 0.5; o.type = 'sawtooth'; o.frequency.value = 25; d.gain.value = 0.5; o.connect(d).connect(beat.gain); n.connect(f).connect(beat).connect(env(0.55, long, 0.5)); n.start(); o.start(); n.stop(s + long + 0.05); o.stop(s + long + 0.05); },
    bell: () => { tone(3150, 0.018, 0.35); tone(4720, 0.010, 0.25); },
    /** The life of a dandelion: its seed lands, a sprout comes up, the flower opens, the clock opens. */
    grow: (what) => { if (what === 'seed') hiss(1500, 2, 0.05, 0.05); else if (what === 'sprout') { tone(294, 0.03, 0.5, 'triangle', 440); hiss(2600, 1.4, 0.03, 0.12, 0.02); } else if (what === 'flower') { play.chime(0.35, 0.028); setTimeout(() => play.chime(0.65, 0.022), 130); } else { hiss(4200, 0.7, 0.03, 1.1, 0.35); setTimeout(() => play.chime(0.85, 0.02), 260); } },
    leaves: () => { hiss(5200, 0.7, 0.05, 0.5, 0.08); hiss(3300, 0.9, 0.04, 0.35, 0.03); },
    /** A finger on wet glass. */
    squeak: () => { const f = 900 + Math.random() * 500; tone(f, 0.012, 0.09, 'triangle', f * 1.25); hiss(3800, 2, 0.02, 0.10, 0.02); },
    paper: () => { hiss(4200, 0.9, 0.09, 0.10, 0.01); setTimeout(() => hiss(3100, 1.2, 0.05, 0.16, 0.03), 60); },
    switch: () => { hiss(3000, 3, 0.16, 0.02); tone(1200, 0.03, 0.03, 'square', 700); },
    step: () => { tone(92, 0.09, 0.09, 'sine', 52); hiss(420, 1.4, 0.035, 0.07); },
    portal: () => { hiss(420, 0.8, 0.22, 1.5, 0.7); hiss(1900, 1.2, 0.07, 1.4, 0.9); tone(98, 0.10, 1.5, 'sine', 392); tone(147, 0.05, 1.5, 'triangle', 588); },
    door: () => { tone(210, 0.02, 0.9, 'sawtooth', 128); hiss(900, 6, 0.05, 0.7, 0.2); tone(120, 0.12, 0.14, 'sine', 60); },
  };
  return {
    /** Starting the sound of a computer stops the page for a quarter of a second, so it happens while the opening still covers the room. It stays silent. */
    ready() { if (!ctx) try { build(); if (!this.on) ctx.suspend(); } catch (e) { ctx = undefined; console.warn(e); } },
    /** The songs of the introduction and of the cards: fetched before anybody asks. */
    load(k = 'intro') { return reels[k] ??= this.file(SONGS[k].file).catch((e) => { console.warn(e); return (reels[k] = null); }); },
    /** A piece of music from assets/, ready to play. */
    async file(name) { const r = await fetch(`assets/${name}?v=7`) /* a browser that still has an older cut would play that one */; if (!r.ok) throw new Error(`${name}: ${r.status}`); return new OfflineAudioContext(2, 1, 44100).decodeAudioData(await r.arrayBuffer()); },
    /** The record player's own line, past the echo of the room: the deck (deck.js), its volume, and what measures it. */
    deck() { return turn ??= ctx.audioWorklet.addModule(new URL('deck.js', import.meta.url)).then(() => { const node = new AudioWorkletNode(ctx, 'deck', { numberOfInputs: 0, outputChannelCount: [2] }), look = ctx.createAnalyser(), out = ctx.createGain(); look.fftSize = 2048; look.smoothingTimeConstant = 0.6; node.connect(look); node.connect(out).connect(ctx.destination); return { ctx, node, look, out }; }).catch((e) => { turn = null; throw e; }); },
    /** at: a function that says at which beat of the song we are, 0 is its drop; null: it fades out, k is how slowly. */
    async music(at, k = 'intro') { const mine = ++asked; coming = at ? performance.now() : 0; if (song) { const slow = at || typeof k === 'string' ? 0.12 : k; level.gain.setTargetAtTime(0, ctx.currentTime, slow); song.stop(ctx.currentTime + slow * 6); song = null; } if (!at) return; const b = await this.load(k); if (!b || mine !== asked || !this.on) return; const S = SONGS[k], cut = Ramp(S), s = song = ctx.createBufferSource(), now = ctx.currentTime, beat = at(), t = S.from + beat * 60 / S.bpm;
      const from_ = now + max(0, -t) / cut.rate; level = ctx.createGain(); level.gain.setValueAtTime(0, now); level.gain.setValueAtTime(0, from_); level.gain.linearRampToValueAtTime(S.gain ?? 1, from_ + (t > 0 ? 0.012 : 0.001)); /* no crack where the song is entered */ s.buffer = b; s.playbackRate.value = cut.rate; s.connect(level).connect(ctx.destination); s.onended = () => { if (song === s) song = null; }; s.start(now + max(0, -t) / cut.rate, max(0, t)); began = now - cut.sec(beat); tape = cut; },
    /** A song was asked for and is not heard yet; after three seconds nobody waits for it any more. */
    get coming() { return this.on && coming > 0 && performance.now() - coming < 3000; },
    /** The beat of the music that is heard right now, or null while it is silent. */
    get heard() {
      if (!this.on || !song || ctx.state !== 'running') return null; coming = 0; const now = (document.timeline?.currentTime ?? performance.now()) / 1000, s = ctx.getOutputTimestamp?.();
      return tape.beat(even(now, s?.contextTime > 0 && s.performanceTime > 0 ? now + s.contextTime - s.performanceTime / 1000 : ctx.currentTime - (ctx.outputLatency || 0)) + 0.016 /* this picture is seen one picture later */ - began);
    },
    open(k) { if (beds) beds.gain.value = 1.6 * k; }, toggle(on) { if (on && !ctx) build(); if (on && navigator.audioSession) navigator.audioSession.type = 'playback'; this.on = on; if (ctx) on ? ctx.resume() : ctx.suspend(); },
    /** Silent while the tab is in the background. */
    pause(away) { if (ctx && this.on) away ? ctx.suspend() : ctx.resume(); }, on: false, ...Object.fromEntries(Object.entries(play).map(([k, f]) => [k, function (...a) { this.last = k; if (this.on) f(...a); }])) };
}
