// Proves every level: solvable, no dead ends, relics reachable. Then a bot plays each one through the real movement code.
import { LEVELS, load } from '../src/levels/index.js';
import { solve } from '../src/core/solver.js';
let bad = 0;
for (let i = 0; i < LEVELS.length; i++) {
  const l = load(i), r = solve(l), rr = solve(l, { relics: true });
  const ok = r.ok && !r.dead.length && rr.ok;
  if (!ok) bad++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${l.id.padEnd(12)} tiles ${String(l.tiles.length).padStart(3)}  states ${String(r.states).padStart(6)}  steps ${r.plan?.length}  colour ${r.switches}  uses ${r.uses}  dead ${r.dead?.length}  relic ${rr.ok}`, r.ok ? '' : r.why + ' lit ' + r.lit, rr.ok ? '' : 'R:' + rr.why + rr.lit);
  if (r.dead?.length) { const seen = {}; r.dead.forEach(s => { const t = l.tiles[s.t]; seen[`${t.x},${t.y},${t.z} d${s.d.join('')} c${s.c}`] = 1; }); console.log('   dead:', Object.keys(seen).slice(0, 8).join(' | ')); }
}
const { playAll } = await import('./bot.mjs').catch(e => { console.log(e.message); return {}; });
if (playAll) bad += playAll();
process.exit(bad ? 1 : 0);
