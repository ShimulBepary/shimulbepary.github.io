// The sections: about me, links, projects, and the music. Each one is a card, tied with the glass line of the opening to the thing in the room it comes from.
// The words of the introduction travel through the line, from Shimul to the card. The line is a string: brush over it and it sounds.
import { HELLO, ABOUT, LINKS, SOON } from './me.js'; import { Player } from './player.js';
const N = 160;
import { tube, letter, scan } from './glass.js';
import { SONGS } from './songs.js';
const { sin, cos, min, max, exp, hypot, abs, floor } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, el = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const M = 48, SPEED = 60, TRAVEL = 0.55;

// --- the string between a thing and its card
function Cord() {
  const y = new Float32Array(M), v = new Float32Array(M), p = new Float32Array(N * 2); let grow = 0, quiet = 0, rest = 0;
  return {
    p, reset() { grow = 0; y.fill(0); v.fill(0); }, get whole() { return grow > 0.98; },
    /** a: the thing, b: the card, both in pixels. */
    step(dt, a, b, calm, hum = 0, time = 0) {
      grow = calm ? 1 : min(1, grow + dt / 0.38); rest += dt; if (hum && !calm) for (const k of [2, 3, 5]) v[floor(M / k)] += sin(time * (9 + k * 4)) * hum * dt * 900;
      for (let left = min(dt, 0.05); left > 1e-4; left -= 0.012) { const h = min(left, 0.012); for (let i = 1; i < M - 1; i++) v[i] += (2500 * (y[i - 1] + y[i + 1] - 2 * y[i]) - 90 * y[i] - 3.2 * v[i]) * h; for (let i = 1; i < M - 1; i++) y[i] = clamp(y[i] + v[i] * h, -70, 70); }
      const g = ease(grow), dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, flat_ = abs(dx) > abs(dy), c1 = flat_ ? [a[0] + dx * 0.45, a[1]] : [a[0], a[1] + dy * 0.45], c2 = flat_ ? [b[0] - dx * 0.45, b[1]] : [b[0], b[1] - dy * 0.45];
      for (let i = 0; i < N; i++) { const s = i / (N - 1) * g, q = 1 - s, f = i / (N - 1) * (M - 1), k = min(M - 2, floor(f)), d = mix(y[k], y[k + 1], f - k); p[i * 2] = q ** 3 * a[0] + 3 * q * q * s * c1[0] + 3 * q * s * s * c2[0] + s ** 3 * b[0] + nx * d; p[i * 2 + 1] = q ** 3 * a[1] + 3 * q * q * s * c1[1] + 3 * q * s * s * c2[1] + s ** 3 * b[1] + ny * d; } return p;
    },
    /** The pointer went from x0, y0 to x, y. Answers where it touched the string (0 to 1), or -1. */
    brush(x0, y0, x, y1) {
      let best = 24, at = -1; for (let i = 6; i < N - 6; i += 2) { const d = hypot(p[i * 2] - x, p[i * 2 + 1] - y1); if (d < best) { best = d; at = i; } } if (at < 0 || !grow) return -1;
      const tx = p[at * 2 + 2] - p[at * 2 - 2], ty = p[at * 2 + 3] - p[at * 2 - 1], l = hypot(tx, ty) || 1, push = clamp(((x - x0) * -ty + (y1 - y0) * tx) / l, -40, 40), m = at / N * M; for (let i = 1; i < M - 1; i++) v[i] += push * 26 * exp(-(((i - m) / 2.2) ** 2)); if (abs(push) < 3 || rest < 0.12) return -1; rest = 0; return at / N;
    },
  };
}

/** on: { open(kind), close(kind), word(what), pluck(s), key(), floor(n, neat), show(focus), again(): the card trick once more, hurry(): its end now, back(): to the card in the hand, big(): the code larger or as it was, and what the record player needs (player.js) }: show starts the introduction and answers whether it did */
export function Tell({ calm, touch, flat, site, on }) {
  const $ = (s) => document.querySelector(s), card = $('#card'), tape = $('#tape'), aloud = $('#told'), cords = { card: Cord(), tape: Cord() };
  let now = null, song = false, since = 0, rest = 0, dismissed = false, flying = [], sent = 0, said = 0, wrap = [0, 0, 0, 0], wrapT = [0, 0, 0, 0], read = 0, pointer = null, seen = 0, aside = false, left = null, opener = null, shown = false, dealt = false, found = 0; 

  // --- the four cards
  const heading = (text) => el('h2', { id: 'card-title', tabIndex: -1, textContent: text }), line = el('p'), hello = heading(HELLO), caret = el('i', { className: 'caret' }); caret.setAttribute('aria-hidden', 'true');
  // the full stop after a word that can be touched stays on its line
  const joined = ABOUT.flatMap((p, i) => (typeof p === 'string' ? [i && typeof ABOUT[i - 1] !== 'string' ? p.replace(/^[.,:]/, '') : p] : [[...p, /^[.,:]/.exec(ABOUT[i + 1] ?? '')?.[0] ?? '']]));
  for (const part of joined) line.append(typeof part === 'string' ? part : (() => { const b = el('button', { type: 'button', className: 'word', textContent: part[1] }); b.addEventListener('click', () => { on.word(part[0]); }); return el('span', { className: 'whole' }, b, part[2]); })());
  const link = (l) => el('li', {}, el('a', { href: l.to, target: '_blank', rel: 'noopener me' }, el('b', { textContent: l.name }), el('span', { textContent: l.at }))), bricks = el('p', { className: 'small' }), help = el('button', { type: 'button', className: 'more', onclick: () => site.build() }), down = el('button', { type: 'button', className: 'more', textContent: 'Knock it down', onclick: () => site.fell() }); let wall = '';
  /** What stands on the building site right now, in the card. */
  const wallNow = () => { const n = site.count, full_ = site.finished, key = `${n} ${full_} ${site.auto} ${site.total}`; if (key === wall) return; if (full_ && wall.split(' ')[1] !== 'true') aloud.textContent = `Finished: ${site.name}`; wall = key; bricks.textContent = full_ ? `Finished: ${site.name}` : `${n} of ${site.total} bricks`; help.textContent = full_ ? 'Next plan' : 'Finish it'; help.ariaDisabled = String(site.auto); down.ariaDisabled = String(!n); /* not disabled: the keyboard would lose its place */ };
  // the last card itself is in the room (closeup.js); here is only what can be done with it
  const SAY = { wait: 'The last card is my QR code.', near: `${touch ? 'Tap' : 'Click'} the card for a bigger code. Drag it to turn it.`, away: 'The card is waiting in my hand.' }, DO = { wait: 'Show the code now', near: 'Play it again', away: 'Back to the card' }; let cards = '';
  const tip = el('p', { className: 'small' }), more = el('button', { type: 'button', className: 'more', onclick: () => (cards === 'wait' ? (more.disabled = true, on.hurry()) : cards === 'near' ? on.again() : on.back()) }), bigger = el('button', { type: 'button', className: 'more', textContent: 'Bigger code', onclick: () => on.big() }), dealtNow = (state, big) => { bigger.textContent = big ? 'Smaller code' : 'Bigger code'; if (state === cards) return; bigger.hidden = state !== 'near'; cards = state; tip.textContent = SAY[state]; more.textContent = DO[state]; more.disabled = false; };
  const PAGES = { about: calm ? [hello, line, caret] : [hello, line, el('button', { type: 'button', className: 'again', textContent: 'Play my introduction', onclick: (e) => { if (!on.show(true)) e.target.textContent = 'Not possible right now'; } }), caret], links: [heading('Find me here'), tip, el('ul', {}, ...LINKS.map(link)), el('div', { className: 'both' }, more, bigger)], projects: [heading(SOON.title), el('p', { textContent: SOON.text }), el('p', { textContent: touch ? 'Slide over the blue plan to build, tap a wall to break it.' : 'Move over the blue plan to build, click a wall to break it.' }), el('div', { className: 'both' }, help, down), bricks] }, body = card.querySelector('.in');

  // the typing: the whole text is there from the start, the part that has not arrived yet is see-through
  const texts = () => { const list = [], w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT); while (w.nextNode()) list.push(w.currentNode); return list; }; let nodes = [], full = ''; const veil = window.Highlight && CSS.highlights ? new Highlight() : null; if (veil) CSS.highlights.set('unsaid', veil);
  const place = (k) => { let n = 0; while (n < nodes.length - 1 && k > nodes[n].length) k -= nodes[n++].length; return [nodes[n], min(k, nodes[n].length)]; };
  const show = (k) => {
    said = k; if (!veil) return; veil.clear(); const done = k >= full.length; if (!done) { const r = new Range(), last = nodes.at(-1); r.setStart(...place(k)); r.setEnd(last, last.length); veil.add(r); } for (const b of line.querySelectorAll('.word')) { const q = nodes.indexOf(b.firstChild), upTo = nodes.slice(0, q + 1).reduce((s, n) => s + n.length, 0); b.classList.toggle('on', k >= upTo); }
    const r = new Range(), [n, i] = place(max(1, k)); r.setStart(n, max(0, i - 1)); r.setEnd(n, i); const box = r.getBoundingClientRect(), home = body.getBoundingClientRect(); caret.style.transform = `translate(${box.right - home.left + 2}px, ${box.top - home.top + body.scrollTop}px)`; caret.style.height = `${box.height}px`; caret.classList.toggle('done', done);
  };

  const close = (kind, { by = 'hand' } = {}) => {
    if (kind === 'song') { if (!song) return; song = false; if (tape.contains(document.activeElement)) $('[data-tell=song]').focus({ preventScroll: true }); tape.classList.remove('on'); player.close(); return on.close('song'); }
    if (!now) return; const was = now, back = card.contains(document.activeElement); now = null; rest = 0; card.classList.remove('on'); flying = []; if (by === 'hand' && was === 'about') dismissed = true; mark(); if (back) (opener?.isConnected ? opener : $(`[data-tell=${was}]`)).focus({ preventScroll: true }); on.close(was);
  }, mark = () => { for (const b of document.querySelectorAll('[data-tell]')) b.setAttribute('aria-expanded', String(b.dataset.tell === now || (b.dataset.tell === 'song' && song))); };
  const open = async (kind, { focus = false, side = 'right', only = false } = {}) => {
    if (kind === 'about' && !calm && !only && on.show(focus)) { shown = true; return; }      // Shimul introduces themself with the whole show; the card comes after it
    if (kind === 'song') {
      if (song) return; song = true; cords.tape.reset(); tape.classList.add('on'); mark(); on.open('song'); player.open(); if (focus) tape.querySelector('.go').focus({ preventScroll: true }); return;
    }
    if (now === kind) return; if (now) { const was = now; now = null; on.close(was, kind); } opener = document.activeElement?.closest('button'); now = kind; since = 0; sent = said = 0; flying = []; cords.card.reset(); card.classList.remove('on'); card.dataset.kind = kind; card.classList.toggle('left', side === 'left'); body.replaceChildren(...PAGES[kind]); body.scrollTop = 0; mark();
    if (kind === 'links') { cards = ''; dealt = false; dealtNow('wait'); } if (kind === 'about') { nodes = texts().filter((n) => !n.parentElement.closest('.again')); full = nodes.map((n) => n.data).join(''); if (calm || !veil) show(sent = full.length); else show(0); } on.open(kind); read = 0; const mine = kind; setTimeout(() => { if (now !== mine) return; card.classList.add('on'); if (focus) body.querySelector('h2').focus({ preventScroll: true }); else aloud.textContent = mine === 'about' ? full : body.querySelector('h2').textContent; }, calm ? 0 : 420);
  };
  card.querySelector('.shut').addEventListener('click', () => close(now)); const player = Player(tape, { calm, touch, on: { ...on, shut() { close('song'); mark(); } } });
  for (const b of document.querySelectorAll('[data-tell]')) b.addEventListener('click', () => { const k = b.dataset.tell; if (k === 'song' && song && now && getComputedStyle(tape).visibility === 'hidden') { close(now); return; } (k === 'song' ? song : now === k) ? (close(k), mark()) : open(k, { focus: true }); });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && !document.body.classList.contains('playing')) { if (now) close(now); else if (song && tape.contains(document.activeElement)) { close('song'); mark(); } } });
  addEventListener('pointermove', (e) => { const was = pointer; pointer = [e.clientX, e.clientY]; if (!was) return; for (const [k, c] of Object.entries(cords)) if (k === 'card' ? now : song) { const s = c.brush(...was, ...pointer); if (s >= 0) on.pluck(s); } }, { passive: true }); addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') pointer = null; });

  // --- drawing: scan boxes, the lines and what travels in them
  const box = (c, mark, k, tag, more) => scan(c, mark, k, tag, { calm, ...more });
  const edge = (r, [x, y]) => { const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2; if (x > r[2]) return [r[2], cy]; if (x < r[0]) return [r[0], cy]; return y > r[3] ? [clamp(x, r[0] + 30, r[2] - 30), r[3]] : [cx, r[1]]; }, rect = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  return {
    get now() { return now; }, get song() { return song; }, player, get dismissed() { return dismissed; }, /** Where the open panel is: [left, top, right, bottom] in pixels. */ get box() { return wrap; }, open, close(k, o) { close(k, o); mark(); }, get shown() { return shown; }, /** The card steps aside while a word shows what it means. */ get away() { return aside; }, aside(on_) { if (aside === on_) return; aside = on_; const f = document.activeElement; if (on_) left = card.contains(f) ? f : null; card.classList.toggle('aside', on_); card.inert = on_; if (!on_ && left && (!f || f === document.body)) (now === 'about' ? left : $('[data-tell=about]')).focus({ preventScroll: true }); },
    get typed() { return [said, full.length]; },
    /** marks: { head, hand, laptop, cat, source: [x, y, rx, ry] in pixels or null, song, far: metres, waving, asleep, up }, invite: whether to show that Shimul can be asked. */
    step(dt, time, w, h, marks, invite) {
      if (aside) return; since += dt; if (read-- <= 0) { read = 8; if (now) wrap = rect(card); if (song) wrapT = rect(tape); } const c = flat, small = w <= 600;
      if (now === 'about') {
        seen = since; box(c, marks.head, since / 0.45, 'face not found', { warn: true, below: small }); if (marks.waving) box(c, marks.hand, (since - 0.3) / 0.4, 'saying hi', { below: true }); if (!small) { box(c, marks.laptop, (since - 0.7) / 0.4, `laptop: ${marks.up ? 'closed' : 'open'}`, { faint: 0.75, below: true }); box(c, marks.cat, (since - 1.0) / 0.4, `kitten: ${marks.asleep ? 'asleep' : 'awake'}`, { faint: 0.75 }); }
      } else if (invite && marks.head) box(c, marks.head, 0.95 + 0.05 * sin(time * 2), touch ? 'who is it? tap' : 'who is it? click', { faint: 0.8 });
      if (now === 'links') { dealtNow(marks.cards, marks.big); if (marks.dealt && !dealt) { dealt = true; cords.card.reset(); } if (!marks.dealt) dealt = false; found = marks.code ? min(1, found + dt / 0.5) : 0; if (marks.code) box(c, marks.code, found, touch ? 'let a friend scan it' : 'point your phone here', { below: true }); } if (now === 'projects') wallNow();
      // the card's line
      if (now && marks.source && (now !== 'links' || dealt)) {
        const s = marks.source, from = [clamp(s[0], -40, w + 40), clamp(s[1], -40, h + 40)], to = edge(wrap, from), side = to[0] <= from[0] ? -1 : 1, start = now === 'about' ? (abs(to[0] - from[0]) > abs(to[1] - from[1]) ? [from[0] + side * s[2], from[1]] : [from[0], from[1] - s[3]]) : from, p = cords.card.step(dt, start, to, calm); let q = p, lit = 0;
        tube(c, p, 6.5, flying.length ? 0.5 : 0);
        if (now === 'about' && cords.card.whole) { while (sent < full.length && (since - 0.8) * SPEED > sent) { if (sent % 3 === 0) on.key(); flying.push([full[sent], since]); sent++; } let done = said; flying = flying.filter(([ch, t0]) => { const k = (since - t0) / TRAVEL; if (k >= 1) { done++; return false; } if (ch !== ' ') letter(c, q, k, ch, 11, '#ffd66e'); return true; }); if (done !== said) show(done); }
        else if (now !== 'about') for (let i = 0; i < 7; i++) letter(c, p, ((i / 7 + time * 0.16) % 1), String(floor(time * 3 + i * 7) % 10), 10, i % 2 ? '#ffc766' : '#8fb0ff');
      }
      if (song && marks.song && !(marks.song[0] > wrapT[0] - 30 && marks.song[0] < wrapT[0] + wrapT[2] + 30 && marks.song[1] > wrapT[1] - 30)) { const from = [clamp(marks.song[0], -40, w + 40), clamp(marks.song[1], -40, h + 40)], p = cords.tape.step(dt, from, edge(wrapT, from), calm, player.level * 1.6, time); tube(c, p, 5, player.level * 0.9); }
    },
  };
}
