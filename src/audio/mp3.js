// Turns the finished tune into an MP3 file and hands it to the browser. The encoder is only loaded when someone saves a tune.
import { audio } from './audio.js';
/** Inside claude.ai a page saves files through the host; everywhere else a normal download link works. */
let host = null; const inside = !!window.claude?.use; if (inside) window.claude.use('downloads').then(d => { host = d; }).catch(() => {});
const load = () => new Promise((ok, no) => { if (window.lamejs?.Mp3Encoder) return ok(); const e = document.createElement('script'), kept = document.getElementById('lame-src'); if (kept) { e.textContent = kept.textContent; document.head.append(e); return window.lamejs?.Mp3Encoder ? ok() : no(new Error('encoder')); } e.src = new URL('../../vendor/lame.min.js', import.meta.url).href; e.onload = ok; e.onerror = no; document.head.append(e); });
async function encode(a, step) {
  await load(); const ch = [0, 1].map(c => a.getChannelData(c)); let pk = .01; for (const d of ch) for (const v of d) pk = Math.max(pk, Math.abs(v));
  const pcm = ch.map(d => Int16Array.from(d, v => Math.tanh(v / pk * 1.9) * 31000)), enc = new window.lamejs.Mp3Encoder(2, a.sampleRate, 192), out = [];
  for (let i = 0, n = 0; i < pcm[0].length; i += 1152) { const b = enc.encodeBuffer(pcm[0].subarray(i, i + 1152), pcm[1].subarray(i, i + 1152)); if (b.length) out.push(b); if (++n % 30 === 0) { step(.6 + .4 * i / pcm[0].length); await new Promise(r => setTimeout(r)); } }
  const z = enc.flush(); if (z.length) out.push(z); return new Blob(out, { type: 'audio/mpeg' });
}
let made = null;
export async function saveTune(song, world, id, step) {
  const key = id + JSON.stringify(song); if (made?.key !== key) made = { key, blob: await encode(await audio.render(song, world, step), step) };
  const filename = `pagoda-path-${id}.mp3`; if (host) return host.save({ filename, data: made.blob }); if (inside) throw Object.assign(new Error('no host'), { code: 'host_unavailable' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(made.blob); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
