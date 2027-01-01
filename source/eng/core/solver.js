// Breadth-first proof that a level can be finished, and that no reachable position is a dead end.
import { graph, trace, objPos, near, usable, nextVal } from './logic.js';

export function solve(level, { relics = false, start = null } = {}) {
  const cache = new Map();
  const G = (devs, c) => { const k = devs.join() + '|' + c; let g = cache.get(k); if (!g) cache.set(k, g = graph(level, devs, c)); return g; };
  const norm = (devs, c) => { const d = devs.slice(); trace(level, d, c); return d; };
  const findTile = (devs, c, p) => { const g = G(devs, c); return g.fr.findIndex(f => !f.off && Math.abs(f.x - p.x) < .1 && Math.abs(f.z - p.z) < .1 && Math.abs(f.y - p.y) < .3); };
  const targets = relics ? level.lanterns.concat(level.relics) : level.lanterns, ALL = (1 << targets.length) - 1;
  const d0 = norm(start ? start.devs : level.devs.map(d => d.init), start ? start.colour : level.colour), c0 = start ? start.colour : level.colour;
  const s0 = { t: findTile(d0, c0, start || level.start), c: c0, d: d0, l: start ? start.lit : 0 };
  if (s0.t < 0) return { ok: false, why: 'start tile not found' };
  const key = s => s.t + '|' + s.c + '|' + s.d.join('') + '|' + s.l;
  const seen = new Map([[key(s0), { s: s0, from: null, act: null, back: [] }]]), q = [s0];
  let goal = null;
  const lightUp = s => { const f = G(s.d, s.c).fr[s.t]; targets.forEach((o, i) => { if (near(objPos(level, o, s.d), f, 1.05)) s.l |= 1 << i; }); return s; };
  lightUp(s0);
  const arrive = s => { // entering a tile can fire plates and portals
    const f = G(s.d, s.c).fr[s.t];
    for (const u of level.uses) if (u.kind === 'plate' && near(objPos(level, u, s.d), f, .1)) { s.d = s.d.slice(); s.d[u.dev] = u.set; s.d = norm(s.d, s.c); if (G(s.d, s.c).fr[s.t].off) return null; }
    for (const p of level.portals) for (const [a, b] of [[p.a, p.b], [p.b, p.a]]) if (a.x === f.x && a.z === f.z && Math.abs(a.y - f.y) < .1) { const t = findTile(s.d, s.c, { x: b.x + b.out[0], y: b.y, z: b.z + b.out[1] }); if (t < 0) return null; s.t = t; s.via = 'portal'; return lightUp(s); }
    return lightUp(s);
  };
  for (let h = 0; h < q.length && q.length < 400000; h++) {
    const s = q[h], ks = key(s), g = G(s.d, s.c), f = g.fr[s.t];
    if (s.l === ALL && f.x === level.goal.x && f.z === level.goal.z && Math.abs(f.y - level.goal.y) < .1) { goal ??= ks; continue; }
    const out = [];
    for (const t of g.next[s.t]) { const n = arrive({ t, c: s.c, d: s.d, l: s.l }); if (n) out.push([n, { walk: t }]); }
    { const c = 1 - s.c, d = norm(s.d, c); if (!G(d, c).fr[s.t].off) out.push([lightUp({ t: s.t, c, d, l: s.l }), { colour: c }]); }
    level.uses.forEach((u, i) => {
      if (u.kind === 'plate' || !usable(u, s.d) || !near(objPos(level, u, s.d), f)) return;
      const d = s.d.slice(); d[u.dev] = nextVal(level, u, s.d); const e = norm(d, s.c);
      if (!G(e, s.c).fr[s.t].off) out.push([lightUp({ t: s.t, c: s.c, d: e, l: s.l }), { use: i }]);
    });
    level.devs.forEach((v, i) => { if (!v.auto) return; const d = s.d.slice(); d[i] = (d[i] + 1) % v.n; if (!G(d, s.c).fr[s.t].off) out.push([lightUp({ t: s.t, c: s.c, d, l: s.l }), { wait: i, val: d[i] }]); });
    for (const [n, act] of out) { const k = key(n), e = seen.get(k); if (e) e.back.push(ks); else { seen.set(k, { s: n, from: ks, act, back: [ks] }); q.push(n); } }
  }
  const lit = targets.map((_, i) => [...seen.values()].some(e => e.s.l >> i & 1));
  if (!goal) return { ok: false, states: seen.size, why: 'goal unreachable', lit, tiles: new Set([...seen.values()].map(e => e.s.t)).size };
  const plan = []; for (let k = goal; seen.get(k).from; k = seen.get(k).from) plan.unshift(seen.get(k).act);
  // dead ends: walk backwards from every finishing state
  const good = new Set(), st = [];
  for (const [k, e] of seen) { const f = G(e.s.d, e.s.c).fr[e.s.t]; if (e.s.l === ALL && f.x === level.goal.x && f.z === level.goal.z && Math.abs(f.y - level.goal.y) < .1) { good.add(k); st.push(k); } }
  while (st.length) for (const b of seen.get(st.pop()).back) if (!good.has(b)) { good.add(b); st.push(b); }
  const dead = [...seen].filter(([k]) => !good.has(k)).map(([, e]) => e.s);
  return { ok: true, plan, states: seen.size, dead, lit, switches: plan.filter(a => a.colour !== undefined).length, uses: plan.filter(a => a.use !== undefined).length };
}
