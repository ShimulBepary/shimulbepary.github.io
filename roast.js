// Polite complaints: whoever does the same thing again and again gets a friendly remark from Shimul. For a new one, add a line.
/** kind: [how often, within how many seconds, what the label on the thing says, ...the remarks, one after the other] */
export const ROASTS = {
  cat: [3, 16, 'kitten: patient', 'Gently, please. The kitten is small and has a very good memory.'],
  cry: [1, 1, 'kitten: crying', 'One moment, little one. On my way.', 'Again? Hold on, I am coming.'],
  hurt: [1, 1, 'kitten: rescued', 'This one is with me. You are welcome to say hello, slowly, with one hand.', 'I admire the enthusiasm. The kitten would like about half of it.', 'It runs on naps, not on clicks. One soft stroke is plenty.'],
  guard: [1, 1, 'kitten: resting', 'Give it a minute. Then try again, gently.', 'The kitten has asked me to handle its messages.', "Let's both pretend that was an accident.", 'Soon. It is still thinking about you.'],
  me: [4, 9, 'patience: low', 'Yes, I felt that one too.', "I'm real enough. You can stop checking.", 'You must be wonderful with lift buttons.'],
  throw: [2, 25, 'aim: excellent', 'Good arm. Wrong target.', 'I felt that. The thought behind it, too.'],
  mess: [5, 22, 'room: rearranged', 'Please, make yourself at home. Maybe a little less than that.', "I had a place for everything. You've found better ones.", 'There is a Tidy up button. I only mention it.'],
  light: [5, 9, 'switch: tired', "It's a light. It does two things, and you've seen both.", "On, off, on, off. You're almost writing code.", 'The electricity bill sends its regards.'],
  swing: [5, 13, 'hinge: tired', "It opens and it closes. You've checked very carefully.", 'The draught says thank you.'],
  clock: [4, 12, 'time: confused', "Spinning it won't bring the weekend closer. I've tried.", 'It was right before you arrived.'],
  keyboard: [6, 9, 'input: ignored', "Thank you for the code. I'll delete it with care.", 'Somehow that still compiles.'],
  phone: [4, 10, 'calls: none', "Nobody's calling. I checked too."],
  camera: [4, 10, 'photos: blurry', 'Lovely. Mostly your thumb, but lovely.'],
  globe: [4, 9, 'earth: dizzy', 'Easy. People live there.'],
  bed: [5, 8, 'mattress: tested', "It's a mattress. The results are in."],
  radiator: [16, 20, 'radiator: on tour', "I'd come to your concert. Once."],
  cube: [3, 25, 'cube: scrambled again', "There's a Solve button. No judgement. A little judgement."],
  wall: [4, 9, 'wall: still a wall', "That part is a wall. You're doing great."],
  bin: [1, 1, 'draft: filed', 'Good throw. That draft had it coming.', 'In. Most of my best ideas start in there.', 'Three points. The next draft will be better.'],
  // not good for the planet (room.js, green)
  draught: [1, 1, 'heat: escaping', "The radiator is on and the window is open. We're warming up the whole street.", "Still open. The pigeons say thank you. The planet doesn't."],
  power: [1, 1, 'power: everything on', 'Lamp, ceiling light and screen, all for one small room. Pick a favourite.', 'Still all on. A power plant is working overtime for the two of us.'],
  litter: [1, 1, 'paper: on the floor', "That's paper, and that's a floor. The bin is two steps away.", 'That used to be a tree. The least we can do is aim.'],
  away: [1, 1, 'lights: on for nobody', 'You left, and the lights stayed on. The planet noticed. So did I.', 'Welcome back. The lamp has been working alone.'],
  walk: [14, 26, 'steps: many', "That's a long walk for such a small room."],
  idle: [1, 1, '', "Take your time. I'm only keeping a whole room lit for you."],
};
/** el: the box; calm: no typing; key: a sound per letter; aloud: says it to screen readers. */
export function Roast({ el, calm, key, aloud }) {
  const [seen, rest] = el.querySelectorAll('span'), times = {}, turn = {}; let full = '', shown = 0, since = 0, left = 0, last = -9, at = null, label = '';
  const say = (kind, where = null) => { const [, , tag, ...lines] = ROASTS[kind]; turn[kind] = ((turn[kind] ?? -1) + 1) % lines.length; full = lines[turn[kind]]; at = where; label = tag; since = shown = 0; left = 3.4 + full.length * 0.06; last = performance.now() / 1000; times[kind] = []; seen.textContent = calm ? full : ''; rest.textContent = calm ? '' : full; aloud.textContent = `Shimul: ${full}`; el.classList.add('on'); };
  return {
    say, get on() { return left > 0; }, /** What the remark is about, for the picture. */ get mark() { return left > 0.25 && at && label ? { at: typeof at === 'function' ? at() : at, label, since, left } : null; },
    /** Something was touched. Answers whether that was once too often. */
    note(kind, where) { if (!ROASTS[kind]) return false; const now = performance.now() / 1000, [most, within] = ROASTS[kind], t = times[kind] = [...(times[kind] ?? []), now].filter((x) => now - x < within); if (t.length < most || now - last < 6) return false; say(kind, where); return true; },
    step(dt) { if (left <= 0) return; since += dt; left -= dt; if (left <= 0) { el.classList.remove('on'); return; } if (calm) return; const n = Math.min(full.length, Math.floor(Math.max(0, since - 0.25) * 34)); if (n > shown) { if (n % 2) key(); shown = n; seen.textContent = full.slice(0, n); rest.textContent = full.slice(n); } },
    hush() { left = 0; el.classList.remove('on'); },
  };
}
