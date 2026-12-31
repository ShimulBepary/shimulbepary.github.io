// The lesson: how to solve a Rubik's cube, on the visitor's own mixed cube. It always looks at the cube as it is and says the next turn;
// a different turn is no mistake, the arrow simply leads back. What does not matter for the moment goes dark on the cube itself.
import { read, next, stage, real, RING, ALL } from './steps.js';
import { FACES } from './turns.js';
const NAME = { U: 'white', D: 'yellow', F: 'green', B: 'blue', L: 'orange', R: 'red' }, INK = { U: '#ced9f4', D: '#ffc920', F: '#10c050', B: '#2f62ff', L: '#ff7a14', R: '#f01836' };
const GOALS = ['White flower', 'White cross', 'White corners', 'Middle ring', 'Yellow cross', 'Match the sides', 'Corners home', 'Twist the corners'];
const WORD = { R: 'right up', "R'": 'right down', R2: 'right twice', L: 'left down', "L'": 'left up', L2: 'left twice', U: 'top left', "U'": 'top right', U2: 'top twice', F: 'front clockwise', "F'": 'front anticlockwise', F2: 'front twice', D: 'bottom right', "D'": 'bottom left', B: 'back clockwise', "B'": 'back anticlockwise', B2: 'back twice' };
const both = (h) => [...h].filter((k) => k !== 'U' && k !== 'D').map((k) => NAME[k]).join(' and ');
// one short thought per hold of the cube; i counts the holds of an answer
const SAY = {
  petal: () => 'Bring this white edge up beside the yellow centre. Four of them make a flower.',
  down: (h, i, p) => `${p.moves.length > 1 ? 'Turn the top until' : 'Here'} the ${NAME[h[1]]} edge meets the ${NAME[h[1]]} centre. Turn that side twice and the white goes down.`,
  corner: (h, i, p) => p.times ? 'Now the trick, these four turns. Repeat them until white is at the bottom.' : `This corner belongs between ${both(h)}. Bring it above its place.`,
  stuck: () => 'This corner sits in the wrong place. One round of the trick brings it up.',
  edgeRight: (h, i, p) => p.moves.length === 1 ? 'This edge has no yellow. Turn the top until its side colour meets the same centre.' : p.left ? 'Now the same trick with your left hand. The edge slides in.' : 'It belongs on the right. Move it away first, then do the trick.',
  edgeLeft: (h, i, p) => p.moves.length === 1 ? 'This edge has no yellow. Turn the top until its side colour meets the same centre.' : p.left ? 'It belongs on the left. Move it away first, then do the trick with your left hand.' : 'Now the trick with your right hand. The edge slides in.',
  stuckEdge: (h, i) => i ? 'Now the same trick with your left hand. The edge comes out.' : 'This edge sits in the wrong place. The same turns bring it out.',
  dot: () => 'Only the centre is yellow. Turn the front, do the trick, turn the front back.',
  hook: () => 'Two yellow edges make a hook. The same six turns make a line.',
  line: () => 'Now it is a line. The same six turns once more, and the cross is there.',
  align: () => 'Turn the top until every edge meets the centre of its colour.',
  swap: (h, i, p) => p.moves.length > 1 ? 'Two edges fit already. These seven turns sort the others.' : i ? 'Turn the top until every edge meets the centre of its colour.' : 'Turn the top until two edges meet the centres of their colours.',
  swapTwice: (h, i, p) => p.moves.length > 1 ? 'The two that fit face each other. These seven turns make them neighbours.' : 'Turn the top until two edges meet the centres of their colours.',
  noCorner: () => 'No corner is between its colours yet. These eight turns send three of them round.',
  oneCorner: (h) => `This corner is right: between ${both(h)}. It stays, and the other three go round until they fit.`,
  twist: (h, i, p, last) => p.times ? 'Repeat this until yellow is on top. The rest looks broken for a while. It comes back.' : last ? 'One last turn of the top.' : 'Turn only the top. It brings the next corner here.',
};
const INTRO = [['Six centres', 'They never move. The yellow centre always marks the yellow side.', 1], ['Twelve edges', 'Two colours each. An edge fits when both colours meet their centres.', 2], ['Eight corners', 'Three colours each. A corner stays a corner, an edge stays an edge.', 3]];

/** A small picture of a cube, seen like the one in the hand, with only what a goal needs in colour. */
const picture = (n) => { const O = [26, 29.5], a = [7.8, -4.5], b = [-7.8, -4.5], c = [0, 9], at = (i, j, k) => [0, 1].map((x) => (O[x] + i * a[x] + j * b[x] + k * c[x]).toFixed(1)).join(), cell = (p, ink) => `<path d="M${p.join('L')}Z" fill="${ink ?? '#26304a'}"/>`, g = 0.07; let out = '';
  for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) { const mid = (u === 1) + (v === 1), i0 = u + g, i1 = u + 1 - g, k0 = v + g, k1 = v + 1 - g, roof = mid === 2 ? INK.D : mid === 1 ? (n === 0 ? INK.U : n > 3 ? INK.D : null) : n > 6 ? INK.D : null; out += cell([at(i0, k0, 0), at(i1, k0, 0), at(i1, k1, 0), at(i0, k1, 0)], roof);
    const wall = u === 1 && v === 1 ? n >= 0 : v === 2 ? (u === 1 ? n >= 1 : n >= 2) : v === 1 ? n >= 3 : u === 1 ? n >= 5 : n >= 6; out += cell([at(i0, 0, k0), at(i1, 0, k0), at(i1, 0, k1), at(i0, 0, k1)], wall ? INK.L : null) + cell([at(0, i0, k0), at(0, i1, k0), at(0, i1, k1), at(0, i0, k1)], wall ? INK.F : null); } return `<svg viewBox="0 0 52 60" aria-hidden="true">${out}</svg>`; };

export function Lesson({ el, cube, calm, chime, onLeave }) {
  const $ = (s) => el.querySelector(s), goals = $('.goals'), title = $('h2'), say = $('.say'), chips = $('.turns'), one = $('.one'), all = $('.all'); goals.innerHTML = GOALS.map((g, i) => `<li><span class="name">${g}</span>${picture(i)}</li>`).join('');
  let on = false, plan = [], answer = null, at = -1, intro = 0, mixing = false, auto = 0, wait = 0, own = 0, mine = false, before = '';
  const want = (x) => x.raw ?? cube.pieces.move(real(x.m, x.p.front)), centre = (k) => cube.pieces.centres()[k], letters = (p) => Object.keys(FACES).filter((k) => { const i = FACES[k].findIndex(Boolean); return p.home[i] === FACES[k][i]; }).join(''), kind = (p) => p.home.filter(Boolean).length;
  const face = (p) => cube.face(centre('D'), centre(RING[((p.front % 4) + 4) % 4]), p.left);
  /** What is lit: the piece in question fully, what is done a little, the rest hardly. */
  const light = () => { if (!answer) { cube.shine((p) => (kind(p) === INTRO[intro]?.[2] ? 1 : 0.07)); return; } const s = read(cube.pieces), n = answer.stage, focus = answer.piece;
    cube.shine((p, k) => { const h = letters(p), size = kind(p), is = (x) => [...x].sort().join('') === [...h].sort().join(''); if (focus && is(focus)) return 2; if (size === 1) return n === 0 ? (k === 'D' ? 1 : 0.35) : focus ? (focus.includes(k) || k === 'D' ? 1 : 0.4) : 1; const home = ALL.find(is), fits = s[home] === home; if (n === 0) return size === 2 && h.includes('U') ? (k === 'U' ? 0.8 : 0.3) : 0.07; if (n < 4) return fits && (h.includes('U') || (n === 3 && !h.includes('D'))) ? 0.5 : n === 1 && size === 2 && h.includes('U') ? 0.6 : 0.07; if (!h.includes('D')) return 0.5; if (n === 4) return size === 2 ? (k === 'D' ? 1 : 0.2) : 0.07; if (n === 5) return size === 2 ? 1 : 0.07; return size === 3 ? (n === 7 && k !== 'D' ? 0.55 : 1) : 0.5; }); };
  const text = (node, t) => { if (node.textContent !== t) node.textContent = t; };
  const show = () => { draw(); if (on) cube.raise(Math.min(0.66, (el.offsetHeight + 20) / innerHeight)); };
  const draw = () => { const x = plan[0]; [...goals.children].forEach((g, i) => { g.className = i < at ? 'done' : i === at ? 'now' : ''; if (i === at) g.setAttribute('aria-current', 'step'); else g.removeAttribute('aria-current'); }); el.classList.toggle('meet', !answer);
    if (!answer) { cube.point(null); chips.hidden = all.hidden = true; if (mixing) return; const [t, line] = at > 7 ? ['Solved', own > 9 ? `You did ${own} turns yourself. Mix it again and try the first goal without looking at the arrows.` : 'Mix it again and make the turns yourself this time. The trick stays in your fingers.'] : INTRO[intro]; text(title, t); text(say, line); text(one, at > 7 ? 'Mix it again' : intro < 2 ? 'Next' : cube.solved ? 'Mix it' : 'Start'); return; }
    if (!x) return; const p = x.p, i = answer.parts.indexOf(p); text(title, GOALS[at]); text(say, x.undo ? 'That was another turn. No problem: the arrow leads back.' : SAY[answer.say](answer.piece, i, p, i === answer.parts.length - 1)); chips.hidden = all.hidden = false; text(all, auto === 2 ? 'Pause' : 'Play this goal'); text(one, 'Turn it for me');
    const key = i + p.moves.join(); if (key !== before) { before = key; chips.innerHTML = p.moves.map((m) => `<li>${WORD[m]}</li>`).join('') + '<li class="round"></li>'; } [...chips.children].forEach((c, j) => { if (j < p.moves.length) c.className = x.undo ? '' : j < x.j ? 'done' : j === x.j ? 'now' : ''; }); text(chips.lastChild, p.times > 1 ? `round ${x.round + 1} of ${p.times}` : ''); if (!auto && !x.undo) text($('.aloud'), `Turn ${x.j + 1} of ${p.moves.length}: ${WORD[x.m]}`); face(p); cube.point(want(x)); light(); };
  /** Looks at the cube and decides what comes now. */
  const think = () => { const s = read(cube.pieces), n = stage(s); if (at >= 0 && n > at) { chime(Math.min(1, 0.25 + n * 0.09)); if (auto === 2) auto = 0; } at = n; answer = next(s); before = ''; plan = answer ? answer.parts.flatMap((p) => Array.from({ length: p.times ?? 1 }, (_, round) => p.moves.map((m, j) => ({ m, p, j, round }))).flat()) : []; if (!answer) { auto = 0; cube.shine(null); } show(); };
  const heard = ([axis, layer, n]) => { const helped = mine; mine = false; if (!answer || mixing) return; const x = plan[0], [a, l, e] = want(x); if (a === axis && l === layer) { const rest = ((e - n) % 4 + 4) % 4; if (rest) x.raw = [a, l, rest === 3 ? -1 : rest]; else { if (!x.undo && !helped) own++; plan.shift(); } } else { auto = 0; plan.unshift({ raw: [axis, layer, n === 3 ? 1 : n === 1 ? -1 : 2], undo: true, p: x.p, j: x.j, round: x.round }); if (plan.filter((y) => y.undo).length > 4) plan = []; } if (plan.length) show(); else think(); };
  const mix = () => { mixing = true; at = -1; answer = null; own = 0; cube.shine(null); cube.point(null); text(title, 'Mixing'); text(say, 'Now we put it back together, piece by piece.'); cube.scramble(); show(); };
  addEventListener('resize', () => { if (on) show(); }); one.addEventListener('click', () => { if (mixing) return; if (answer) { auto = auto === 2 ? 0 : 1; wait = 0; show(); return; } if (at > 7 || (intro > 1 && cube.solved)) { mix(); return; } if (intro > 1) { think(); return; } intro++; light(); show(); });
  all.addEventListener('click', () => { auto = auto === 2 ? 0 : 2; wait = 0; show(); }); $('.leave').addEventListener('click', () => me.stop());
  const me = {
    get on() { return on; },
    start() { on = true; intro = 0; at = -1; answer = null; plan = []; mixing = false; auto = own = 0; cube.heard = heard; document.body.classList.add('learning'); cube.face(centre('D'), centre('F')); light(); show(); one.focus({ preventScroll: true }); },
    stop() { if (!on) return; on = false; auto = 0; cube.heard = null; cube.shine(null); cube.point(null); cube.raise(0); document.body.classList.remove('learning'); onLeave(); },
    /** The letters of the keyboard mean the sides as the visitor sees them now. */
    key(k) { const m = k.toUpperCase(); if (answer && !mixing && /^[RLUDFB]$/.test(m)) cube.make(cube.pieces.move(real(m + (k === m ? "'" : ''), plan[0].p.front)), 0.18); },
    step(dt) { if (!on || cube.busy) return; if (mixing) { mixing = false; think(); return; } if (!auto || !plan.length) { wait = 0; return; } if ((wait -= dt) > 0) return; if (cube.make(want(plan[0]), auto === 1 ? 0.42 : 0.34)) { mine = true; wait = calm ? 0.9 : 0.16; if (auto === 1) auto = 0; } },
  }; return me;
}
