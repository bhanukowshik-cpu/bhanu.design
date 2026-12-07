/* Prototype behaviour shared by a.html, b.html, c.html. Clicking the head toggles a faked call (HEAD.demo).
   With TALK.fold (direction A) the bubble unfolds from the head, folds away past 80px of scroll, and comes back at the top.
   URL helpers for captures: ?hold (the entrance waits for TALKUI.enter()) · ?s=final (skip the greeting) · ?s=hover · ?s=call · ?manual (clock driven by HEAD.step) · ?fresh (replay the greeting) */
(function () {
  var T = window.TALK || {}, H = window.HEAD, btn = document.getElementById('talk');
  var main = btn.querySelector('[data-main]'), q = new URLSearchParams(location.search), force = q.get('s');
  var touch = !matchMedia('(hover:hover) and (pointer:fine)').matches || innerWidth < 768;
  var verb = touch ? 'Tap' : 'Click';
  var INVITE = (T.invite || '{verb} me to talk').replace('{verb}', verb);
  var LABEL = { idle: 'Talk to me: a voice call with my AI, in my voice. Uses your microphone.', call: 'End the call' };
  var PHASE = { speaking: 'Talking…', listening: 'Listening…', thinking: 'Thinking…', idle: 'Go ahead, I’m listening' };
  btn.querySelectorAll('[data-verb]').forEach(function (n) { n.textContent = verb; });

  var timer = null;
  var swapT = null;
  function say(text) { clearTimeout(timer); clearTimeout(swapT); btn.classList.remove('swap'); main.textContent = text; }
  function fadeSay(text, mid) {                     // cross-fade: the words fade out, change, fade back in; the bubble itself stays
    clearTimeout(timer); clearTimeout(swapT); btn.classList.add('swap');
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
  /* the bubble: unfold (slow once, quick afterwards) and fold. Without TALK.fold these only set classes. */
  var FOLD = !!T.fold, HOLD = q.has('hold'), AWAY = 80, folded = false, foldT = null, fin = null, bw = btn.querySelector('.bw');
  function drop() { clearTimeout(foldT); if (fin && bw) bw.removeEventListener('animationend', fin); fin = null; }
  function unfold(quick, then) {
    drop(); folded = false;
    btn.classList.remove('closed', 'nofx'); btn.classList.toggle('quick', !!quick); btn.classList.add('shown', 'open');
    var go = function () { drop(); if (then) then(); else btn.classList.add('txt'); };
    if (!FOLD || !bw) { go(); return; }
    fin = function (e) { if (e.target === bw) go(); }; bw.addEventListener('animationend', fin);
    if (!HOLD) foldT = setTimeout(go, quick ? 300 : 440);          // safety net if the animation never reports
  }
  function fold(then) {
    drop(); folded = true; btn.classList.remove('open', 'txt', 'nofx', 'quick'); btn.classList.add('closed');
    foldT = setTimeout(function () { if (then) then(); }, 240);
  }
  function settle() {
    say(INVITE); btn.classList.remove('typing'); btn.classList.add('ready');
    if (FOLD && scrollY > AWAY) { folded = true; return; }
    btn.classList.add('shown', 'open', 'nofx', 'txt');
  }

  /* The greeting plays once per visit: the head smiles, says hi, then the invitation stays put as static text. */
  var seen = false; try { seen = sessionStorage.getItem('talkhead-greeted') === '1'; } catch (e) {}
  if (q.has('fresh')) seen = false;
  if (force || seen || q.has('manual') && !q.has('greet')) settle();
  else {
    try { sessionStorage.setItem('talkhead-greeted', '1'); } catch (e) {}
    btn.classList.add('greeting');
    var enter = function () {                       // the one performance: unfold, smile, say hi, then the invitation stays put
      if (T.type === false) { H.smileFor(1800); settle(); return; }
      if (FOLD && scrollY > AWAY) { settle(); return; }
      H.look(0); H.smileFor(2600);
      unfold(false, function () {
        btn.classList.add('txt');
        type(T.hello || 'Hi, I’m Bhanu.', function () {
          timer = setTimeout(function () { btn.classList.add('ready'); type(INVITE); }, 600);
        });
      });
    };
    if (HOLD) window.TALKUI = { enter: enter }; else setTimeout(enter, 300);
  }

  /* scrolled into the work: the bubble folds back into the head and the head goes neutral; back at the top it unfolds straight to the settled text */
  if (FOLD) addEventListener('scroll', function () {
    if (calling || ending) return;
    var away = scrollY > AWAY;
    if (away && !folded) {
      clearTimeout(timer); H.speak(false); H.smileFor(0); H.hover(false);
      fold(function () { say(INVITE); btn.classList.remove('typing'); btn.classList.add('ready'); });
      H.step(400);                                  // the head's loop stops past the threshold: settle its face to neutral first
    } else if (!away && folded) unfold(true);
  }, { passive: true });

  /* hover, focus, press */
  btn.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') H.hover(true); });
  btn.addEventListener('pointerleave', function () { H.hover(false); });
  btn.addEventListener('focus', function () { if (btn.matches(':focus-visible')) H.hover(true); });
  btn.addEventListener('blur', function () { H.hover(false); });

  /* the call (faked): the head talks, listens, thinks; the label follows the phase */
  var calling = false, ending = false;
  var idleT = null;
  H.onPhase(function (p) {                          // "idle" between turns is usually a breath: only say it if the silence lasts
    clearTimeout(idleT); if (!calling) return;
    if (p === 'idle') idleT = setTimeout(function () { if (calling) say(PHASE.idle); }, 900); else say(PHASE[p]);
  });
  function setCall(on) {
    calling = on; clearTimeout(timer); clearTimeout(idleT); H.speak(false);
    btn.classList.add('ready'); btn.classList.remove('typing');
    btn.setAttribute('aria-label', on ? LABEL.call : LABEL.idle);
    H.call(on); H.demo(on);
    var flip = function () { btn.classList.toggle('incall', on); };
    if (on) {                                       // the bubble stays and becomes the call UI: only its words change
      ending = false;
      if (folded || !btn.classList.contains('open')) { flip(); say(PHASE.idle); unfold(true); }
      else { drop(); btn.classList.add('txt'); fadeSay(PHASE.idle, flip); }
    } else {
      ending = true;
      fadeSay('Good talking to you.', flip);
      timer = setTimeout(function () {
        if (!FOLD) { say(INVITE); ending = false; return; }
        fold(function () { say(INVITE); ending = false; if (scrollY <= AWAY) unfold(true); });
      }, 2000);
    }
  }
  btn.addEventListener('click', function () { setCall(!calling); });
  btn.setAttribute('aria-label', LABEL.idle);

  if (force === 'hover') { btn.classList.add('is-hov'); H.pointer(0, 0); H.hover(true); }
  if (force === 'call') setCall(true);

  /* the site's square cursor; over the head it says what a click does (same pattern as "View project" on the tiles) */
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var d = document.createElement('div'); d.className = 'cur-dot'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<i></i><b>View project</b>'; document.body.appendChild(d);
  var root = document.documentElement, lab = d.querySelector('b');
  addEventListener('pointermove', function (e) {
    d.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
    root.classList.add('cur');
    var t = e.target, s = '';
    if (t && t.closest) {
      if (t.closest('#talk')) { s = 'p'; lab.textContent = calling ? 'End call' : 'Talk to me'; }
      else if (t.closest('.card')) { s = 'p'; lab.textContent = 'View project'; }
      else if (t.closest('a,button,[role=button],summary,canvas,label,select')) s = 'l';
      else if (t.closest('input,textarea,[contenteditable],h1,h2,h3,p,dd,dt,li,blockquote,figcaption')) s = 't';
    }
    d.className = 'cur-dot' + (s ? ' ' + s : '');
  }, { passive: true });
  document.addEventListener('mouseleave', function () { root.classList.remove('cur'); });
})();
