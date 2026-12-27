// Hand-authored puzzle layouts are written against this small vocabulary.
// Procedural scenery is built around the result and can never move, add or remove a walkable tile.
import { rot, mul } from '../core/logic.js';
const DIR = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
export class Level {
  constructor(o) {
    Object.assign(this, { colour: 0, yaw: 28, tiles: [], groups: [], devs: [], uses: [], lanterns: [], relics: [], portals: [], beams: [], mirrors: [], receptors: [], veils: [], bells: [], winds: [], pools: [], falls: [], decor: [], blocks: [], tips: [], weather: null, sunDev: null }, o);
    this._g = -1; this._cond = null; this._dev = {};
  }
  dev(id, o = {}) { this._dev[id] = this.devs.length; this.devs.push({ id, n: 2, init: 0, ...o }); return this; }
  tile(x, y, z, o = {}) { this.tiles.push({ x, y, z, n: [0, 1, 0], dx: 0, dz: 0, rise: 0, c: -1, echo: false, g: this._g, cond: this._cond, kind: 'hang', ...o }); return this; }
  /** '#' grounded floor, '=' suspended floor, a/b colour floor, e echo floor, '%' garden bed */
  map(y, x0, z0, rows) {
    rows.forEach((r, j) => [...r].forEach((ch, i) => {
      const x = x0 + i, z = z0 + j;
      if (ch === '#') this.tile(x, y, z, { kind: 'ground' }); else if (ch === '=') this.tile(x, y, z);
      else if (ch === 'a' || ch === 'b') this.tile(x, y, z, { c: ch === 'a' ? 0 : 1, kind: 'colour' });
      else if (ch === 'e') this.tile(x, y, z, { echo: true, kind: 'echo' });
      else if (ch === '%') this.decor.push({ type: 'bed', x, y, z });
    })); return this;
  }
  stairs(x, z, dir, n, y, o = {}) { const [dx, dz] = DIR[dir]; for (let i = 0; i < n; i++) this.tile(x + dx * i, y + .25 + i * .5, z + dz * i, { dx, dz, rise: .5, kind: 'stair', ...o }); return this; }
  /** Tiles added inside fn move with a device. Poses are {p:[x,y,z], r:[rx,ry,rz]} about pivot. */
  group(dev, pivot, poses, fn, o = {}) {
    const id = this.groups.length; this.groups.push({ dev: this._dev[dev], pivot, poses: poses.map(p => ({ p: p.p || [0, 0, 0], r: p.r || [0, 0, 0] })), dur: 1.6, style: 'lift', ...o });
    const was = this._g; this._g = id; fn(this); this._g = was; return this;
  }
  when(dev, vals, fn) { const was = this._cond; this._cond = { dev: this._dev[dev], vals }; fn(this); this._cond = was; return this; }
  use(kind, x, y, z, dev, o = {}) { const u = { kind, x, y, z, g: this._g, dev: this._dev[dev], ...o }; if (o.needs) u.needs = { dev: this._dev[o.needs[0]], vals: o.needs[1] }; this.uses.push(u); return this; }
  lantern(x, y, z) { this.lanterns.push({ x, y, z, g: this._g }); return this; }
  relic(x, y, z, title, text) { this.relics.push({ x, y, z, g: this._g, title, text }); return this; }
  /** A square block whose four faces each carry a path; the device turns gravity a quarter at a time. */
  cube(dev, c, size, faces) {
    const h = size / 2, o = (size - 1) / 2;
    this.group(dev, c, [0, 90, 180, 270].map(r => ({ r: [r, 0, 0] })), () => faces.forEach((rows, k) => {
      const inv = rot(-90 * k, 0, 0), n = mul(inv, 0, 1, 0).map(Math.round);
      rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; const v = mul(inv, i - o, h, j - o).map(q => Math.round(q * 1e4) / 1e4);
        this.tile(c[0] + v[0], c[1] + v[1], c[2] + v[2], { n, c: ch === 'a' ? 0 : ch === 'b' ? 1 : -1, kind: ch === 'a' || ch === 'b' ? 'colour' : 'hang' }); }));
    }), { style: 'cube', size, dur: 2.2 }); return this;
  }
  portal(a, ao, b, bo) { this.portals.push({ a: { x: a[0], y: a[1], z: a[2], out: ao }, b: { x: b[0], y: b[1], z: b[2], out: bo } }); return this; }
  beam(x, y, z, d) { this.beams.push({ id: this.beams.length, x, y, z, d: DIR[d] }); return this; }
  mirror(x, y, z, dev) { this.mirrors.push({ x, y, z, dev: this._dev[dev] }); return this; }
  receptor(x, y, z, dev) { this.devs[this._dev[dev]].derived = true; this.receptors.push({ x, y, z, dev: this._dev[dev] }); return this; }
  veil(x, y, z, k) { this.veils.push({ x, y, z, k }); return this; }
  bell(x, y, z, o = {}) { this.bells.push({ x, y, z, every: 3.4, ...o }); return this; }
  wind(x0, z0, x1, z1, d, o = {}) { this.winds.push({ x0, z0, x1, z1, d: DIR[d], period: 5, on: 2.2, ...o }); return this; }
  pool(x, z, w, d, ys, dev, o = {}) { this.pools.push({ x, z, w, d, ys: [].concat(ys), dev: dev ? this._dev[dev] : -1, ...o }); return this; }
  add(type, x, y, z, o = {}) { this.decor.push({ type, x, y, z, ...o }); return this; }
  tip(x, z, r, text) { this.tips.push({ x, z, r, text }); return this; }
  begin(x, y, z) { this.start = { x, y, z }; return this; }
  finish(x, y, z) { this.goal = { x, y, z }; return this; }
  dv(id) { return this._dev[id]; }
}
