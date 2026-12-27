// Music and sound, all synthesised. The instruments and the four island songs come from the original Pagoda Path;
// here the backing band grows as lanterns are lit, and matching a ring of light plays the next phrase of the melody.
import { SONGS } from './songs.js';
const S = { AC: null, music: .8, sfx: .9 }; let bus, wet, master, room, tune = null, mus, fx, noiseB, koto_ = {}, I, SPB = .6, t0 = 0, half = 0, layer = 0, world = 0, on = false, amb = {};
const hz = m => 440 * 2 ** ((m - 69) / 12), midi = d => 62 + 12 * Math.floor(d / 5) + I.scale[((d % 5) + 5) % 5];
const at = b => Math.max(S.AC.currentTime + .003, t0 + b * SPB);
function env(t, g, a, d, rev = 1, dst = mus) { const e = S.AC.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + a + d); e.connect(dst); if (rev) { const w = S.AC.createGain(); w.gain.value = dst === mus ? S.music : S.sfx; e.connect(w); w.connect(wet); } return e; }
function osc(type, f, t, len, dst) { const o = S.AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(dst); o.start(t); o.stop(t + len + .05); return o; }
function noise(t, g, d, f, dst = mus, q = 1, rev = 0) { const s = S.AC.createBufferSource(), b = S.AC.createBiquadFilter(); s.buffer = noiseB; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(env(t, g, .002, d, rev, dst)); s.start(t, Math.random() * 2, d + .2); return b; }
function koto(m, t, g, dst) { const AC = S.AC; if (!koto_[m]) { const sr = AC.sampleRate, n = sr * 1.7 | 0, N = Math.round(sr / hz(m)), b = AC.createBuffer(1, n, sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = i < N ? (Math.random() * 2 - 1) * (i < N * .5 ? 1 : .6) : (d[i - N] * .52 + (i > N ? d[i - N - 1] : 0) * .48) * .996; koto_[m] = b; } const s = AC.createBufferSource(); s.buffer = koto_[m]; s.playbackRate.value = hz(m) * (Math.round(AC.sampleRate / hz(m)) + .48) / AC.sampleRate; s.connect(env(t, g, .002, 1.6, 1, dst)); s.start(t); }
function bell(m, t, g, dst) { const f = hz(m); osc('sine', f, t, 1.8, env(t, g, .003, 1.7, 1, dst)); osc('sine', f * 2.76, t, .6, env(t, g * .35, .002, .5, 1, dst)); osc('sine', f * 5.4, t, .2, env(t, g * .12, .001, .15, 1, dst)); }
function taiko(t, g, f = 74, dst) { const o = osc('sine', f * 1.9, t, .55, env(t, g, .002, .5, 1, dst)); o.frequency.exponentialRampToValueAtTime(f, t + .07); noise(t, g * .25, .05, 700, dst); }
function flute(m, t, len, g) { const e = env(t, g, .09, len), o = osc('triangle', hz(m), t, len + .1, e), v = S.AC.createOscillator(), vg = S.AC.createGain(); v.frequency.value = 5.2; vg.gain.value = hz(m) * .008; v.connect(vg); vg.connect(o.frequency); v.start(t + .15); v.stop(t + len + .1); }
function bronze(m, t, g, d = 1.5) { const f = hz(m), e = env(t, g * .6, .002, d); osc('sine', f, t, d, e); osc('sine', f + 5.5, t, d, e); osc('sine', f * 2.72, t, .35, env(t, g * .28, .001, .3)); }
function bamboo(m, t, g) { const f = hz(m); osc('sine', f, t, .42, env(t, g, .002, .38)); osc('sine', f * 3.93, t, .1, env(t, g * .3, .001, .08)); noise(t, g * .25, .02, 1700); }
function gong(t, g, f = 73.4) { const e = env(t, g, .006, 4); osc('sine', f, t, 4, e); osc('sine', f * 1.012, t, 4, e); osc('sine', f * 2.02, t, 2.4, env(t, g * .3, .004, 2.2)); }
function hand(t, g, hi) { const o = osc('sine', hi ? 360 : 170, t, .2, env(t, g, .001, hi ? .1 : .18)); o.frequency.exponentialRampToValueAtTime(hi ? 250 : 98, t + .09); noise(t, g * .35, .03, hi ? 2300 : 800); }
function pad(ms, t, len, g) { for (const m of ms) { const e = env(t, g, len * .35, len * .85); osc('triangle', hz(m) * 1.003, t, len * 1.2, e); osc('sine', hz(m) * .997, t, len * 1.2, e); } }
function bow(m, t, len, g) { for (const v of [1.003, .997]) { const f = S.AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(2600, hz(m) * 3.2); f.connect(env(t, g, .05, len)); osc('sawtooth', hz(m) * v, t, len + .1, f); } }
function glass(m, t, g, d = 1.2) { const e = env(t, g, .004, d); osc('sine', hz(m), t, d, e); osc('triangle', hz(m) * 2.001, t, d * .5, env(t, g * .25, .003, d * .4)); osc('sine', hz(m) * 1.5, t + SPB * .75, d * .6, env(t + SPB * .75, g * .22, .004, d * .6)); }
const strum = (m, t, g) => { koto(m, t, g); koto(m, t + .018, g * .55); koto(m + 12, t + .006, g * .22); };

// a fifth song for the Glass Loom: slow lydian threads
const LOOM = { bpm: 88, kind: 'loom', scale: [0, 2, 4, 7, 9], chord: { G: [43, 59, 62, 66], E: [52, 59, 62, 67], C: [48, 55, 59, 64], D: [50, 57, 61, 66] }, harm: 'GGEECCDDGGEECCDDCCGGEEDDCCGGCCDD', tune: SONGS.shikoku.tune };
const WORLDS = [SONGS.shikoku, LOOM, SONGS.lanka, SONGS.bali, SONGS.iceland];
function backing(h) { // one half-beat of accompaniment
  const L = layer, slot = ((h >> 2) + (tune ? 30 : 0)) % 32, c = I.chord[I.harm[slot]], t = at(h / 2), s = h % 8, k = I.kind;
  if (s % 4 === 0) pad(c.slice(1), t, SPB * 2.4, [.020, .024, .026, .030, .034][Math.min(4, L)]);
  if (k === 'japan') { if (h % 2 === 0) koto(c[[1, 2, 3, 2][s >> 1]], t, .085); if (L > 0) { if (s === 0) taiko(t, .30); if (s === 5) taiko(t, .15, 92); } if (L > 1 && (s === 0 || s === 3)) osc('triangle', hz(c[0]), t, .6, env(t, .16, .008, .55, 0)); if (L > 2) koto(c[[0, 2, 1, 2, 3, 2, 1, 2][s]] + 12, t, .055); }
  else if (k === 'loom') { glass(c[[1, 2, 3, 2, 1, 3, 2, 3][s]] + 12, t, .045); if (L > 0 && s % 4 === 0) osc('sine', hz(c[0]), t, SPB * 1.8, env(t, .15, .02, SPB * 1.8, 0)); if (L > 1) glass(c[[3, 1, 2, 3, 2, 1, 3, 1][s]] + 24, t + SPB / 4, .020, .6); if (L > 2) noise(t, s % 2 ? .02 : .008, .03, 7200); }
  else if (k === 'lanka') { const b = h >> 1, x = SPB / 3; if (h % 2) return; strum(c[1 + b % 2], t, .10); if (L > 0) { hand(t, b % 2 ? .18 : .32, 0); hand(t + 2 * x, .20, 1); if (b % 2) hand(t + x, .15, 1); } if (L > 1) osc('triangle', hz(c[0]), t, .4, env(t, .17, .006, .34, 0)); if (L > 2) for (const j of [0, 1, 2]) strum(c[1 + (b * 3 + j) % 3] + 12, t + j * x, .045); }
  else if (k === 'bali') { if (h % 16 === 0) gong(t, .30); if (h % 4 === 0) bronze(c[0] + 12, t, .11, 2); if (h % 2 === 0) bamboo(c[[1, 2, 3, 2][(h >> 1) % 4]] + 12, t, .08); if (L > 0) { const g = [.28, .12, 0, .16, .20, .10, .24, .16][s]; if (g) hand(t, g, s % 2); } if (L > 1 && s % 4 === 0) osc('triangle', hz(c[0]), t, .5, env(t, .14, .006, .42, 0)); if (L > 2) for (const j of [0, 1]) bronze(midi([5, 7, 8, 7, 5, 8, 7, 8][(h * 2 + j) % 8]), t + j * SPB / 4, .045, .24); }
  else { if (h % 2 === 0) bell(c[[1, 2, 3, 2][s >> 1]] + 12, t, .045); if (L > 0 && s === 0) { taiko(t, .32, 58); taiko(t + SPB * .36, .20, 52); } if (L > 1 && s % 4 === 0) bow(c[0], t, SPB * 2, .045); if (L > 2) koto(c[[1, 2, 3, 2, 1, 3, 2, 3][s]] + 12, t, .08); }
}
/** One wave is one bar: two short phrases. b is the beat it starts on. */
function phrase(k, perfect, w, b = Math.ceil((S.AC.currentTime - t0) / SPB * 2) / 2) { for (const h of [0, 1]) half2(k, perfect, w * 2 + h, b + h * 2); }
function half2(k, perfect, i, b) { const N = I.tune[i % 32], c = tune ? I.chord[I.harm[i % 32]] : I.chord[I.harm[((Math.floor(b / 2) % 32) + 32) % 32]]; N.forEach(([o, d], j) => { const t = at(b + o), m = midi(d), a = j ? 1 : 1.12, K = I.kind; if (K === 'bali') k ? (bamboo(m, t, .4 * a), bronze(m + 12, t, .06, .7)) : bronze(m, t, .32 * a, 1.1); else if (K === 'lanka') k ? (bell(m + 12, t, .12 * a), bell(m, t, .14 * a)) : strum(m, t, .45 * a); else if (K === 'iceland') k ? (bell(m + 12, t, .16), bell(m, t, .10)) : (bow(m, t, SPB, .09), koto(m, t, .2)); else if (K === 'loom') k ? glass(m + 12, t, .16) : (glass(m, t, .2), koto(m, t, .22)); else k ? (bell(m, t, .22 * a), bell(m + 12, t, .04)) : (koto(m, t, .5 * a), koto(m - 12, t, .2)); if (perfect) { flute(m, t, SPB * ((N[j + 1] ? N[j + 1][0] : 2) - o) * .95, .05); (k ? bell : koto)(midi(d - 2), t, k ? .1 : .24); } }); if (perfect) c.slice(1).forEach((m, j) => koto(m + 12, at(b) + j * .03, .13)); }
/** Mixer and room. `raw` leaves out the compressor, for sections that are mixed together later. */
function graph(raw) { const AC = S.AC, n = AC.sampleRate * 2.6 | 0; bus = AC.createGain(); master = AC.createGain(); if (raw) bus.connect(master); else { const cp = AC.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; bus.connect(cp); cp.connect(master); } master.connect(AC.destination); master.gain.value = raw ? 1 : .75; mus = AC.createGain(); fx = AC.createGain(); mus.connect(bus); fx.connect(bus);
  if (!room || room.sampleRate !== AC.sampleRate) { room = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; } noiseB = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  wet = AC.createConvolver(); wet.buffer = room; const wg = AC.createGain(); wg.gain.value = .34; wet.connect(wg); wg.connect(bus); }
function finale(t) { pad([50, 57, 62, 66, 69, 74], t, 4.5, .05); [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => { bell(m, t + i * .1, .14); koto(m, t + i * .1, .25); }); gong(t, .35); taiko(t, .4, 55); }
/* ------------------------------------------------ the player's own tune ------------------------------------------------ */
// Two bars of introduction, one bar for each wave that reached the player, then a closing chord. Missed waves stay as gaps.
const LEAD = 4, ends = song => LEAD + song.length * 4, grow = (b, song) => Math.max(0, Math.min(4, 1 + Math.floor((b - LEAD) / (song.length * 4) * 4)));
function ambient(name, type, f, q, g) { const AC = S.AC, s = AC.createBufferSource(), b = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = 0; s.connect(b); b.connect(a); a.connect(fx); s.start(0, Math.random() * 2); amb[name] = { a, b, g }; }
export const audio = {
  S,
  start() { if (S.AC) { if (S.AC.state !== 'running') S.AC.resume(); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return; let AC; try { AC = S.AC = new K(); } catch { return; } try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
    graph();
    ambient('air', 'bandpass', 420, .6, .035); ambient('high', 'bandpass', 2400, .7, .007); ambient('rain', 'highpass', 1800, .3, .05); ambient('water', 'bandpass', 900, .5, .022); ambient('gust', 'bandpass', 620, 1.1, .16); this.volume(); I ??= WORLDS[0]; if (on) this.restart(); AC.resume(); },
  volume(m = S.music, s = S.sfx) { S.music = m; S.sfx = s; if (!S.AC) return; mus.gain.setTargetAtTime(m * .85, S.AC.currentTime, .05); fx.gain.setTargetAtTime(s, S.AC.currentTime, .05); },
  world(w) { world = w; I = WORLDS[w]; on = true; layer = 0; tune = null; if (S.AC) this.restart(); },
  restart() { SPB = 60 / I.bpm; t0 = S.AC.currentTime + .4; half = 0; },
  layer(n) { layer = n; },
  suspend(p) { if (S.AC) p ? S.AC.suspend() : S.AC.resume(); },
  /** Position in the music in beats, or null while there is nothing to follow. */
  beat() { return S.AC && S.AC.state === 'running' && on && !tune ? (S.AC.currentTime - t0) / SPB : null; },
  /** Plays the finished tune. onBar(i) reports the bar being heard, -1 when it is over. */
  playTune(song, onBar) { this.start(); if (!S.AC) return false; tune = { song, onBar, next: 0, seen: -1 }; this.restart(); return true; },
  stopTune() { if (!tune) return; const f = tune.onBar; tune = null; layer = 3; this.restart(); f?.(-1); },
  get playing() { return !!tune; },
  /** Renders the tune to audio, much faster than real time. Short sections are drawn separately and laid over each other. */
  async render(song, w, step) {
    const R = 44100, K = window.OfflineAudioContext || window.webkitOfflineAudioContext, J = WORLDS[w], spb = 60 / J.bpm, last = ends(song), len = last * spb + 5, mix = [0, 1].map(() => new Float32Array(Math.ceil(len * R))), strings = {}; let hall = null, hiss = null;
    const offline = (sec, fill) => { const c = new K(2, Math.ceil(sec * R), R), old = [S.AC, S.music, S.sfx, bus, wet, master, room, noiseB, mus, fx, koto_, I, SPB, t0, layer, tune]; try { S.AC = c; S.music = .9; I = J; SPB = spb; koto_ = strings; room = hall; noiseB = hiss; tune = { song }; fill(); hall = room; hiss = noiseB; } finally { [S.AC, S.music, S.sfx, bus, wet, master, room, noiseB, mus, fx, koto_, I, SPB, t0, layer, tune] = old; } return c.startRendering(); };
    for (let a = 0; a <= last; a += 4) {
      step?.(a / last * .6); const part = await offline(4 * spb + 4.6, () => { t0 = -a * spb; graph(true); for (let h = a * 2; h < (a + 4) * 2 && h < last * 2; h++) { layer = grow(h / 2, song); backing(h); } const n = song[(a - LEAD) / 4]; if (n) phrase(n.k, n.p, (a - LEAD) / 4, a); if (a === last) finale(at(last)); });
      const o = Math.round(a * spb * R); mix.forEach((m, c) => { const d = part.getChannelData(c); for (let i = 0, n = Math.min(d.length, m.length - o); i < n; i++) m[o + i] += d[i]; });
    }
    return offline(len, () => { graph(); master.gain.setValueAtTime(.7, 0); master.gain.setValueAtTime(.7, len - 2.5); master.gain.linearRampToValueAtTime(0, len - .05); const b = S.AC.createBuffer(2, mix[0].length, R); mix.forEach((m, c) => b.getChannelData(c).set(m)); const s = S.AC.createBufferSource(); s.buffer = b; s.connect(bus); s.start(0); });
  },
  update(sim, st) { if (!S.AC || S.AC.state !== 'running') return;
    if (tune) { const T = tune, b = (S.AC.currentTime - t0) / SPB, end = ends(T.song); while (half / 2 < b + .35 && half < end * 2) { layer = grow(half / 2, T.song); backing(half++); } while (T.next < T.song.length && LEAD + T.next * 4 < b + .35) { const n = T.song[T.next]; if (n) phrase(n.k, n.p, T.next, LEAD + T.next * 4); T.next++; } if (!T.fin && b > end - .35) { T.fin = 1; finale(at(end)); } const i = Math.floor((b - LEAD) / 4); if (i !== T.seen && i >= 0 && i < T.song.length) { T.seen = i; T.onBar?.(i); } if (b > end + 5) this.stopTune(); }
    else if (on) { const b = (S.AC.currentTime - t0) / SPB; if (b * 2 - half > 4) half = Math.ceil(b * 2); while (half / 2 < b + .35) backing(half++); } const T = S.AC.currentTime, set = (k, v) => amb[k].a.gain.setTargetAtTime(v * amb[k].g, T, .25); set('air', 1 + .5 * Math.sin(T * .3)); set('high', 1); set('rain', st?.rainK || 0); set('water', st ? Math.min(1, st.pools.length * .5 + st.falls.length * .25) : 0); set('gust', sim?.gust.length ? Math.max(...sim.gust) : 0); },
  step(run) { if (!S.AC) return; const t = S.AC.currentTime, f = [[900, 260], [2100, 700], [1100, 330], [700, 200], [1700, 520]][world]; noise(t, .045 + .02 * run, .05, f[0] * (.85 + Math.random() * .3), fx, 1.4); noise(t + .008, .06, .07, f[1] * (.85 + Math.random() * .3), fx, 1); },
  sfx(e, sim) { if (!S.AC || !I) return; const t = S.AC.currentTime + .005, c = Object.values(I.chord)[0]; switch (e.type) {
    case 'colour': noise(t, .10, .12, e.colour ? 3200 : 1500, fx, 2, 1); glass(e.colour ? 81 : 74, t, .10, .5); break;
    case 'use': noise(t, .22, .06, 1100, fx); noise(t + .09, .18, .09, 420, fx); if (e.u.kind === 'bell' || e.u.kind === 'season') { bronze(50, t, .5, 3.6); bronze(57, t + .02, .25, 3); } else taiko(t + .05, .18, 110, fx); break;
    case 'shift': { const b = noise(t, .22, 1.7, 130, fx, .8, 1); b.frequency.linearRampToValueAtTime(210, t + 1.4); noise(t, .06, 1.5, 700, fx, .6); break; }
    case 'settle': taiko(t, .30, 58, fx); noise(t, .16, .12, 300, fx); break;
    case 'touch': phrase(e.k, false, e.i); break; case 'resonance': phrase(e.k, true, e.i); break; case 'miss': noise(t, .05, .3, 380, fx, 1.5, 1); break;
    case 'lantern': c.forEach((m, i) => bell(m + 12, t + i * .13, .15)); noise(t, .08, .5, 900, fx, 1, 1); break;
    case 'open': [0, 4, 7, 12].forEach((m, i) => bell(62 + m, t + .5 + i * .16, .13)); break;
    case 'relic': [5, 7, 9, 10].forEach((d, i) => glass(midi(d) + 12, t + i * .12, .12, 1.6)); break;
    case 'portal': { const b = noise(t, .22, .9, 300, fx, 3, 1); b.frequency.exponentialRampToValueAtTime(2600, t + .7); break; }
    case 'fall': { const o = osc('sine', 520, t, .7, env(t, .12, .01, .7, 1, fx)); o.frequency.exponentialRampToValueAtTime(110, t + .7); break; }
    case 'respawn': glass(74, t, .1); glass(81, t + .1, .08); break;
    case 'goal': finale(t); break;
    case 'gust': noise(t, .05, .9, 900, fx, .7, 1); break; case 'ring': if (sim && I) bell(c[e.k ? 2 : 1] + 12, t, .05); break; } },
  click() { if (S.AC) noise(S.AC.currentTime, .08, .04, 2400, fx, 2); },
};
