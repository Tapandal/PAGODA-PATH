// Daimon-zaka: how the walk looks, sounds and reads.
import * as t from './trail.js'; import { World } from './world.js'; import { Crow } from './crow.js';
const { X, H, foot, treads, BRIDGE, END, FALL } = t, V = (x, y, z) => ({ x, y, z });
export const daimon = {
  ...t, id: 'daimon', World, name: 'Daimon-zaka', full: 'Daimon-zaka and Seiganto-ji', place: 'Nachi, Japan', file: 'daimon-zaka', lead: 'A walk through old cedars in Nachi, Japan: 267 stone steps up to a red pagoda, then down to the waterfall.', hint: 'The crow knows the way.', last: 'falls', start: [2.5, 0], crest: [t.TOP[0] + 5, t.TOP[0] - 12],
  sign: 'light', sky: { zenith: 0x3f86c4, horizon: 0xcfe2e6, ground: 0x6f8a5c, cirrus: .6 }, sun: { az: 112, el: 46, col: 0xffe2ae, at: [0, 18, -132], w: 162, h: 58 }, moss: .8, rock: 0xb9bdb4, wind: [.8, 0, .25], shade: .12, sat: 1.13,
  air: [
    { tint: [1.03, 1, .95], z: 10, fog: 0xb6cbc4, d: .013, k: .10, exp: 1.22, env: .95, hemi: .62, shaft: 2.6, sun: 5.6 },
    { tint: [1.05, 1, .90], z: -30, fog: 0x9dbbae, d: .021, k: .09, exp: 1.34, env: .80, hemi: .55, shaft: 4.6, sun: 6.2 },
    { tint: [1.05, 1.01, .89], z: -115, fog: 0xa4bf9f, d: .019, k: .09, exp: 1.32, env: .82, hemi: .56, shaft: 4.6, sun: 6.2 },
    { tint: [1.04, 1, .92], z: -160, fog: 0xa9c2bc, d: .015, k: .09, exp: 1.26, env: .90, hemi: .60, shaft: 3.2, sun: 6.0 },
    { tint: [1.015, 1, .97], z: -190, fog: 0xbfd4dc, d: .0045, k: .05, exp: 1.04, env: 1.05, hemi: .75, shaft: .8, sun: 5.4 },
    { tint: [1.01, 1, .98], z: -235, fog: 0xbcd2da, d: .0060, k: .05, exp: 1.06, env: 1.05, hemi: .78, shaft: .8, sun: 5.2 },
    { tint: [1.01, 1, .98], z: -262, fog: 0xc4d8de, d: .0085, k: .05, exp: 1.10, env: 1.10, hemi: .85, shaft: .8, sun: 5.2 },
  ],
  motes: fx => fx.ambient('pollen', fx.q.parts * .16 | 0, [0x8a8060, 0x7a8060]), bird: () => new Crow(), call: 'caw',
  steps(z) { let n = 0; for (const s of treads) if (z < s.z + .25) n = s.n; else break; return n; }, tally: n => [n, ` / ${t.STEPS} steps`], line: r => `${r.steps} steps`,
  titleView(c, wide) { const k = c * .05, z = -47; return [V(X(z) + .5 + Math.sin(k) * .5, foot(z) + 1.0 + Math.sin(k * .7) * .1, z), V(X(z - 13) - (wide ? 3.4 : 0), foot(z - 12) + 3.6, z - 13)]; },
  perch(p, gr) { if (!p) return V(X(END[0]) + 2.4, gr(0, END[0]) + .86, END[0] - .4); const z = p.id === 'bridge' ? BRIDGE + 3.6 : p.id === 'oji' ? -60.5 : p.id === 'toll' ? -89 : p.z - 3.2; if (p.id === 'bridge') return V(X(z) + 1.5, 1.70, z); if (p.id === 'oji') return V(X(z) + 3.2, H(X(z) + 3.1, z) + 1.55, z); if (p.id === 'toll') return V(X(z) - 3.2, H(X(z) - 3.2, z) + 2.02, z); if (p.id === 'falls') return V(X(END[0]) + 1.6, gr(0, END[0]) + .86, END[0] - .4); return V(X(z) + .9, gr(0, z), z); },
  wood: z => Math.abs(z - BRIDGE) < 3.5, hear: e => ({ falls: Math.hypot(e.x - FALL[0], e.y - FALL[1] - 5, e.z - FALL[2]), stream: Math.abs(e.z - BRIDGE), birds: e.z > -205, air: 1 }),
};
