// Shapes that are the same for every visitor and take long to work out: tools/ahead.mjs does it once and keeps them in assets/made.bin. The file carries a check number of what it was made from (wear.js and the sculpted shapes);
// when that no longer fits, the shapes are worked out here as before, only slower. Numbers with a fraction are kept in 65535 steps between the smallest and the biggest: a hundredth of a millimetre on a whole body.
import * as THREE from 'three';
import { henley, trousers, socks } from './wear.js';
const CODE = new URL('wear.js', import.meta.url), FILE = new URL('assets/made.bin', import.meta.url), KINDS = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array };
const text = fetch(CODE).then((r) => r.text()).then((t) => new TextEncoder().encode(t.replaceAll('\r', ''))), file = fetch(FILE).then(async (r) => { if (!r.ok) throw new Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }); text.catch(() => {}); file.catch(() => {});
/** A number for what the clothes are made of: the words of wear.js and the points of the sweater and the jeans. */
async function check(geo) { let h = 2166136261; const eat = (a) => { for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619); }; eat(await text); for (const g of [geo.sweater, geo.jeans]) { eat(new Uint32Array(g.attributes.position.array.buffer)); eat(g.index.array); } return h >>> 0; }
/** The finished clothes: what is new, and what changed on the two sculpted shapes. */
export function sew(geo, id) { const { trim, buttons, chest, mean } = henley(geo.sweater, geo.jeans); return { trim, buttons, chest, sock: (trousers(geo.jeans), socks(id)), mean }; }
const WHOLE = ['trim', 'buttons', 'chest', 'sock'], CHANGED = { sweater: ['position', 'normal'], jeans: ['position', 'normal'] };
/** Dresses the shapes of me.bin. id: the bones by name. */
export async function clothes(geo, id) {
  try { const b = await file, n = new DataView(b).getUint32(0, true), { made, mean, list } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); if (made !== await check(geo)) throw new Error('it is older than the clothes');
    const out = Object.fromEntries(WHOLE.map((k) => [k, new THREE.BufferGeometry()])), all = { ...out, sweater: geo.sweater, jeans: geo.jeans }; for (const [part, name, kind, size, norm, at, long, lo, step] of list) { let a = new KINDS[kind](b, 4 + n + at, long); if (name === 'index') { const d = new Uint32Array(long); for (let i = 0, v = 0; i < long; i++) d[i] = v = (v + a[i]) & 65535; a = d; } else if (step) a = Float32Array.from(a, (v) => lo + v * step); const g = all[part], q = new THREE.BufferAttribute(a, size, norm); if (name === 'index') g.setIndex(q); else if (name.startsWith('morph ')) g.morphAttributes[name.slice(6)] = [q]; else g.setAttribute(name, q); } return { ...out, mean };
  } catch (e) { console.warn(`assets/made.bin is not used (${e.message}): run node tools/ahead.mjs`); return sew(geo, id); }
}
/** For tools/ahead.mjs: the file, not packed yet. */
export async function make(geo, id) {
  const made = await check(geo), { mean, ...out } = sew(geo, id), all = { ...out, sweater: geo.sweater, jeans: geo.jeans }, list = [], parts = []; let at = 0;
  const put = (part, name, q) => { let a = q.array, kind = 'u8', more = []; if (name === 'index') { if (a.reduce((m, v) => Math.max(m, v), 0) > 65535) throw new Error('too many points for a short index'); a = Uint16Array.from(a, (v, i) => v - (i ? a[i - 1] : 0)); kind = 'u16'; } else if (a instanceof Float32Array) { const lo = a.reduce((m, v) => Math.min(m, v), 1e9), step = Math.max(1e-9, a.reduce((m, v) => Math.max(m, v), -1e9) - lo) / 65535; a = Uint16Array.from(a, (v) => Math.round((v - lo) / step)); kind = 'u16'; more = [lo, step]; } else kind = a instanceof Int8Array ? 'i8' : 'u8'; list.push([part, name, kind, q.itemSize, q.normalized, at, a.length, ...more]); const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), room = new Uint8Array((bytes.length + 3) & ~3); room.set(bytes); parts.push(room); at += room.length; };
  for (const [part, g] of Object.entries(all)) { for (const n of CHANGED[part] ?? Object.keys(g.attributes)) put(part, n, g.attributes[n]); if (part !== 'jeans') put(part, 'index', g.index); else for (const n of ['position', 'normal']) put(part, `morph ${n}`, g.morphAttributes[n][0]); }
  let head = JSON.stringify({ made, mean, list }); while (new TextEncoder().encode(head).length % 4) head += ' '; const h = new TextEncoder().encode(head), whole = new Uint8Array(4 + h.length + at); new DataView(whole.buffer).setUint32(0, h.length, true); whole.set(h, 4); let o = 4 + h.length; for (const p of parts) { whole.set(p, o); o += p.length; } return whole;
}
