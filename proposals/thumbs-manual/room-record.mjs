// Records the room day/night loop (room-demo.html) frame by frame: every CSS animation/transition is paused
// and driven from one clock, so the dusk wipe and lamp flicker land on exact frames.
//   node proposals/thumbs-manual/room-record.mjs <outdir>   (needs the site on http://localhost:8080)
// Story (10 s @ 30 fps): day hold → switch to night (wipe, lamps flicker) → night hold → switch back → day.
import { spawn } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
const OUT = process.argv[2]; mkdirSync(OUT, { recursive: true });
const CHROME = new URL('../next/thumbs-remotion/node_modules/.remotion/chrome-headless-shell/158.0.8127.2-remotion-v3/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell', import.meta.url).pathname;
const W = 1600, H = 1000, PORT = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--window-size=${W},${H}`, '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let list;
for (let i = 0; i < 50 && !list; i++) { await sleep(200); try { list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch {} }
const ws = new WebSocket(list.find(p => p.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => (await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cdp('Page.enable'); await cdp('Page.navigate', { url: 'http://localhost:8080/room-demo.html' }); await sleep(3000);
await ev(`(() => {
  const born = new Map(); let T = 0;
  window.__frame = (t) => { T = t;
    for (const a of document.getAnimations()) { if (!born.has(a)) born.set(a, t); a.pause(); a.currentTime = (t - born.get(a)) * 1000; } };
  window.__set = (night) => { document.documentElement.setAttribute('data-mode', night ? 'night' : 'day');
    document.getElementById('sceneWord').textContent = night ? 'NIGHT SCENE' : 'DAY SCENE'; getComputedStyle(document.body).opacity; };
})()`);
const FPS = 30, N = 300, ON = 40, OFF = 190;
for (let f = 0; f < N; f++) {
  if (f === ON) await ev('__set(true)'); if (f === OFF) await ev('__set(false)');
  await ev(`__frame(${f / FPS})`); await ev('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
  writeFileSync(`${OUT}/f${String(f).padStart(4, '0')}.jpg`, Buffer.from(r.result.data, 'base64'));
}
ws.close(); chrome.kill(); console.log('done', OUT); process.exit(0);
