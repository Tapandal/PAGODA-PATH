// Plays each solver plan through the real Sim: walking, riding, waiting for shuttles, echoes and gusts.
import { LEVELS, load } from '../src/levels/index.js';
import { solve } from '../src/core/solver.js';
import { Sim } from '../src/core/sim.js';
/** drive: optional { sim, step(input) } so the same bot can also steer the finished game inside a browser */
export function play(l, relics, drive, fast) {
  const plan = solve(l, { relics }).plan, s = drive ? drive.sim : new Sim(l, fast), dt = 1 / 60; let n = 0;
  const step = (i = { x: 0, z: 0 }) => { drive ? drive.step(i) : s.update(dt, i); n++; };
  const settle = () => { let k = 0; while (s.L.groups.some((g, i) => s.moving(i) && !s.L.devs[g.dev].auto) && k++ < 400) step(); };
  for (let a = 0; a < plan.length; a++) {
    const act = plan[a]; if (s.mode === 'won') break;
    if (act.colour !== undefined) { if (s.colour !== act.colour) s.swap(); settle(); for (let k = 0; k < 6; k++) step(); }
    else if (act.use !== undefined) {
      const u = l.uses[act.use]; settle(); let ok = s.use(u); if (ok && u.kind === 'sight') ok = s.use(u); if (!ok) return { ok: false, a, why: 'use failed ' + u.label }; settle(); step();
    } else if (act.wait !== undefined) { let k = 0; while ((s.devs[act.wait] !== act.val || l.groups.some((g, i) => g.dev === act.wait && s.moving(i))) && k++ < 1500) step(); if (s.devs[act.wait] !== act.val) return { ok: false, a, why: 'wait' }; }
    else {
      const t = act.walk, tile = l.tiles[t]; if (l.portals.some(p => [p.a, p.b].some(q => Math.hypot(q.x + q.out[0] - s.fr[t].x, q.z + q.out[1] - s.fr[t].z) < .1 && Math.hypot(s.pos.x - s.fr[t].x, s.pos.z - s.fr[t].z) < .3))) continue;
      if (tile.echo && !(s.tile >= 0 && l.tiles[s.tile].echo)) { let run = 0; while (plan[a + run]?.walk !== undefined && l.tiles[plan[a + run].walk].echo) run++; let k = 0; const need = run / 2.8 + .5; while (!(s.charge[t] > need && s.charge[plan[a + run - 1].walk] > 0.05) && k++ < 2400) step(); if (k >= 2400) return { ok: false, a, why: 'echo never charged' }; }
      const auto = tile.g >= 0 ? l.groups[tile.g].dev : -1; let k = 0;
      while (k++ < 1500) {
        const f = s.fr[t], dx = f.x - s.pos.x, dz = f.z - s.pos.z, d = Math.hypot(dx, dz); if (d < .12 || s.mode === 'won') break;
        if (l.portals.some(p => [p.a, p.b].some(q => Math.hypot(q.x - f.x, q.z - f.z) < .1)) && d > 3) break;
        step({ x: dx / Math.max(d, .3), z: dz / Math.max(d, .3) });
        if (s.mode === 'fall') return { ok: false, a, why: 'fell at ' + JSON.stringify(s.pos) };
      }
      if (k >= 1500) return { ok: false, a, why: `stuck at ${s.pos.x.toFixed(2)},${s.pos.y.toFixed(2)},${s.pos.z.toFixed(2)} heading ${s.fr[t].x},${s.fr[t].y},${s.fr[t].z} dev ${s.devs} c${s.colour}` };
    }
  }
  for (let k = 0; k < 60 && s.mode !== 'won'; k++) step();
  return { ok: s.mode === 'won' && (!relics || s.found.every(Boolean)), why: s.mode + s.lit, time: (n / 60).toFixed(0), song: s.song };
}
export function playAll() { let bad = 0; for (let i = 0; i < LEVELS.length; i++) for (const relics of [false, true]) { const l = load(i), q = play(load(i), relics, null, true), r = play(l, relics); if (!q.ok) { bad++; console.log('STUCK with fast waves', l.id, q.why); } if (!r.ok) bad++; if (r.ok && !r.song.length) { bad++; console.log('NO WAVES', l.id); } console.log(`${r.ok ? 'PLAYED' : 'STUCK '} ${l.id.padEnd(12)} ${relics ? 'with relic' : 'direct    '} ${r.time || ''}s  waves ${r.song?.length} matched ${r.song?.filter(Boolean).length} ${r.ok ? '' : r.why}`); } return bad; }
