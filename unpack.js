// Opens the big files (me.bin, light.bin, made.bin). tools/pack.mjs made them smaller without losing a bit: every number is the difference to the one before, and bytes that look alike
// lie side by side. What comes out is exactly the file as it was before packing.
// It happens in a second thread, so that the page goes on building meanwhile. Where there is none, the page does it itself.
const bring = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }, unzip = (b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
/** kind: what comes out. bytes: the file as it was. shapes, clothes, kept: lists of numbers, ready to use (him.js, made.js, kept.js). */
export const unpack = (url, kind = 'bytes', more) => bring(url).then((b) => new Promise((done, no) => { const w = new Worker(new URL('unpack.js', import.meta.url), { type: 'module' }), end = (f, v) => { w.terminate(); f(v); }; w.onmessage = ({ data }) => (data.error ? end(no, new Error(data.error)) : end(done, data.made)); w.onerror = (e) => end(no, e); w.postMessage([b, kind, more], [b]); })).catch(async () => MAKE[kind](await unzip(await bring(url)), more));
/** parts: [where it starts, how many numbers, bytes in each, how many belong together (0: a plain copy), how many bytes of each were kept]. */
export function opened(b) {
  const n = new DataView(b).getUint32(0, true), { long, parts } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), src = new Uint8Array(b, 4 + n), out = new ArrayBuffer(long); let s = 0;
  for (const [at, count, wide, size, kept] of parts) {
    if (!size) { new Uint8Array(out, at, count).set(src.subarray(s, s + count)); s += count; continue; }
    const to = new [0, Uint8Array, Uint16Array, 0, Uint32Array][wide](out, at, count), row = count / size;
    for (let k = 0; k < size; k++) { let i = s + k * row, last = 0;
      if (kept === 1) for (let j = k; j < count; j += size) to[j] = last = (last + src[i++]) & 255;
      else if (kept === 2) for (let j = k; j < count; j += size, i++) to[j] = last = (last + src[i] + (src[i + count] << 8)) & 65535;
      else for (let j = k; j < count; j += size, i++) to[j] = last = (last + (src[i] | src[i + count] << 8 | src[i + 2 * count] << 16 | src[i + 3 * count] << 24)) | 0; }
    s += count * kept;
  } return out;
}
const head_ = (b) => { const n = new DataView(b).getUint32(0, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), 4 + n]; }, KINDS = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array, i16: Int16Array, u32: Uint32Array, f32: Float32Array };
/** Every hair of Shimul, from the combed guides: points (guides * 18 * 3) and bunch (one number for each guide). Out come count hairs of P points, in rows, for the picture hair.js reads. */
function combed(points, bunch, count) { const P = 18, ROW = 113, W = ROW * P, H = Math.ceil(count / ROW); let s = 23; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, bunches = new Map(); bunch.forEach((b, i) => { if (!bunches.has(b)) bunches.set(b, []); bunches.get(b).push(i); }); const list = [...bunches.values()], pick = list.flatMap((l, i) => Array(l.length).fill(i));
  const data = new Float32Array(W * H * 4), R = points, MID = [0, 3.4, -1.2], BIG = [7.4, 8.2, 9];
  for (let h = 0; h < count; h++) {
    const l = list[pick[Math.floor(rnd() * pick.length)]], [a, b, c] = [0, 0, 0].map(() => l[Math.floor(rnd() * l.length)]), loose = h >= count * 0.965, end = loose ? 1 : 0.80 + 0.2 * rnd() ** 0.5; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, off = [0, 0, 0].map(() => (rnd() - 0.5) * (loose ? 1.5 : 0.36)), f = [0, 0, 0].map(() => rnd() * 6.28), wild = loose ? 0.42 : 0.05;
    for (let i = 0; i < P; i++) { const t = i / (P - 1), q = t * end, o = ((Math.floor(h / ROW) * W) + (h % ROW) * P + i) * 4, near = loose ? 0.4 + t : 1 - 0.72 * t, x_ = Math.min(0.99999, q) * (P - 1), j = Math.floor(x_), m = x_ - j, A = (a * P + j) * 3, B = (b * P + j) * 3, C = (c * P + j) * 3; let r = 0; for (let k = 0; k < 3; k++) { const x = (R[A + k] + (R[A + 3 + k] - R[A + k]) * m) * u + (R[B + k] + (R[B + 3 + k] - R[B + k]) * m) * v + (R[C + k] + (R[C + 3 + k] - R[C + k]) * m) * w + off[k] * near + Math.sin(q * 6 + f[k]) * wild * t, e = (x - MID[k]) / BIG[k]; data[o + k] = x; r += e * e; } data[o + 3] = Math.max(0, Math.sqrt(r) - 1) * 8.2; }      // the fourth number: how far out it lies
  }
  return data;
}
const MAKE = {
  bytes: opened,
  /** more: how many hairs. */
  shapes(file, more) { const b = opened(file), [info, o] = head_(b); return info.parts.map((p) => {
    const raw = new Uint16Array(b, o + p.pos, p.n * 3), pos = new Float32Array(p.n * 3); for (let i = 0; i < pos.length; i++) pos[i] = raw[i] / 65535 * p.big + p.lo[i % 3]; if (p.name === 'hair') return { name: p.name, data: combed(pos, new Uint16Array(b, o + p.bunch, p.guides), more) };
    const c = new Uint8Array(b, o + p.col, p.n * 4), col = new Uint16Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) col[i * 3 + k] = (c[i * 4 + k] / 255) ** 2 * 65535;
    const g = { name: p.name, pos, col, nor: new Int8Array(b, o + p.nor, p.n * 4), uv: p.uv === undefined ? new Float32Array(p.n * 2) : new Float32Array(b, o + p.uv, p.n * 2), idx: new Uint32Array(b, o + p.idx, p.tris * 3) };
    if (p.on !== undefined) { g.on = new Uint8Array(b, o + p.on, p.n * 4); g.w = new Uint8Array(b, o + p.w, p.n * 4); } if (p.dp !== undefined) { const k = p.far / 32767; g.dp = Float32Array.from(new Int16Array(b, o + p.dp, p.n * 3), (v) => v * k); g.dn = Float32Array.from(new Int8Array(b, o + p.dn, p.n * 3), (v) => v / 63.5); } return g; }); },
  clothes(file) { const b = opened(file), [{ made, mean, list }, o] = head_(b); return { made, mean, list: list.map(([part, name, kind, size, norm, at, long, lo, step]) => { let a = new KINDS[kind](b, o + at, long); if (name === 'index') { const d = new Uint32Array(long); for (let i = 0, v = 0; i < long; i++) d[i] = v = (v + a[i]) & 65535; a = d; } else if (step) a = Float32Array.from(a, (v) => lo + v * step); return [part, name, a, size, norm]; }) }; },
  /** Fractions are kept in 65535 steps between the smallest and the biggest; whole numbers as they are. Every number is the difference to the one before, low bytes first, then the high ones: that packs well. */
  kept(b) { const [store, o] = head_(b), data = new Uint8Array(b, o), numbers = ({ kind, n, size, at, lo, step, plain }) => {
    if (plain) return new KINDS[kind](data.slice(at, at + n * KINDS[kind].BYTES_PER_ELEMENT).buffer); const out = new KINDS[kind](n), last = new Uint16Array(size), hi = at + n;
    if (lo) for (let i = 0, k = 0; i < n; i++) { last[k] += data[at + i] | data[hi + i] << 8; out[i] = lo[k] + last[k] * step[k]; if (++k === size) k = 0; } else for (let i = 0, k = 0; i < n; i++) { last[k] += data[at + i] | data[hi + i] << 8; out[i] = last[k]; if (++k === size) k = 0; } return out;
  }, open = (v) => (!v || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(open) : v.kind_ ? numbers(v.kind_) : v.shape_ ? { shape_: v.shape_.map(([name, size, norm, a]) => [name, size, norm, numbers(a)]) } : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, open(x)]))); return open(store); },
};
if (typeof WorkerGlobalScope !== 'undefined') onmessage = async ({ data: [b, kind, more] }) => { try { const made = MAKE[kind](await unzip(b), more), own = new Set(), look = (v) => { if (v instanceof ArrayBuffer) own.add(v); else if (ArrayBuffer.isView(v)) own.add(v.buffer); else if (v && typeof v === 'object') Object.values(v).forEach(look); }; look(made); postMessage({ made }, [...own]); } catch (e) { postMessage({ error: String(e?.message ?? e) }); } };
