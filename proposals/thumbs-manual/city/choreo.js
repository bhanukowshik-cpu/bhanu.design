// The San Francisco loop, 360 frames at 30 fps, evaluated inside sf-downtown.html?capture (see record.mjs).
// Story: down from the hills to the water, then the whole city. Opens tight on the cable car on California St →
// slides down to the Embarcadero, where an F-line streetcar waits at a red light while traffic crosses → green,
// it rolls to the Ferry Building as a ferry pulls out → the camera pulls back until the whole city is in frame.
// The loop then cuts from the wide city back to the cable car close-up: an edit, like the Golden Gate loop's
// finished bridge → first tower. (A cloud wipe at the seam was tried and rejected by the owner, 7 Dec.)
(() => {
  const C = window.__city, FPS = 30;
  const tramV = C.VEH.find(v => v.g === C.trams[0].g), ccV = C.VEH.find(v => v.g === C.cc);

  // ── the world's clock: signal turns x-green at f150 (t ≡ 0 mod 16); the ferry is leaving the pier ~f200
  C.t = 107.0 - 20;
  for (let i = 0; i < 20 * FPS; i++) C.step(1 / FPS, null, false);            // 20 s warm-up: traffic spreads out naturally
  tramV.s = 21; tramV.v = 3.2;                                                // rolls up to the Embarcadero stop line, waits for green
  ccV.s = -16;                                                                // the cable car climbs California past the camera
  for (const c of C.clouds) {                                                 // keep the model's drifting clouds off the close-ups
    const p = c.g.position, gx = p.x - p.y / Math.tan(0.62) * Math.SQRT1_2, gz = p.z - p.y / Math.tan(0.62) * Math.SQRT1_2;
    if (gz > -30 && gz < 32 && gx > -40 && gx < 80) p.z += gz > 0 ? 40 : -40;
  }
  C.step(1e-4, null, false);                                                  // place everything at its new mark before frame 0

  // ── camera keys: an open Catmull-Rom through them (zoom in log space), so the move never stops between keys
  const pos = o => (o.g || o).position;
  const K = [
    { f: 0,   at: () => pos(C.cc), dx: -3.5, dz: 4, zoom: 3.4 },
    { f: 58,  at: () => pos(C.cc), dx: -1, dz: 4.5, zoom: 2.8 },
    { f: 112, at: () => pos(tramV), dx: 6, dz: -3, zoom: 1.8 },
    { f: 160, at: () => pos(tramV), dx: 5, dz: -3.5, zoom: 1.95 },
    { f: 200, tx: 55, tz: 1.5, zoom: 2.5 },
    { f: 240, tx: 46, tz: -2, zoom: 1.5 },
    { f: 300, tx: 16, tz: -6, zoom: 0.66 },
    { f: 359, tx: 10, tz: -7, zoom: 0.6 },                                    // the whole city, drifting, then cut
  ];
  const keyAt = k => k.at ? { tx: k.at().x + k.dx, tz: k.at().z + k.dz, zoom: k.zoom } : k;
  const cr = (p0, p1, p2, p3, u) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  function camAt(f) {
    const n = K.length; let i = 0;
    for (let j = 0; j < n - 1; j++) if (K[j].f <= f) i = j;
    const u = Math.min(1, (f - K[i].f) / (K[i + 1].f - K[i].f));
    const P = [-1, 0, 1, 2].map(o => keyAt(K[Math.max(0, Math.min(n - 1, i + o))]));
    return { tx: cr(P[0].tx, P[1].tx, P[2].tx, P[3].tx, u), tz: cr(P[0].tz, P[1].tz, P[2].tz, P[3].tz, u),
             zoom: Math.exp(cr(...P.map(p => Math.log(p.zoom)), u)), az: Math.PI / 4 + 0.04 * Math.sin(f / 360 * Math.PI) };
  }

  window.__shot = (f, draw = true) => { C.step(f ? 1 / FPS : 0, camAt(f), draw); };
})();
