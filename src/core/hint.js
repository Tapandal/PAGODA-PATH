// Works out the next step from exactly where the player stands, using the same solver that proves every level.
import { solve } from './solver.js';
export function nextStep(sim, colours) {
  const l = sim.L, f = sim.fr[sim.tile]; if (!f || l.groups.some((g, i) => sim.moving(i) && !l.devs[g.dev].auto)) return null;
  const r = solve(l, { start: { x: f.x, y: f.y, z: f.z, devs: sim.devs.slice(), colour: sim.colour, lit: sim.lit.reduce((a, v, i) => a | (v ? 1 << i : 0), 0) } }); if (!r.ok) return null;
  const trail = []; let act = null; for (const a of r.plan) { if (a.walk === undefined || (l.tiles[a.walk].echo && trail.length + 1 && !l.tiles[sim.tile].echo)) { act = a; break; } trail.push(a.walk); }
  const far = trail.length > 1, go = far ? 'Follow the gold sparks, then ' : '', say = s => ({ trail, text: far ? go + s : s[0].toUpperCase() + s.slice(1) });
  if (!act) return { trail, text: sim.lit.every(Boolean) ? 'The gate is open. Follow the gold sparks to it.' : 'Follow the gold sparks. They pass every lantern you still need.' };
  if (act.colour !== undefined) return say(`change your light to ${colours[act.colour]}.`);
  if (act.use !== undefined) { const u = l.uses[act.use]; return { ...say(`${u.label[0].toLowerCase()}${u.label.slice(1)}.`), use: u }; }
  if (act.wait !== undefined) return say('wait for the moving floor to arrive, and step on while it rests.');
  return say('wait for a wave in your own colour. It wakes the stones for a few seconds.');
}
