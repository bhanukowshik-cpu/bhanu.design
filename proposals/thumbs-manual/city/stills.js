// One still per run for the case-study page: node record.mjs --choreo stills.js --hour 9 --from 60 --to 61 --out <dir>
// (60 frames of settling after a 20 s warm-up, then the shot; same view at every hour so the three compare.)
(() => {
  const C = window.__city, FPS = 30;
  C.t = 90;
  for (let i = 0; i < 20 * FPS; i++) C.step(1 / FPS, null, false);
  for (const c of C.clouds) {                                                 // keep the model's drifting clouds off the shot (as in choreo.js)
    const p = c.g.position, gx = p.x - p.y / Math.tan(0.62) * Math.SQRT1_2, gz = p.z - p.y / Math.tan(0.62) * Math.SQRT1_2;
    if (gz > -30 && gz < 32 && gx > -40 && gx < 80) p.z += gz > 0 ? 40 : -40;
  }
  const V = { tx: 24, tz: -2, zoom: 1.15, az: Math.PI / 4 };
  window.__shot = (f, draw = true) => { C.step(f ? 1 / FPS : 0, V, draw); };
})();
