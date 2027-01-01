// Everything heard on the path, made from noise and a few plucked strings.
const SC = [0, 2, 5, 7, 9]; // open five-note scale
export class Sound {
  constructor() { this.v = .8; this.t = 0; this.nextK = 4; this.nextB = 3; }
  volume(v) { this.v = v; if (this.out) this.out.gain.setTargetAtTime(v, this.ac.currentTime, .1); }
  start() {
    if (this.ac) { this.ac.resume?.(); return; } try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const A = this.ac, sr = A.sampleRate; this.out = A.createGain(); this.out.gain.value = this.v; const lim = A.createDynamicsCompressor(); this.out.connect(lim); lim.connect(A.destination);
    const nb = this.nb = A.createBuffer(1, sr * 4, sr), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const ir = A.createBuffer(2, sr * 2.2, sr); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.4; } this.rev = A.createConvolver(); this.rev.buffer = ir; const rg = A.createGain(); rg.gain.value = .22; this.rev.connect(rg); rg.connect(this.out);
    const bed = (type, f, q) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.out); s.start(0, Math.random() * 3); return { g: g.gain, f: b.frequency }; };
    this.wind = bed('lowpass', 420, .3); this.brook = bed('bandpass', 1500, .7); this.roar = bed('lowpass', 700, .2); this.hiss = bed('highpass', 2600, .2); document.addEventListener('visibilitychange', () => document.hidden ? A.suspend() : A.resume());
  }
  env(g, a, d, wet = 1) { const A = this.ac, t = A.currentTime, e = A.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + a + d); e.connect(this.out); if (wet) e.connect(this.rev); return e; }
  burst(f, q, g, d, type = 'bandpass') { const A = this.ac; if (!A) return; const s = A.createBufferSource(), b = A.createBiquadFilter(); s.buffer = this.nb; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(this.env(g, .003, d, 0)); s.start(A.currentTime, Math.random() * 3, d + .1); }
  tone(type, f, g, a, d, to) { const A = this.ac; if (!A) return; const o = A.createOscillator(), t = A.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.connect(this.env(g, a, d)); o.start(t); o.stop(t + a + d + .05); }
  pluck(m, g) { const A = this.ac; if (!A) return; const f = 440 * 2 ** ((m - 69) / 12), sr = A.sampleRate, N = Math.round(sr / f), n = sr * 2.4 | 0, b = A.createBuffer(1, n, sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = i <= N ? (Math.random() * 2 - 1) * .7 : (d[i - N] + d[i - N - 1]) * .4985; const s = A.createBufferSource(); s.buffer = b; s.connect(this.env(g, .002, 2.2)); s.start(); }
  step(wood, run, left) { if (!this.ac) return; const k = run ? 1.25 : 1; if (wood) { this.tone('sine', left ? 150 : 135, .16 * k, .002, .10, 80); this.burst(900, 1, .10 * k, .05); } else { this.burst(left ? 1700 : 1450, .8, .075 * k, .055); this.burst(380, 1, .16 * k, .06); } if (left) { this.tone('sine', 3150, .010, .002, .5); this.tone('sine', 4720, .005, .002, .35); } }
  chime(n) { [0, 2, 4].forEach((k, i) => setTimeout(() => this.pluck(62 + 12 * ((n + k) / 5 | 0) + SC[(n + k) % 5], .20), i * 130)); }
  caw() { if (!this.ac) return; for (const k of [0, 260]) setTimeout(() => { this.tone('sawtooth', 620, .030, .02, .16, 470); this.burst(1500, 2.5, .07, .15); }, k); }
  chatter() { if (!this.ac) return; for (let k = 0; k < 6; k++) setTimeout(() => { this.tone('square', 1900 - (k % 2) * 260, .010, .004, .035, 1400); this.burst(2600, 3, .05, .035); }, k * 75); }
  bell() { for (const [f, g, d] of [[147, .20, 5], [296, .11, 3.6], [441, .07, 2.6], [703, .03, 1.4]]) this.tone('sine', f, g, .006, d); }
  dab() { this.burst(520 + Math.random() * 160, 1.2, .16, .05); this.burst(2400, .7, .025, .04); }
  click() { this.burst(3200, 1, .25, .03); setTimeout(() => this.burst(2200, 1, .18, .04), 70); }
  thud(k) { this.tone('sine', 120, .5 * (.4 + k), .003, .22, 52); this.burst(700, .8, .16, .06); }
  page() { this.burst(4200, .5, .10, .22); }
  update(dt, s) {
    if (!this.ac) return; const t = this.ac.currentTime, set = (p, v) => p.setTargetAtTime(v, t, .5); this.t += dt; const fall = Math.max(0, 1 - s.falls / 150) ** 2.6, br = Math.max(0, 1 - s.stream / 26) ** 2; set(this.wind.g, (s.air ?? 1) * .045 + .02 * Math.sin(this.t * .31) + .012 * Math.sin(this.t * .83)); set(this.wind.f, 380 + 160 * Math.sin(this.t * .23)); set(this.brook.g, br * .10); this.brook.f.setTargetAtTime(1300 + 500 * Math.sin(this.t * 5.1) * Math.sin(this.t * 3.3), t, .08); set(this.roar.g, fall * .34); set(this.hiss.g, fall * .05);
    if ((this.nextB -= dt) < 0) { this.nextB = 2.5 + Math.random() * 6; if (s.birds) { const f = 2600 + Math.random() * 1900, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) setTimeout(() => this.tone('sine', f * (1 + (i % 2) * .12), .012, .015, .09, f * (.86 + Math.random() * .3)), i * 120); } }
    if ((this.nextK -= dt) < 0) { this.nextK = 3.2 + Math.random() * 4.5; const b = [50, 57, 62, 64, 67, 69, 74], k = Math.random() * b.length | 0; this.pluck(b[k], .10); if (Math.random() < .5) setTimeout(() => this.pluck(b[(k + 2) % b.length], .07), 420); }
  }
}
