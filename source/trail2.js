// Songyue: an old valley track, a mountain gate, and a walled yard with the tower in the middle.
import { fbm, ridged, smooth, clamp, mix } from './eng/core/noise.js';
export const TREAD = .5, RISE = .15, STREAM = -72, GATE = -126, YARD = [-130, -184], PG = [0, 0, -156], RAD = 8.1, WIDE = 16.5;
const knots = [[10, 0], [-10, .6], [-38, 3.0], [-62, 3.8], [-86, 3.8]], flights = []; export const treads = [];
const climb = (n, rest) => { let [z, y] = knots.at(-1); flights.push([z, y, n]); for (let k = 0; k < n; k++) treads.push({ z: z - (k + .5) * TREAD, y: y + (k + 1) * RISE, n: treads.length + 1 }); z -= n * TREAD; y += n * RISE; knots.push([z, y], [z - rest, y]); };
climb(26, 3.2); climb(22, 3.4); climb(8, 0); knots.push([YARD[1] - 1, knots.at(-1)[1]]); PG[1] = knots.at(-1)[1]; climb(40, 19);
export const TOP = knots.at(-2), END = knots.at(-1), Z0 = 6, Z1 = TOP[0] - 9;
export const Y = z => { if (z >= knots[0][0]) return 0; for (let i = 1; i < knots.length; i++) if (z >= knots[i][0]) { const [a, b] = [knots[i - 1], knots[i]]; return a[0] === b[0] ? b[1] : mix(a[1], b[1], (a[0] - z) / (a[0] - b[0])); } return END[1]; };
export const foot = z => { for (const [t, y, n] of flights) { const k = (t - z) / TREAD; if (k > -.32 && k < n) { const i = Math.floor(k), f = k - i; return y + (i + 1 + (i < n - 1 ? smooth(.68, 1, f) : 0)) * RISE; } } return Y(z); };
export const X = z => z < -92 ? 0 : (4.6 * Math.sin((z + 92) * .052) + 1.4 * Math.sin((z + 92) * .023)) * smooth(-92, -72, z) * smooth(14, -6, z);
export const DX = z => (X(z - .3) - X(z + .3)) / .6;
export const HALF = z => z < GATE + 3.2 && z > GATE - 3.4 ? 1.25 : z < YARD[1] ? 1.9 + 4.2 * smooth(TOP[0], TOP[0] - 2, z) : 1.7;
export const inYard = z => z < YARD[0] && z > YARD[1];
/** keeps a walker on the track, or anywhere in the yard except inside the tower; says when they brush the tower */
export function keep(p) {
  let hit = false; const zone = p.zone ?? inYard(p.z); if (zone) { if (!inYard(p.z) && Math.abs(p.x) > HALF(p.z) - .3) p.z = clamp(p.z, YARD[1] + .01, YARD[0] - .01); if (inYard(p.z)) { p.x = clamp(p.x, -WIDE + 1, WIDE - 1); const dx = p.x - PG[0], dz = p.z - PG[2], d = Math.hypot(dx, dz); if (d < RAD) { p.x = PG[0] + dx / d * RAD; p.z = PG[2] + dz / d * RAD; hit = true; } } }
  p.z = clamp(p.z, Z1, Z0); p.zone = inYard(p.z); if (!p.zone) p.x = clamp(p.x, X(p.z) - HALF(p.z) + .3, X(p.z) + HALF(p.z) - .3); return hit; }
/** mountain height above the valley floor */
const far = (x, z) => { const r = ridged(x * .0085 + 2.3, z * .0085 + 1, 7), b = smooth(-245, -400, z), s = smooth(50, 210, Math.abs(x)) * smooth(140, -60, z); return b * (26 + r * 96 + 34 * Math.exp(-(((x + 90) / 80) ** 2)) + 24 * Math.exp(-(((x - 130) / 70) ** 2))) + s * (8 + 30 * ridged(x * .012 + 7, z * .012 + 3, 6)) * (1 - b * .6); };
export function H(x, z) {
  const u = x - X(z), a = Math.abs(u), y = Y(z), n = fbm(x * .06 + 13, z * .06 + 4, 5) - .47, w = HALF(z) + .3;
  const t = Math.max(0, (a + n * 9 - 6.5) / 7.5), i = Math.floor(t), step = (i + smooth(.80, 1, t - i)) * (u < 0 ? 1.25 : -.9), fld = smooth(-88, -74, z) * smooth(48, 30, a); // old terraced fields either side of the track
  let h = y + n * 1.3 + step * fld + (1 - fld) * (n * 5 + (u < 0 ? 1 : .45) * Math.max(0, a - 6) * .10) + far(x, z); h = mix(y - .16, h, Math.max(smooth(0, 2.6, a - w), smooth(END[0] - 2, END[0] - 9, z)));
  const yd = smooth(4.5, 0, Math.max(Math.abs(x) - WIDE - 1, z - YARD[0] - 1.5, YARD[1] - z - 1.2)); h = mix(h, PG[1] - .5, yd);
  const back = smooth(3, 0, Math.max(Math.abs(x) - 11, z - TOP[0] - .5, END[0] - 2 - z)); h = mix(h, END[1] - .22, back);
  const s = Math.exp(-(((z - STREAM + Math.sin(x * .1) * 2) / 2.5) ** 2)) * (1 - smooth(60, 90, a)); return mix(h, Math.min(h, 1.5 + n + Math.max(0, a - 20) * .03 * Math.sign(-u)), s);
}
export const POI = [
  { id: 'mountain', z: -8, at: [PG[0] - 6, 34, PG[2] - 40], from: [.2, 1.5, 3], fov: 50, name: 'Mount Song', text: 'The old tower is already showing ahead. It has stood under this mountain since the year 523.' },
  { id: 'cypress', z: -40, look: [6.4, 4.6, -45.5], from: [-1.4, 1.0, 5.5], fov: 54, name: 'The Second General', text: 'An emperor gave this cypress its rank in 110 BC. It is said to be about 4,500 years old. The real one stands at Songyang Academy, near here.' },
  { id: 'stream', z: STREAM + 5.5, look: [0, .2, STREAM], from: [-3.3, 1.1, 2.2], name: 'A bridge of three stones', text: 'This crossing is made up for the game, and the valley is shorter than in real life. The persimmons above it are ripe.' },
  { id: 'gate', z: GATE + 9, at: [0, PG[1] + 3.2, GATE], from: [-3.4, .5, 5.5], fov: 50, name: 'The mountain gate', text: 'A temple has stood here for about 1,500 years. Look for carved stones and make ink rubbings of them.', rub: 'lotus' },
  { id: 'tower', z: PG[2] + 15, x: 0, at: [0, PG[1] + 16.5, PG[2]], tall: [0, PG[1] + 18, PG[2]], from: [-2.5, 1.0, 8.2], fov: 74, name: 'Songyue Pagoda', text: 'The oldest brick pagoda still standing in China. It has twelve sides and fifteen roofs, and it is about 40 metres high.' },
  { id: 'lion', x: -8.4, z: PG[2] + 4.85, at: [-4.85, PG[1] + 6.5, PG[2] + 2.8], from: [-2.6, 1.6, 2.2], fov: 46, name: 'Carved niches', text: 'Eight sides have little brick shrines on them, carved with lions. The walls behind are about 2.5 metres thick.', rub: 'lion' },
  { id: 'door', x: 1, z: PG[2] - RAD - 1.6, at: [0, PG[1] + 4.6, PG[2] - 5], from: [1.6, 1.0, -3.6], fov: 58, name: 'The north door', text: 'Inside, the tower is hollow. Stone supports stick out at eight levels, probably for wooden floors that are long gone.', rub: 'arch' },
  { id: 'view', z: TOP[0] - 5, at: [0, PG[1] + 13, PG[2]], from: [-4.6, 1.5, -5], fov: 66, name: 'Looking back', text: 'This is the earliest tower known with so many roofs stacked this close. Everything you walked is behind it.' },
];
