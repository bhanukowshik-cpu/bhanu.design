/* Pixel-art Bhanu: cap, clear glasses, little beard. Squares scatter under the pointer and settle back. */
(function () {
  var GRID = [
    '.....KKKKKK.....',
    '...KKCCCCCCKK...',
    '..KCCCCCCCCCCK..',
    '..KCCCCCCCCCCK..',
    '.KRRRRRRRRRRRRK.',
    '..hhSSSSSSSShh..',
    '..hSSSSSSSSSSh..',
    '..SbbbSSSSbbbS..',
    '..FFFFFFFFFFFF..',
    '.sFLELFSSFLELFs.',
    '..FFFFFSSFFFFF..',
    '..SSSSSnnSSSSS..',
    '..BSSBBBBBBSSB..',
    '..BBSSMMMMSSBB..',
    '...BBBBBBBBBB...',
    '.....BBBBBB.....'
  ];
  var COL = { K:'#181715', C:'#2c2b29', R:'#3d3a37', h:'#181715', b:'#1f1a17', S:'#b8896a', s:'#9c6f52', n:'#a37657',
              F:'#181715', L:'#c9a184', E:'#5a3a29', M:'#6b3a2a', B:'#2a211c' };
  var canvas = document.getElementById('portrait'); if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PAD = 2, LIMIT = 2, cols = 16 + PAD * 2, rows = GRID.length + PAD * 2;
  canvas.style.aspectRatio = cols + ' / ' + rows;
  var px = [];
  GRID.forEach(function (row, y) { row.split('').forEach(function (k, x) {
    if (COL[k]) px.push({ hx: x + PAD, hy: y + PAD, x: x + PAD, y: y + PAD, vx: 0, vy: 0, c: COL[k], c0: COL[k], eye: k === 'L' || k === 'E', ph: Math.random() * 6.28 });
  }); });
  var unit = 1, ratio = 1;
  function fit() {
    ratio = window.devicePixelRatio || 1;
    var w = canvas.clientWidth; unit = w / cols;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(w * rows / cols * ratio);
    paint();
  }
  function paint() {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    px.forEach(function (p) { ctx.fillStyle = p.c; ctx.fillRect(p.x * unit, p.y * unit, unit + 0.5, unit + 0.5); });
  }
  var cursor = null, live = false, clock = 0;
  function tick() {
    clock += 0.016; var busy = false;
    px.forEach(function (p) {
      var ax = (p.hx - p.x) * 0.1, ay = (p.hy - p.y) * 0.1;
      if (cursor) {
        var dx = p.hx + 0.5 - cursor.x, dy = p.hy + 0.5 - cursor.y, d = Math.hypot(dx, dy) || 0.001;
        if (d < 3.5) { var f = Math.pow(1 - d / 3.5, 2) * 0.5; ax += dx / d * f + Math.sin(clock * 8 + p.ph) * f * 0.6; ay += dy / d * f + Math.cos(clock * 6 + p.ph) * f * 0.6; }
      }
      p.vx = (p.vx + ax) * 0.8; p.vy = (p.vy + ay) * 0.8; p.x += p.vx; p.y += p.vy;
      var ox = p.x - p.hx, oy = p.y - p.hy, off = Math.hypot(ox, oy);
      if (off > LIMIT) { p.x = p.hx + ox * LIMIT / off; p.y = p.hy + oy * LIMIT / off; }
      if (Math.abs(p.vx) + Math.abs(p.vy) > 0.002 || off > 0.01) busy = true;
      else { p.x = p.hx; p.y = p.hy; }
    });
    paint();
    if (busy || cursor) requestAnimationFrame(tick); else live = false;
  }
  function wake() { if (!live) { live = true; requestAnimationFrame(tick); } }
  function at(e) { var b = canvas.getBoundingClientRect(); return { x: (e.clientX - b.left) / unit, y: (e.clientY - b.top) / unit }; }
  if (!still) {
    /* 12-06: no hover scatter (Bhanu: off) */
    if (0)     canvas.addEventListener('pointermove', function (e) { cursor = at(e); wake(); });
    if (0)     canvas.addEventListener('pointerleave', function () { cursor = null; wake(); });
  }
  // blink: lids (a darker skin tone) cover both lenses for ~140 ms every 2.5–6 s, sometimes twice
  var LID = '#9c6f52';
  function lids(shut) { px.forEach(function (p) { if (p.eye) p.c = shut ? LID : p.c0; }); if (!live) paint(); }
  function blink(twice) {
    lids(true);
    setTimeout(function () { lids(false); if (twice) setTimeout(function () { blink(false); }, 180); }, 140);
  }
  (function loop() { setTimeout(function () { if (!document.hidden) blink(Math.random() < 0.25); loop(); }, 2500 + Math.random() * 3500); })();
  addEventListener('resize', fit); fit();
  window.PIXEL_ME = { GRID: GRID, COL: COL, lids: lids };
})();
