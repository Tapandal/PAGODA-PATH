export const TIERS = {
  safe: { name: 'Lowest', pr: .7, msaa: 0, tex: 128, shadow: 512, shadowEvery: 3, vol: 6, volSteps: 5, cloudSteps: 6, shafts: false, ssr: 0, ao: false, dens: .16, parts: 200, rays: false, simple: true, cell: .9, dof: false },
  low: { name: 'Low', pr: .85, msaa: 0, tex: 256, shadow: 1024, shadowEvery: 2, vol: 5, volSteps: 9, cloudSteps: 9, shafts: false, ssr: 0, ao: false, dens: .32, parts: 500, rays: false, simple: true, cell: .8, dof: false },
  medium: { name: 'Medium', pr: 1.25, msaa: 2, tex: 512, shadow: 2048, shadowEvery: 1, vol: 3, volSteps: 16, cloudSteps: 16, shafts: true, ssr: 18, ao: false, dens: .65, parts: 1400, rays: true, simple: false, cell: .6, dof: true },
  high: { name: 'High', pr: 2, msaa: 4, tex: 512, shadow: 4096, shadowEvery: 1, vol: 2, volSteps: 26, cloudSteps: 26, shafts: true, ssr: 34, ao: true, dens: 1, parts: 3000, rays: true, simple: false, cell: .5, dof: true },
};
export const ORDER = ['safe', 'low', 'medium', 'high'];
export const lower = t => ORDER[Math.max(0, ORDER.indexOf(t) - 1)], least = (a, b) => ORDER[Math.min(ORDER.indexOf(a), ORDER.indexOf(b))];
/** First guess from the reported GPU; the frame-time governor corrects it while playing. */
export function guess(ren) {
  const gl = ren.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'), n = (e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '').toLowerCase(), phone = matchMedia('(pointer:coarse)').matches;
  if (/swiftshader|llvmpipe|software|basic render/.test(n)) return 'low';
  if (phone) return /apple|adreno \(tm\) (7|8)|mali-g(7|9)1\d/.test(n) ? 'medium' : 'low';
  if (/rtx|radeon rx [6-9]|radeon pro|apple m\d|\barc\b|gtx 1[06]([6-8])0/.test(n)) return 'high';
  if (/intel|vega|mx\d|uhd|iris/.test(n)) return /iris xe|\barc\b/.test(n) ? 'medium' : 'low';
  return 'medium';
}
/** Holds a stable frame rate: resolution moves first, then the tier. A step up that did not hold is not tried again. */
export class Governor {
  constructor(light = false) { this.scale = light ? .76 : 1; this.cap = 1; this.rose = false; this.acc = 0; this.n = 0; this.slow = 0; this.fast = 0; this.steady = 0; this.log = []; }
  frame(ms) { this.acc += Math.min(ms, 250); if (++this.n < 45 && (this.n < 6 || this.acc < 1500)) return null; const a = this.acc / this.n; this.acc = this.n = 0; this.log.push(a); if (this.log.length > 200) this.log.shift();
    if (a > 21) { this.fast = this.steady = 0; if (++this.slow < 2) return null; this.slow = 0; if (this.scale > .62) { if (this.rose) this.cap = this.scale - .05; this.rose = false; this.scale = Math.max(.6, this.scale - (a > 34 ? .24 : .12)); return 'scale'; } this.cap = 1; this.rose = false; return 'down'; }
    this.slow = 0; this.steady++; if (a < 17.4 && this.scale + .06 <= this.cap + 1e-6) { if (++this.fast > 7) { this.fast = 0; this.scale = Math.min(1, this.scale + .06); this.rose = true; return 'scale'; } } return null; }
}
