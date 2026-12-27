// Merged-geometry builder. Everything architectural is written through this, one material id per vertex.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z), va = V(), vb = V(), vc = V(), vn = V();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.t = []; this.mx = new T.Matrix4(); this.nm = new T.Matrix3(); this.stack = []; this.id = 0; this.tint = new T.Color(1, 1, 1); this.ao = 1; this.tile = null; this.lod = 1; }
  mat(id, tint = 0xffffff, ao = 1) { this.id = id; this.tint.set(tint); this.ao = ao; return this; }
  glow(tint, k = 1) { this.id = 11; this.tint.set(tint); this.ao = -k; return this; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.stack.push(this.mx.clone()); this.mx.multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s))); this.nm.getNormalMatrix(this.mx); return this; }
  /** local frame whose +y is n */
  pushN(p, n) { this.stack.push(this.mx.clone()); this.mx.multiply(new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), n), V(1, 1, 1))); this.nm.getNormalMatrix(this.mx); return this; }
  pop() { this.mx = this.stack.pop(); this.nm.getNormalMatrix(this.mx); return this; }
  v(p, n) { va.copy(p).applyMatrix4(this.mx); vn.copy(n).applyMatrix3(this.nm).normalize(); this.p.push(va.x, va.y, va.z); this.n.push(vn.x, vn.y, vn.z); this.c.push(this.tint.r, this.tint.g, this.tint.b); this.m.push(this.id, this.ao); if (this.tile !== null) this.t.push(this.tile, p.x, p.z); }
  tri(a, b, c, n) { if (!n) { vb.subVectors(b, a); vc.subVectors(c, a); n = V().crossVectors(vb, vc).normalize(); } this.v(a, n); this.v(b, n); this.v(c, n); return this; }
  quad(a, b, c, d, n) { if (!n) { vb.subVectors(c, a); vc.subVectors(d, b); n = V().crossVectors(vb, vc).normalize(); } this.tri(a, b, c, n); return this.tri(a, c, d, n); }
  /** box centred on x,z with its base at y; bevelled edges catch the light */
  box(x, y, z, w, h, d, b = 0) {
    const X = w / 2, Z = d / 2, y1 = y + h;
    if (!b) { const P = (i, j, k) => V(x + i * X, j ? y1 : y, z + k * Z); this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)); this.quad(P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1)); this.quad(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1)); this.quad(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1)); this.quad(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1)); this.quad(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1)); return this; }
    b = Math.min(b, w * .45, h * .45, d * .45); const H = h / 2, cy = y + H, S = [X, H, Z], N = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const pt = (s, ax) => V(x + s[0] * (S[0] - (ax === 0 ? 0 : b)), cy + s[1] * (S[1] - (ax === 1 ? 0 : b)), z + s[2] * (S[2] - (ax === 2 ? 0 : b)));
    const face = (pts, n) => { const c = V().crossVectors(vb.subVectors(pts[1], pts[0]), vc.subVectors(pts[2], pts[0])); if (c.dot(n) < 0) pts.reverse(); for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], n); };
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const u = (a + 1) % 3, w2 = (a + 2) % 3, g = (p, q) => { const e = [0, 0, 0]; e[a] = s; e[u] = p; e[w2] = q; return pt(e, a); }; face([g(-1, -1), g(1, -1), g(1, 1), g(-1, 1)], V(...N[a]).multiplyScalar(s)); }
    for (let a = 0; a < 3; a++) for (const p of [-1, 1]) for (const q of [-1, 1]) { const u = (a + 1) % 3, w2 = (a + 2) % 3, e = k => { const r = [0, 0, 0]; r[a] = k; r[u] = p; r[w2] = q; return r; }; const n = V(); n.setComponent(u, p); n.setComponent(w2, q); n.normalize(); face([pt(e(-1), u), pt(e(1), u), pt(e(1), w2), pt(e(-1), w2)], n); }
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const e = [i, j, k]; face([pt(e, 0), pt(e, 1), pt(e, 2)], V(i, j, k).normalize()); }
    return this;
  }
  /** revolve [radius, y] pairs */
  lathe(x, y, z, prof, seg = 12, o = {}) {
    const fl = o.flat, sq = o.shape; const R = (r, a) => { const k = sq ? sq(a) : 1; return [Math.cos(a) * r * k, Math.sin(a) * r * k]; };
    for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], sl = V(y1 - y0, r0 - r1, 0).normalize();
      for (let j = 0; j < seg; j++) { const a = j / seg * 6.28319, b = (j + 1) / seg * 6.28319, [ax, az] = R(1, a), [bx, bz] = R(1, b), na = fl ? (a + b) / 2 : a, nb = fl ? na : b;
        const n0 = V(Math.cos(na) * sl.x, sl.y, Math.sin(na) * sl.x), n1 = V(Math.cos(nb) * sl.x, sl.y, Math.sin(nb) * sl.x);
        const A = V(x + ax * r0, y + y0, z + az * r0), B = V(x + bx * r0, y + y0, z + bz * r0), C = V(x + bx * r1, y + y1, z + bz * r1), D = V(x + ax * r1, y + y1, z + az * r1);
        if (r0 > 1e-4) { this.v(A, n0); this.v(C, n1); this.v(B, n1); } if (r1 > 1e-4) { this.v(A, n0); this.v(D, n0); this.v(C, n1); } } }
    return this;
  }
  cyl(x, y, z, r0, r1, h, seg = 10, caps = true) { const p = [[r0, 0], [r1, h]]; if (caps) { p.unshift([0, 0]); p.push([0, h]); } return this.lathe(x, y, z, p, seg); }
  /** sweep a round section along points; r is a number or (t)=>radius */
  tube(pts, r, seg = 6, o = {}) {
    const n = pts.length, rf = typeof r === 'function' ? r : () => r, F = []; let up = V(0, 1, 0);
    for (let i = 0; i < n; i++) { const t = V().subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); if (Math.abs(t.dot(up)) > .98) up = V(1, 0, 0); const s = V().crossVectors(t, up).normalize(), u = V().crossVectors(s, t).normalize(); up = u.clone(); F.push([s, u, rf(i / (n - 1))]); }
    const pt = (i, a) => { const [s, u, q] = F[i], c = Math.cos(a), d = Math.sin(a) * (o.flatten || 1), dn = s.clone().multiplyScalar(c).addScaledVector(u, d); return [pts[i].clone().addScaledVector(dn, q), dn.normalize()]; };
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = j / seg * 6.28319, b = (j + 1) / seg * 6.28319, [A, na] = pt(i, a), [B, nb] = pt(i, b), [C, nc] = pt(i + 1, b), [D, nd] = pt(i + 1, a); this.v(A, na); this.v(B, nb); this.v(C, nc); this.v(A, na); this.v(C, nc); this.v(D, nd); }
    return this;
  }
  /** parametric surface fn(u,v)->Vector3, smooth normals; two = also emit the underside */
  surf(fn, nu, nv, o = {}) {
    const P = [], N = [], e = 1e-3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv; P.push(fn(u, v)); const du = V().subVectors(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), dv = V().subVectors(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e))); N.push(V().crossVectors(dv, du).normalize().multiplyScalar(o.flip ? -1 : 1)); }
    const k = (i, j) => i * (nv + 1) + j, e2 = (a, b, c, s, y) => { for (const q of s > 0 ? [a, b, c] : [a, c, b]) this.v(y ? P[q].clone().addScaledVector(N[q], -y) : P[q], s > 0 ? N[q] : N[q].clone().negate()); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = k(i, j), b = k(i, j + 1), c = k(i + 1, j + 1), d = k(i + 1, j), s = o.flip ? -1 : 1, F = (p, q, r, side, y) => { const idx = (side > 0) === (s > 0) ? [p, q, r] : [p, r, q]; for (const w of idx) this.v(y ? P[w].clone().addScaledVector(N[w], -y) : P[w], side > 0 ? N[w] : N[w].clone().negate()); }; F(a, b, c, 1); F(a, c, d, 1); if (o.two) { F(a, b, c, -1, o.two); F(a, c, d, -1, o.two); } }
    return this;
  }
  sphere(x, y, z, r, seg = 10, sy = 1) { const p = []; for (let i = 0; i <= seg / 2; i++) { const a = -Math.PI / 2 + i / (seg / 2) * Math.PI; p.push([Math.cos(a) * r, Math.sin(a) * r * sy]); } return this.lathe(x, y, z, p, seg); }
  get empty() { return !this.p.length; }
  build() { const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aMat', this.m, 2); if (this.t.length) f('aTile', this.t, 3); g.computeBoundingSphere(); return g; }
}
export { V };
