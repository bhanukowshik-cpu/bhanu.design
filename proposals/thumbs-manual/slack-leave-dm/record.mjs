// Records the Slack group DM cover loop (cover.html) frame by frame: render(t) draws each frame, so it is exact.
//   node proposals/thumbs-manual/slack-leave-dm/record.mjs <outdir>   (needs the site on http://localhost:8080)
// then: ffmpeg -framerate 30 -i <outdir>/f%04d.jpg -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart -an loops/slack-leave-dm.mp4
// poster: the frame at 6.0 s (menu filled, Bhanu marked Left) → sips to png → cwebp -q 82 → loops/posters/slack-leave-dm.webp
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const OUT = process.argv[2]; mkdirSync(OUT, { recursive: true });
const CHROME = new URL('../../next/thumbs-remotion/node_modules/.remotion/chrome-headless-shell/158.0.8127.2-remotion-v3/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell', import.meta.url).pathname;
const W = 1600, H = 1000, PORT = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let list;
for (let i = 0; i < 50 && !list; i++) { await sleep(200); try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch {} }
const ws = new WebSocket(list.find(p => p.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => (await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cdp('Page.enable'); await cdp('Page.navigate', { url: 'http://localhost:8080/proposals/thumbs-manual/slack-leave-dm/cover.html' }); await sleep(1500);
await ev('document.fonts.ready.then(() => true)');
const FPS = 30, N = 300;
for (let f = 0; f < N; f++) {
  await ev(`render(${f / FPS})`); await ev('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
  writeFileSync(`${OUT}/f${String(f).padStart(4, '0')}.jpg`, Buffer.from(r.result.data, 'base64'));
}
ws.close(); chrome.kill(); console.log('done', OUT); process.exit(0);
