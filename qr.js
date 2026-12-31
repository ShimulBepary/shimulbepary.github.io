// A QR code of version 3, error level M: 29 by 29 squares, up to 42 letters. Checked square by square against another library, see tools/qr.mjs.
export function qr(text, mask = 0) {
  const bytes = [...new TextEncoder().encode(text)], bin = (v, n) => v.toString(2).padStart(n, '0'), N = 29; if (bytes.length > 42) throw new Error('Too long for this QR code: ' + text);
  let bits = '0100' + bin(bytes.length, 8) + bytes.map((b) => bin(b, 8)).join('') + '0000'; bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0').slice(0, 352); const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; data.length < 44; i++) data.push(i % 2 ? 17 : 236);
  // the spare letters that repair a damaged code
  const exp = [], log = []; for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); } const mul = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0); let gen = [1]; for (let i = 0; i < 26; i++) gen = [...gen, 0].map((g, k) => g ^ mul(gen[k - 1] ?? 0, exp[i]));
  const rest = [...data, ...Array(26).fill(0)]; for (let i = 0; i < 44; i++) { const f = rest[i]; if (f) gen.forEach((g, k) => (rest[i + k] ^= mul(g, f))); } const stream = [...data, ...rest.slice(44)].map((b) => bin(b, 8)).join('') + '0000000';
  const m = Array.from({ length: N }, () => Array(N).fill(null)), set = (x, y, v) => { if (m[y]?.[x] !== undefined) m[y][x] = +v; };
  for (const [a, b] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(a + x, b + y, d !== 2 && d !== 4); }
  for (let i = 8; i < N - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); } for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) set(22 + x, 22 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  let form = mask << 10; for (let i = 14; i > 9; i--) if (form >> i & 1) form ^= 0x537 << (i - 10); form = (mask << 10 | form) ^ 0x5412; const f = (i) => form >> i & 1; for (let i = 0; i < 6; i++) set(8, i, f(i)); set(8, 7, f(6)); set(8, 8, f(7)); set(7, 8, f(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, f(i)); for (let i = 0; i < 8; i++) set(N - 1 - i, 8, f(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, f(i)); set(8, N - 8, 1);
  const flip = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2][mask]; let i = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c = 5; for (let r = 0; r < N; r++) for (const x of [c, c - 1]) { const y = up ? N - 1 - r : r; if (m[y][x] === null) m[y][x] = +stream[i++] ^ (flip(x, y) ? 0 : 1); } up = !up; } return m;
}
