// Procedural architecture. Each function follows proportional rules and writes into a merged Geo.
import * as T from 'three';
import { V } from './geo.js';
import { MAT } from '../render/textures.js';
import { rng, smooth } from '../core/noise.js';
const { paving, rock, wood, lacquer, plaster, tile, bronze, gold, sandstone, marble, panel, metal, bark, skin } = MAT;
const PI = Math.PI, RED = 0xb8321f, DARK = 0x5b4a40, WARM = 0xffb765;

/* ------------------------------------------------ Japan ------------------------------------------------ */
/** Hipped roof with concave slopes and lifted corners. a = eave half-size, t = top half-size. */
export function roof(g, y, ax, az, tx, tz, h, o = {}) {
  const lift = o.lift ?? ax * .16, tint = o.tint ?? 0x7f8ea0, ribs = o.ribs ?? .24, id = o.mat ?? tile;
  const Y = (u, s) => y + h * (.34 * u + .66 * Math.pow(u, 1.9)) + lift * Math.pow(Math.abs(s), 3.6) * (1 - u) * (1 - u);
  const side = (k, u, s, up = 0) => { const X = ax + (tx - ax) * u, Z = az + (tz - az) * u, e = lift * .55 * Math.pow(Math.abs(s), 5) * (1 - u); const p = k % 2 ? V((X + e) * (k === 1 ? 1 : -1), 0, s * Z * (k === 1 ? -1 : 1)) : V(s * X * (k ? -1 : 1), 0, (Z + e) * (k ? -1 : 1)); p.y = Y(u, s) + up; return p; };
  for (let k = 0; k < 4; k++) {
    g.mat(id, tint); g.surf((u, v) => side(k, u, v * 2 - 1), 6, 10);
    const L = k % 2 ? az : ax, n = Math.max(5, Math.round(2 * L / ribs));
    for (let i = 0; i <= n; i++) { const s = (i / n * 2 - 1) * .985, w = .034 + ribs * .09, pts = []; for (let q = 0; q <= 5; q++) pts.push(side(k, q / 5 * .99, s, .012)); g.tube(pts, w, 5); g.sphere(pts[0].x, pts[0].y, pts[0].z, w * 1.35, 6); }
    g.mat(lacquer, o.edge ?? 0x6b2a1c); g.surf((u, v) => { const p = side(k, 0, v * 2 - 1); p.y -= u * .11; return p; }, 1, 10, { two: .03 });
    g.mat(wood, 0x9a6a48, .55); g.surf((u, v) => { const s = v * 2 - 1, p = side(k, 0, s), q = V(p.x * (1 - u * .42), p.y - .10 - u * .02 - lift * Math.pow(Math.abs(s), 3.6) * u * .8, p.z * (1 - u * .42)); return q; }, 2, 10, { flip: true });
    const m = Math.round(2 * L / .34); g.mat(lacquer, o.raf ?? 0xc45a3a, .7); for (let i = 1; i < m; i++) { const s = i / m * 2 - 1, p = side(k, 0, s), q = V(p.x * .62, p.y - .10 - lift * Math.pow(Math.abs(s), 3.6) * .7, p.z * .62); p.y -= .13; p.multiply(V(.975, 1, .975)); g.tube([p, q], .032, 4); }
    const hip = []; for (let q = 0; q <= 7; q++) hip.push(side(k, q / 7, 1, .05)); g.mat(id, new T.Color(tint).multiplyScalar(.72)); g.tube(hip, t => .10 - .03 * t, 6); g.mat(gold, 0xffd28a); g.sphere(hip[0].x, hip[0].y + .06, hip[0].z, .10, 8, 1.5);
  }
}
export function rail(g, w, d, y, h = .34, tint = RED) {
  g.mat(lacquer, tint); for (const [X, Z, L, r] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]]) for (const k of [.45, 1]) g.box(X, y + h * k - .03, Z, r ? .05 : L + .12, .05, r ? L + .12 : .05); 
  for (let s = 0; s < 4; s++) { const L = s % 2 ? d : w, n = Math.max(2, Math.round(L / .5)); for (let i = 0; i < n; i++) { const t = i / n * L - L / 2; const [x, z] = s === 0 ? [t, d / 2] : s === 1 ? [w / 2, -t] : s === 2 ? [-t, -d / 2] : [-w / 2, t]; g.box(x, y, z, .055, h + (i ? 0 : .10), .055); if (!i) { g.mat(gold, 0xffd28a); g.sphere(x, y + h + .13, z, .055, 6, 1.4); g.mat(lacquer, tint); } } }
}
/** Timber storey: columns, plaster or gilt infill, lattice windows, tie beams, bracket sets. */
export function storey(g, y, w, d, h, o = {}) {
  const wall = o.gold ? [gold, 0xf2c878] : [plaster, 0xfaf1e2], c = o.col ?? RED, nX = Math.max(1, Math.round(w / 1.1)), nZ = Math.max(1, Math.round(d / 1.1));
  g.mat(...wall, .82).box(0, y, 0, w - .14, h, d - .14);
  for (let s = 0; s < 4; s++) { const n = s % 2 ? nZ : nX, L = s % 2 ? d : w, D = s % 2 ? w : d; g.push(0, 0, 0, s * PI / 2);
    for (let i = 0; i < n; i++) { const bw = L / n, x = -L / 2 + (i + .5) * bw, door = i === (n >> 1), ww = bw * .66, wh = door ? h * .74 : h * .42, wy = door ? y + .05 : y + h * .30;
      if (o.lit !== 0) { g.glow(o.glow ?? WARM, (o.lit ?? .75)); g.box(x, wy, D / 2 - .045, ww, wh, .02); }
      g.mat(wood, DARK); const bars = Math.round(ww / .11); for (let b = 0; b <= bars; b++) g.box(x - ww / 2 + b * ww / bars, wy, D / 2 - .02, .018, wh, .025); for (let b = 0; b <= 4; b++) g.box(x, wy + b * wh / 4 - .01, D / 2 - .02, ww + .03, .02, .03); }
    g.mat(lacquer, c); for (let i = 0; i <= n; i++) g.cyl(-L / 2 + i * L / n, y, D / 2, .075, .068, h, 9, false); g.box(0, y + h - .16, D / 2, L + .22, .12, .13, .02); g.box(0, y + .02, D / 2, L + .1, .09, .11); g.box(0, y + h * .72, D / 2, L, .06, .08);
    // bracket sets (tokyo): stepped blocks spreading the eave load
    for (let i = 0; i <= n * 2; i++) { const x = -L / 2 + i * L / n / 2; g.mat(lacquer, 0x3f7d6c).box(x, y + h - .03, D / 2 + .02, .16, .08, .16); g.mat(lacquer, c).box(x, y + h + .05, D / 2 + .10, .09, .07, .36); g.mat(lacquer, 0xe9d2a0).box(x, y + h + .12, D / 2 + .20, .24, .07, .11); }
    g.pop(); }
}
export function sorin(g, y, h) { // bronze spire: base, nine rings, flame and jewel
  g.mat(gold, 0xffdc9a); g.box(0, y, 0, .5, .16, .5, .03); g.lathe(0, y + .16, 0, [[.30, 0], [.26, .12], [.10, .22], [.05, .3]], 12); g.cyl(0, y, 0, .035, .02, h, 6);
  for (let i = 0; i < 9; i++) { const r = .24 - i * .014, Y = y + h * (.28 + i * .058); g.lathe(0, Y, 0, [[r - .05, -.018], [r, -.018], [r, .018], [r - .05, .018], [r - .05, -.018]], 14); }
  g.sphere(0, y + h * .86, 0, .085, 8, 1.7); g.sphere(0, y + h, 0, .06, 8);
}
export function pagoda(g, o = {}) {
  const n = o.tiers ?? 5, rnd = rng(o.seed ?? n * 7), W = o.w ?? 3.6; g.mat(paving, 0xe3dccf); g.box(0, -1.2, 0, W + 2.2, 1.35, W + 2.2, .05); g.box(0, .15, 0, W + 1.4, .24, W + 1.4, .04); for (let i = 0; i < 3; i++) g.box(0, .02 - i * .13 + .13, W / 2 + .75 + i * .22, 1.4, .13, .3);
  let y = .39, w = W, tint = o.tint ?? 0x74879c;
  for (let i = 0; i < n; i++) {
    const h = (i ? .92 : 1.45) * (1 - i * .035), ev = w / 2 + 1.0 - i * .035;
    if (i) { g.mat(wood, 0x8a5a3c).box(0, y - .05, 0, w + .62, .07, w + .62); rail(g, w + .56, w + .56, y, .27); }
    storey(g, y, w, w, h, { gold: o.gold, lit: o.lit ?? .8 }); y += h + .22; const last = i === n - 1, nw = w * .885, t = last ? .16 : nw / 2 - .02, rh = last ? 1.35 : .70; roof(g, y - .10, ev, ev, t, t, rh, { tint: o.gold && i % 2 === 0 ? tint : tint, ribs: o.far ? .5 : .23 }); y += rh - (last ? .12 : .02); w = nw;
  }
  sorin(g, y, 2.1); return y + 2;
}
export function torii(g, s = 1) {
  const w = 1.75 * s, h = 3.1 * s; for (const k of [-1, 1]) { g.mat(paving, 0xcfc6b8).cyl(k * w, 0, 0, .24 * s, .20 * s, .26 * s, 12); g.mat(lacquer, RED); g.push(k * w, .2 * s, 0, 0, 1, 0, k * .045); g.cyl(0, 0, 0, .145 * s, .125 * s, h, 12); g.pop(); }
  g.mat(lacquer, RED); g.box(0, h * .74, 0, w * 2.5, .2 * s, .16 * s, .02); g.box(0, h * .80, 0, .2 * s, h * .21, .1 * s); g.mat(gold, 0xffd28a).box(0, h * .82, .06 * s, .34 * s, .42 * s, .03);
  const beam = (y, L, t, d) => { const sec = [[-1, -.7], [-.7, -1], [.7, -1], [1, -.7], [1.08, .7], [.8, 1], [-.8, 1], [-1.08, .7]], N = 14, P = (q, k) => V(q * L * (1 + .03 * sec[k % 8][1]), y + sec[k % 8][1] * t + .30 * s * Math.pow(Math.abs(q), 2.6), sec[k % 8][0] * d); for (let i = 0; i < N; i++) for (let k = 0; k < 8; k++) { const a = i / N * 2 - 1, b = (i + 1) / N * 2 - 1; g.quad(P(a, k), P(a, k + 1), P(b, k + 1), P(b, k)); } for (const e of [-1, 1]) for (let k = 1; k < 7; k++) e < 0 ? g.tri(P(-1, 0), P(-1, k + 1), P(-1, k)) : g.tri(P(1, 0), P(1, k), P(1, k + 1)); };
  beam(h * 1.0, w * 1.55, .11 * s, .14 * s); g.mat(tile, 0x3d434c); beam(h * 1.0 + .17 * s, w * 1.66, .07 * s, .21 * s);
}
export function pavilion(g, s = 1, o = {}) {
  g.push(0, 0, 0, 0, s); g.mat(paving, 0xd9d1c3).box(0, -.9, 0, 3.8, 1.05, 3.8, .05); g.mat(wood, 0xa87850).box(0, .15, 0, 3.3, .12, 3.3, .02); g.mat(lacquer, o.col ?? RED); for (const x of [-1.35, 1.35]) for (const z of [-1.35, 1.35]) g.cyl(x, .27, z, .09, .08, 1.75, 9);
  for (let k = 0; k < 4; k++) { g.push(0, 0, 0, k * PI / 2); g.mat(lacquer, o.col ?? RED).box(0, 1.86, 1.35, 3, .13, .12, .02); if (k !== 0) { g.box(0, .52, 1.35, 2.7, .05, .06); g.box(0, .72, 1.35, 2.7, .05, .06); } for (let i = 0; i < 5; i++) g.mat(lacquer, 0xe9d2a0).box(-1.2 + i * .6, 1.98, 1.42, .2, .09, .24); g.pop(); }
  roof(g, 2.05, 2.25, 2.25, .1, .1, 1.35, { tint: o.tint ?? 0x74879c }); g.mat(gold, 0xffd28a).sphere(0, 3.5, 0, .16, 10, 1.4); g.glow(WARM, 1.2).cyl(0, 1.35, 0, .16, .16, .34, 8); g.pop();
}
export function teahouse(g) { g.mat(paving, 0xd9d1c3).box(0, -1, 0, 3.7, 1.15, 3, .05); g.mat(wood, 0xa87850).box(0, .15, .2, 3.4, .16, 3, .02); g.push(0, 0, -.2); storey(g, .3, 2.7, 1.9, 1.35, { col: 0x6e4632, lit: .9 }); roof(g, 1.8, 2.15, 1.75, 1.25, .05, 1.15, { tint: 0x5f6f6a, lift: .22 }); g.mat(tile, 0x3f4a48); g.tube([V(-1.35, 2.98, 0), V(0, 2.94, 0), V(1.35, 2.98, 0)], .11, 6); g.pop(); }
export function belltower(g) { g.mat(paving, 0xd0c8ba).box(0, -1, 0, 3, 1.3, 3, .08); g.mat(wood, 0x8b5b3e); for (const x of [-1, 1]) for (const z of [-1, 1]) { g.push(x, .3, z, 0, 1, -z * .07, x * .07); g.cyl(0, 0, 0, .12, .10, 2.3, 8); g.pop(); } for (const z of [-.86, .86]) g.box(0, 2.3, z, 2.1, .14, .14); for (const x of [-.86, .86]) g.box(x, 2.35, 0, .14, .14, 2.1); roof(g, 2.5, 1.9, 1.9, .9, .05, 1.1, { tint: 0x74879c }); g.mat(bronze, 0xe0c8a0); g.lathe(0, 1.15, 0, [[.46, 0], [.44, .1], [.36, .5], [.33, .78], [.22, .95], [.03, 1.0]], 18); g.lathe(0, 1.15, 0, [[.48, .02], [.48, .1], [.42, .1]], 18); g.tube([V(0, 2.1, 0), V(0, 2.4, 0)], .05, 5); }
export function stoneLantern(g, s = 1) { g.push(0, 0, 0, 0, s); g.mat(paving, 0xcbc4b8); g.lathe(0, 0, 0, [[.26, 0], [.26, .07], [.17, .13], [.095, .18], [.085, .62], [.13, .66], [.24, .74], [.24, .80]], 6, { flat: true }); g.lathe(0, 1.08, 0, [[.40, 0], [.42, .05], [.24, .15], [.10, .24], [.07, .30], [.09, .36], [.0, .46]], 6, { flat: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; g.box(Math.cos(a) * .17, .8, Math.sin(a) * .17, .05, .28, .05); } g.pop(); }

/* ------------------------------------------------ Futurist ------------------------------------------------ */
export function arc(g, s = 1, o = {}) { // open ring with a light seam and cable stays
  g.push(0, 0, 0, 0, s); const R = 2.3, pts = (r, a0, a1, n) => [...Array(n + 1)].map((_, i) => { const a = a0 + (a1 - a0) * i / n; return V(Math.cos(a) * r, Math.sin(a) * r + (o.big ? .0 : 1.9), 0); });
  g.mat(panel, 0xf3f6fa); g.tube(pts(R, -.42 * PI, 1.18 * PI, 44), t => .10 + .16 * Math.sin(t * PI), 10, { flatten: 2.2 }); g.glow(0x9be8ff, 2.2); g.tube(pts(R - .17, -.36 * PI, 1.12 * PI, 40), .022, 5); g.mat(metal, 0xffffff); g.tube(pts(R + .55, .05 * PI, .9 * PI, 30), .03, 5); for (let i = 0; i < 13; i++) { const a = PI * (.08 + i * .065); g.tube([V(Math.cos(a) * R, Math.sin(a) * R + (o.big ? 0 : 1.9), 0), V(Math.cos(a) * (R + .55), Math.sin(a) * (R + .55) + (o.big ? 0 : 1.9), 0)], .012, 4); } g.pop();
}
export function spire(g, h = 12, o = {}) { // twisted fin tower
  const n = 26, fins = 3; for (let f = 0; f < fins; f++) { g.mat(f % 2 ? metal : panel, f % 2 ? 0xc8d6ea : 0xf4f7fb); g.surf((u, v) => { const y = -4 + (h + 4) * v, k = 1 - Math.pow(v, 2.2) * .93, a = f / fins * 2 * PI + v * 1.7, r = (.18 + 1.05 * k) * (.2 + .8 * u) + .02, b = a + (u - .5) * .55; return V(Math.cos(b) * r, y, Math.sin(b) * r); }, 5, n, { two: .05 }); g.glow(0x8fe6ff, 1.5); const p = []; for (let i = 0; i <= n; i++) { const v = i / n, k = 1 - Math.pow(v, 2.2) * .93, b = f / fins * 2 * PI + v * 1.7 + .28, r = .2 + 1.05 * k; p.push(V(Math.cos(b) * r, -4 + (h + 4) * v, Math.sin(b) * r)); } g.tube(p, .02, 4); }
  g.mat(metal, 0xaab8cc); g.cyl(0, -4, 0, .32, .03, h + 5, 10); for (let i = 1; i < h / 1.3; i++) { const v = i * 1.3 / h, r = .55 * (1 - Math.pow(v, 2.2) * .9); g.mat(panel, 0xffffff).cyl(0, i * 1.3, 0, r, r, .06, 18); }
}
export function pod(g, s = 1) { g.push(0, 0, 0, 0, s); g.mat(panel, 0xf6f8fb); g.lathe(0, 0, 0, [[0, -2.6], [.2, -2.2], [.9, -.6], [1.9, 0], [1.95, .12], [1.75, .2], [0, .2]], 28); g.glow(0x9be8ff, 1.6); g.lathe(0, .06, 0, [[1.96, 0], [1.97, .035], [1.94, .05]], 32); g.mat(metal, 0xcfe0f2); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; g.tube([...Array(9)].map((_, k) => { const t = k / 8; return V(Math.cos(a + t * .5) * 1.7 * Math.cos(t * 1.45), .2 + Math.sin(t * 1.5) * 1.9, Math.sin(a + t * .5) * 1.7 * Math.cos(t * 1.45)); }), .035, 5); } g.pop(); }

/* ------------------------------------------------ India ------------------------------------------------ */
const SAND = 0xffe2bd, ROSE = 0xf4b48c;
export function shikhara(g, s = 1, o = {}) { // curvilinear temple tower on a moulded plinth, with clustered half-spires
  g.push(0, 0, 0, 0, s); const plan = a => { const k = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return (1 / k) * (.90 + .05 * Math.sign(Math.cos(a * 8)) + .05 * Math.sign(Math.cos(a * 4))); };
  g.mat(sandstone, SAND); [[2.7, .3], [2.45, .22], [2.6, .16], [2.3, .24], [2.42, .14]].reduce((y, [w, h]) => (g.box(0, y, 0, w * 2, h, w * 2, .04), y + h), -.6); g.mat(sandstone, SAND, 1); let y = .46; g.box(0, y, 0, 3.5, 1.7, 3.5, .05);
  for (let k = 0; k < 4; k++) { g.push(0, y, 0, k * PI / 2); g.mat(sandstone, 0x6a4028, .5).box(0, .02, 1.72, .84, 1.25, .1); if (!o.dark) { g.glow(0xff9a3c, .9).box(0, .02, 1.75, .62, 1.05, .05); } g.mat(sandstone, ROSE); for (const x of [-.6, .6, -1.3, 1.3]) column(g, x, 0, 1.85, 1.5, .11); g.box(0, 1.5, 1.95, 3.2, .16, .5, .03); g.surf((u, v) => V((v * 2 - 1) * (.9 - .1 * u), 1.66 + u * .9 * Math.sqrt(1 - Math.pow(v * 2 - 1, 2) * .98), 1.85 + .1 * u), 6, 14, { two: .1 }); g.pop(); }
  y += 1.7; const tower = (cx, cz, w, h, Y) => { const P = [], n = 26; for (let i = 0; i <= n; i++) { const t = i / n, r = w * Math.pow(1 - Math.pow(t, 2.1) * .80, 1) * (1 + (i % 2 ? .035 : 0)); P.push([r, t * h]); if (i < n) P.push([r * .955, t * h + h / n * .55]); } g.mat(sandstone, SAND); g.lathe(cx, Y, cz, P, 32, { flat: true, shape: plan }); g.mat(sandstone, ROSE); g.lathe(cx, Y + h, cz, [[w * .15, 0], [w * .32, .06 * w], [w * .36, .16 * w], [w * .32, .26 * w], [w * .12, .32 * w]], 24, { shape: a => 1 + .07 * Math.cos(a * 16) }); g.mat(gold, 0xffd890); g.lathe(cx, Y + h + .32 * w, cz, [[.05 * w, 0], [.14 * w, .10 * w], [.12 * w, .22 * w], [.04 * w, .3 * w], [.07 * w, .36 * w], [0, .56 * w]], 12); };
  tower(0, 0, 1.55, 4.6, y); for (let k = 0; k < 4; k++) { const a = k * PI / 2; tower(Math.sin(a) * 1.05, Math.cos(a) * 1.05, .82, 2.4, y); } for (const a of [-1, 1]) for (const b of [-1, 1]) tower(a * 1.3, b * 1.3, .42, 1.3, y - .1); g.pop();
}
export function column(g, x, y, z, h, r = .14) { g.lathe(x, y, z, [[r * 1.7, 0], [r * 1.7, h * .06], [r * 1.25, h * .09], [r * 1.05, h * .14], [r, h * .3], [r * 1.18, h * .32], [r * 1.18, h * .36], [r * .95, h * .38], [r * .9, h * .78], [r * 1.2, h * .81], [r * 1.0, h * .84], [r * 1.7, h * .94], [r * 1.9, h]], 12); }
export function chhatri(g, s = 1) { g.push(0, 0, 0, 0, s); g.mat(sandstone, SAND).box(0, -.9, 0, 2.6, 1.05, 2.6, .05).box(0, .15, 0, 2.2, .12, 2.2, .03); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + PI / 8; column(g, Math.cos(a) * .92, .27, Math.sin(a) * .92, 1.4, .07); } g.mat(sandstone, ROSE); g.lathe(0, 1.67, 0, [[1.0, 0], [1.4, -.02], [1.42, .05], [1.06, .14], [1.02, .24]], 8, { flat: true }); g.mat(marble, 0xfff3e2); g.lathe(0, 1.9, 0, [[.98, 0], [1.06, .16], [1.0, .42], [.76, .72], [.4, .96], [.14, 1.08], [.05, 1.18]], 24, { shape: a => 1 + .018 * Math.cos(a * 16) }); g.mat(gold, 0xffd890).lathe(0, 3.05, 0, [[.10, 0], [.13, .08], [.04, .16], [.08, .24], [0, .5]], 10); g.pop(); }
/** cusped arcade */
export function colonnade(g, n = 5) { const w = 1.5; for (let i = 0; i <= n; i++) { g.mat(sandstone, ROSE); column(g, (i - n / 2) * w, 0, 0, 2.0, .15); } g.mat(sandstone, SAND); g.box(0, -.9, 0, n * w + .8, .92, 1.1, .05); for (let i = 0; i < n; i++) { const x = (i + .5 - n / 2) * w; for (const k of [-1, 1]) g.surf((u, v) => { const t = v * PI, r = .60 * (1 - .10 * Math.abs(Math.sin(t * 4.5))); const ax = -Math.cos(t) * r, ay = 1.72 + Math.sin(t) * r * .95; return V(x + ax + (-Math.cos(t) * .75 - ax) * u, ay + (2.75 - ay) * u, k * .16); }, 1, 26, { flip: k < 0 }); g.surf((u, v) => { const t = v * PI, r = .60 * (1 - .10 * Math.abs(Math.sin(t * 4.5))); return V(x - Math.cos(t) * r, 1.72 + Math.sin(t) * r * .95, (u - .5) * .32); }, 1, 26, { flip: false, two: .01 }); } g.box(0, 2.72, 0, n * w + .5, .16, .7, .03).box(0, 2.88, 0, n * w + .3, .22, .46, .03); g.mat(sandstone, ROSE); for (let i = 0; i < n * 4; i++) g.lathe((i + .5) / (n * 4) * (n * w) - n * w / 2, 3.1, 0, [[.13, 0], [.15, .10], [.09, .2], [0, .3]], 8); }
export function gnomon(g, h) { g.mat(sandstone, ROSE); g.box(0, -.1, 0, .98, .42, .98, .05).box(0, .32, 0, .84, .16, .84, .03); g.mat(sandstone, SAND); for (let i = 0; i < 5; i++) { const y = .48 + i * (h - 1.1) / 5, k = 1 - i * .03; g.box(0, y, 0, .70 * k, (h - 1.1) / 5 - .05, .70 * k, .03); g.mat(gold, 0xffd890).box(0, y + (h - 1.1) / 5 - .06, 0, .74 * k, .06, .74 * k); g.mat(sandstone, SAND); } g.mat(gold, 0xffe0a0); g.lathe(0, h - .62, 0, [[.34, 0], [.3, .12], [.12, .22], [.2, .4], [0, .75]], 14); }

/* ------------------------------------------------ Organic ------------------------------------------------ */
const JADE = 0xd9f0c0, CREAM = 0xfff2d6;
export function stalk(g, h = 8, o = {}) { // living tower: fused stems, shelf platforms, glowing pores
  const r = rng(o.seed ?? h * 31), n = 5; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, p = []; for (let k = 0; k <= 14; k++) { const t = k / 14, q = a + t * (1.6 + r() * .04), R = .62 * (1 - t) + .16 + .28 * Math.sin(t * PI) + (k === 0 ? .5 : 0) + smooth(.8, 1, t) * .9; p.push(V(Math.cos(q) * R, -2.5 + (h + 2.5) * t, Math.sin(q) * R)); } g.mat(skin, i % 2 ? JADE : CREAM); g.tube(p, t => .24 * (1 - t * .72) + .03, 9); }
  for (let i = 1; i < 5; i++) { const y = h * i / 5.2, a = i * 2.2, R = 1.3 - i * .13; g.push(Math.cos(a) * .5, y, Math.sin(a) * .5, a); g.mat(skin, i % 2 ? 0xf7c9b4 : JADE); g.surf((u, v) => { const q = v * 2 * PI, d = u * R * (1 + .12 * Math.sin(q * 5 + i)); return V(Math.cos(q) * d, .22 * Math.sin(u * 2.2) - .16 * u * u + .05 * Math.sin(q * 5 + i) * u, Math.sin(q) * d); }, 5, 30, { two: .05, flip: true }); g.glow(0xa8ffd0, 1.1); for (let k = 0; k < 7; k++) { const q = k * .9; g.sphere(Math.cos(q) * R * .7, .03, Math.sin(q) * R * .7, .045, 6); } g.pop(); }
}
export function bower(g, s = 1) { // petal dome grown over the gate
  g.push(0, 0, 0, 0, s); for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI + .35; g.mat(skin, k % 3 === 0 ? 0xffc7c9 : k % 3 === 1 ? CREAM : JADE); g.push(0, 0, 0, a); g.surf((u, v) => { const w = (v - .5) * 1.7 * Math.sin(Math.min(1, u * 1.05 + .06) * PI * .82 + .35), R = 2.15 * Math.cos(u * 1.35) + .12, y = 4.3 * Math.sin(u * 1.45); return V(Math.sin(w * .62) * R, y - .10 * w * w, Math.cos(w * .62) * R + .16 * Math.sin(v * PI)); }, 12, 8, { two: .06 }); g.mat(skin, 0xe8d8a8); const p = []; for (let i = 0; i <= 12; i++) { const u = i / 12; p.push(V(0, 4.3 * Math.sin(u * 1.45) + .03, 2.15 * Math.cos(u * 1.35) + .30)); } g.tube(p, t => .075 * (1 - t * .6), 6); g.pop(); } g.glow(0xffd9a0, 1.5).sphere(0, 2.5, 0, .32, 14); g.mat(bark, 0xffffff); for (let i = 0; i < 9; i++) { const a = i * .7; g.tube([V(Math.cos(a) * 2, .2, Math.sin(a) * 2), V(Math.cos(a) * 2.6, -.3, Math.sin(a) * 2.6), V(Math.cos(a + .2) * 3, -1.6, Math.sin(a + .2) * 3)], t => .2 * (1 - t) + .04, 7); } g.pop();
}
export function ribs(g, n, len) { for (let i = 0; i < n; i++) { const z = (i / (n - 1) - .5) * len, h = 2.3 + .5 * Math.sin(i * 1.7), p = []; for (let k = 0; k <= 14; k++) { const t = k / 14 * PI; p.push(V(-Math.cos(t) * 1.15, Math.sin(t) * h - .5, z + Math.sin(t) * .5)); } g.mat(skin, i % 2 ? CREAM : JADE); g.tube(p, t => .05 + .07 * Math.abs(t - .5) * 2, 7); } }

/* ------------------------------------------------ Impossible ------------------------------------------------ */
export function impossible(g, s = 1) { // a triangle of beams that only closes from one side
  g.push(0, 0, 0, 0, s); const L = 4.4, b = .72; g.mat(marble, 0xe9ecf4).box(0, 0, 0, b, L, b, .05); g.mat(marble, 0xc9d2e6).box(L / 2 - b / 2, L - b, 0, L, b, b, .05); g.mat(marble, 0x9aa8c8).box(L - b, L - b, -L / 2 + b / 2, b, b, L, .05); g.mat(lacquer, 0xa83248); for (let i = 0; i < 6; i++) { g.box(i * .6 + .4, L, 0, .5, .06, .5); g.box(-.40, i * .62 + .3, 0, .06, .4, .4); } g.pop();
}
export function floatstair(g) { for (let k = 0; k < 3; k++) { g.push(0, k * 1.8, 0, k * PI / 2, 1, 0, k === 1 ? PI : 0); for (let i = 0; i < 7; i++) { g.mat(marble, i % 2 ? 0xe9ecf4 : 0xd5dbea).box(i * .42 - 1.4, i * .26, 0, .44, .26, 1.1, .02); } g.mat(marble, 0x9aa8c8).box(-1.75, -.2, 0, .6, .3, 1.3, .03); g.pop(); } }
export function fold(g, s = 1) { // nested doorways, each turned a little from the last
  g.push(0, 0, 0, 0, s); const door = (w, h, d, t) => { for (const x of [-1, 1]) g.box(x * (w / 2 + t / 2), 0, 0, t, h + t, d, .03); g.box(0, h, 0, w, t, d, .03); }; for (let i = 0; i < 6; i++) { g.push(0, 0, -i * .75, 0, 1 + i * .30, 0, i * .10 * (i % 2 ? 1 : -1)); g.mat(marble, [0xf1f2f7, 0xb9476a, 0xdfe4f0, 0x4a66b8, 0xf1f2f7, 0xb9476a][i]); door(1.7, 2.7, .42, .34); g.pop(); } g.glow(0xffe6c0, 1.8).box(0, .1, -4.6, 2.2, 4.4, .05); g.pop();
}
export function moongate(g) { g.mat(plaster, 0xf6efe2); const R = 1.35, W = 2.3, H = 3.4; for (const k of [-1, 1]) g.surf((u, v) => { const a = v * 2 * PI, cx = Math.cos(a), cy = Math.sin(a), m = Math.max(Math.abs(cx) / W, Math.abs(cy) / (H / 2)); const ex = cx / m, ey = cy / m; return V(cx * R + (ex - cx * R) * u, 1.6 + cy * R + (ey - cy * R) * u, k * .2); }, 1, 48, { flip: k > 0 }); for (const x of [-1, 1]) g.box(x * W, -.1, 0, .12, H, .44); g.mat(paving, 0xb9b2a6); const p = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * 2 * PI; p.push(V(Math.cos(a) * R, 1.6 + Math.sin(a) * R, 0)); } g.tube(p, .27, 6); g.push(0, 3.3, 0); roof(g, 0, 2.65, .62, 2.45, .04, .5, { lift: .10, tint: 0x53636f, ribs: .2 }); g.pop(); }
export function stele(g) { g.mat(paving, 0xb8b2a8); g.box(0, 0, 0, .62, .16, .4, .03); g.box(0, .16, 0, .46, .92, .18, .05); g.mat(gold, 0xc79a50); for (let i = 0; i < 5; i++) g.box(0, .92 - i * .13, .095, .26 - (i % 2) * .08, .025, .012); }
export function stepwall(g, w, d, y0, y1) { // the V-stepped lining of a stepwell
  const H = y1 - y0, n = 7; for (let s = 0; s < 4; s++) { const L = s % 2 ? d : w, D = s % 2 ? w : d; g.push(0, 0, 0, s * PI / 2); const m = Math.max(2, Math.round(L / 2.3)), cw = L / m; for (let c = 0; c < m; c++) { const x = -L / 2 + (c + .5) * cw; for (let i = 0; i < n; i++) { const h = H / n, k = i / n; g.mat(sandstone, i % 2 ? SAND : ROSE, .75 + .25 * k); for (const q of [-1, 1]) g.box(x + q * (cw / 2 - cw * .5 * (1 - k) * .5 - .02), y0 + i * h, D / 2 + .28 - .0, cw * .5 * (1 - k) + .04, h, .50 - k * .34, .02); } } g.mat(sandstone, SAND, .7).box(0, y0 - .3, D / 2 + .45, L + 1, H + .28, .34); g.pop(); }
  g.mat(sandstone, 0xd9a878, .6).box(0, y0 - .5, 0, w + .8, .4, d + .8);
}
