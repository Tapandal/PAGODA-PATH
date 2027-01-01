// Everything heard on the path, made from noise and a few plucked strings.
import { Music } from './music.js';
const SC = [0, 2, 5, 7, 9]; // open five-note scale
export class Sound {
  constructor() { this.v = .8; this.mv = .8; this.tune = 'songyue'; this.t = 0; this.nextK = 4; this.nextB = 3; }
  volume(v) { this.v = v; if (this.out) this.out.gain.setTargetAtTime(v, this.ac.currentTime, .1); }
  musicVolume(v) { this.mv = v; this.music?.volume(v); }
  play(id, rate = 1) { this.tune = id; this.rate = rate; this.music?.play(id, rate); }
  layers(n) { this.lay = n; this.music?.layers(n); }
  feather(i) { if (this.ac) this.music.string(this.ac.currentTime, [74, 76, 78, 81, 83, 86, 88, 90, 93, 95][Math.min(9, i)], 1, .34); }
  rise(n) { if (!this.ac) return; const t = this.ac.currentTime; [0, 1, 2].forEach(k => this.music.string(t + k * .07, [74, 78, 81, 86, 90, 93][Math.min(5, n + k - 1)] || 74, 1, .4)); }
  swish() { if (this.ac) this.burst(1900, .8, .16, .13); }
  hop() { if (this.ac) { this.tone('sine', 420, .10, .004, .13, 760); this.burst(1200, .8, .10, .06); } }
  pop() { if (this.ac) { this.burst(900, 1, .3, .07); this.tone('triangle', 520, .08, .004, .12, 820); } }
  gust() { if (this.ac) { for (const [f, d] of [[700, 1.1], [1500, .8], [2600, .6]]) this.burst(f, .8, .22, d); [0, 1, 2, 3, 4, 5].forEach(k => setTimeout(() => this.feather(k + 2), k * 70)); } }
  /** Phones only let sound begin inside a tap, and may stop it again after a call, a lock or a trip to another app. So every tap checks. */
  unlock() {
    if (this.bound) return; this.bound = true; const go = () => { if (!document.hidden) this.start(); }; for (const e of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(e, go, { capture: true, passive: true });
  }
  /** iPhones treat web sound as a ringtone, so the silent switch mutes it. Ask to be treated as music. */
  asMedia() {
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch { /* older phone */ }
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return;
    try { const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); const a = this.quiet = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); a.loop = true; a.playsInline = true; a.play().catch(() => {}); } catch { /* sound still works with the switch on ring */ }
  }
  start() {
    if (this.ac) { if (this.ac.state !== 'running') { this.ac.resume?.().catch?.(() => {}); this.quiet?.play().catch(() => {}); } return; } this.asMedia(); try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } this.ac.resume?.().catch?.(() => {}); this.build(); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.ac.suspend(); this.quiet?.pause(); } else { this.ac.resume().catch(() => {}); this.quiet?.play().catch(() => {}); } });
  }
  build() {
    const A = this.ac, sr = A.sampleRate; this.out = A.createGain(); this.out.gain.value = this.v; const lim = A.createDynamicsCompressor(); this.out.connect(lim); lim.connect(A.destination);
    const nb = this.nb = A.createBuffer(1, sr * 4, sr), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const ir = A.createBuffer(2, sr * 2.2, sr); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.4; } this.rev = A.createConvolver(); this.rev.buffer = ir; const rg = A.createGain(); rg.gain.value = .22; this.rev.connect(rg); rg.connect(this.out);
    const bed = (type, f, q) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.out); s.start(0, Math.random() * 3); return { g: g.gain, f: b.frequency }; };
    this.wind = bed('lowpass', 420, .3); this.brook = bed('bandpass', 1500, .7); this.roar = bed('lowpass', 700, .2); this.hiss = bed('highpass', 2600, .2); this.music = new Music(A, this.out, this.rev, nb); this.music.volume(this.mv); this.music.play(this.tune, this.rate || 1); this.music.layers(this.lay ?? null); clearInterval(this.beat); this.beat = setInterval(() => this.music.tick(), 180);
  }
  env(g, a, d, wet = 1) { const A = this.ac, t = A.currentTime, e = A.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + a + d); e.connect(this.out); if (wet) e.connect(this.rev); return e; }
  burst(f, q, g, d, type = 'bandpass') { const A = this.ac; if (!A) return; const s = A.createBufferSource(), b = A.createBiquadFilter(); s.buffer = this.nb; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(this.env(g, .003, d, 0)); s.start(A.currentTime, Math.random() * 3, d + .1); }
  tone(type, f, g, a, d, to) { const A = this.ac; if (!A) return; const o = A.createOscillator(), t = A.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.connect(this.env(g, a, d)); o.start(t); o.stop(t + a + d + .05); }
  pluck(m, g) { const A = this.ac; if (!A) return; const f = 440 * 2 ** ((m - 69) / 12), sr = A.sampleRate, N = Math.round(sr / f), n = sr * 2.4 | 0, b = A.createBuffer(1, n, sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = i <= N ? (Math.random() * 2 - 1) * .7 : (d[i - N] + d[i - N - 1]) * .4985; const s = A.createBufferSource(); s.buffer = b; s.connect(this.env(g, .002, 2.2)); s.start(); }
  step(wood, run, left) { if (!this.ac) return; const k = run ? 1.25 : 1; if (wood) { this.tone('sine', left ? 150 : 135, .16 * k, .002, .10, 80); this.burst(900, 1, .22 * k, .05); } else { this.burst(left ? 1700 : 1450, .8, .15 * k, .055); this.burst(520, 1, .22 * k, .06); } if (left) { this.tone('sine', 3150, .010, .002, .5); this.tone('sine', 4720, .005, .002, .35); } }
  chime(n) { [0, 2, 4].forEach((k, i) => setTimeout(() => this.pluck(62 + 12 * ((n + k) / 5 | 0) + SC[(n + k) % 5], .20), i * 130)); }
  caw() { if (!this.ac) return; for (const k of [0, 260]) setTimeout(() => { this.tone('sawtooth', 620, .07, .02, .16, 470); this.burst(1500, 2.5, .07, .15); }, k); }
  chatter() { if (!this.ac) return; for (let k = 0; k < 6; k++) setTimeout(() => { this.tone('square', 1900 - (k % 2) * 260, .03, .004, .035, 1400); this.burst(2600, 3, .05, .035); }, k * 75); }
  bell() { for (const [f, g, d] of [[147, .20, 5], [296, .11, 3.6], [441, .07, 2.6], [703, .03, 1.4]]) this.tone('sine', f, g, .006, d); }
  dab() { this.burst(520 + Math.random() * 160, 1.2, .16, .05); this.burst(2400, .7, .025, .04); }
  click() { this.burst(3200, 1, .25, .03); setTimeout(() => this.burst(2200, 1, .18, .04), 70); }
  thud(k) { this.tone('sine', 120, .5 * (.4 + k), .003, .22, 52); this.burst(700, .8, .16, .06); }
  page() { this.burst(4200, .5, .10, .22); }
  update(dt, s) {
    if (!this.ac) return; const t = this.ac.currentTime, set = (p, v) => p.setTargetAtTime(v, t, .5); this.t += dt; const fall = Math.max(0, 1 - s.falls / 150) ** 2.6, br = Math.max(0, 1 - s.stream / 26) ** 2; set(this.wind.g, (s.air ?? 1) * .045 + .02 * Math.sin(this.t * .31) + .012 * Math.sin(this.t * .83)); set(this.wind.f, 380 + 160 * Math.sin(this.t * .23)); set(this.brook.g, br * .2); this.brook.f.setTargetAtTime(1300 + 500 * Math.sin(this.t * 5.1) * Math.sin(this.t * 3.3), t, .08); set(this.roar.g, fall * .34); set(this.hiss.g, fall * .05);
    if ((this.nextB -= dt) < 0) { this.nextB = 2.5 + Math.random() * 6; if (s.birds) { const f = 2600 + Math.random() * 1900, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) setTimeout(() => this.tone('sine', f * (1 + (i % 2) * .12), .03, .015, .09, f * (.86 + Math.random() * .3)), i * 120); } }

  }
}
