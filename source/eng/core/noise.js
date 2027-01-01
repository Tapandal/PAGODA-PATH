// Small deterministic noise library for terrain and placement.
export const rng = s => { s = (s * 2654435761 >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const P = new Uint8Array(512), G = new Float32Array(256); { const r = rng(9173); const a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; for (let i = 0; i < 256; i++) G[i] = r(); }
const f = t => t * t * t * (t * (t * 6 - 15) + 10), l = (a, b, t) => a + (b - a) * t;
export function n2(x, y) { const i = Math.floor(x), j = Math.floor(y), u = f(x - i), v = f(y - j), a = P[(i & 255)], b = P[(i + 1 & 255)]; const J = j & 255, K = j + 1 & 255; return l(l(G[P[a + J]], G[P[b + J]], u), l(G[P[a + K]], G[P[b + K]], u), v); }
export function n3(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = f(x - i), v = f(y - j), w = f(z - k); const h = (a, b, c) => G[P[P[P[a & 255] + (b & 255)] + (c & 255)]]; return l(l(l(h(i, j, k), h(i + 1, j, k), u), l(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), u), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w); }
/** fractal Brownian motion */
export function fbm(x, y, o = 5) { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); const t = x * 1.6 + y * 1.2 + 3.1; y = y * 1.6 - x * 1.2 + 7.7; x = t; a *= .5; } return s; }
export function fbm3(x, y, z, o = 3) { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); x = x * 2.03 + 11.3; y = y * 2.01 + 5.1; z = z * 2.02 + 2.7; a *= .5; } return s; }
/** ridged multifractal: sharp crests whose detail concentrates near the ridges */
export function ridged(x, y, o = 6) { let a = .5, s = 0, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(2 * n2(x, y) - 1); v *= v * w; w = Math.min(1, Math.max(0, v * 2)); s += v * a; const t = x * 1.62 + y * 1.18 + 1.7; y = y * 1.62 - x * 1.18 + 9.2; x = t; a *= .52; } return s; }
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = l;
