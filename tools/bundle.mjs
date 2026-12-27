// Optional: packs the whole game into one file, play-offline.html, which opens with a double click and no web server.
// Run:  npm install && npm run bundle     (GitHub Pages does not need this file.)
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
const at = p => fileURLToPath(new URL('../' + p, import.meta.url));
const out = await build({ entryPoints: [at('src/main.js')], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, alias: { three: at('vendor/three.module.min.js') } });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), css = readFileSync(at('css/style.css'), 'utf8');
const html = readFileSync(at('index.html'), 'utf8')
  .replace('<link rel="stylesheet" href="css/style.css">', () => `<style>${css}</style>`)
  .replace(/<script type="importmap">.*?<\/script>\n?/, '')
  .replace('<script type="module" src="src/main.js"></script>', () => `<script>window.PP_SINGLE=1</script>\n<script type="text/plain" id="lame-src">${readFileSync(at('vendor/lame.min.js'), 'utf8').replace(/<\/script/g, '<\\/script')}</script>\n<script>${js}</script>`);
writeFileSync(at('play-offline.html'), html);
console.log(`play-offline.html  ${(html.length / 1024).toFixed(0)} KB`);
