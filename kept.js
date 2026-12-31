// What is the same for every visitor and slow to work out: the shapes of the furniture, the glasses, the nails, the flower, the letters. tools/ahead.mjs does it once and packs it into assets/kept.bin;
// a phone only unpacks it. keep(name, make) gives what is in the file, or works it out when the file does not have it. tools/kept.test.mjs tells when the file is older than the code it was made from.
import * as THREE from 'three';
const KINDS = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array, i16: Int16Array, u32: Uint32Array, f32: Float32Array }, fresh = globalThis.location?.search.includes('fresh'); let store = null, data = null;
/** Has to be over before the first keep(). */
export const ready = fresh ? Promise.resolve() : fetch(new URL('assets/kept.bin', import.meta.url)).then(async (r) => { if (!r.ok) throw new Error(r.status); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true); store = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); data = new Uint8Array(b, 4 + n); }).catch((e) => console.warn(`assets/kept.bin is not used (${e.message}): run node tools/ahead.mjs kept`));
/** Fractions are kept in 65535 steps between the smallest and the biggest; whole numbers as they are. Every number is the difference to the one before, low bytes first, then the high ones: that packs well. */
function numbers({ kind, n, size, at, lo, step, plain }) {
  if (plain) return new KINDS[kind](data.slice(at, at + n * KINDS[kind].BYTES_PER_ELEMENT).buffer); const out = new KINDS[kind](n), last = new Uint16Array(size), hi = at + n;
  if (lo) for (let i = 0, k = 0; i < n; i++) { last[k] += data[at + i] | data[hi + i] << 8; out[i] = lo[k] + last[k] * step[k]; if (++k === size) k = 0; } else for (let i = 0, k = 0; i < n; i++) { last[k] += data[at + i] | data[hi + i] << 8; out[i] = last[k]; if (++k === size) k = 0; } return out;
}
function open(v) {
  if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(open); if (v.kind_) return numbers(v.kind_); if (v.matrix_) return new THREE.Matrix4().fromArray(v.matrix_);
  if (v.shape_) { const g = new THREE.BufferGeometry(); for (const [name, size, norm, a] of v.shape_) { const q = new THREE.BufferAttribute(numbers(a), size, norm); if (name === 'index') g.setIndex(q); else g.setAttribute(name, q); } return g; }
  const out = {}; for (const k in v) out[k] = open(v[k]); return out;
}
export const has = (name) => !!store && name in store;
export function keep(name, make) { if (store && name in store) { const v = open(store[name]); delete store[name]; return v; } const v = make(); if (fresh) (globalThis.KEPT ??= {})[name] = pack(v); return v; }

// --- only for tools/ahead.mjs
const parts = []; let length = 0; const push = (bytes) => { const at = length; parts.push(bytes); length += bytes.length; return at; };
function bytesOf(a, size, kind = Object.keys(KINDS).find((k) => a instanceof KINDS[k])) {
  if (!kind) throw new Error('cannot keep this'); const n = a.length, wide = kind === 'u32' && a.reduce((m, v) => Math.max(m, v), 0) > 65535; if (/8|i16/.test(kind) || wide) return { kind, n, at: push(new Uint8Array(a.slice().buffer)), plain: true }; if (kind === 'u32') kind = 'u16';
  let q = a, lo, step; if (kind === 'f32') { lo = Array(size).fill(Infinity); const top = Array(size).fill(-Infinity); a.forEach((v, i) => { lo[i % size] = Math.min(lo[i % size], v); top[i % size] = Math.max(top[i % size], v); }); step = lo.map((l, k) => (top[k] - l) / 65535 || 1e-9); q = Uint16Array.from(a, (v, i) => Math.round((v - lo[i % size]) / step[i % size])); }
  const out = new Uint8Array(n * 2), last = new Uint16Array(size); for (let i = 0; i < n; i++) { const k = i % size, d = (q[i] - last[k]) & 65535; last[k] = q[i]; out[i] = d & 255; out[n + i] = d >> 8; } return { kind, n, size, at: push(out), lo, step };
}
function pack(v) {
  if (!v || typeof v !== 'object') { if (typeof v === 'function') throw new Error('a function cannot be kept'); return v; } if (Array.isArray(v)) return v.map(pack); if (ArrayBuffer.isView(v)) return { kind_: bytesOf(v, 1) }; if (v.isMatrix4) return { matrix_: v.elements.slice() };
  if (v.isBufferGeometry) return { shape_: [...Object.entries(v.attributes), ...(v.index ? [['index', v.index]] : [])].map(([name, q]) => [name, q.itemSize, q.normalized, bytesOf(q.array, q.itemSize)]) };
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)]));
}
export function file() { let head = JSON.stringify(globalThis.KEPT); while (new TextEncoder().encode(head).length % 4) head += ' '; const h = new TextEncoder().encode(head), out = new Uint8Array(4 + h.length + length); new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4); let o = 4 + h.length; for (const p of parts) { out.set(p, o); o += p.length; } return out; }
