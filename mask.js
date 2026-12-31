// Nobody sees Shimul's face: where it should be there is only darkness with soft edges, and a question mark that glows.
import * as THREE from 'three';
const S = 512, sheet = () => { const cv = document.createElement('canvas'); cv.width = cv.height = S; const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return { c: cv.getContext('2d', { willReadFrequently: true }), map }; };

export function Mask(calm) {
  const dark = sheet(), mark = sheet(), g = dark.c.createRadialGradient(256, 256, 0, 256, 256, 256); for (let i = 0; i <= 12; i++) { const k = i / 12, q = Math.max(0, k - 0.45) / 0.55; g.addColorStop(k, `rgba(0,0,0,${1 - q * q * (3 - 2 * q)})`); } dark.c.fillStyle = g; dark.c.fillRect(0, 0, S, S);
  // the question mark: one stroke of light and a dot
  const c = mark.c, path = new Path2D(), LONG = 520; path.arc(256, 176, 82, Math.PI * 1.02, Math.PI * 2.28); path.bezierCurveTo(284, 262, 256, 268, 256, 318); c.lineWidth = 56;
  const draw = (k) => { c.globalCompositeOperation = 'source-over'; c.shadowColor = 'transparent'; c.fillStyle = '#000'; c.fillRect(0, 0, S, S); c.globalCompositeOperation = 'lighter'; c.setLineDash([Math.min(1, k / 0.8) * LONG, LONG]); for (const [blur, a] of [[90, 0.16], [34, 0.28], [0, 1]]) { c.save(); c.shadowBlur = blur; c.shadowColor = `rgba(255,255,255,${a})`; c.shadowOffsetX = blur ? S : 0; c.strokeStyle = c.fillStyle = '#fff'; if (blur) c.translate(-S, 0); if (love) c.fill(heart); else c.stroke(path); if (k > 0.86 && !love) { c.beginPath(); c.arc(256, 392, 36, 0, 7); c.fill(); } c.restore(); } mark.map.needsUpdate = true; };
  let on = 1, dim = 0, blink = 0, next = 6, love = false; draw(1);
  const heart = new Path2D('M256 400 C 120 300 96 236 112 184 C 132 118 218 112 256 186 C 294 112 380 118 400 184 C 416 236 392 300 256 400 Z');
  return {
    dark: dark.map, mark: mark.map, level: 1, /** The beat of the music that plays, or null: the light goes with it. */ beat: null, /** A heart in place of the question mark. */ set love(yes) { if (yes !== love) { love = yes; draw(1); } }, get busy() { return on < 1 || dim > 0; },
    /** Goes out and writes itself again; with reduced motion it only dims and comes back. */
    ask() { if (this.busy) return false; if (calm) dim = 1; else on = 0; return true; },
    step(dt, time) {
      if (on < 1) { on = Math.min(1, on + dt / 1.1); draw(on); } dim = Math.max(0, dim - dt / 1.1); next -= dt; if (next < 0 && !calm) { next = 7 + Math.random() * 9; blink = 0.5; } blink = Math.max(0, blink - dt);
      this.level = (calm ? 1 - 0.8 * dim : 0.94 + 0.06 * Math.sin(time * 1.3)) * (blink > 0 && Math.sin(blink * 47) > 0.2 ? 0.45 : 1);      // now and then it flickers, like an old tube
      if (this.beat !== null && !calm) { const f = (this.beat % 1 + 1) % 1, n = (Math.floor(this.beat) % 8 + 8) % 8; this.level *= (0.34 + 1.05 * Math.exp(-f * 3.4)) * (n === 7 && f > 0.5 && f < 0.64 ? 0.15 : 1) + (n === 7 && f > 0.64 ? 0.6 * Math.exp(-(f - 0.64) * 9) : 0); }      // bright on the beat, and a wink at the end of every second bar
    },
  };
}
