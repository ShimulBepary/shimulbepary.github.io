// The small bar that says whose music plays: the sleeve, its record, the song and the artist. It is there only while a song can be heard.
// Pointing at it, tapping it or tabbing into it opens the way to the whole song and to the artists; it stays as long as somebody is there.
import { COVERS } from './covers.js'; import { SONGS } from './songs.js'; import { madeBy } from './player.js';
const CALM = Float32Array.from({ length: 32 }, (_, i) => 0.45 + 0.4 * Math.sin(i * 1.7) ** 2), el = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e; };

export function Now(root, { calm }) {
  const S = 96, art = el('canvas', { className: 'sleeve', width: S, height: S }), g = art.getContext('2d', { willReadFrequently: true }), disc = el('canvas', { className: 'disc', width: S, height: S }), vinyl = disc.getContext('2d', { willReadFrequently: true }), name = el('b'), by = el('span'), bars = [0, 1, 2, 3].map(() => el('i')), eq = el('span', { className: 'eq' }, ...bars), pitch = new Float32Array(32); let song = null, cover = null, n = 0, held = false; const more = el('div', { className: 'whole-song' });
  for (const e of [art, disc, eq]) e.setAttribute('aria-hidden', 'true');
  root.replaceChildren(el('span', { className: 'record' }, disc, art), el('span', { className: 'who' }, name, by), eq, more);
  const close = () => { held = false; root.classList.remove('open'); if (root.contains(document.activeElement)) document.activeElement.blur(); }, busy = () => held || !root.classList.contains('shut') && root.matches(':has(:focus-visible)') || root.matches('.point:hover');
  root.addEventListener('pointerenter', (e) => { root.classList.toggle('point', e.pointerType !== 'touch'); root.classList.remove('shut'); });      // what is pointing now, not what the device could do: after a tap a phone still says "hover"
  root.addEventListener('click', (e) => { const a = e.target.closest('a'); if (a && (!e.detail || more.contains(a) || root.classList.contains('point'))) return; if (a) e.preventDefault(); root.classList.remove('shut'); if (held) close(); else held = root.classList.toggle('open', true); });      // a finger on the name of the song opens the card too; the ways out are in there
  addEventListener('pointerdown', (e) => { if (held && !root.contains(e.target)) close(); }); for (const t of ['pointerleave', 'focusin']) root.addEventListener(t, () => root.classList.remove('shut'));
  addEventListener('keydown', (e) => { if (e.code !== 'Escape' || root.classList.contains('shut') || !root.classList.contains('on') || !busy()) return; e.stopImmediatePropagation(); close(); root.classList.add('shut'); }, true);      // Escape closes the card first, and only then the show
  const out = (text, href) => el('a', { href, target: '_blank', rel: 'noopener', textContent: text }), between = (list) => list.flatMap((a, i) => (i ? [i === list.length - 1 ? ' and ' : ', ', a] : [a]));
  // the record is a picture, not CSS gradients: painting those for the first time stopped the whole page for 0.4 s
  const press = () => { const c = vinyl, m = S / 2, ring = (r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(m, m, r, 0, 7); c.fill(); }; c.clearRect(0, 0, S, S); ring(m, cover.disc[0]); c.strokeStyle = 'rgba(255,255,255,.07)'; for (let r = m * 0.42; r < m; r += 3) { c.beginPath(); c.arc(m, m, r, 0, 7); c.stroke(); } const shine = c.createConicGradient(0, m, m); for (const [at, a] of [[0, 0], [0.08, 0], [0.12, 0.24], [0.17, 0], [0.58, 0], [0.62, 0.24], [0.67, 0], [1, 0]]) shine.addColorStop(at, `rgba(255,255,255,${a})`); ring(m, shine); ring(m * 0.33, cover.label); ring(m * 0.06, '#0b0f1e'); };
  const put = (s) => { cover = COVERS[SONGS.player.find((t) => t.file === s.file)?.art ?? 'me']; name.replaceChildren(s.link ? el('a', { href: s.link, target: '_blank', rel: 'noopener', textContent: s.name }) : s.name); name.title = s.name; const own = s.licence === 'Only on this laptop'; by.replaceChildren(...(own ? [s.by] : madeBy({ ...s, link: '' }, '', true)));
    const hear = s.hear ?? (s.link ? [['Song page', s.link]] : []); more.replaceChildren(el('div', {}, el('p', { className: 'motto', textContent: '“If you made it, your name belongs on it.”' }), el('p', { textContent: 'Hear the whole song' }), el('p', { className: 'places' }, ...hear.map(([t, href]) => out(t, href))), ...(s.artists ? [el('p', { className: 'small' }, 'More from ', ...between(s.artists.map(([t, href]) => out(t, href))))] : []), ...(own ? [el('p', { className: 'small', textContent: 'Cut and slowed for this scene.' })] : []))); more.hidden = !hear.length; root.style.setProperty('--tone', cover.tone); root.style.setProperty('--hot', cover.hot); press(); };
  return {
    /** s: the song that is heard now, or null. beat: its beats, 0 the first. */
    step(s, beat, time) {
      if (!s && song && busy()) return;
      if (s !== song) { held = false; root.classList.remove('open'); song = s; root.classList.toggle('on', !!s); if (s) { put(s); g.setTransform(S / 100, 0, 0, S / 100, 0, 0); cover.draw(g, 2, CALM, 0, ''); } } if (!s || calm || n++ % 2) return; const hit = Math.exp(-4 * (((beat % 1) + 1) % 1));
      bars.forEach((b, i) => { b.style.transform = `scaleY(${(0.22 + 0.78 * Math.exp(-3.2 * ((((beat * (i % 2 ? 2 : 1) + i * 0.25) % 1) + 1) % 1)) * (0.7 + 0.3 * Math.sin(beat * 0.7 + i * 2))).toFixed(3)})`; });
      disc.style.rotate = `${(time * 200 % 360).toFixed(1)}deg`; CALM.forEach((v, i) => { pitch[i] = v * (0.55 + 0.45 * hit); }); g.setTransform(S / 100, 0, 0, S / 100, 0, 0); cover.draw(g, time, pitch, hit, '');
    },
  };
}
