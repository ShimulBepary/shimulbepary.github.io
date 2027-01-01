// Opens the big files (me.bin, light.bin, made.bin). tools/pack.mjs made them smaller without losing a bit: every number is the difference to the one before, and bytes that look alike
// lie side by side. What comes out is exactly the file as it was before packing.
export async function unpack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(r.status); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return opened(b);
}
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
