// Where the visitor stands when the room opens. Shared by the room and by the opening motion, so that the two fit exactly.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const EYE = 1.46;
/** A narrow screen looks at Shimul, a wide one takes in the desk and the window too. fov: vertical, in degrees. */
export function startView(w, h) {
  const wide = clamp((w / h - 0.5) / 0.9, 0, 1), from = (a, b) => a + (b - a) * wide;
  return { stand: [from(0.75, 1.15), 3.11], look: [from(0.98, -0.60), from(0.98, 0.86 - 0.3 * clamp((w / h - 1.6) / 0.6, 0, 1)), from(0, 0.1)], fov: fovOf(w, h) };
}
export const fovOf = (w, h) => (w > h ? clamp(2 * Math.atan(Math.tan(0.72) / (w / h)) * 180 / Math.PI, 47, 60) : 64);
/** Where the cube of the opening stands: its middle, and u, half its height on the tip, in pixels. index.html draws the same cube at the same place before any script runs. */
export const stage = (w, h) => (w / h <= 1.2 /* the same number as in index.html */ ? { x: w / 2, y: h * 0.47, u: Math.min(h * 0.215, w * 0.45) } : { x: w / 2, y: h * 0.42, u: h * 0.335 });
/** Where the cube lies on the desk (metres, a quaternion, and half its size). The one of the opening lands exactly there. */
export const HOME = { at: [-0.17, 0.774, 0.43], turn: [0, Math.sin(0.25), 0, Math.cos(0.25)], half: 0.029 };
/** The sign on the wall: its middle, the line its letters stand on, and their size (metres). The letters beside the cube fly there. */
export const NAME = { x: -0.77, y: 1.525, em: 0.215 };
/** The beat of the opening, for the picture (solve.js) and the sound (hum.js): sixteenths at 120 beats a minute, sixteen to a bar. The cube turns a layer so that it lands on `turns`;
 * from `open` to the end of the bar it bursts open, and it snaps shut on the first beat of the next. */
export const BEAT = { slot: 0.125, bar: 16, turns: [2, 3, 4, 6, 8, 10, 11, 12], open: 12 };
/** The slot the next turn lands on. */
export const landing = (after) => { let n = Math.floor(after) + 1; while (!BEAT.turns.includes(n % BEAT.bar)) n++; return n; };
/** How it stands there at first (radians), and how it was mixed up: axis, layer, sense. */
export const POSE = { spin: 0.42, tilt: 0.36 }, SCRAMBLE = [[1, 1, 1], [0, 1, -1], [2, 1, 1], [1, 0, -1], [0, -1, 1], [2, -1, -1], [1, 1, -1], [0, 0, 1], [2, 1, -1], [1, -1, 1], [0, 1, 1], [1, 0, 1]];
/** A note for as long as this tab is open. Some browsers forbid even that; then nothing is remembered. */
export const kept = (k, v) => { try { if (v !== undefined) sessionStorage[k] = v; return sessionStorage[k]; } catch { return undefined; } };
/** The room is built in small pieces. Between two of them the page can answer; while the visitor plays with the cube the work rests, though never longer than `most` in all. */
export const pause = { held: false, most: 6000, /** The room is open and moves: then only a small piece of work between two pictures. */ gentle: false }; let since = 0;
export const breathe = async () => { if (performance.now() - since > (pause.gentle ? 5 : 14)) await new Promise((go) => { if (!pause.gentle) { setTimeout(go); return; } const late = setTimeout(go, 120); requestAnimationFrame(() => { clearTimeout(late); setTimeout(go); }); }); while (pause.held && pause.most > 0) { await new Promise((go) => setTimeout(go, 40)); pause.most -= 40; } since = performance.now(); };
