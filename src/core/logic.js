// Pure puzzle rules. No DOM and no three.js, so the same code runs in the game, the solver and the tests.
const D2R = Math.PI / 180;
const snap = v => Math.round(v * 1e5) / 1e5;

/** Row-major 3x3 for R = Ry * Rx * Rz, angles in degrees. */
export function rot(rx, ry, rz) {
  const a = Math.cos(rx * D2R), b = Math.sin(rx * D2R), c = Math.cos(ry * D2R), d = Math.sin(ry * D2R), e = Math.cos(rz * D2R), f = Math.sin(rz * D2R);
  return [c * e + d * b * f, -c * f + d * b * e, d * a, a * f, a * e, -b, -d * e + c * b * f, d * f + c * b * e, c * a];
}
export const mul = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];

const wrap = d => { while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
/** Interpolated pose of a group between two device states. */
export function lerpPose(g, from, to, t) {
  const A = g.poses[from] || g.poses[0], B = g.poses[to] || g.poses[0], p = [], r = [];
  for (let i = 0; i < 3; i++) {
    p[i] = A.p[i] + (B.p[i] - A.p[i]) * t;
    r[i] = A.r[i] + wrap(B.r[i] - A.r[i]) * t;
  }
  return { p, r };
}
export function applyPose(g, pose, x, y, z) {
  const m = rot(...pose.r), v = mul(m, x - g.pivot[0], y - g.pivot[1], z - g.pivot[2]);
  return [v[0] + g.pivot[0] + pose.p[0], v[1] + g.pivot[1] + pose.p[1], v[2] + g.pivot[2] + pose.p[2]];
}
/** World-space surface frame of a tile: centre, normal, ramp direction. */
export function placeTile(level, t, pose) {
  if (t.g < 0) return { x: t.x, y: t.y, z: t.z, up: t.n[1], dx: t.dx, dz: t.dz, rise: t.rise };
  const g = level.groups[t.g], m = rot(...pose.r), c = applyPose(g, pose, t.x, t.y, t.z), n = mul(m, ...t.n), d = mul(m, t.dx, 0, t.dz);
  return { x: snap(c[0]), y: snap(c[1]), z: snap(c[2]), up: snap(n[1]), dx: snap(d[0]), dz: snap(d[2]), rise: t.rise };
}
export const heightOn = (f, x, z) => f.y + ((x - f.x) * f.dx + (z - f.z) * f.dz) * f.rise;

/** Trace every light beam and write receptor devices. Returns segments for drawing. */
export function trace(level, devs, colour) {
  const segs = [];
  for (const r of level.receptors) devs[r.dev] = 0;
  for (const b of level.beams) {
    let { x, z } = b, [dx, dz] = b.d, sx = x, sz = z;
    for (let i = 0; i < 48; i++) {
      x += dx; z += dz;
      const at = o => o.x === x && o.z === z && Math.abs(o.y - b.y) < .1;
      const v = level.veils.find(at);
      if (v && v.k === colour) break;
      const r = level.receptors.find(at);
      if (r) { devs[r.dev] = 1; break; }
      const m = level.mirrors.find(at);
      if (m) {
        segs.push([sx, b.y, sz, x, b.y, z, b.id]); sx = x; sz = z;
        [dx, dz] = devs[m.dev] ? [dz, dx] : [-dz, -dx];
      }
    }
    segs.push([sx, b.y, sz, x, b.y, z, b.id]);
  }
  return segs;
}
export const condOk = (t, devs) => !t.cond || t.cond.vals.includes(devs[t.cond.dev]);
const poseFor = (level, t, devs) => t.g < 0 ? null : level.groups[t.g].poses[devs[level.groups[t.g].dev]];
export const isActive = (level, t, devs, colour, f) =>
  condOk(t, devs) && (t.c < 0 || t.c === colour) && f.up > .99;

/** Walkable graph for one configuration of the world. */
export function graph(level, devs, colour) {
  const at = new Map(), fr = level.tiles.map(t => placeTile(level, t, poseFor(level, t, devs)));
  level.tiles.forEach((t, i) => {
    if (t.block || !isActive(level, t, devs, colour, fr[i])) { fr[i].off = true; return; }
    const k = Math.round(fr[i].x) + ',' + Math.round(fr[i].z);
    at.has(k) ? at.get(k).push(i) : at.set(k, [i]);
  });
  const next = level.tiles.map((t, i) => {
    const out = [], f = fr[i]; if (f.off) return out;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const j of at.get(Math.round(f.x + dx) + ',' + Math.round(f.z + dz)) || []) {
      const ex = f.x + dx / 2, ez = f.z + dz / 2;
      if (Math.abs(heightOn(f, ex, ez) - heightOn(fr[j], ex, ez)) < .12) out.push(j);
    }
    return out;
  });
  return { fr, next, at };
}
export function objPos(level, o, devs) {
  if (o.g === undefined || o.g < 0) return [o.x, o.y, o.z];
  const g = level.groups[o.g]; return applyPose(g, g.poses[devs[g.dev]], o.x, o.y, o.z);
}
export const REACH = 1.3;
export const near = (p, f, r = REACH) => Math.hypot(p[0] - f.x, p[2] - f.z) <= r && Math.abs(p[1] - f.y) < .8;
export const usable = (u, devs) => !u.needs || u.needs.vals.includes(devs[u.needs.dev]);
export const nextVal = (level, u, devs) => u.set !== undefined ? u.set : (devs[u.dev] + 1) % level.devs[u.dev].n;
