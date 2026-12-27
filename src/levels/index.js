import { STORY } from './story.js'; import { world1 } from './world1.js'; import { world2 } from './world2.js'; import { world3 } from './world3.js'; import { world4 } from './world4.js'; import { world5 } from './world5.js';
export const WORLDS = [
  { id: 'pagoda', name: 'The Pagoda Isles', sub: 'Cedar, lacquer and rain', colours: ['Vermilion', 'Moonlight'], levels: world1 },
  { id: 'loom', name: 'The Glass Loom', sub: 'Light, tension and drift', colours: ['Cyan', 'Coral'], levels: world2 },
  { id: 'stepwell', name: 'The Sunken Court', sub: 'Sandstone, water and shadow', colours: ['Saffron', 'Peacock'], levels: world3 },
  { id: 'grove', name: 'The Breathing Grove', sub: 'Root, wind and season', colours: ['Jade', 'Blossom'], levels: world4 },
  { id: 'fold', name: 'The Folded City', sub: 'Gravity, echo and return', colours: ['Garnet', 'Cobalt'], levels: world5 },
];
export const LEVELS = WORLDS.flatMap((w, wi) => w.levels.map((make, li) => ({ make, world: wi, n: li })));
export const IDS = LEVELS.map(e => e.make().id);
/** Order of the first release. Old saves used these positions, and the scenery of those levels still grows from them. */
export const FIRST = ['first-light', 'rain-bell', 'moon-gate', 'light-relay', 'the-loom', 'stepwell', 'sundial', 'breath', 'seasons', 'gravity', 'all-paths'];
export const load = i => { const e = LEVELS[i], l = e.make(); l.index = i; l.seed = (FIRST.includes(l.id) ? FIRST.indexOf(l.id) : 20 + IDS.indexOf(l.id)) * 5 + 11; l.story = STORY[l.id] || {}; l.world = e.world; l.n = e.n;
  // floors under a mechanism or lantern are solid but cannot be stood on
  const on = l.uses.filter(u => u.kind !== 'plate' && !u.side).concat(l.lanterns);
  for (const t of l.tiles) t.block = on.some(o => (o.g ?? -1) === t.g && o.x === t.x && o.z === t.z && Math.abs(o.y - t.y) < .1);
  return l;
};
