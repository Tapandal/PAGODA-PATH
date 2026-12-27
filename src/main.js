import * as T from 'three';
import { Sim } from './core/sim.js';
import { load, LEVELS, WORLDS, IDS, FIRST } from './levels/index.js';
import { makeTextures, makeNoise3D, makeLeaves } from './render/textures.js';
import { U } from './render/materials.js';
import { Pipeline, skyMaterial } from './render/pipeline.js';
import { TIERS, ORDER, lower, least, guess, Governor } from './render/quality.js';
import { Camera } from './render/camera.js';
import { Stage, makeMats } from './world/stage.js';
import { THEMES } from './world/themes.js';
import { Hero } from './world/hero.js';
import { audio } from './audio/audio.js';
import { UI } from './ui/ui.js';
import { nextStep } from './core/hint.js';

const V = (x, y, z) => new T.Vector3(x, y, z), KEY = 'pagoda-path-2', calmOS = matchMedia('(prefers-reduced-motion:reduce)').matches, params = new URLSearchParams(location.search);
const read = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(KEY + k) || '{}') }; } catch { return d; } };
/** What this device has shown it can do. `booting` still set at start-up means the last start never finished. */
const gpu = { cap: 'high', booting: null, proven: false, ...read('-gpu', {}) }, keepGpu = () => { try { localStorage.setItem(KEY + '-gpu', JSON.stringify(gpu)); } catch { /* private mode */ } };
if (gpu.booting && TIERS[gpu.booting]) { gpu.cap = least(gpu.cap, lower(gpu.booting)); gpu.proven = false; gpu.booting = null; keepGpu(); }
addEventListener('pagehide', () => { gpu.booting = null; keepGpu(); }); // leaving during a load is not a crash
class Game {
  constructor(resume = null) {
    this.resumeFrom = resume; this.off = new AbortController(); this.audio = audio; this.opt = read('-opt', { quality: 'auto', music: .8, sfx: .9, volumetrics: true, reflections: true, bloom: true, lens: true, dof: true, calm: calmOS, fastWaves: false, fps: false }); this.save = this.known(read('-save', { done: [], relics: [], at: 0, all: false })); this.ui = new UI(this); this.state = 'boot'; this.keys = new Set(); this.move = { x: 0, z: 0 }; this.run = false; this.gov = new Governor(TIERS[this.tier]?.simple); this.time = 0;
  }
  /** Progress is kept by level name, so adding a level never moves anyone's finished marks. */
  known(s) { const name = s.ids ? i => s.ids[i] : i => FIRST[i], to = i => IDS.indexOf(name(i)), list = a => a.map(to).filter(i => i >= 0); return { ...s, ids: IDS, done: list(s.done), relics: list(s.relics), at: Math.max(0, to(s.at)) }; }
  store() { try { localStorage.setItem(KEY + '-opt', JSON.stringify(this.opt)); localStorage.setItem(KEY + '-save', JSON.stringify(this.save)); } catch { /* private mode */ } }
  async boot() {
    const cv = document.getElementById('view'); this.ui.loading(.03, 'Waking the renderer');
    try { this.ren = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch { return this.noContext(); }
    const r = this.ren; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = true; r.info.autoReset = false; if (params.has('debug')) r.debug.onShaderError = (gl, p, vs, fs) => { console.error('SHADER ' + gl.getProgramInfoLog(p) + '\n' + gl.getShaderInfoLog(vs) + '\n' + gl.getShaderInfoLog(fs)); }; else r.debug.checkShaderErrors = false;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.recover(); });
    this.tier = this.pickTier(params.get('q')); this.gov = new Governor(TIERS[this.tier].simple); gpu.booting = this.tier; keepGpu(); this.scene = new T.Scene(); this.camera = new Camera(); this.pipe = new Pipeline(r, TIERS[this.tier]); this.sky = new T.Mesh(new T.SphereGeometry(500, 32, 20), skyMaterial(false)); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky); this.envScene = new T.Scene(); this.envScene.add(new T.Mesh(new T.SphereGeometry(10, 32, 20), skyMaterial(true))); this.pmrem = new T.PMREMGenerator(r);
    await this.tick(); this.ui.loading(.06, 'Quarrying stone, firing tiles'); await this.tick(); await this.prepare(p => this.ui.loading(.06 + .12 * p, 'Quarrying stone, firing tiles')); this.hero = new Hero(U); this.hero.addTo(this.scene); this.hero.setLite(TIERS[this.tier].simple); this.bind(); this.resize(); this.applyOptions(); const back = this.resumeFrom;
    if (back?.playing) await this.comeBack(back); else if (back) await this.toTitle(true); else if (params.has('level')) await this.play(+params.get('level')); else await this.toTitle(true);
    this.last = performance.now(); setTimeout(() => { if (this.dead) return; gpu.booting = null; keepGpu(); }, 6000);
    this.last = performance.now(); if (!params.has('hold')) requestAnimationFrame(t => this.loop(t));
  }
  tick() { return new Promise((r, no) => setTimeout(() => this.dead ? no(STALE) : r(), 0)); }
  pickTier(forced) { if (TIERS[forced]) return this.resumeFrom ? least(gpu.cap, forced) : forced; const o = this.opt.quality; return least(gpu.cap, o === 'auto' ? least(guess(this.ren), gpu.proven ? 'high' : 'medium') : TIERS[o] ? o : 'medium'); }
  noContext() { const n = (this.resumeFrom?.tries || 0) + 1; if (this.resumeFrom && n < 6) { this.dispose(); setTimeout(() => start({ ...this.resumeFrom, tries: n }), 1500); return; } this.ui.fail(this.resumeFrom ? 'The graphics driver has not come back yet. Close other games or videos, then try again.' : 'This browser has 3D graphics turned off, so the game cannot start. Turn on graphics acceleration in your browser settings, or try another browser.', () => location.reload()); }
  /** The driver dropped us. Build everything again one setting lower and carry on from the same spot. */
  recover() {
    if (this.dead) return; const r = this.resumeFrom, playing = !!this.sim && ['play', 'pause'].includes(this.state), again = { crashes: (r?.crashes || 0) + 1, from: this.tier, playing: playing || !!r?.playing, sim: playing ? this.held || this.sim : r?.sim, level: playing ? this.level.index : r?.level, yaw: playing ? this.camera.yaw : r?.yaw, time: playing ? this.time : r?.time };
    this.dispose(); gpu.cap = least(gpu.cap, lower(this.tier)); gpu.proven = false; gpu.booting = null; keepGpu();
    const say = this.ui.loading.bind(this.ui); this.ui.loading = () => {}; // the abandoned start may still try to report progress
    if (again.crashes > 4) return this.ui.fail('The graphics driver keeps restarting, even on the lightest setting. Close other games or videos, update your graphics driver, then try again.', () => location.reload());
    say(.04, 'Your graphics card needed a rest. Coming back on a lighter setting'); setTimeout(() => start(again), 1600);
  }
  dispose() { this.dead = true; this.off.abort(); this.stage = null; for (const k of ['tA', 'tB', 'tN3', 'tLeaf', 'uShow']) U[k].value = null; }
  async comeBack(b) { this.state = 'load'; await this.build(b.level); if (b.sim) { this.sim = b.sim; this.hero.place(b.sim.pos); this.camera.yaw = b.yaw; this.camera.fol = null; } this.time = b.time || 0; this.state = 'play'; this.audio.world(this.level.world); this.ui.start(this.level); this.ui.open(null); this.refresh(); this.ui.loaded(); }
  refresh() { const c = this.sim.colour; this.ui.tune(this.sim.song); this.ui.progress(this.sim); this.ui.colour(c, '#' + this.heroCol[c].getHexString(), WORLDS[this.level.world].colours[c]); this.hero.setColour(this.heroCol[c]); }
  async prepare(step = () => {}) { const q = TIERS[this.tier]; if (this.texSize !== q.tex) { U.tA.value?.dispose(); U.tB.value?.dispose(); const t = await makeTextures(this.ren, q.tex, p => { step(p); return this.tick(); }); U.tA.value = t.a; U.tB.value = t.b; this.texSize = q.tex; } U.tN3.value ??= makeNoise3D(this.ren); U.tLeaf.value ??= makeLeaves(); if (this.mats) for (const m of Object.values(this.mats)) m.dispose(); this.mats = makeMats(q); this.hero?.setLite(q.simple); }
  get tierName() { return TIERS[this.tier].name; }
  async build(i) {
    this.busy = true; const l = this.level = load(i); this.stage?.dispose(); this.stage = null; const s = this.stage = new Stage(l, { mats: this.mats, q: TIERS[this.tier], pipe: this.pipe, camFor: Camera.frame }); let n = 0; for (const t of s.build()) { this.ui.loading(.2 + .1 * n++, t); await this.tick(); }
    this.sim = new Sim(l, this.opt.fastWaves); this.ui.tune(this.sim.song); this.tell = this.guide = null; this.idle = 0; this.scene.add(s.root); this.hero.place(this.sim.pos); this.hero.root.visible = true; this.hero.pf = this.sim.face; this.camera.yaw = l.yaw * Math.PI / 180; this.camera.fol = null; this.camera.shot = null; this.camera.sK = 0; this.heroCol = [new T.Color(s.th.a), new T.Color(s.th.b)]; this.hero.setColour(this.heroCol[0]); this.ui.colour(l.colour, '#' + this.heroCol[l.colour].getHexString(), WORLDS[l.world].colours[l.colour]); this.ui.progress(this.sim); this.ui.loading(.80, 'Mixing the light'); await this.tick(); await this.compile(); this.ui.loading(.95, 'Opening the gate'); this.frame(1 / 60, true); await this.settle(); this.frame(1 / 60, true); await this.settle(); this.busy = false;
  }
  /** Every shader is compiled in the background before anything is drawn with it. */
  async compile() {
    const P = this.pipe, draw = P.render; P.render = () => {}; try { this.frame(1 / 60, true); } finally { P.render = draw; } await this.tick();
    const st = this.stage, fx = st.fx.root, cam = this.camera.cam; st.root.remove(fx); this.ren.setRenderTarget(P.A); const solid = this.ren.compileAsync(this.scene, cam); st.root.add(fx); await solid; await this.tick();
    cam.layers.set(1); this.ren.setRenderTarget(P.B); const clear = this.ren.compileAsync(fx, cam, this.scene); cam.layers.set(0); await clear; await this.tick(); await P.compile(); this.ren.setRenderTarget(null); await this.tick(); await this.warm();
  }
  /** Waits until the graphics card has really finished what it was given. */
  async settle() {
    const gl = this.ren.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(); gl.flush();
    do await this.tick(); while (f && !gl.isContextLost() && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 8000); if (f) gl.deleteSync(f);
  }
  /** The first draw with a shader is slow on many drivers, so first draws happen in small groups with a pause after each. */
  async warm() {
    const { ren, pipe: P, scene } = this, cam = this.camera.cam, HIDE = 30, all = []; for (const t of [U.tA, U.tB, U.tN3, U.tLeaf]) if (t.value) { ren.initTexture(t.value); await this.settle(); }
    scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) all.push([o, o.layers.mask, o.frustumCulled]); });
    try {
      for (const layer of [0, 1]) {
        const seen = new Set(), groups = [], list = all.filter(([, m]) => m & 1 << layer); let g = null, n = 0;
        for (const e of list) { const o = e[0], k = o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0, fresh = !seen.has(o.material); seen.add(o.material); if (!g || fresh || n + k > 120000) { groups.push(g = []); n = 0; } g.push(e); n += k; }
        for (const [o] of list) o.layers.set(HIDE);
        for (const g of groups) { for (const [o, m] of g) { o.layers.mask = m; o.frustumCulled = false; } cam.layers.set(layer); ren.shadowMap.autoUpdate = !layer; ren.setRenderTarget(layer ? P.B : P.A); ren.render(scene, cam); cam.layers.set(0); for (const [o] of g) o.layers.set(HIDE); await this.settle(); }
        for (const [o, m, f] of list) { o.layers.mask = m; o.frustumCulled = f; }
      }
    } finally { for (const [o, m, f] of all) { o.layers.mask = m; o.frustumCulled = f; } cam.layers.set(0); }
    const seen = new Set(), pass = P.pass; let drew = true; P.dry = true;
    try { while (drew) { drew = false; P.pass = (m, t) => { if (drew || seen.has(m)) return; seen.add(m); drew = true; pass.call(P, m, t); }; P.render(scene, cam, this.stage.sun); await this.settle(); } } finally { delete P.pass; P.dry = false; }
  }
  async play(i) { if (this.busy) return; this.audio.start(); this.ui.open(null); this.ui.loading(.18, 'Setting out'); this.state = 'load'; await this.tick(); const best = this.pickTier(params.get('q')); if (this.opt.quality === 'auto' && ORDER.indexOf(best) > ORDER.indexOf(this.tier)) { this.tier = best; this.gov = new Governor(TIERS[this.tier]?.simple); this.pipe.setTier(TIERS[best]); this.applyOptions(); await this.prepare(); this.resize(); } await this.build(i); this.save.at = i; this.store(); this.audio.world(this.level.world); this.state = 'play'; this.time = 0; this.ui.start(this.level); this.ui.loaded(); this.arrive(); }
  async toTitle(first) { if (this.busy) return; this.state = 'load'; const i = Math.min(this.save.at, LEVELS.length - 1); if (!this.stage || !first) this.ui.loading(.2, ''); if (!this.stage || this.level.index !== i || !first) await this.build(i); this.state = 'title'; this.hero.root.visible = true; const l = this.level, h = l.decor.find(d => d.hero) || l.goal; this.camera.play({ dur: 1e9, hold: true, fn: () => { const a = this.clock * .035 + .5, c = V((h.x + l.start.x) / 2, (h.y + l.start.y) / 2 + 3, (h.z + l.start.z) / 2), wide = innerWidth > 700 ? 6 : 0; const R = V(Math.cos(a), 0, -Math.sin(a)); c.addScaledVector(R, -wide); return { eye: V(c.x + Math.sin(a) * 27, c.y + 7.5, c.z + Math.cos(a) * 27), look: c }; } }); this.ui.title(); this.ui.loaded(); if (this.audio.S.AC) this.audio.world(l.world); }
  /** The pagoda is worth seeing from afar while it moves; the view returns as it comes to rest. */
  watch(g, s) { const [x, , z] = g.pivot, y0 = g.poses[this.hadY ?? 0].p[1], y1 = g.poses[s.devs[g.dev]].p[1], yaw = this.camera.yaw; this.hadY = s.devs[g.dev]; this.camera.play({ dur: g.dur + 1.6, to: 'player', from: true, fn: k => { const a = yaw + .25 * k, y = y0 + (y1 - y0) * k; return { eye: V(x + Math.sin(a) * 24, y + 5, z + Math.cos(a) * 24), look: V(x, y + .5, z) }; } }); }
  arrive() { this.hadY = 0; if (this.opt.calm) return; const l = this.level, h = l.decor.find(d => d.hero) || l.goal, s = l.start; this.camera.play({ dur: 6.2, to: 'player', fn: k => { const a = .9 - k * .55; const look = V(h.x + (s.x - h.x) * k * .7, h.y + 5 - k * 3, h.z + (s.z - h.z) * k * .7); return { eye: V(look.x + Math.sin(a) * (22 - k * 7), look.y + 3 + k * 4, look.z + Math.cos(a) * (22 - k * 7)), look }; } }); }
  finish() {
    const s = this.sim, l = this.level, i = l.index, relic = s.found.every(Boolean); if (!this.save.done.includes(i)) this.save.done.push(i); if (relic && !this.save.relics.includes(i)) this.save.relics.push(i); this.save.at = Math.min(i + 1, LEVELS.length - 1); this.store(); const t = Math.round(this.time), g = l.goal, h = l.decor.find(d => d.hero) || g; this.state = 'won';
    this.camera.play({ dur: 1e9, hold: true, from: true, fn: () => { const T0 = this.camera.shot.t, a = .55 + T0 * .045, look = V((g.x + h.x) / 2 - (innerWidth > 700 ? 3 : 0), g.y + 3.2, (g.z + h.z) / 2); return { eye: V(look.x + Math.sin(a) * 17, look.y + 3.5, look.z + Math.cos(a) * 17), look }; } }); setTimeout(() => { if (this.state === 'won') this.ui.won({ time: `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`, relic, falls: s.falls }); }, this.opt.calm ? 700 : 3000);
  }
  pause() { if (this.state !== 'play') return; this.state = 'pause'; this.ui.paused(); } resume() { this.state = 'play'; this.ui.open(null); }
  setQuality(q) { this.opt.quality = q; this.store(); gpu.cap = 'high'; keepGpu(); this.retier(this.pickTier()); }
  async retier(t) { if (t === this.tier || this.busy) return; const was = this.state, sim = this.sim, yaw = this.camera.yaw, shot = this.camera.shot; this.tier = t; this.gov = new Governor(TIERS[t].simple); this.busy = true; this.held = sim; this.pipe.setTier(TIERS[t]); this.applyOptions(); this.ui.loading(.2, 'Repainting the world'); await this.tick(); const i = this.level.index; this.stage.dispose(); this.stage = null; await this.prepare(); this.resize(); this.busy = false; await this.build(i); if (was !== 'title') { this.sim = sim; } this.held = null; this.camera.yaw = yaw; this.camera.shot = shot; this.hero.place(this.sim.pos); this.ui.loaded(); this.refresh(); }
  applyOptions() { const o = this.opt; Object.assign(this.pipe.toggles, { bloom: o.bloom, volumetrics: o.volumetrics, lens: o.lens, dof: o.dof }); if (this.pipe.toggles.reflections !== o.reflections) { this.pipe.toggles.reflections = o.reflections; this.stage?.fx.root.traverse(m => { if (m.material?.defines && 'SSRN' in m.material.defines) { m.material.defines.SSRN = o.reflections ? TIERS[this.tier].ssr : 0; m.material.needsUpdate = true; } }); } this.ui.fps.hidden = !o.fps; this.sim?.tempo(o.fastWaves); audio.volume(o.music, o.sfx); this.store(); }
  resize() { const w = innerWidth, h = innerHeight; this.camera.cam.aspect = w / h; this.camera.cam.fov = w < h ? 52 : 40; this.camera.cam.updateProjectionMatrix(); const cap = TIERS[this.tier].pr, px = Math.sqrt({ safe: .5e6, low: 1.0e6, medium: 2.4e6, high: 4.6e6 }[this.tier] / (w * h)); this.pipe.resize(w, h, Math.max(.4, Math.min(devicePixelRatio, cap, px) * this.gov.scale)); }
  /** A line at the bottom of the screen that wins over the level's own tips for a while. */
  say(text, sec = 7) { this.tell = { text, until: this.time + sec }; }
  hint() {
    if (this.state !== 'play') return; const s = this.sim, w = WORLDS[this.level.world], r = s.mode === 'play' && s.tile >= 0 ? nextStep(s, w.colours) : null; this.idle = 0;
    if (!r) return this.say('Wait until the floor has stopped moving, then ask again.', 4); const at = r.trail.map(i => s.fr[i]).filter(Boolean).map(f => [f.x, f.y, f.z]); if (r.use) at.push(s.usePos(r.use)); this.guide = { at, until: this.time + 14, n: 0, t: 0 }; this.say(r.text, 14);
  }
  /** Hints, the closed gate, and an offer of help after a minute without progress. */
  coach(dt) {
    const s = this.sim, g = this.level.goal, G = this.guide; this.idle += dt; const dark = s.lit.filter(v => !v).length;
    if (G) { if (this.time > G.until || !G.at.length) this.guide = null; else if ((G.t -= dt) < 0) { G.t = .07; const p = G.at[G.n++ % G.at.length], last = G.n % G.at.length === 0; this.stage.fx.burst(p[0], p[1] + .15, p[2], last ? 10 : 3, 0xffd070, { sp: .35, up: last ? 1.8 : .9, g: .2, life: 1.3, size: .09 }); } }
    if (dark && Math.hypot(g.x - s.pos.x, g.z - s.pos.z) < 2.6 && Math.abs(g.y - s.pos.y) < 1) this.say(`This gate opens when every lantern is lit. ${dark === 1 ? 'One lantern is' : dark + ' lanterns are'} still dark. Press H for a hint.`, 1);
    if (this.idle > 60) { this.idle = -60; this.say('Not sure where to go? Press H for a hint.', 8); }
  }
  swap() { if (this.state === 'play') this.sim.swap(); }
  use() { if (this.state !== 'play') return; const s = this.sim; if (s.sight) { s.cancelSight(); return; } if (s.use()) this.hero.gesture(); }
  bind() {
    const cv = this.ren.domElement, K = this.keys; let downAt = 0, drag = null, stick = null; const on = { signal: this.off.signal }; addEventListener('resize', () => this.resize(), on);
    addEventListener('keydown', e => { audio.start(); if (e.target.matches?.('input')) return; const c = e.code; if (c === 'Escape' || c === 'KeyP') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.resume(); return; } if (this.state !== 'play') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault(); if (e.repeat) return; K.add(c); if (c === 'Space') this.swap(); if (c === 'KeyE' || c === 'Enter') this.use(); if (c === 'KeyH') this.hint(); }, on); addEventListener('keyup', e => K.delete(e.code), on); addEventListener('blur', () => K.clear(), on); document.addEventListener('visibilitychange', () => { audio.suspend(document.hidden); if (document.hidden && this.state === 'play') this.pause(); }, on);
    cv.addEventListener('pointerdown', e => { audio.start(); if (this.state !== 'play') return; document.activeElement?.blur?.(); cv.setPointerCapture(e.pointerId); downAt = performance.now(); if (e.pointerType === 'touch' && e.clientX < innerWidth * .45 && !stick && !this.sim.sight) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }; });
    cv.addEventListener('pointermove', e => { if (stick?.id === e.pointerId) { const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), m = Math.min(1, d / 54); if (d > 8) { const s = this.ui.stick; s.hidden = false; s.style.left = stick.x + 'px'; s.style.top = stick.y + 'px'; s.firstChild.style.transform = `translate(${dx / d * m * 40}px,${dy / d * m * 40}px)`; stick.v = [dx / d * m, dy / d * m]; } return; } if (drag?.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.d += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.d > 7) { this.camera.yaw -= dx * .0052; this.camera.yawV = -dx * .05; this.camera.pitch = Math.max(.16, Math.min(1.05, this.camera.pitch + dy * .0036)); } } });
    const up = e => { if (stick?.id === e.pointerId) { if (!stick.v && performance.now() - downAt < 350) this.tap(e); stick = null; this.ui.stick.hidden = true; } else if (drag?.id === e.pointerId) { if (drag.d < 7 && performance.now() - downAt < 400) this.tap(e); drag = null; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); this.camera.zoom = Math.max(.6, Math.min(1.7, this.camera.zoom * (1 + e.deltaY * .0009))); }, { passive: false }); this.stickV = () => stick?.v; this.dragging = () => !!drag && drag.d > 7;
  }
  tap(e) { // walk to the floor under the pointer
    const s = this.sim, n = V(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, .5).unproject(this.camera.cam), o = this.camera.cam.position, d = n.sub(o).normalize(); let best = -1, bt = 1e9; s.fr.forEach((f, i) => { if (!s.solidNow(this.level.tiles[i], i)) return; const t = (f.y - o.y) / d.y; if (t < 0 || t > bt) return; if (Math.abs(o.x + d.x * t - f.x) < .56 && Math.abs(o.z + d.z * t - f.z) < .56) { best = i; bt = t; } }); if (best < 0) return; const p = s.route(best); if (p) { s.path = p; const f = s.fr[best]; this.stage.fx.burst(f.x, f.y + .05, f.z, 8, this.heroCol[s.colour], { sp: 1.2, up: .5, g: .5, life: .6 }); }
  }
  input() { const K = this.keys, sv = this.stickV?.(); let x = 0, y = 0; if (K.has('KeyA') || K.has('ArrowLeft')) x--; if (K.has('KeyD') || K.has('ArrowRight')) x++; if (K.has('KeyW') || K.has('ArrowUp')) y--; if (K.has('KeyS') || K.has('ArrowDown')) y++; const pad = navigator.getGamepads?.()[0]; let run = K.has('ShiftLeft') || K.has('ShiftRight'); if (pad) { const dz = v => Math.abs(v) > .18 ? v : 0; x += dz(pad.axes[0]); y += dz(pad.axes[1]); this.camera.yaw -= dz(pad.axes[2] || 0) * .035; const b = pad.buttons.map(q => q.pressed), was = this.padB || []; if (b[0] && !was[0]) this.swap(); if (b[2] && !was[2]) this.use(); if (b[9] && !was[9]) this.pause(); run ||= b[7]; this.padB = b; } if (sv) { x += sv[0]; y += sv[1]; run ||= Math.hypot(...sv) > .98; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const a = this.camera.yaw, c = Math.cos(a), s = Math.sin(a); return { x: x * c + y * s, z: -x * s + y * c, run, raw: x }; }
  frame(dt, warm) {
    this.sim.follow(!warm && this.state === 'play' ? audio.beat() : null, dt);
    const s = this.sim, st = this.stage, cam = this.camera; this.clock = (this.clock || 0) + dt; U.uTime.value = this.clock; let inp = { x: 0, z: 0 };
    if (this.state === 'play' && !cam.shot) { inp = this.input(); const K = this.keys, q = (K.has('KeyQ') ? 1 : 0) - (K.has('KeyR') ? 1 : 0); if (s.sight) { cam.yaw -= inp.raw * dt * .8; inp = { x: 0, z: 0 }; } cam.yaw += q * dt * 1.7; if (Math.hypot(inp.x, inp.z) > .05) s.cancelSight(); }
    if (this.state === 'play' || this.state === 'title' || this.state === 'won' || warm) { const n = dt > .024 ? 2 : 1; if (this.state !== 'won' || s.mode === 'won') for (let i = 0; i < n; i++) s.update(dt / n, inp); if (this.state === 'play') this.time += dt; }
    for (const e of s.drain()) { st.event(e, s); if (['touch', 'resonance', 'miss'].includes(e.type) && this.state === 'play') { this.ui.tune(s.song); const k = e.type === 'miss' ? 'missed' : 'matched'; if (!this.save[k]) { this.save[k] = 1; this.store(); this.say(k === 'matched' ? 'You matched that wave, so it played part of your tune. You can hear the whole tune at the end of the stage.' : 'That wave was the other colour, so it left a gap in your tune. It does no harm. Change your light as a wave arrives to match it.', 9); } } if (['lantern', 'relic', 'device'].includes(e.type) && e.why !== 'auto') { this.idle = 0; this.guide = null; } if (this.state === 'play' || e.type === 'goal') audio.sfx(e, s); if (e.type === 'colour') { this.hero.setColour(this.heroCol[e.colour]); this.ui.colour(e.colour, '#' + this.heroCol[e.colour].getHexString(), WORLDS[this.level.world].colours[e.colour]); } if (e.type === 'lantern' || e.type === 'relic') { this.ui.progress(s); audio.layer(Math.min(3, Math.ceil(s.lit.filter(Boolean).length / s.lit.length * 3))); } if (e.type === 'relic' && this.state === 'play') this.ui.relic(this.level.relics[e.i]); if (e.type === 'settle' && !this.level.devs[this.level.groups[e.group].dev].auto) cam.shake = this.level.groups[e.group].style === 'sleeper' ? .7 : .35; if (e.type === 'shift' && this.level.groups[e.group].style === 'sleeper' && this.state === 'play' && !this.opt.calm) this.watch(this.level.groups[e.group], s); if (e.type === 'goal' && this.state === 'play') this.finish(); if (e.type === 'respawn') this.hero.place(s.pos); if (e.type === 'portal') { this.hero.place(s.pos); this.pipe.flash = .85; cam.fol = null; cam.snap(s); } if (e.type === 'device' && e.why !== 'auto' && !this.opt.calm) this.cineKick = 1; }
    if (s.sight && this.state === 'play') { let d = s.sight.yaw * Math.PI / 180 - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.ui.sight(-d / 1.2); if (Math.abs(d) < .13 && !this.dragging() && !inp.raw) cam.yaw += d * Math.min(1, dt * 5); if (Math.abs(d) < .022) { this.sightT = (this.sightT || 0) + dt; cam.yaw += d * Math.min(1, dt * 9); if (this.sightT > .55) { s.use(s.sight); this.pipe.flash = .35; } } else this.sightT = 0; } else this.ui.sight(null);
    const step = this.hero.update(dt, s, U.uWind.value); if (step && s.speed > .5 && this.state === 'play') audio.step(s.speed / 4); const cine = cam.update(dt, s, s.sight); U.uHero.value.set(s.pos.x, s.pos.y + .55, s.pos.z); U.uCut.value += ((cam.shot ? 0 : 1) - U.uCut.value) * Math.min(1, dt * 4);
    const dirty = st.applyMood(warm ? 5 : dt, s); st.update(dt, s, cam.cam); U.uEnvI.value = st.envI; if (TIERS[this.tier].simple) { this.scene.environment = null; this.env?.dispose(); this.env = null; } else if (dirty) { const e = this.env; this.env = this.pmrem.fromScene(this.envScene, .02, .1, 100); this.scene.environment = this.env.texture; e?.dispose(); } this.scene.environmentIntensity = st.envI;
    this.cineKick = Math.max(0, (this.cineKick || 0) - dt * .55); const P = this.pipe, k = Math.min(1, dt * 4); P.cine += (Math.max(this.state === 'title' ? .4 : cine, this.cineKick * .30) - P.cine) * k; P.bar = (P.bar || 0) + ((cam.shot && this.state !== 'title' ? cine : 0) - (P.bar || 0)) * k; P.dof += ((cam.shot && this.state !== 'title' ? .8 : this.state === 'title' ? .35 : 0) - P.dof) * k; P.focus = cam.shot ? cam.cam.position.distanceTo(V(this.level.goal.x, this.level.goal.y + 2, this.level.goal.z)) : 14; P.flash = Math.max(0, P.flash - dt * 1.6);
    if (this.state === 'play' && !cam.shot) { const u = s.sight ? null : s.target(); if (u) { const p = s.usePos(u), q = V(p[0], p[1] + 1.55, p[2]).project(cam.cam); this.ui.use(u, (q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight); } else this.ui.use(null); const t = s.sight ? { text: 'Turn the view until the pieces become one bridge. Drag, or hold A or D.' } : this.tell && this.time < this.tell.until ? this.tell : this.level.tips.find(t => Math.hypot(t.x - s.pos.x, t.z - s.pos.z) < t.r); this.coach(dt); this.ui.tip(t ? t.text : null); } else this.ui.use(null);
    audio.update(s, st); const q = TIERS[this.tier]; this.n = (this.n || 0) + 1; this.ren.shadowMap.autoUpdate = warm || this.n % q.shadowEvery === 0; this.ren.info.reset(); this.pipe.render(this.scene, cam.cam, st.sun);
  }
  /** Never hand the graphics card more than two unfinished frames. A slow card then drops frames instead of falling behind. */
  crowded() { const gl = this.gl ??= this.ren.getContext(), q = this.fences ??= []; while (q.length && (!q[0] || gl.getSyncParameter(q[0], gl.SYNC_STATUS) === gl.SIGNALED)) gl.deleteSync(q.shift()); return q.length > 1 && performance.now() - this.last < 3000; }
  loop(t) {
    if (this.dead) return; requestAnimationFrame(n => this.loop(n)); if (this.crowded()) return; const ms = t - this.last; this.last = t; if (this.busy || !this.stage || !this.sim || this.state === 'load') return; const dt = Math.min(.05, Math.max(.001, ms / 1000)); this.frame(dt); this.fences.push(this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); const g = document.hidden ? null : this.gov.frame(ms);
    if (g === 'scale') this.resize(); else if (g === 'down' && this.opt.quality === 'auto' && this.tier !== 'safe') { gpu.cap = lower(this.tier); gpu.proven = false; keepGpu(); this.retier(gpu.cap); } else if (!gpu.proven && this.gov.steady > 25 && this.gov.scale === 1 && this.tier === 'medium') { gpu.proven = true; keepGpu(); } if (this.opt.fps && this.n % 20 === 0) { const a = this.gov.log.at(-1); this.ui.fps.textContent = `${a ? (1000 / a).toFixed(0) : '--'} fps  ${this.tierName}  ${this.pipe.A.width}x${this.pipe.A.height}  ${this.ren.info.render.calls} calls  ${(this.ren.info.render.triangles / 1000).toFixed(0)}k tris`; }
  }
}
const STALE = Symbol('replaced by a newer start');
function start(resume) {
  if (resume) { const old = document.getElementById('view'), cv = old.cloneNode(false); old.replaceWith(cv); document.getElementById('ui').replaceChildren(); }
  const g = window.game = new Game(resume); g.boot().catch(e => { if (g.dead) return; console.error(e); if (g.ren?.getContext().isContextLost()) return g.recover(); g.ui.fail('Something went wrong while starting.', () => location.reload()); });
}
start();
