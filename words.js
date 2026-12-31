// The quotes in the room: a line at the bottom of the picture that is written in digits first and becomes readable letter by letter.
import { ROOM } from './said.js';
const ALSO = { book: 'shelf', computer: 'laptop', keyboard: 'laptop', slideE: 'window', slideN: 'window', sky: 'window', portal: 'entry' }, AGAIN = 25000;
export function Words(calm) {
  const box = document.querySelector('#said'), [text, who, aloud] = box.children, last = {}; let run = 0, timer = 0;
  const show = (el, full, part, seed) => { el.textContent = [...full].map((c, i) => (/\s/.test(c) || i < part ? c : (i * 7 + seed * 3 + i * seed) % 10)).join(''); };
  /** Says the line that belongs to a thing, but not the same one again and again. */
  return (thing) => {
    const key = ALSO[thing] ?? thing, said = ROOM[key], now = performance.now(); if (!said || now - (last[key] ?? -AGAIN) < AGAIN) return; last[key] = now; const mine = ++run, line = said[0].replaceAll('-', '\u2011'), name = said[1]; clearTimeout(timer); box.classList.add('on'); aloud.textContent = `${line.replace('\n', ' ')} ${name}`;
    const t0 = performance.now(), step = () => { if (mine !== run) return; const t = calm ? 9 : (performance.now() - t0) / 1000, part = (t - 0.15) * 46; show(text, line, part, Math.floor(t * 16)); show(who, name, part - line.length * 0.7, Math.floor(t * 16)); if (part < line.length + name.length + 2) requestAnimationFrame(step); }; step();
    timer = setTimeout(() => box.classList.remove('on'), 3600 + line.length * 55);
  };
}
