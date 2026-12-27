// Procedural floating islands. A density field is shaped around the hand-made puzzle layout (which it can never change),
// then meshed with surface nets so cliffs, overhangs and undersides are one continuous skin.
import * as T from 'three';
import { fbm, fbm3, ridged, n2, smooth, clamp, mix } from '../core/noise.js';

const rectD = (x, z, r) => { const dx = Math.max(Math.abs(x - r.x) - r.w / 2, 0), dz = Math.max(Math.abs(z - r.z) - r.d / 2, 0); return Math.hypot(dx, dz); };

/** pads: ground that needs support {x,z,w,d,y,R}; carve: open air below moving floors; pools: basins */
export function buildTerrain({ pads, carve, pools, seed = 1, cell = .55, theme }) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of pads) { const R = (p.R ?? 2.6) + 2.4; x0 = Math.min(x0, p.x - p.w / 2 - R); x1 = Math.max(x1, p.x + p.w / 2 + R); z0 = Math.min(z0, p.z - p.d / 2 - R); z1 = Math.max(z1, p.z + p.d / 2 + R); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const deep = theme.depth ?? 11; y0 -= deep + 3; y1 += 3.6;
  const nx = Math.ceil((x1 - x0) / cell) + 2, nz = Math.ceil((z1 - z0) / cell) + 2, ny = Math.ceil((y1 - y0) / cell) + 2, S = seed * 13.7;
  const top = new Float32Array(nx * nz).fill(-1e3), mar = new Float32Array(nx * nz), pad = new Float32Array(nx * nz).fill(99), bot = new Float32Array(nx * nz);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * cell, z = z0 + k * cell, c = k * nx + i;
    let d = 99, R = 0, wS = 0, hS = 0, hN = 0, mm = -99;
    for (const p of pads) { const e = rectD(x, z, p); if (e < d && !p.pool) { d = e; hN = p.y; } mm = Math.max(mm, (p.R ?? 2.6) - e); const w = 1 / (e * e * e + .02); wS += w; hS += w * p.y; }
    const warpX = (fbm(x * .11 + S, z * .11, 3) - .45) * 9, warpZ = (fbm(x * .11, z * .11 + S, 3) - .45) * 9; // domain warp
    let m = mm + (fbm((x + warpX) * .22 + S, (z + warpZ) * .22, 4) - .5) * 4.2 * smooth(.2, 2, d);
    for (const q of carve) { const e = rectD(x, z, q); if (e < 1.7 && d > .35) m = Math.min(m, (e - 1.25) * 1.3 + (n2(x * .9, z * .9) - .5) * .7); }
    const H = hS / wS; let hill = (fbm((x + warpX * .5) * .19, (z + warpZ * .5) * .19 + S, 5) - .47) * (theme.hill ?? 5);
    const terr = .8, q = hill / terr, tq = Math.floor(q) + smooth(.55, .95, q - Math.floor(q)); hill = mix(hill, tq * terr, theme.terrace ?? .65); // terraces
    let h = mix(hN, H, smooth(.2, 1.4, d)) - .24 + clamp(hill, -1.6, theme.maxHill ?? 1.7) * smooth(.45, 3, d) - .10 * smooth(0, .4, d);
    for (const o of pools) { if (o.spring) continue; const e = rectD(x, z, o), hi = Math.max(...o.ys), lo = Math.min(...o.ys); if (o.tank) { if (e < .3) m = Math.min(m, -1); continue; }
      const wob = e + (n2(x * .8 + S, z * .8) - .5) * .7 * smooth(0, .6, e + .3); if (d > .3 || e <= 0) { if (wob < .25) h = Math.min(h, lo - .55 - (1 - smooth(-1, .25, wob)) * .8 - n2(x, z) * .3); else if (wob < 2) h = Math.max(h, mix(hi + .16, h, smooth(1, 2, wob))); if (e < 1.8) m = Math.max(m, 1.6 - e); } }
    top[c] = h; mar[c] = m; pad[c] = d;
    const core = clamp(m / 4.2, 0, 1); bot[c] = h - 1.1 - Math.pow(core, 1.15) * deep * (.45 + .95 * ridged(x * .10 + S, z * .10, 5));
  }
  // density
  const F = new Float32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const c = k * nx + i, m = mar[c]; if (m < -1.4) continue; const x = x0 + i * cell, z = z0 + k * cell, t = top[c], b = bot[c];
    for (let j = 0; j < ny; j++) {
      const y = y0 + j * cell; if (y > t + 1.5 || y < b - 3) continue;
      const under = t - y, strata = Math.sin(y * 2.6 + fbm(x * .2, z * .2, 2) * 7) * .16, rough = (fbm3(x * .42 + S, y * .33, z * .42, 4) - .47);
      const taper = under * (.10 + .10 * n2(x * .3, z * .3 + S)) ;
      let side = m * .95 - taper + (rough * 2.6 + strata) * smooth(.1, 1.2, under + .4);
      const belly = (y - b) * .7 + rough * 3.2;
      F[(k * ny + j) * nx + i] = clamp(Math.min(under, side, belly), -1, 1);
    }
  }
  // surface nets
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], C = [], idx = [], at = (i, j, k) => F[(k * ny + j) * nx + i], corner = [];
  for (let q = 0; q < 8; q++) corner.push([q & 1, q >> 1 & 1, q >> 2]);
  const EG = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if ([1, 2, 4].includes(a ^ b)) EG.push([a, b]);
  const grad = (i, j, k) => [at(Math.min(nx - 1, i + 1), j, k) - at(Math.max(0, i - 1), j, k), at(i, Math.min(ny - 1, j + 1), k) - at(i, Math.max(0, j - 1), k), at(i, j, Math.min(nz - 1, k + 1)) - at(i, j, Math.max(0, k - 1))];
  const tint = theme.grass.map(h => new T.Color(h)), col = new T.Color();
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0; const v = []; for (let q = 0; q < 8; q++) { const [a, b, c] = corner[q], w = at(i + a, j + b, k + c); v.push(w); if (w > 0) mask |= 1 << q; } if (!mask || mask === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0; for (const [a, b] of EG) { if ((v[a] > 0) === (v[b] > 0)) continue; const t = v[a] / (v[a] - v[b]), A = corner[a], B = corner[b]; px += A[0] + (B[0] - A[0]) * t; py += A[1] + (B[1] - A[1]) * t; pz += A[2] + (B[2] - A[2]) * t; n++; }
    px /= n; py /= n; pz /= n; id[(k * ny + j) * nx + i] = P.length / 3; const X = x0 + (i + px) * cell, Y = y0 + (j + py) * cell, Z = z0 + (k + pz) * cell; P.push(X, Y, Z);
    let g = [0, 0, 0]; for (let q = 0; q < 8; q++) { const [a, b, c] = corner[q], h = grad(i + a, j + b, k + c), w = (a ? px : 1 - px) * (b ? py : 1 - py) * (c ? pz : 1 - pz); g[0] += h[0] * w; g[1] += h[1] * w; g[2] += h[2] * w; } const L = -Math.hypot(...g) || -1; N.push(g[0] / L, g[1] / L, g[2] / L);
    const u = fbm(X * .16 + S, Z * .16, 3); col.copy(tint[0]).lerp(tint[1], smooth(.35, .6, u)).lerp(tint[2] || tint[1], smooth(.55, .75, fbm(X * .4, Z * .4 + S, 3))); C.push(col.r, col.g, col.b);
  }
  const I = (i, j, k) => id[(k * ny + j) * nx + i], quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = at(i, j, k) > 0;
    if (a !== at(i + 1, j, k) > 0) quad(I(i, j - 1, k - 1), I(i, j, k - 1), I(i, j, k), I(i, j - 1, k), a);
    if (a !== at(i, j + 1, k) > 0) quad(I(i - 1, j, k - 1), I(i - 1, j, k), I(i, j, k), I(i, j, k - 1), a);
    if (a !== at(i, j, k + 1) > 0) quad(I(i - 1, j - 1, k), I(i, j - 1, k), I(i, j, k), I(i - 1, j, k), a);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(idx); g.computeBoundingSphere();
  // surface lookup for planting
  const surfY = new Float32Array(nx * nz).fill(NaN);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) for (let j = ny - 2; j > 0; j--) { const a = at(i, j, k), b = at(i, j + 1, k); if (a > 0) { surfY[k * nx + i] = y0 + (j + a / (a - b)) * cell; break; } }
  const look = (A, x, z) => { const u = (x - x0) / cell, v = (z - z0) / cell, i = Math.floor(u), k = Math.floor(v); if (i < 0 || k < 0 || i >= nx - 1 || k >= nz - 1) return NaN; const a = u - i, b = v - k, c = k * nx + i; return (A[c] * (1 - a) + A[c + 1] * a) * (1 - b) + (A[c + nx] * (1 - a) + A[c + nx + 1] * a) * b; };
  return { geometry: g, bounds: { x0, x1, y0, y1, z0, z1 }, y: (x, z) => look(surfY, x, z), margin: (x, z) => look(mar, x, z), pad: (x, z) => look(pad, x, z), slope: (x, z) => { const a = look(surfY, x + .4, z) - look(surfY, x - .4, z), b = look(surfY, x, z + .4) - look(surfY, x, z - .4); return Math.hypot(a, b) / .8; } };
}

/** Far ranges rising out of the cloud sea: warped ridged multifractal with thermal-style slope limiting. */
export function buildRange({ seed = 1, r0 = 95, r1 = 420, base = -46, height = 95, seg = 220, rings = 34 }) {
  const P = [], C = [], idx = [], S = seed * 7.3, H = new Float32Array((seg + 1) * (rings + 1)), R = i => r0 + (r1 - r0) * Math.pow(i / rings, 1.5);
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * 6.28319, r = R(i), x = Math.cos(a) * r, z = Math.sin(a) * r, wx = fbm(x * .006 + S, z * .006, 3) * 60, wz = fbm(x * .006, z * .006 + S, 3) * 60; const big = fbm(Math.cos(a) * 1.7 + S, Math.sin(a) * 1.7 + i * .05, 3); H[i * (seg + 1) + j] = base + height * Math.pow(ridged((x + wx) * .0095 + S, (z + wz) * .0095, 6), 1.25) * smooth(.30, .72, big) * smooth(0, .22, i / rings) * (.6 + .8 * i / rings); }
  for (let j = 0; j <= rings; j++) H[j * (seg + 1) + seg] = H[j * (seg + 1)];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * 6.28319, r = R(i), h = H[i * (seg + 1) + j]; P.push(Math.cos(a) * r, h, Math.sin(a) * r); const s = smooth(12, 34, h + (n2(j * .7, i * .7) - .5) * 14); C.push(mix(.17, .72, s), mix(.19, .74, s), mix(.22, .80, s)); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; if (Math.max(H[a], H[b], H[c], H[d]) > base + 6) idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
