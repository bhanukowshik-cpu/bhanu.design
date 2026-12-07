/* Pixel-art Bhanu, the talking head. Same 16-grid and colours as /pixel-me.js (kept for reference).
   The head invites the call from the hero (speech bubble) and is the face of the call in the call room.
   Everything is a recolour of squares that already exist, plus a rigid turn of the whole head: no new features are drawn.

   var head = createPixelHead(canvas)          (window.HEAD is the one on #portrait)
     head.call(true|false)            start / end. Ending leaves a short smile.
     head.setSpeaking(level 0..1)     AI loudness -> 4 mouth shapes, beat nods on loud peaks, settle nod + blink at phrase ends
     head.setListening(level 0..1)    visitor loudness
     head.force(phase|null)           pin the call pose: 'speaking' | 'listening' | 'thinking' | 'idle' (null = derive it from the two levels)
     head.babble(true|false)          a procedural syllable envelope in place of real audio (the ?talk= preview)
     head.setExpression(name)         'neutral' | 'smile' | 'warm' | 'interested' | 'thinking' | 'laugh'
     head.setTilt(deg)                eased; turns the whole head as one rigid piece (CSS rotate on the canvas, pivot at the chin)
     head.onPhase(fn)                 fn('speaking' | 'listening' | 'thinking' | 'idle')
     head.hover(true|false)           warm smile + slight tilt toward the cursor
     head.speak(true|false)           a light mouth flap with no audio behind it (bubble typing)
     head.look(-1|0|1)                force the eyes; otherwise they turn to the cursor only when it comes near
     head.rest()                      drop any smile / hover and draw the neutral face now (used when the loop is about to stop)
     head.pause(true|false)           stop / resume the loop
   At rest the head is a still portrait: rare blinks, nothing else. The loop stops when the head is off
   screen or the visitor has scrolled into the work (a call keeps it alive). All timings live in CFG below.

   The second half of this file is the hero controller: the bubble around button#talk (greeting once per visit,
   fold / unfold on scroll, call status). It exposes window.TalkHead for the page's call controller. */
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
  var LID = '#9c6f52', IN = '#2e1510', CHEEK = '#c4917a';       // lid = the darker skin tone, IN = inside of the mouth
  var PAD = 2, cols = 16 + PAD * 2, rows = GRID.length + PAD * 2;
  var rgbCache = {};
  function rgb(h) { return rgbCache[h] || (rgbCache[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]); }

  /* Every timing and range in one place. "spec" = taken from research.md (section in brackets); "owner" = the owner's
     restraint rules, which win over the spec's idle-drift section: at rest nothing moves except rare blinks and a glance. */
  var CFG = {
    tickMs: 33,                            // spec [6]: compute every frame, change pixels on a 30 fps tick
    // lip-sync from loudness only: spec [3], numbers unchanged
    gateOn: 0.06, gateOff: 0.04,           // hysteresis noise gate
    attackMs: 35, releaseMs: 110,          // envelope
    minHoldMs: 70,                         // no mouth shape shorter than this
    silenceCloseMs: 120,                   // below the gate this long -> closed
    levels: [0.10, 0.30, 0.55], hyst: 0.04, // B / C / D thresholds on the envelope
    curve: 0.6, peakDecayMs: 2000, gainTarget: 0.5, gainMax: 4,   // perceptual curve + auto-gain
    // blinks: spec [4] shape half -> closed -> half (closing faster than opening), ~160 ms
    blinkHalfIn: 40, blinkClosed: 60, blinkHalfOut: 60,
    doubleBlinkChance: 0.12,               // spec [4]: 10-15%
    blinkRest: [4000, 8000],               // owner: rare at rest
    blinkListening: [2000, 6000],          // spec: mean ~4 s, randomised
    blinkSpeaking: [900, 3700],            // spec [2]: ~26/min while talking (mean 2.3 s), randomised
    // gaze: spec [4] pupils jump one square in one frame, never tweened
    glanceNearPx: 240,                     // owner: at rest the eyes turn to the cursor only when it is this near
    turnStartAway: [500, 1000],            // spec [2]: look away as a speaking turn starts
    glanceEvery: [2000, 4000], glanceHold: [400, 1000],   // spec [2]: while speaking
    thinkAway: [600, 1500],                // spec [2]: gaze aversion before a reply
    // tilt: owner: the whole head turns as one rigid piece (a CSS rotate on the canvas, pivot at the chin); features never slide inside the face
    tiltHover: 4, tiltListening: 6, tiltThinking: 4,      // degrees: hover 3-5 toward the cursor, curious listening 5-8
    tiltInMs: 300, tiltOutMs: 400,         // eased with cubic-bezier(.2,.8,.2,1), no overshoot
    tiltPivot: '50% 92%',
    curiousHold: [1500, 3000], curiousEveryMs: 8000,      // spec [2]: held 1.5-3 s, at most once per 8 s
    // nods: spec [3][5] on loudness peaks, down 120 ms ease-out, back 250 ms ease-in-out, no overshoot, >= 600 ms apart
    beatRise: 0.12, beatGapMs: 600, nodDownMs: 120, nodUpMs: 250,
    nodUnits: [0.2, 0.42],                 // depth in art pixels, scaled by loudness, then clamped to nodPx
    nodPx: [1, 2], nodDeg: 1.5,            // owner: a nod is 1-2 px down plus 1-2 degrees of turn, never a shear
    backchannelEvery: [4000, 8000], backchannelDownMs: 170, backchannelUpMs: 300,   // spec [2]: listener nod, slow
    phraseMinMs: 700, phraseEndSilenceMs: 260, phraseSmileChance: 0.5, phraseSmileMs: 900,
    thinkAfterSilenceMs: 400, thinkMaxMs: 1500,           // spec [2]: enter after 400 ms of silence, leave when speech starts
    goodbyeSmileMs: 1600,                  // spec [2]: hold a smile >= 1.5 s
    // expression blend: squares cross-fade to their new colour over ~200 ms (spec: ease in 200 ms); eyes and mouth swap in one tick
    fadeTauMs: 65,
    // owner: past this scroll offset, or off screen, the loop stops and nothing moves
    freezeAfterScrollPx: 80
  };

  /* Expressions as action units, built only from squares that exist (spec [2][6]):
     smile = mouth corners up one square (AU12) · warm = smile + a lighter cheek square (AU6; the eye is one row tall, so it cannot narrow)
     interested = brows up one square (AU1+2) · thinking = one brow up, eyes aside, mouth one square aside · laugh = wide mouth, corners up, eyes shut */
  var EXPR = {
    neutral:    {},
    smile:      { corners: 1 },
    warm:       { corners: 1, cheeks: 1 },
    interested: { browL: 1, browR: 1 },
    thinking:   { browR: 1, look: 1, aside: 1 },
    laugh:      { browL: 1, browR: 1, corners: 1, cheeks: 1, squint: 1, mouth: 3 }
  };
  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function easeOut(t) { return 1 - (1 - t) * (1 - t); }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); }

  function createPixelHead(canvas) {
    var ctx = canvas.getContext('2d'), C = CFG;
    canvas.style.aspectRatio = cols + ' / ' + rows;
    var px = [], at = {};
    GRID.forEach(function (row, y) { row.split('').forEach(function (k, x) {
      if (!COL[k]) return;
      var c = rgb(COL[k]);
      // eyes and mouth swap in one tick (never tweened); everything else cross-fades
      var p = { gx: x, gy: y, c0: COL[k], t: c, r: [c[0], c[1], c[2]], snap: (y === 9 && (k === 'L' || k === 'E')) || ((y === 13 || y === 14) && x >= 6 && x <= 10) };
      px.push(p); at[x + ',' + y] = p;
    }); });
    var unit = 1, ratio = 1, oy = 0, rot = 0, poseWas = '', du = 1, ox0 = 0, oy0 = 0;   // du = one square in whole device pixels, so every column is the same width
    canvas.style.transformOrigin = C.tiltPivot;
    function pose() {                                            // tilt and nod move the element, so every square stays a crisp square that is turned
      var t = oy || rot ? 'translateY(' + oy + 'px) rotate(' + rot.toFixed(2) + 'deg)' : '';
      if (t !== poseWas) { canvas.style.transform = t; poseWas = t; }
    }
    function bez(t) {                                            // cubic-bezier(.2,.8,.2,1)
      var u = t, i, x, d;
      for (i = 0; i < 8; i++) { x = 3 * (1 - u) * (1 - u) * u * 0.2 + 3 * (1 - u) * u * u * 0.2 + u * u * u - t; d = 0.6 * (1 - u) * (1 - u) + 2.4 * u * u; if (Math.abs(x) < 1e-4 || d < 1e-6) break; u -= x / d; }
      u = Math.max(0, Math.min(1, u));
      return 3 * (1 - u) * (1 - u) * u * 0.8 + 3 * (1 - u) * u * u + u * u * u;
    }
    function fit() {
      ratio = window.devicePixelRatio || 1;
      var w = canvas.clientWidth; if (!w) return;
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(w * rows / cols * ratio);
      du = Math.max(1, Math.floor(Math.min(canvas.width / cols, canvas.height / rows))); unit = du / ratio;
      ox0 = Math.floor((canvas.width - du * cols) / 2); oy0 = Math.floor((canvas.height - du * rows) / 2);
      paint();
    }
    function paint() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      px.forEach(function (p) {
        ctx.fillStyle = 'rgb(' + (p.r[0] | 0) + ',' + (p.r[1] | 0) + ',' + (p.r[2] | 0) + ')';
        ctx.fillRect(ox0 + (p.gx + PAD) * du, oy0 + (p.gy + PAD) * du, du, du);
      });
    }

    /* ---- face targets ---- */
    var S = { lid: 0, look: 0, mouth: 0 }, exprName = 'neutral', expr = EXPR.neutral;
    function set(x, y, c) { var p = at[x + ',' + y]; if (p) p.t = typeof c === 'string' ? rgb(c) : c; }
    function face() {
      px.forEach(function (p) { p.t = rgb(p.c0); });
      var e = expr, x;
      if (e.browL) { for (x = 3; x <= 5; x++) { set(x, 7, COL.S); set(x, 6, COL.b); } }
      if (e.browR) { for (x = 10; x <= 12; x++) { set(x, 7, COL.S); set(x, 6, COL.b); } }
      var lid = e.squint ? 1 : S.lid, look = S.look || e.look || 0;       // lid: 0 open, .5 half, 1 closed
      [3, 10].forEach(function (x0) {                                    // a lens is three squares wide, pupil in the middle
        for (var i = 0; i < 3; i++) set(x0 + i, 9, mix(rgb(COL.L), rgb(LID), lid));
        if (lid < 1) set(x0 + 1 + look, 9, mix(rgb(COL.E), rgb(LID), lid));
      });
      if (e.cheeks) { set(3, 11, CHEEK); set(12, 11, CHEEK); }
      if (e.corners) { set(5, 12, COL.M); set(10, 12, COL.M); }           // corners turn up one square, into the ends of the moustache
      if (e.aside) { set(6, 13, COL.S); set(10, 13, COL.M); }             // mouth slides one square aside
      // mouth shapes (spec X/B/C/D): 0 lips · 1 a slit in the middle · 2 the lip row open · 3 jaw drops into the beard row
      var m = Math.max(S.mouth, e.mouth || 0), a = e.aside ? 1 : 0;
      if (m === 1) { set(7 + a, 13, IN); set(8 + a, 13, IN); }
      if (m >= 2) { for (x = 6 + a; x <= 9 + a; x++) set(x, 13, IN); }
      if (m >= 3) { set(7 + a, 14, IN); set(8 + a, 14, IN); }
    }
    function setExpression(name) { exprName = EXPR[name] ? name : 'neutral'; expr = EXPR[exprName]; }

    /* ---- state ---- */
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function between(r) { return r[0] + rnd() * (r[1] - r[0]); }
    var inCall = false, phase = 'idle', phaseFn = null, forced = null;
    var tSpeak = 0, tListen = 0;
    var env = 0, prevEnv = 0, gateOpen = false, silentMs = 9999, shape = 0, holdMs = 0, peak = 0.2, gain = 1, sinceBeat = 9999, spokeMs = 0;
    var listenL = 0, heardMs = 0, listenQuiet = 9999;
    var blinkAge = -1, nextBlink = C.blinkRest[0] + Math.random() * (C.blinkRest[1] - C.blinkRest[0]);
    var gazeLeft = 0, gazeDir = 0, nextGaze = 3000;
    var nod = null, nextBack = 5000;
    var tiltNow = 0, tiltFrom = 0, tiltTo = 0, tiltAge = 0, tiltDur = 1, tiltUser = 0;
    var curiousLeft = 0, sinceCurious = 99999, curiousDir = 1, thinkLeft = 0, smileLeft = 0, warmLeft = 0;
    var flap = 0, flapI = 0, FLAP = [1, 2, 1, 0, 2, 1, 0, 1, 2, 3, 1, 0];
    var hovering = false, userExpr = 'neutral', lookUser = 0, ptr = null;
    function side(nearOnly) {                                    // which way is the cursor from the head: -1 left, 0 over it (or far away), 1 right
      if (!ptr) return 0;
      var b = canvas.getBoundingClientRect(), dx = ptr.x - (b.left + b.width / 2), dy = ptr.y - (b.top + b.height / 2);
      if (nearOnly && Math.hypot(dx, dy) > C.glanceNearPx + b.width / 2) return 0;
      return Math.abs(dx) < b.width * 0.3 ? 0 : dx < 0 ? -1 : 1;
    }
    function blinkNow() { if (blinkAge < 0) blinkAge = 0; }
    function nodNow(depth, down, up) { nod = { age: 0, amp: Math.max(C.nodPx[0], Math.min(C.nodPx[1], Math.round(unit * depth))), down: down, up: up }; sinceBeat = 0; }
    function tiltGo(deg) { if (deg === tiltTo) return; tiltFrom = tiltNow; tiltTo = deg; tiltAge = 0; tiltDur = Math.abs(deg) > Math.abs(tiltFrom) ? C.tiltInMs : C.tiltOutMs; }

    function lipsync(dt) {                                       // research.md section 3, as written
      var loud = Math.min(1, Math.pow(tSpeak * gain, C.curve));
      env += (loud - env) * (1 - Math.exp(-dt / (loud > env ? C.attackMs : C.releaseMs)));
      gateOpen = gateOpen ? env > C.gateOff : env > C.gateOn;
      silentMs = gateOpen ? 0 : silentMs + dt;
      var target = 0;
      if (gateOpen) for (var i = 0; i < 3; i++) if (env > C.levels[i] + (i + 1 > shape ? C.hyst : -C.hyst)) target = i + 1;
      if (silentMs > C.silenceCloseMs) target = 0;
      holdMs += dt;
      if (target !== shape && holdMs >= C.minHoldMs) {           // never closed <-> wide directly: pass through "open"
        var d = Math.abs(target - shape); shape += (target > shape ? 1 : -1) * (d > 2 ? 2 : d); holdMs = 0;
      }
      peak = Math.max(tSpeak, peak * Math.exp(-dt / C.peakDecayMs));
      gain = Math.max(1, Math.min(C.gainMax, C.gainTarget / Math.max(peak, 0.01)));
      sinceBeat += dt;
      if (env - prevEnv > C.beatRise && sinceBeat > C.beatGapMs && !nod)      // loudness peak -> beat nod, deeper when louder
        nodNow(C.nodUnits[0] + (C.nodUnits[1] - C.nodUnits[0]) * env, C.nodDownMs, C.nodUpMs);
      prevEnv = env;
    }

    function frame(dt) {
      var e = 'neutral';
      if (smileLeft > 0) smileLeft -= dt; if (warmLeft > 0) warmLeft -= dt;
      if (gazeLeft > 0) gazeLeft -= dt;

      if (inCall) {
        lipsync(dt);
        listenL += (tListen - listenL) * (1 - Math.exp(-dt / (tListen > listenL ? C.attackMs : C.releaseMs)));
        var speaking = gateOpen || silentMs < 500;
        var hearing = listenL > C.gateOn; listenQuiet = hearing ? 0 : listenQuiet + dt;
        var listening = !speaking && listenQuiet < 500;
        if (gateOpen) spokeMs += dt;
        if (spokeMs > C.phraseMinMs && silentMs > C.phraseEndSilenceMs) {      // phrase end: settle nod + blink, sometimes a brief smile
          spokeMs = 0; if (!nod) nodNow(C.nodUnits[0], C.backchannelDownMs, C.backchannelUpMs); blinkNow();
          if (rnd() < C.phraseSmileChance) smileLeft = C.phraseSmileMs;
        }
        if (hearing) heardMs += dt;
        if (!speaking && heardMs > 500 && listenQuiet > C.thinkAfterSilenceMs && thinkLeft <= 0) { thinkLeft = C.thinkMaxMs; heardMs = 0; }
        if (thinkLeft > 0) { thinkLeft -= dt; if (gateOpen || hearing) thinkLeft = 0; }
        var ph = gateOpen || (speaking && phase === 'speaking') ? 'speaking' : listening && thinkLeft <= 0 ? 'listening' : thinkLeft > 0 ? 'thinking' : 'idle';
        if (forced) ph = forced;
        if (ph !== phase) {
          phase = ph; if (phaseFn) phaseFn(phase);
          if (ph === 'speaking') { gazeDir = rnd() < 0.5 ? -1 : 1; gazeLeft = between(C.turnStartAway); nextGaze = between(C.glanceEvery); blinkNow(); }
          if (ph === 'listening') { gazeLeft = 0; nextBack = between(C.backchannelEvery); if (sinceCurious > C.curiousEveryMs) { curiousLeft = between(C.curiousHold); curiousDir = rnd() < 0.5 ? -1 : 1; sinceCurious = 0; } }
          if (ph === 'thinking') { blinkNow(); curiousLeft = 0; }
        }
        sinceCurious += dt; if (curiousLeft > 0) curiousLeft -= dt;
        S.mouth = shape;
        if (phase === 'speaking') {
          nextGaze -= dt;
          if (nextGaze <= 0) { gazeDir = rnd() < 0.5 ? -1 : 1; gazeLeft = between(C.glanceHold); nextGaze = between(C.glanceEvery); }
          S.look = gazeLeft > 0 ? gazeDir : 0;
          e = smileLeft > 0 ? 'smile' : 'neutral'; tiltGo(0);
        } else if (phase === 'listening') {
          S.look = 0;                                            // eyes stay on the visitor
          nextBack -= dt; if (nextBack <= 0) { nodNow(C.nodUnits[0], C.backchannelDownMs, C.backchannelUpMs); nextBack = between(C.backchannelEvery); }
          e = curiousLeft > 0 ? 'interested' : 'neutral'; tiltGo(curiousLeft > 0 ? C.tiltListening * curiousDir : 0);
        } else if (phase === 'thinking') {
          S.look = 0; e = 'thinking'; tiltGo(-C.tiltThinking * curiousDir);
        } else { S.look = 0; e = smileLeft > 0 ? 'smile' : userExpr; tiltGo(0); }
      } else {
        // at rest: a still portrait. Rare blinks, a glance when the cursor comes near. Expression and tilt only on hover / focus.
        if (flap) { flap -= dt; if (flap <= 0) { S.mouth = FLAP[flapI++ % FLAP.length]; flap = 99; } }
        S.look = lookUser || side(true);
        e = hovering || warmLeft > 0 ? 'warm' : smileLeft > 0 ? 'smile' : userExpr;
        tiltGo(hovering ? C.tiltHover * (side(false) || -1) : tiltUser);
      }
      if (e !== exprName) setExpression(e);

      // blink: half -> closed -> half
      nextBlink -= dt;
      if (nextBlink <= 0) { blinkNow(); nextBlink = rnd() < C.doubleBlinkChance ? 300 : between(!inCall ? C.blinkRest : phase === 'speaking' ? C.blinkSpeaking : C.blinkListening); }
      if (blinkAge >= 0) {
        blinkAge += dt;
        S.lid = blinkAge <= C.blinkHalfIn ? 0.5 : blinkAge <= C.blinkHalfIn + C.blinkClosed ? 1 : blinkAge <= C.blinkHalfIn + C.blinkClosed + C.blinkHalfOut ? 0.5 : 0;
        if (S.lid === 0) blinkAge = -1;
      }
      // nod: down ease-out, back ease-in-out, whole pixels, no overshoot
      oy = 0; var nv = 0;
      if (nod) {
        nod.age += dt;
        var v = nod.age < nod.down ? easeOut(nod.age / nod.down) : 1 - easeInOut(Math.min(1, (nod.age - nod.down) / nod.up));
        nv = v; oy = Math.round(nod.amp * v); if (nod.age >= nod.down + nod.up) nod = null;
      }
      // tilt: eased, applied as a rigid rotate of the whole head
      if (tiltNow !== tiltTo) { tiltAge += dt; var tt = Math.min(1, tiltAge / tiltDur); tiltNow = tt >= 1 ? tiltTo : tiltFrom + (tiltTo - tiltFrom) * bez(tt); }
      rot = tiltNow + C.nodDeg * nv * (tiltNow < 0 ? -1 : 1);
      pose();

      face();
      var f = 1 - Math.exp(-dt / C.fadeTauMs);
      px.forEach(function (p) {
        for (var c = 0; c < 3; c++) { if (p.snap) p.r[c] = p.t[c]; else { p.r[c] += (p.t[c] - p.r[c]) * f; if (Math.abs(p.t[c] - p.r[c]) < 1.5) p.r[c] = p.t[c]; } }
      });
      paint();
    }

    /* ---- loop: runs only while the head is on screen and the visitor has not scrolled into the work (a call keeps it alive) ---- */
    var last = 0, acc = 0, running = false, onscreen = true, paused = false;
    function awake() { return !paused && !document.hidden && (inCall ? onscreen : onscreen && scrollY <= C.freezeAfterScrollPx); }
    function run(now) {
      if (!awake()) { running = false; return; }
      acc += Math.min(100, now - (last || now)); last = now;
      if (acc >= C.tickMs) { if (babbleOn) babbleTick(acc); frame(acc); acc = 0; }
      requestAnimationFrame(run);
    }
    function wake() { if (!running && awake()) { running = true; last = 0; requestAnimationFrame(run); } }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { onscreen = en[0].isIntersecting; wake(); }).observe(canvas);
    addEventListener('scroll', wake, { passive: true }); document.addEventListener('visibilitychange', wake);

    function call(on) {
      if (on === inCall) return; inCall = on;
      flap = 0; S.mouth = 0; S.look = 0; tSpeak = tListen = 0; env = prevEnv = listenL = 0; shape = 0; gateOpen = false; silentMs = listenQuiet = 9999;
      spokeMs = heardMs = 0; thinkLeft = curiousLeft = 0; gazeLeft = 0; nod = null; sinceCurious = 99999; phase = 'idle';
      if (on) { smileLeft = 0; nextBlink = 1500; } else { warmLeft = C.goodbyeSmileMs; nextBlink = between(C.blinkRest); }   // ending the call: a warm smile
      wake();
    }

    /* ---- the ?talk= preview has no audio: a procedural voice (syllables at ~4 to 6 Hz, uneven loudness, breaths) ---- */
    var babbleOn = false, syl = 0, sylLen = 0, amp = 0, rest = 0;
    function babbleTick(dt) {
      var level = 0;
      if (rest > 0) rest -= dt;
      else {
        syl += dt;
        if (syl >= sylLen) { syl = 0; sylLen = 165 + rnd() * 85; amp = 0.05 + Math.pow(rnd(), 1.6) * 0.4; if (rnd() < 0.13) rest = 180 + rnd() * 260; }
        if (rest <= 0) level = amp * Math.pow(Math.sin(Math.PI * syl / sylLen), 0.8);
      }
      tSpeak = level;
    }
    function babble(on) { on = !!on; if (on === babbleOn) return; babbleOn = on; syl = sylLen = rest = 0; if (!on) tSpeak = 0; }

    addEventListener('pointermove', function (ev) { ptr = { x: ev.clientX, y: ev.clientY }; }, { passive: true });
    addEventListener('resize', fit); fit(); face(); paint();
    wake();
    return {
      setSpeaking: function (l) { tSpeak = Math.max(0, Math.min(1, +l || 0)); },
      setListening: function (l) { tListen = Math.max(0, Math.min(1, +l || 0)); },
      setExpression: function (n) { userExpr = EXPR[n] ? n : 'neutral'; },
      setTilt: function (d) { tiltUser = Math.max(-8, Math.min(8, +d || 0)); },
      call: call, babble: babble, onPhase: function (fn) { phaseFn = fn; },
      force: function (p) { forced = p || null; },
      pause: function (on) { paused = !!on; wake(); },
      rest: function () { warmLeft = smileLeft = 0; hovering = false; flap = 0; S.mouth = 0; for (var i = 0; i < 12; i++) frame(34); },
      hover: function (on) { hovering = !!on; },
      smileFor: function (ms) { warmLeft = ms; },
      pointer: function (x, y) { ptr = { x: x, y: y }; },
      speak: function (on) { flap = on ? 1 : 0; if (!on) S.mouth = 0; },
      mouth: function (n) { S.mouth = n; },
      look: function (d) { lookUser = Math.max(-1, Math.min(1, d | 0)); },
      fit: fit, expressions: Object.keys(EXPR), config: CFG
    };
  }
  window.createPixelHead = createPixelHead;
  var main = document.getElementById('portrait');
  if (main) window.HEAD = createPixelHead(main);
})();

/* ── Hero controller: the head is the Talk button, the bubble is its invitation ──────────────────────────
   Greeting once per visit (sessionStorage): the bubble unfolds from the head, says hi, then the invitation stays put.
   Past 80px of scroll the bubble folds back into the head; back at the top it unfolds straight to the settled text.
   window.TalkHead.room(open) / .status(text, live) let the page's call controller turn the bubble into the call status. */
(function () {
  var H = window.HEAD, btn = document.getElementById('talk');
  if (!H || !btn) return;
  var bw = btn.querySelector('.bw'), main = btn.querySelector('[data-main]'), sub = btn.querySelector('[data-sub]');
  if (!bw || !main) return;
  var touch = !matchMedia('(hover:hover) and (pointer:fine)').matches || innerWidth < 768;
  var verb = touch ? 'Tap' : 'Click';
  var HELLO = 'Hey there!', INVITE = verb + ' me and let’s talk.', NOTE = 'A voice call with my AI, in my voice';
  var LABEL = { idle: btn.getAttribute('aria-label') || 'Talk to me', call: 'End the call' };
  var AWAY = H.config.freezeAfterScrollPx, WIDE = 1100;   // WIDE: from here up the call room sits beside the hero instead of over it
  if (sub) sub.textContent = NOTE;

  var timer = null, swapT = null, pending = null;
  function say(text) { clearTimeout(timer); clearTimeout(swapT); btn.classList.remove('swap'); main.textContent = text; }
  function fadeSay(text, mid) {                     // cross-fade: the words fade out, change, fade back in; the bubble itself stays
    clearTimeout(timer); clearTimeout(swapT); btn.classList.add('swap');
    pending = text;
    swapT = setTimeout(function () { if (mid) mid(); main.textContent = text; btn.classList.remove('swap'); }, 130);
  }
  function type(text, done) {                       // types once, the mouth moves with it
    clearTimeout(timer); var i = 0; main.textContent = ''; btn.classList.add('typing'); H.speak(true);
    (function step() {
      main.textContent = text.slice(0, ++i);
      if (i < text.length) timer = setTimeout(step, 42);
      else { H.speak(false); btn.classList.remove('typing'); if (done) timer = setTimeout(done, 0); }
    })();
  }

  /* the bubble: unfold (slow once, quick afterwards) and fold */
  var folded = true, foldT = null, fin = null;
  function drop() { clearTimeout(foldT); if (fin) bw.removeEventListener('animationend', fin); fin = null; }
  function unfold(quick, then) {
    drop(); folded = false;
    btn.classList.remove('closed', 'nofx'); btn.classList.toggle('quick', !!quick); btn.classList.add('open');
    var go = function () { drop(); if (then) then(); else btn.classList.add('txt'); };
    fin = function (e) { if (e.target === bw) go(); }; bw.addEventListener('animationend', fin);
    foldT = setTimeout(go, quick ? 300 : 440);      // safety net if the animation never reports
  }
  function fold(then) {
    drop(); folded = true; btn.classList.remove('open', 'txt', 'nofx', 'quick'); btn.classList.add('closed');
    foldT = setTimeout(function () { if (then) then(); }, 240);
  }
  function quiet() { clearTimeout(timer); H.speak(false); btn.classList.remove('typing'); btn.classList.add('ready'); }
  function settle() {
    quiet(); say(INVITE);
    if (scrollY > AWAY) { folded = true; return; }
    folded = false; btn.classList.add('open', 'nofx', 'txt'); nap(SHOW);
  }

  /* the invitation doesn't stay up: it shows for SHOW ms, folds away, and peeks back for SHOW ms every GAP ms
     (only at the top of the page, never during a call). Hovering the head brings it out and holds it. */
  var SHOW = 7000, GAP = 25000, napT = null, hovered = false;
  function idle() { return !inRoom && !ending && scrollY <= AWAY; }
  function nap(ms) { clearTimeout(napT); napT = setTimeout(tuck, ms); }
  function tuck() {
    clearTimeout(napT);
    if (!idle()) return;
    if (hovered || btn.classList.contains('typing')) { nap(SHOW); return; }
    if (!folded) fold();
    napT = setTimeout(peek, GAP);
  }
  function peek() {
    clearTimeout(napT);
    if (!idle()) return;
    if (folded) { say(INVITE); unfold(true); H.speak(true); setTimeout(function () { H.speak(false); }, 500); }
    nap(SHOW);
  }

  var seen = false; try { seen = sessionStorage.getItem('talkhead-greeted') === '1'; } catch (e) {}
  var inRoom = false, ending = false;
  if (seen) settle();
  else {
    try { sessionStorage.setItem('talkhead-greeted', '1'); } catch (e) {}
    timer = setTimeout(function () {                // the one performance: unfold, smile, say hi, then the invitation stays put
      if (inRoom || scrollY > AWAY) { settle(); return; }
      H.look(0); H.smileFor(2600);
      unfold(false, function () {
        btn.classList.add('txt');
        type(HELLO, function () { timer = setTimeout(function () { btn.classList.add('ready'); type(INVITE, function () { nap(SHOW); }); }, 600); });
      });
    }, 300);
  }

  function beside() { return innerWidth >= WIDE; }
  addEventListener('scroll', function () {
    if (ending) return;
    var away = scrollY > AWAY;
    if (away) clearTimeout(napT);
    if (away && !folded) {
      quiet();
      fold(function () { if (!inRoom) say(INVITE); });
      H.rest();                                     // the head's loop stops past the threshold: settle its face to neutral first
    } else if (!away && folded && !(inRoom && !beside())) { if (inRoom) unfold(true); else if (!ending) peek(); }
  }, { passive: true });

  /* hover, focus */
  btn.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { H.hover(true); hovered = true; if (folded && idle()) peek(); } });
  btn.addEventListener('pointerleave', function () { H.hover(false); if (hovered) { hovered = false; if (idle() && !folded) nap(2500); } });
  btn.addEventListener('focus', function () { if (btn.matches(':focus-visible')) H.hover(true); });
  btn.addEventListener('blur', function () { H.hover(false); });

  /* the call room. Beside the hero (wide screens) the bubble stays and shows the call status; when the room covers
     the page the bubble folds and the hero head's loop pauses: the room's head is the face. */
  function subText(live) { if (sub) sub.textContent = inRoom ? verb + (live ? ' me to end' : ' me to close') : NOTE; }
  window.TalkHead = {
    room: function (open, text) {
      if (open === inRoom) return;
      inRoom = open; ending = false; quiet(); drop(); clearTimeout(napT);
      btn.setAttribute('aria-label', open ? LABEL.call : LABEL.idle);
      if (open) {
        H.pause(!beside());
        if (!beside()) { if (!folded) fold(); else btn.classList.remove('open', 'txt'); say(text || ''); return; }
        if (scrollY > AWAY) { say(text || ''); subText(true); btn.classList.add('incall'); return; }
        if (folded || !btn.classList.contains('open')) { say(text || ''); subText(true); btn.classList.add('incall'); unfold(true); }
        else { btn.classList.add('txt'); fadeSay(text || '', function () { subText(true); btn.classList.add('incall'); }); }
      } else {
        H.pause(false);
        var back = function () { say(INVITE); subText(); btn.classList.remove('incall'); };
        if (folded || !btn.classList.contains('incall')) { back(); if (folded && scrollY <= AWAY) unfold(true); nap(SHOW); return; }
        ending = true; H.smileFor(2000);
        fadeSay('Good talking to you.', function () { subText(); btn.classList.remove('incall'); });
        timer = setTimeout(function () { fold(function () { back(); ending = false; napT = setTimeout(peek, GAP); }); }, 2000);
      }
    },
    status: function (text, live) {
      if (!inRoom) return;
      if (btn.classList.contains('swap') && text === pending) return;       // the opening cross-fade is already bringing this text in
      say(text || ''); btn.classList.add('incall'); subText(live);
    }
  };
})();
