// Live simulation: continuous movement, moving architecture, rings of light, wind, falling and checkpoints.
import { waves, PHRASES, REACH_OUT } from './tempo.js';
import { graph, trace, placeTile, lerpPose, applyPose, heightOn, condOk, objPos, near, usable, nextVal, REACH } from './logic.js';
const SPEED = 2.8, RUN = 4.3, STEP = .3;
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);

export class Sim {
  constructor(level, fast = false) {
    this.L = level; this.events = []; this.t = 0;
    this.devs = level.devs.map(d => d.init); this.colour = level.colour;
    this.lit = level.lanterns.map(() => false); this.found = level.relics.map(() => false);
    this.pos = { ...level.start }; this.vel = { x: 0, z: 0 }; this.vy = 0; this.face = Math.PI; this.speed = 0;
    this.mode = 'play'; this.safe = { ...level.start }; this.tile = -1; this.steps = 0; this.falls = 0;
    this.anim = level.groups.map(g => { const v = this.devs[g.dev]; return { from: v, to: v, t: 1 }; });
    this.charge = new Float32Array(level.tiles.length); this.show = new Float32Array(level.tiles.length);
    this.rings = []; this.bellT = level.bells.map(() => 9); this.bellN = level.bells.map(() => 0); this.beat = 0; this.heard = null; this.pace = null; this.nextRing = 4; this.tempo(fast);
    this.song = []; this.extra = 0; // one entry per wave that reached the player: {k, p} when matched, null for a gap
    this.clock = level.devs.map(() => 0); this.swapAt = -9; this.resonance = 0; this.path = null; this.want = null; this.sight = null; this.gust = level.winds.map(() => 0);
    this.segs = trace(level, this.devs, this.colour); this.snapAnim(); this.frames();
    level.tiles.forEach((t, i) => { this.show[i] = this.solidNow(t, i) ? 1 : 0; });
    this.checkpoint = { ...level.start };
  }
  tempo(fast) { this.wave = waves(this.L.world ?? 0, fast); }
  /** While music plays, beats are counted from the music itself, so waves keep time even when the picture runs slowly. */
  follow(beat, dt) { const d = beat === null || this.heard === null ? -1 : beat - this.heard; this.heard = beat; this.pace = d >= 0 && d < 4 ? d / dt : null; if (this.pace === null) return; const m = this.wave.bar; let e = (beat - this.beat) % m; if (e > m / 2) e -= m; if (e < -m / 2) e += m; this.beat += e * Math.min(1, dt * 3); }
  /** Which phrase this wave carries. After a full song, further matches fill the gaps. */
  record(note) { const s = this.song; if (s.length < PHRASES) return s.push(note) - 1; if (!note) return -1; const gap = s.indexOf(null); if (gap < 0) return this.extra++ % PHRASES; s[gap] = note; return gap; }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }
  snapAnim() { this.L.groups.forEach((g, i) => { const v = this.devs[g.dev]; this.anim[i] = { from: v, to: v, t: 1 }; }); }
  poseOf(i) { const g = this.L.groups[i], a = this.anim[i]; return lerpPose(g, a.from, a.to, ease(a.t)); }
  frames() { this.poses = this.L.groups.map((_, i) => this.poseOf(i)); this.fr = this.L.tiles.map(t => placeTile(this.L, t, t.g < 0 ? null : this.poses[t.g])); }
  moving(i) { return this.anim[i].t < 1; }
  solidNow(t, i) {
    const f = this.fr[i];
    return condOk(t, this.devs) && (t.c < 0 || t.c === this.colour) && f.up > .99 && (!t.echo || this.charge[i] > 0) && (t.g < 0 || !this.moving(t.g));
  }
  usePos(u) { return u.g >= 0 && this.poses[u.g] ? applyPose(this.L.groups[u.g], this.poses[u.g], u.x, u.y, u.z) : [u.x, u.y, u.z]; }

  setDev(i, v, why) {
    if (this.devs[i] === v) return;
    this.devs[i] = v; this.emit('device', { dev: i, value: v, why }); this.sync();
  }
  sync() { // re-trace light, then start every tween whose device changed
    this.segs = trace(this.L, this.devs, this.colour);
    this.L.groups.forEach((g, i) => { const v = this.devs[g.dev], a = this.anim[i]; if (a.to !== v) { this.anim[i] = a.t < 1 ? { from: a.to, to: v, t: 1 - a.t } : { from: a.to, to: v, t: 0 }; this.emit('shift', { group: i }); } });
  }
  swap() {
    if (this.mode !== 'play') return; this.colour ^= 1; this.swapAt = this.t; this.sync(); this.emit('colour', { colour: this.colour });
    for (const r of this.rings) if (r.late && r.k === this.colour) { r.late = 0; this.resonate(r); }
  }
  resonate(r) { this.resonance = 5; this.emit('resonance', { k: r.k, i: this.record({ k: r.k, p: 1 }) }); for (let i = 0; i < this.charge.length; i++) if (this.charge[i] > 0) this.charge[i] += this.wave.hold; }
  /** The mechanism within reach, if any. */
  target() {
    if (this.mode !== 'play') return null; let best = null, bd = 9;
    for (const u of this.L.uses) { if (u.kind === 'plate' || !usable(u, this.devs)) continue; const p = this.usePos(u); if (near(p, this.pos, REACH + .12)) { const d = Math.hypot(p[0] - this.pos.x, p[2] - this.pos.z); if (d < bd) { bd = d; best = u; } } }
    return best;
  }
  use(u = this.target()) {
    if (!u || this.mode !== 'play' || this.L.groups.some((g, i) => g.dev === u.dev && this.moving(i))) return false;
    const p = this.usePos(u); this.face = Math.atan2(p[0] - this.pos.x, p[2] - this.pos.z); this.path = null;
    if (u.kind === 'sight' && !this.sight) { this.sight = u; this.emit('sight', { u }); return true; }
    this.sight = null; this.emit('use', { u, p }); this.setDev(u.dev, nextVal(this.L, u, this.devs), 'use'); return true;
  }
  cancelSight() { if (this.sight) { this.sight = null; this.emit('sightEnd'); } }

  ground(x, z, y, tol = STEP) {
    let best = -1, bh = -99;
    for (let i = 0; i < this.fr.length; i++) { const f = this.fr[i]; if (Math.abs(x - f.x) > .5001 || Math.abs(z - f.z) > .5001) continue; const h = heightOn(f, x, z); if (Math.abs(h - y) > tol || h < bh) continue; if (this.solidNow(this.L.tiles[i], i)) { best = i; bh = h; } }
    return best < 0 ? null : { i: best, h: bh };
  }
  blocked(x, z, y) {
    const hit = (p, r) => Math.abs(p[1] - y) < 1.2 && Math.hypot(p[0] - x, p[2] - z) < r;
    for (const u of this.L.uses) if (u.kind !== 'plate' && !u.side && hit(this.usePos(u), .5)) return true;
    for (const l of this.L.lanterns) if (hit([l.x, l.y, l.z], .42)) return true;
    for (const b of this.L.blocks) if (hit([b.x, b.y, b.z], b.r)) return true;
    return false;
  }
  tryMove(dx, dz) {
    const p = this.pos, x = p.x + dx, z = p.z + dz, m = .17;
    const g = this.ground(x, z, p.y); if (!g) return false;
    if (dx && !this.ground(x + Math.sign(dx) * m, z, p.y)) return false;
    if (dz && !this.ground(x, z + Math.sign(dz) * m, p.y)) return false;
    if (this.blocked(x, z, p.y) && !this.blocked(p.x, p.z, p.y)) return false;
    p.x = x; p.z = z; p.y = g.h; return true;
  }
  /** Route over currently solid tiles, for click-to-move and the test bot. */
  route(goal) {
    const G = graph(this.L, this.devs, this.colour), here = this.ground(this.pos.x, this.pos.z, this.pos.y); if (!here) return null;
    const bad = i => this.blocked(G.fr[i].x, G.fr[i].z, G.fr[i].y) || (this.L.tiles[i].echo && !(this.charge[i] > 0)), from = new Map([[here.i, -1]]), q = [here.i];
    for (let h = 0; h < q.length; h++) { if (q[h] === goal) { const out = []; for (let k = goal; k !== here.i; k = from.get(k)) out.unshift(k); return out; } for (const n of G.next[q[h]]) if (!from.has(n) && !bad(n)) { from.set(n, q[h]); q.push(n); } }
    return null;
  }
  windAt(x, z) { let wx = 0, wz = 0; this.L.winds.forEach((w, i) => { if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) { wx += w.d[0] * this.gust[i]; wz += w.d[1] * this.gust[i]; } }); return [wx, wz]; }

  /** input: {x,z} world-space direction of length <= 1, run flag */
  update(dt, input = { x: 0, z: 0 }) {
    this.t += dt; const L = this.L;
    // timed devices
    L.devs.forEach((d, i) => { if (!d.auto) return; this.clock[i] += dt; if (this.clock[i] > d.auto) { this.clock[i] = 0; this.setDev(i, (this.devs[i] + 1) % d.n, 'auto'); } });
    // architecture tweens carry whoever stands on them
    const on = this.mode === 'play' && this.tile >= 0 ? L.tiles[this.tile] : null, rider = on && on.g >= 0 && this.moving(on.g) ? on.g : -1;
    let local = null;
    if (rider >= 0) { const f = this.fr[this.tile]; local = { x: this.pos.x - f.x, z: this.pos.z - f.z, a: this.poses[rider].r[1] }; }
    this.anim.forEach((a, i) => { if (a.t < 1) { a.t = Math.min(1, a.t + dt / L.groups[i].dur); if (a.t === 1) this.emit('settle', { group: i }); } });
    this.frames();
    if (rider >= 0) {
      const f = this.fr[this.tile], da = (this.poses[rider].r[1] - local.a) * Math.PI / 180, c = Math.cos(da), s = Math.sin(da);
      const lx = local.x * .96, lz = local.z * .96; this.pos.x = f.x + lx * c + lz * s; this.pos.z = f.z - lx * s + lz * c; this.pos.y = heightOn(f, this.pos.x, this.pos.z); this.face += da; this.speed = 0;
      if (f.up < .9) this.drop();
    }
    // rings of light
    const W = this.wave; this.beat += dt * (this.pace ?? 1 / W.spb);
    if (this.beat >= this.nextRing) { this.nextRing += W.every; L.bells.forEach((b, i) => { const k = this.bellN[i]++ % 2; this.rings.push({ b: i, x: b.x, y: b.y, z: b.z, k, r: 0 }); this.emit('ring', { bell: i, k }); }); }
    if (this.nextRing - this.beat > W.every + 1) this.nextRing = Math.ceil(this.beat / W.bar) * W.bar + W.bar; // the player just chose faster waves
    this.bellT.fill((this.nextRing - this.beat) * W.spb);
    const px = this.pos.x, pz = this.pos.z, mine = L.bells.reduce((a, b, i) => Math.hypot(b.x - px, b.z - pz) < Math.hypot(L.bells[a].x - px, L.bells[a].z - pz) ? i : a, 0); // with several bells, only the nearest one carries the tune
    for (const r of this.rings) {
      const r0 = r.r; r.r += W.speed * dt; if (r.late) { r.late = Math.max(0, r.late - dt); if (!r.late) this.emit('miss', { k: r.k, i: this.record(null) }); }
      L.tiles.forEach((t, i) => { if (!t.echo) return; const f = this.fr[i], d = Math.hypot(f.x - r.x, f.z - r.z); if (d >= r0 && d < r.r && this.colour === r.k && Math.abs(f.y - r.y) < 6) { this.charge[i] = Math.max(this.charge[i], W.hold * (this.resonance > 0 ? 2 : 1)); this.emit('echo', { i }); } });
      if (!r.met && r.b === mine && Math.hypot(px - r.x, pz - r.z) < r.r) { r.met = true; if (this.mode !== 'play') continue; if (this.colour !== r.k) r.late = .2; else if (this.t - this.swapAt < .42) this.resonate(r); else this.emit('touch', { k: r.k, i: this.record({ k: r.k, p: 0 }) }); }
    }
    this.rings = this.rings.filter(r => r.r < REACH_OUT); this.resonance = Math.max(0, this.resonance - dt);
    for (let i = 0; i < this.charge.length; i++) if (this.charge[i] > 0) this.charge[i] = Math.max(0, this.charge[i] - dt);
    L.winds.forEach((w, i) => { const p = (this.t + i * 1.7) % w.period, k = p < w.on ? 1 : 0; if (k && this.gust[i] < .1) this.emit('gust', { wind: i }); this.gust[i] += (k - this.gust[i]) * Math.min(1, dt * 5); });
    L.tiles.forEach((t, i) => { const s = condOk(t, this.devs) && (t.c < 0 || t.c === this.colour) && (!t.echo || this.charge[i] > 0) ? 1 : 0; this.show[i] += Math.max(-dt * 3.2, Math.min(dt * 3.2, s - this.show[i])); });

    if (this.mode === 'fall') { this.vy -= 16 * dt; this.pos.y += this.vy * dt; this.fallT += dt; if (this.fallT > 1.15) { this.pos = { ...this.safe }; this.vy = 0; this.vel = { x: 0, z: 0 }; this.mode = 'play'; this.path = null; this.emit('respawn'); } return; }
    if (this.mode !== 'play') return;
    // movement
    let ix = input.x, iz = input.z;
    if (Math.hypot(ix, iz) > .05) this.path = null;
    else if (this.path && this.path.length) { const f = this.fr[this.path[0]], dx = f.x - this.pos.x, dz = f.z - this.pos.z, d = Math.hypot(dx, dz); if (d < .09) this.path.shift(); else { ix = dx / d; iz = dz / d; const s = Math.min(1, d * 6); if (this.path.length === 1) { ix *= s; iz *= s; } } }
    if (rider >= 0 || this.sight) { ix = iz = 0; }
    const sp = input.run ? RUN : SPEED, k = Math.min(1, dt * 12); this.vel.x += (ix * sp - this.vel.x) * k; this.vel.z += (iz * sp - this.vel.z) * k;
    const [wx, wz] = this.windAt(this.pos.x, this.pos.z); let dx = (this.vel.x + wx * 4.1) * dt, dz = (this.vel.z + wz * 4.1) * dt; const ox = this.pos.x, oz = this.pos.z;
    if (Math.hypot(dx, dz) > 1e-5 && rider < 0) {
      if (!this.tryMove(dx, dz)) { // slide along whichever axis is open, keeping most of the pace
        const m = Math.hypot(dx, dz), a = Math.abs(dx) >= Math.abs(dz), sx = Math.abs(dx) > m * .25 ? Math.sign(dx) * Math.max(Math.abs(dx), m * .85) : dx, sz = Math.abs(dz) > m * .25 ? Math.sign(dz) * Math.max(Math.abs(dz), m * .85) : dz;
        if (a ? !this.tryMove(sx, 0) : !this.tryMove(0, sz)) if (a ? !this.tryMove(0, sz) : !this.tryMove(sx, 0)) { this.vel.x *= .5; this.vel.z *= .5; }
      }
    }
    const moved = Math.hypot(this.pos.x - ox, this.pos.z - oz); this.speed += (moved / dt - this.speed) * Math.min(1, dt * 14); this.steps += moved;
    if (Math.hypot(ix, iz) > .1) { const f = Math.atan2(ix, iz); let d = f - this.face; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; this.face += d * Math.min(1, dt * 11); }
    // footing
    const g = rider >= 0 ? { i: this.tile, h: this.pos.y } : this.ground(this.pos.x, this.pos.z, this.pos.y, .45);
    if (!g) return this.drop();
    if (g.i !== this.tile) { this.tile = g.i; this.enter(g.i); if (this.tile !== g.i) return; }
    this.pos.y = g.h; const t = L.tiles[g.i];
    if (t.g < 0 && !t.cond && t.c < 0 && !t.echo && !t.portal) { const f = this.fr[g.i]; if (!this.blocked(f.x, f.z, f.y)) this.safe = { x: f.x, y: f.y, z: f.z }; }
    L.lanterns.forEach((o, i) => { if (!this.lit[i] && near([o.x, o.y, o.z], this.pos, 1.5)) { this.lit[i] = true; this.emit('lantern', { i, n: this.lit.filter(Boolean).length }); if (this.lit.every(Boolean)) this.emit('open'); } });
    L.relics.forEach((o, i) => { if (!this.found[i] && near([o.x, o.y, o.z], this.pos, 1.12)) { this.found[i] = true; this.emit('relic', { i }); } });
    if (this.lit.every(Boolean) && near([L.goal.x, L.goal.y, L.goal.z], this.pos, .7)) { this.mode = 'won'; this.emit('goal'); }
  }
  drop() { this.mode = 'fall'; this.vy = 1.2; this.fallT = 0; this.falls++; this.tile = -1; this.sight = null; this.emit('fall'); }
  enter(i) {
    const f = this.fr[i];
    for (const p of this.L.portals) for (const [a, b] of [[p.a, p.b], [p.b, p.a]]) if (a.x === f.x && a.z === f.z && Math.abs(a.y - f.y) < .1) {
      this.emit('portal', { from: { ...a }, to: { ...b } }); this.pos = { x: b.x + b.out[0], y: b.y, z: b.z + b.out[1] }; this.face = Math.atan2(b.out[0], b.out[1]); this.path = null; this.vel = { x: b.out[0] * 2, z: b.out[1] * 2 };
      const g = this.ground(this.pos.x, this.pos.z, this.pos.y); this.tile = g ? g.i : -1; return;
    }
  }
}
