// Records the San Francisco loop frame by frame from the live model (sf-downtown.html?capture).
// Drives Remotion's bundled chrome-headless-shell over the DevTools protocol (no puppeteer needed):
// each frame calls window.__shot(f) (choreo.js), which advances the city exactly 1/30 s and places the camera.
//
//   node proposals/thumbs-manual/city/record.mjs --out <dir> [--from 0] [--to 360] [--every 1] [--dpr 2]
//   (needs the site on http://localhost:8080)
// then: ffmpeg -framerate 30 -i <dir>/f%04d.jpg -vf scale=1600:1000:flags=lanczos -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart -an loops/sf-city.mp4
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '../../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = arg('out', join(HERE, 'frames')), FROM = +arg('from', 0), TO = +arg('to', 360), EVERY = +arg('every', 1);
const DPR = +arg("dpr", 2), W = 1600, H = 1000, PORT = 9300 + Math.floor(Math.random() * 600);
const URL_ = arg('url', 'http://localhost:8080/sf-downtown.html?capture&hour=' + arg('hour', '15.6'));
mkdirSync(OUT, { recursive: true });

const CHROME = join(ROOT, 'proposals/next/thumbs-remotion/node_modules/.remotion/chrome-headless-shell/158.0.8127.2-remotion-v3/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist',
  '--enable-unsafe-swiftshader', `--window-size=${W},${H}`, '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let list;
for (let i = 0; i < 50 && !list; i++) { await sleep(200); try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch {} }
const ws = new WebSocket(list.find(p => p.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };

await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
await cdp('Page.enable'); await cdp('Runtime.enable');
await cdp('Page.navigate', { url: URL_ });
for (let i = 0; i < 100; i++) { await sleep(200); if (await ev('!!window.__city')) break; }
console.log('renderer:', await ev(`(() => { const g = document.querySelector('canvas').getContext('webgl2'); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; })()`));
await ev(readFileSync(join(HERE, arg('choreo', 'choreo.js')), 'utf8'));
const t0 = Date.now();
for (let f = 0; f < TO; f++) {
  const draw = f >= FROM && (f - FROM) % EVERY === 0;
  await ev(`__shot(${f}, ${draw})`);
  if (!draw) continue;
  // read the WebGL canvas itself (preserveDrawingBuffer is on under ?capture); the compositor screenshot path stalls at 2x
  const data = await ev(`document.getElementById('gl').toDataURL('image/jpeg', 0.97).slice(23)`);
  writeFileSync(join(OUT, `f${String(f).padStart(4, "0")}.jpg`), Buffer.from(data, 'base64'));
  if (f % 30 === 0) console.log('frame', f, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
ws.close(); chrome.kill();
console.log('done →', OUT);
