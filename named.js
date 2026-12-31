// Whose room this is, from the very first picture: the name stands left and right of the cube. Six letters, six letters, and a cube with six sides.
// The twelve letters are also about how far the room is. When the cube bursts into numbers, they fly to the wall and become the sign there.
/** What the room says about itself (reached in room.js), and between two of these the letters go on slowly, but never reach the next one before the room has. */
const STEPS = [0, 0.56, 0.70, 0.82, 0.95, 1];
export const allowed = (k, waited) => { const next = STEPS.find((s) => s > k) ?? 1; return Math.max(Math.round(k * 12), Math.min(Math.round(next * 12) - 1, Math.round(k * 12) + Math.floor(waited))); };
export function Named(el, { calm, beat = 500 }) {
  const letters = [...el.querySelectorAll('i')]; let k = 0, since = 0, lit = 0, clock = 0, away = false;
  const tick = () => { since++; if (lit < allowed(k, since / 2)) letters[lit++]?.classList.add('lit'); }, run = (wait) => { clearTimeout(clock); const next = () => { tick(); clock = setTimeout(next, beat); }; clock = setTimeout(next, wait); }; run(250);
  // the name waits for its own font, but not for long: a letter that changes its shape in front of the visitor looks broken
  { const sheet = document.querySelector('link[href*="family=Anybody"]'), there = sheet && sheet.media !== 'all' ? new Promise((r) => sheet.addEventListener('load', r, { once: true })) : 1; Promise.race([Promise.resolve(there).then(() => new Promise((r) => setTimeout(r))).then(() => document.fonts.load('800 60px Anybody', 'Shimul')), new Promise((r) => setTimeout(r, 1500))]).catch(() => {}).then(() => el.classList.add('in')); }
  return {
    /** The beat of the opening began at this moment: the letters come on it. */
    beat(from) { run(beat - ((performance.timeOrigin + performance.now() - from) % beat + beat) % beat); },
    at(part) { k = Math.max(k, part); since = 0; },
    /** The cube is solved, and so is the name. */
    all() { clearTimeout(clock); for (const o of letters) o.classList.add('lit'); },
    /** spots: where each letter hangs on the wall, [x, y, size] in pixels (solve.js), or nothing when the wall is not in the picture: then they fall like the other numbers. */
    leave(spots) {
      if (away) return; away = true; this.all(); el.classList.add('leaves'); const from = letters.map((o) => o.getBoundingClientRect()), size = parseFloat(getComputedStyle(letters[0]).fontSize);
      letters.forEach((o, i) => {
        o.style.width = from[i].width + 'px'; o.style.transition = 'none'; const r = from[i], s = spots?.[i], own = o.textContent, wait = s ? (i < 6 ? 5 - i : i - 6) * 45 /* those next to the cube first, or they climb over each other */ : (i * 7) % 12 * 45; if (calm) { o.animate({ opacity: 0 }, { duration: 350, fill: 'forwards' }); return; }
        const to = s ? `translate(${s[0] - r.left - r.width / 2}px, ${s[1] - r.top - r.height / 2}px) scale(${s[2] / size})` : `translateY(${innerHeight * 0.7}px)`;
        o.animate({ transform: ['none', to] }, { duration: 1300, delay: wait, easing: s ? 'cubic-bezier(.6, 0, .15, 1)' : 'cubic-bezier(.5, 0, .9, .6)', fill: 'both' }); o.animate({ opacity: 0 }, { duration: s ? 350 : 500, delay: wait + (s ? 1300 : 700), fill: 'forwards' });
        for (let n = 0; n < 10; n++) setTimeout(() => { if (!n) o.style.fontFamily = 'var(--code)'; /* the letters on the wall are cut from the font of the numbers */ o.textContent = s && n === 9 ? own : Math.floor(Math.random() * 10); }, wait + 150 + n * 80);
      });
    },
    remove() { clearTimeout(clock); el.remove(); },
  };
}
