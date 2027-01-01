// Floor kits: how a walkable tile is built in each world. Purely visual; the walkable surface is always exactly y.
import { V } from './geo.js';
import { MAT } from '../render/textures.js';
import { n2 } from '../core/noise.js';
const { paving, rock, wood, lacquer, tile, bronze, gold, sandstone, marble, panel, metal, bark, skin } = MAT;
const j = (x, z, k = 0) => n2(x * 3.7 + k + 50, z * 3.1 - k + 50);
const shade = (h, k) => { const r = (h >> 16) * k | 0, g = (h >> 8 & 255) * k | 0, b = (h & 255) * k | 0; return Math.min(255, r) << 16 | Math.min(255, g) << 8 | Math.min(255, b); };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** f: {x,y,z}, open: which of the four sides lead nowhere, hang: no ground below */
export function floor(g, w, x, y, z, open, hang) {
  const t = .88 + .24 * j(x, z), along = !open[0] || !open[1] ? 0 : 1, kerb = (fn) => SIDES.forEach(([a, b], i) => open[i] && fn(a, b, x + a * .47, z + b * .47, a ? .10 : 1.02, a ? 1.02 : .10));
  if (w === 0) {
    if (!hang) { g.mat(paving, shade(0xe6ddd0, t)).box(x, y - .22, z, .985, .22, .985, .022); if (open.some(Boolean)) g.mat(paving, shade(0xb9afa4, t)).box(x, y - 1.2, z, .96, 1.0, .96); kerb((a, b, X, Z, W, D) => g.mat(paving, 0xcfc6b8).box(X, y - .24, Z, W + .04, .30, D + .04, .03)); return; }
    for (let i = 0; i < 4; i++) { const o = (i - 1.5) * .25; g.mat(wood, shade(0xd9a77c, .8 + .4 * j(x + i * .3, z, i))).box(x + (along ? 0 : o), y - .09, z + (along ? o : 0), along ? 1.02 : .235, .09, along ? .235 : 1.02, .012); }
    g.mat(lacquer, 0xa8301e); for (const s of [-.36, .36]) g.box(x + (along ? s : 0), y - .24, z + (along ? 0 : s), along ? .12 : 1, .15, along ? 1 : .12); g.box(x, y - .34, z, along ? 1.05 : .14, .12, along ? .14 : 1.05, .02);
    kerb((a, b, X, Z, W, D) => { g.mat(lacquer, 0xc03a24); g.box(X, y + .30, Z, a ? .055 : 1, .055, a ? 1 : .055, .012); g.box(X, y + .14, Z, a ? .035 : 1, .035, a ? 1 : .035); g.box(X, y - .1, Z, .075, .47, .075, .012); g.mat(gold, 0xffd28a).lathe(X, y + .37, Z, [[.045, 0], [.05, .02], [.03, .04], [.045, .075], [0, .125]], 8); }); return;
  }
  if (w === 1) {
    g.mat(hang ? metal : panel, hang ? 0xdfe9f6 : shade(0xf4f7fb, .92 + .12 * j(x, z))).box(x, y - .10, z, .975, .10, .975, .018); g.mat(metal, 0x9fb0c8).box(x, y - .2, z, .9, .1, .9);
    if (!hang && open.some(Boolean)) { g.mat(panel, 0xdce4ee).box(x, y - .62, z, .94, .42, .94, .04); }
    kerb((a, b, X, Z, W, D) => { g.glow(0x8fe6ff, .9).box(X + a * .02, y - .06, Z + b * .02, a ? .018 : 1, .035, a ? 1 : .018); g.mat(panel, 0xffffff).box(X, y - .03, Z, a ? .05 : 1.0, .05, a ? 1.0 : .05, .015); }); if (hang) g.mat(metal, 0xb8c8dd).lathe(x, y - .5, z, [[.03, 0], [.10, .06], [.32, .3]], 10); return;
  }
  if (w === 2) {
    const mb = (Math.round(x) + Math.round(z)) & 1; g.mat(mb ? sandstone : marble, shade(mb ? 0xffe0b8 : 0xf6e2c4, t)).box(x, y - .2, z, .985, .2, .985, .02); g.mat(sandstone, shade(0xf2c496, t));
    if (hang) { g.box(x, y - .36, z, .8, .16, .8, .03).box(x, y - .5, z, .5, .14, .5, .03); } else if (open.some(Boolean)) g.box(x, y - 1.4, z, .97, 1.2, .97);
    kerb((a, b, X, Z, W, D) => { g.mat(sandstone, 0xf4b48c).box(X, y - .22, Z, W + .05, .36, D + .05, .035); g.mat(sandstone, 0xffe2bd).lathe(X, y + .14, Z, [[.07, 0], [.085, .04], [.05, .1], [0, .15]], 8); }); return;
  }
  if (w === 3) {
    const sq = a => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return 1 / Math.pow(Math.pow(c, 5) + Math.pow(s, 5), .2) * (1 + .02 * Math.sin(a * 5 + x * 3 + z)); };
    g.mat(hang ? bark : skin, hang ? shade(0xf2dcc0, t) : shade([0xf0f4d8, 0xe2f0c4, 0xfbeedb][(j(x, z, 9) * 3) | 0], t)); g.lathe(x, y - .2, z, [[.40, 0], [.485, .08], [.488, .15], [.46, .195], [0, .2]], 20, { shape: sq }); if (hang) for (let i = 0; i < 2; i++) { const o = i ? .24 : -.24; g.mat(bark, 0xe2c8a8).tube(along ? [V(x + o, y - .22, z - .55), V(x + o * 1.1, y - .28, z), V(x + o, y - .22, z + .55)] : [V(x - .55, y - .22, z + o), V(x, y - .28, z + o * 1.1), V(x + .55, y - .22, z + o)], .085, 7); }
    kerb((a, b, X, Z) => { const p = [...Array(6)].map((_, i) => { const s = (i / 5 - .5) * 1.12; return V(X + b * s + a * .035 * Math.sin(i * 2 + x), y + .02 + .05 * Math.sin(i * 1.9 + z * 3), Z + a * s + b * .035 * Math.sin(i * 2 + z)); }); g.mat(bark, 0xd6bb98).tube(p, .055, 6); }); return;
  }
  const c = (Math.round(x) + Math.round(z)) & 1; g.mat(marble, c ? 0xf4f5fa : 0xb9c2dc).box(x, y - .2, z, .985, .2, .985, .022); g.mat(marble, 0x8f9bc0).box(x, y - (hang ? .34 : .7), z, .93, hang ? .14 : .5, .93, .02);
  kerb((a, b, X, Z, W, D) => { g.mat(lacquer, c ? 0xb03048 : 0x3458b8).box(X, y - .17, Z, W + .03, .20, D + .03, .02); });
}
export function step(g, w, f, open, solid, base) {
  const [M, T0, T1] = [[paving, 0xe6ddd0, 0xc9bfb2], [panel, 0xf4f7fb, 0xd6e0ec], [sandstone, 0xffe0b8, 0xf0be90], [skin, 0xeef4d4, 0xd8ecc0], [marble, 0xf4f5fa, 0xaab6d6]][w], n = w === 1 ? 2 : 4;
  for (let k = 0; k < 4; k++) { const o = (k - 1.5) * .25, t = f.y + ((k + .5) / 4 - .5) * f.rise, h = solid ? Math.min(3.5, Math.max(.3, t - base + .3)) : .16; g.mat(M, shade(k % 2 ? T0 : T1, .94 + .12 * j(f.x + k, f.z))).box(f.x + f.dx * o, t - h, f.z + f.dz * o, f.dx ? .262 : .98, h, f.dx ? .98 : .262, .016); if (w === 1) g.glow(0x8fe6ff, .7).box(f.x + f.dx * (o - .125), t - .03, f.z + f.dz * (o - .125), f.dx ? .012 : .8, .014, f.dx ? .8 : .012); }
  for (const s of [-1, 1]) { const px = -f.dz * s, pz = f.dx * s, i = SIDES.findIndex(q => q[0] === px && q[1] === pz); if (!open[i]) continue; const X = f.x + px * .5, Z = f.z + pz * .5, A = V(X - f.dx * .52, f.y - f.rise * .52, Z - f.dz * .52), B = V(X + f.dx * .52, f.y + f.rise * .52, Z + f.dz * .52);
    if (w === 0) { g.mat(lacquer, 0xc03a24); g.tube([A.clone().add(V(0, .36, 0)), B.clone().add(V(0, .36, 0))], .032, 6); g.box(X, f.y - .25, Z, .07, .62, .07, .01); g.mat(paving, 0xcfc6b8); } else g.mat(M, T1); g.tube([A, B], w === 1 ? .03 : .085, 6); }
}
export { SIDES, shade };
