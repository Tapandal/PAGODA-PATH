// Follow camera with free orbit, exact sight-line framing for the moon gate, and authored moves for arrivals and endings.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z), D = Math.PI / 180, ease = t => t * t * t * (t * (t * 6 - 15) + 10);
export class Camera {
  constructor() { this.cam = new T.PerspectiveCamera(40, 1, .3, 900); this.yaw = .5; this.pitch = 21 * D; this.dist = 12.5; this.yawV = 0; this.look = V(0, 0, 0); this.eye = V(0, 0, 0); this.shot = null; this.shake = 0; this.zoom = 1; }
  /** pure function of target and yaw, so puzzle geometry can be built around the same viewpoint */
  static frame(p, yaw, pitch = 21 * D, dist = 15) { const look = V(p.x, p.y + 1.7, p.z), c = Math.cos(pitch); return { look, eye: V(look.x + Math.sin(yaw) * c * dist, look.y + Math.sin(pitch) * dist, look.z + Math.cos(yaw) * c * dist) }; }
  play(shot) { this.shot = { t: 0, ...shot }; }
  snap(sim) { this.fol = V(sim.pos.x, sim.pos.y, sim.pos.z); }
  update(dt, sim, sight) {
    const P = V(sim.pos.x, sim.pos.y, sim.pos.z); if (!this.fol) this.snap(sim); if (sim.mode === 'fall') P.y = this.fol.y; const lead = V(sim.vel.x, 0, sim.vel.z).multiplyScalar(.28); this.fol.lerp(P.add(lead), 1 - Math.exp(-dt * 4.2)); this.yaw += this.yawV * dt; this.yawV *= Math.exp(-dt * 7);
    const pr = this.cam.aspect < 1 ? 1.35 : 1, f = sight ? Camera.frame(V(sight.x, sight.y, sight.z), this.yaw) : Camera.frame(this.fol, this.yaw, this.pitch, this.dist * this.zoom * pr); this.sK = (this.sK ?? 0) + ((sight ? 1 : 0) - (this.sK ?? 0)) * (1 - Math.exp(-dt * 5)); if (sight && this.sK > .97) { this.eye.copy(f.eye); this.look.copy(f.look); } else { const k = sight ? 1 - Math.exp(-dt * 7) : this.sK > .02 ? 1 - Math.exp(-dt * 6) : 1; this.eye.lerp(f.eye, k); this.look.lerp(f.look, k); }
    let eye = this.eye, look = this.look, cine = 0; if (this.shot) { const s = this.shot; s.t += dt; const u = Math.min(1, s.t / s.dur), k = ease(u); const a = s.fn(k, u); if (s.to === 'player') { const b = Math.max(ease(Math.max(0, (u - .45) / .55)), s.from ? 1 - ease(Math.min(1, s.t / 1.3)) : 0); eye = a.eye.lerp(this.eye, b); look = a.look.lerp(this.look, b); cine = 1 - b; } else { const b = s.from ? ease(Math.min(1, s.t / 1.6)) : 1; eye = this.eye.clone().lerp(a.eye, b); look = this.look.clone().lerp(a.look, b); cine = b; } if (u >= 1 && !s.hold) { const done = s.done; this.shot = null; done?.(); } }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); const q = this.shake * .05, t = sim.t * 38; eye = eye.clone().add(V(Math.sin(t) * q, Math.sin(t * 1.3) * q, 0)); }
    this.cam.position.copy(eye); this.cam.lookAt(look); this.cam.updateMatrixWorld(); return cine;
  }
}
