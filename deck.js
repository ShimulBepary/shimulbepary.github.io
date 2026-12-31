// The sound of the record player, on the audio thread: a disc with a motor, friction and a hand, and a needle that reads the track wherever the disc is, forwards and backwards.
class Deck extends AudioWorkletProcessor {
  constructor() {
    super(); Object.assign(this, { tracks: null, k: 1, at: 0, v: 0, turned: 0, on: false, down: false, loud: 0, hand: null, from: 0, over: false, n: 0 });
    this.port.onmessage = ({ data: d }) => {
      if (d.load) { this.tracks = d.load; this.k = d.rate / sampleRate; this.at = 0; this.over = false; } if ('on' in d) this.on = d.on; if ('down' in d) this.down = d.down; if ('at' in d) { this.at = d.at * this.k * sampleRate; this.over = false; }
      if ('hand' in d) { if (d.hand === null) this.hand = null; else { if (this.hand === null) this.from = this.turned; this.hand = d.hand; } }
    };
  }
  process(_, [out]) {
    const dt = 1 / sampleRate, t = this.tracks, last = t ? t[0].length - 3 : 0, [l, r] = [out[0], out[1] ?? out[0]], to = +this.on;
    for (let i = 0; i < l.length; i++) {
      if (this.hand !== null) { const want = Math.max(-14, Math.min(14, (this.from + this.hand - this.turned) / 0.018)); this.v += (want - this.v) * (1 - Math.exp(-dt / 0.004)); }      // the hand holds it; the disc is a little soft
      else { const force = to && this.v >= 0 && this.v <= 1.02 ? 2 : to ? 5 : 1.6, d = to - this.v; this.v += Math.sign(d) * Math.min(Math.abs(d), force * dt); }      // the motor pulls it to its speed, or friction stops it
      this.turned += this.v * dt; this.loud += ((this.down && t ? 1 : 0) - this.loud) * 0.004;
      if (!t || this.loud < 1e-4) { l[i] = r[i] = 0; continue; }
      if (this.down) { this.at += this.v * this.k; if (this.at > last) { this.at = last; if (!this.over && this.hand === null) { this.over = true; this.port.postMessage({ over: true }); } } else if (this.at < 1) this.at = 1; }
      const p = Math.floor(this.at), f = this.at - p, near = this.loud * Math.min(1, Math.abs(this.v) * 6);      // a disc that stands still is silent
      for (let c = 0; c < 2; c++) { const x = t[c], a = x[p - 1] ?? 0, b = x[p] ?? 0, d = x[p + 1] ?? 0, e = x[p + 2] ?? 0; (c ? r : l)[i] = near * (b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)))); }
    }
    if (++this.n % 6 === 0) this.port.postMessage({ at: this.at / this.k / sampleRate, v: this.v, t: currentTime }); return true;
  }
}
registerProcessor('deck', Deck);
