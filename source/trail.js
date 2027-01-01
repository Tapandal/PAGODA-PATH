// The walk itself: one line through the valley, every one of the 267 steps, and the shape of the ground around it.
import { fbm, ridged, smooth, clamp, mix } from './eng/core/noise.js';
export const TREAD = .5, RISE = .15, FLIGHTS = [38, 52, 47, 61, 69], STEPS = 267;
const knots = [[8, 0], [-40, 0]]; // [z, y] corners of the walking surface
export const treads = []; // every stone step: {z, y, n}
{ let z = -40, y = 0, n = 0; FLIGHTS.forEach((c, i) => { for (let k = 0; k < c; k++) treads.push({ z: z - (k + .5) * TREAD, y: y + (k + 1) * RISE, n: ++n }); z -= c * TREAD; y += c * RISE; knots.push([z, y]); if (i < 4) { z -= 3.2; knots.push([z, y]); } }); }
export const TOP = knots.at(-1); // crest
knots.push([TOP[0] - 30, TOP[1]]);
export const down = []; { let [z, y] = knots.at(-1); for (let k = 0; k < 46; k++) down.push({ z: z - (k + .5) * .62, y: y - k * RISE }); z -= 46 * .62; y -= 46 * RISE; knots.push([z, y], [z - 16, y]); }
export const END = knots.at(-1), Z0 = 5, Z1 = END[0] + 2.2;
export const Y = z => { if (z >= knots[0][0]) return 0; for (let i = 1; i < knots.length; i++) if (z >= knots[i][0]) { const [a, b] = [knots[i - 1], knots[i]]; return mix(a[1], b[1], (a[0] - z) / (a[0] - b[0])); } return END[1]; };
const B = [[8, 0], [-14, 0], [-34, 1], [-62, -7], [-92, 3], [-118, 11], [-146, 2], [-170, -5], [-184, -4], [-205, 2], [-226, 4], [END[0] - 12, 4]];
export const X = z => { if (z >= 8) return 0; let i = 1; while (i < B.length - 1 && z < B[i][0]) i++; const p = k => B[clamp(k, 0, B.length - 1)], [a, b, c, d] = [p(i - 2), p(i - 1), p(i), p(i + 1)], h = c[0] - b[0], t = clamp((z - b[0]) / h, 0, 1), m0 = (c[1] - a[1]) / (c[0] - a[0] || 1) * h, m1 = (d[1] - b[1]) / (d[0] - b[0] || 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m1; };
/** exact height of the stone under a foot, with a short lift between steps */
export const foot = z => { let top = -40, y = 0; if (z > top + .16) return Y(z); for (const c of FLIGHTS) { const k = (top - z) / TREAD; if (k < -.32) return y; if (k < c - .32) { const i = Math.floor(k), f = k - i; return y + (i + 1 + (i < c - 1 ? smooth(.68, 1, f) : 0)) * RISE * 1; } top -= c * TREAD; y += c * RISE; if (z > top - 3.2 + .16) return y; top -= 3.2; } const t0 = down[0].z + .31, k = (t0 - z) / .62; if (k <= 0) return TOP[1]; const i = Math.min(46, Math.floor(k)); return TOP[1] - (i < 46 ? i + smooth(.7, 1, k - i) : 46) * RISE; };
export const DX = z => (X(z - .3) - X(z + .3)) / .6; // sideways drift per unit walked
export const HALF = z => 1.45 + 2.2 * smooth(-178, -184, z) * smooth(-206, -200, z) + 3.2 * smooth(END[0] + 13, END[0] + 9, z) + .8 * smooth(-1, 3, z);
export const PG = [-15.5, TOP[1] + .7, TOP[0] - 23], FALL = [X(END[0]) + 2.5, END[1] + 1, END[0] - 27], GLIMPSE = -143, BRIDGE = -13.5, CLIFF = 74;
/** cliff face depth at (x, height) */
export const face = (x, y) => { const d = Math.abs(x - FALL[0]); return FALL[2] - 1 + (fbm(x * .035 + 9, 2, 4) - .47) * 34 * smooth(4, 24, d) + (fbm(x * .09 + 4, y * .035 + 3, 5) - .47) * 20 * smooth(2, 10, d) + (ridged(x * .16, y * .05 + 2, 4) - .5) * 4.5 - (y - FALL[1]) * .10 + d * .10 * smooth(20, 60, d); };
export const lip = x => FALL[1] + CLIFF + (fbm(x * .06 + 1, 4, 4) - .47) * 36 + Math.abs(x - FALL[0]) * .06 - 8 * Math.exp(-(((x - FALL[0]) / 7) ** 2));
export function H(x, z) {
  const u = x - X(z), a = Math.abs(u), y = Y(z), n = fbm(x * .07 + 3, z * .07, 5) - .47, w = HALF(z) + .25, k = smooth(0, 3, a - w);
  let h = y + n * 5 + (u < 0 ? Math.max(0, a - 4) * .30 : -Math.min(9, Math.max(0, a - 5) * .16)) + Math.max(0, a - 34) * .42 * (1 + n);
  h = mix(h, y - .1 + n * 1.2, smooth(24, 10, a) * smooth(TOP[0] + 2, TOP[0] - 6, z) * smooth(TOP[0] - 40, TOP[0] - 30, z)); // open terrace
  const p = Math.max(Math.abs(x - PG[0]), Math.abs(z - PG[2])); h = mix(PG[1] - .75, h, smooth(6, 10, p));
  const f = smooth(TOP[0] - 34, END[0] - 2, z); h = mix(h, END[1] + n * 5 + Math.max(0, a - 12) * .35, f * smooth(3, 9, a)); // basin at the falls
  const pool = Math.hypot((x - FALL[0]) / 10, (z - FALL[2] - 9) / 8); h = mix(END[1] - 3.2, h, smooth(.7, 1.25, pool));
  const s = Math.exp(-(((z - BRIDGE + Math.sin(x * .13) * 1.5) / 2.3) ** 2)); // stream gully
  h = mix(mix(y - .27, h, k), Math.min(h, -2.1 + n), s * (1 - smooth(30, 60, a)));
  return h;
}
export const POI = [
  // look: [sideways from the path, up from the ground, z], or a fixed point; from: camera, relative to the path at z
  { id: 'bridge', z: BRIDGE + 5.5, look: [0, .6, BRIDGE], from: [-3.4, .9, 1.2], name: 'Furigase-bashi', text: 'Past this red bridge is sacred ground. Riders had to get down from their horses here.' },
  { id: 'cedars', z: -31, look: [0, 6.5, -36], from: [.6, .5, 8.5], name: 'The husband and wife cedars', text: 'Said to be about 800 years old. Their roots are joined under the path.' },
  { id: 'oji', z: -57.5, look: [3.1, .9, -60.5], from: [-1.6, 1.5, 3.0], name: 'Tafuke-oji', text: 'The last of the small shrines that pilgrims passed before the waterfall.' },
  { id: 'toll', z: -86.5, look: [-3.2, 1, -89], from: [1.6, 1.4, 3.2], name: 'The old tollgate', text: 'Pilgrims paid 11 mon here, about the price of a bowl of noodles.' },
  { id: 'bamboo', z: -113, look: [1, 7, -124], from: [-.6, .9, 5], name: 'The bamboo grove', text: 'Bamboo grows between the cedars, camphor trees and cypress.' },
  { id: 'glimpse', z: GLIMPSE, at: [FALL[0], FALL[1] + 50, FALL[2]], from: [-1.0, 2.0, 3.0], name: 'A white line in the trees', text: 'Your first sight of Nachi Falls, just before the top.' },
  { id: 'pagoda', z: TOP[0] - 11, at: [-5, PG[1] + 6.5, -225], tall: [PG[0] + 2, PG[1] + 4.6, PG[2]], fov: 47, from: [8.5, 1.7, 12], name: 'The pagoda of Seiganto-ji', text: 'Three storeys of vermilion. This one was built in 1972. The one before it burned in 1581.' },
  { id: 'falls', z: END[0] + 4.5, at: [FALL[0] - 2, FALL[1] + 22, FALL[2]], fov: 66, from: [-1.6, 1.0, 3], name: 'Nachi Falls', text: 'It drops 133 metres. The waterfall itself is what people come to this shrine to worship.' },
];
