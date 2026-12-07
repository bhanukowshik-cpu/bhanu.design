/* "How I build with agents" (homepage section #agents). Three beats:
   1. the numbers count up once, when the row comes into view;
   2. the loop plays the real story: builders hand work to the verifier, which
      sends round 1 back ("not yet"), then passes round 2 and it moves on to the
      ledger and the copy guard. Pauses off-screen; a click pins a stage;
   3. "Ask the build log" streams an answer from /api/ask with numbered sources. */
(function () {
  var sec = document.getElementById('agents');
  if (!sec) return;
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

  /* ---------- 1. numbers ---------- */
  var nums = sec.querySelectorAll('.ag-stats b[data-n]');
  var counted = false;
  var sio = new IntersectionObserver(function (es) {
    if (counted || !es[0].isIntersecting) return;
    counted = true; sio.disconnect();
    var t0 = performance.now();
    (function tick(now) {
      var p = Math.min(1, (now - t0) / 1400), e = ease(p);
      nums.forEach(function (b) { b.textContent = Math.round(+b.dataset.n * e).toLocaleString('en-US'); });
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }, { threshold: 0.4 });
  nums.forEach(function (b) { b.textContent = '0'; });
  sio.observe(sec.querySelector('.ag-stats'));

  /* ---------- 2. the loop ---------- */
  var loop = document.getElementById('agLoop');
  var tabs = [].slice.call(loop.querySelectorAll('[role="tab"]'));
  var panes = [].slice.call(loop.querySelectorAll('.ag-pane'));
  var rail = loop.querySelector('.ag-rail');
  var verdict = document.getElementById('agVerdict');
  /* stage index + verdict on the rail: the one detour is round 1 failing */
  var STORY = [[0], [1], [2], [3, 'no', 'Not yet · round 1'], [2], [3, 'ok', 'Passed · round 2'], [4], [5]];
  var step = 0, timer = 0, visible = false, pinnedUntil = 0, cur = -1;

  function xFor(i) {
    var r = rail.getBoundingClientRect();
    if (window.matchMedia('(max-width:767px)').matches) return (i / (tabs.length - 1)) * r.width;
    return tabs[i].getBoundingClientRect().left - r.left;
  }
  function show(i, v, label) {
    var x = Math.max(0, xFor(i));
    loop.style.setProperty('--x', x + 'px');
    if (v) { loop.dataset.v = v; verdict.textContent = label; } else delete loop.dataset.v;
    if (i === cur) return;
    cur = i;
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
    panes.forEach(function (p, k) { p.classList.toggle('on', k === i); });
  }
  function run() {
    clearTimeout(timer);
    if (!visible || document.hidden) return;
    if (performance.now() < pinnedUntil) { timer = setTimeout(run, pinnedUntil - performance.now()); return; }
    var s = STORY[step];
    show(s[0], s[1], s[2]);
    timer = setTimeout(function () { step = (step + 1) % STORY.length; run(); }, s[1] ? 3200 : 2600);
  }
  tabs.forEach(function (t, k) {
    t.addEventListener('click', function () {
      pinnedUntil = performance.now() + 9000;
      show(k);
      /* resume the story from just after the stage that was picked */
      step = STORY.findIndex(function (s, j) { return j > 0 && s[0] === k && !s[1]; });
      step = step < 0 ? 0 : (step + 1) % STORY.length;
      run();
    });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var n = tabs[(k + d + tabs.length) % tabs.length]; n.focus(); n.click();
    });
  });
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; run(); }, { threshold: 0.35 }).observe(loop);
  document.addEventListener('visibilitychange', run);
  window.addEventListener('resize', function () { if (cur >= 0) loop.style.setProperty('--x', Math.max(0, xFor(cur)) + 'px'); });
  show(0);

  /* ---------- 3. ask the build log ---------- */
  var API = (location.hostname === 'localhost' ? 'http://localhost:8788' : '') + '/api/ask';
  var form = document.getElementById('agForm'), q = document.getElementById('agQ'), go = document.getElementById('agGo');
  var out = document.getElementById('agOut'), ans = document.getElementById('agAns'), srcList = document.getElementById('agSrc');
  var busy = false;

  sec.querySelectorAll('.ag-chips button').forEach(function (b) {
    b.addEventListener('click', function () { q.value = b.textContent; ask(); });
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(); });

  function say(text) { ans.classList.remove('typing'); ans.innerHTML = '<span class="ag-err"></span>'; ans.firstChild.textContent = text; }

  async function ask() {
    var text = q.value.trim();
    if (!text || busy) return;
    busy = true; go.disabled = true;
    out.hidden = false; ans.textContent = ''; ans.classList.add('typing'); srcList.innerHTML = '';
    var sources = [], cited = [], block = null, blockCites = null;
    try {
      var r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: text }) });
      if (!r.ok) {
        var j = await r.json().catch(function () { return {}; });
        say((j.error && (j.error.message || j.error)) || 'The build log is offline right now. Try again in a minute.');
        return;
      }
      var rd = r.body.getReader(), dec = new TextDecoder(), buf = '', stop = '';
      for (;;) {
        var c = await rd.read(); if (c.done) break;
        buf += dec.decode(c.value, { stream: true });
        var parts = buf.split('\n\n'); buf = parts.pop();
        parts.forEach(function (raw) {
          var ev = (raw.match(/^event: (.*)$/m) || [])[1], dl = (raw.match(/^data: (.*)$/m) || [])[1];
          if (!dl) return;
          var d; try { d = JSON.parse(dl); } catch (e) { return; }
          if (ev === 'sources') { sources = d; return; }
          if (d.type === 'content_block_start' && d.content_block.type === 'text') {
            block = document.createElement('span'); blockCites = []; ans.appendChild(block);
          } else if (d.type === 'content_block_delta' && block) {
            if (d.delta.type === 'text_delta') block.appendChild(document.createTextNode(d.delta.text));
            else if (d.delta.type === 'citations_delta') {
              var n = d.delta.citation.document_index;
              if (blockCites.indexOf(n) < 0) blockCites.push(n);
              if (cited.indexOf(n) < 0) cited.push(n);
            }
          } else if (d.type === 'content_block_stop' && block) {
            blockCites.forEach(function (n) { var s = document.createElement('sup'); s.textContent = n + 1; block.appendChild(s); });
            block = null;
          } else if (d.type === 'message_delta' && d.delta && d.delta.stop_reason) stop = d.delta.stop_reason;
          else if (d.type === 'error') stop = 'error';
        });
      }
      ans.classList.remove('typing');
      if (stop === 'error') { say('The build log is offline right now. Try again in a minute.'); return; }
      if (stop === 'refusal' || !ans.textContent.trim()) { say('That one is outside the build log. Try asking how the agents checked each other.'); return; }
      cited.sort(function (a, b) { return a - b; }).forEach(function (n, k) {
        var s = sources[n]; if (!s) return;
        var li = document.createElement('li'); li.style.animationDelay = (k * 80) + 'ms';
        li.innerHTML = '<b></b><code></code><span></span>';
        li.children[0].textContent = n + 1; li.children[1].textContent = s.src; li.children[2].textContent = s.date;
        srcList.appendChild(li);
      });
    } catch (e) {
      say('The build log is offline right now. Try again in a minute.');
    } finally {
      busy = false; go.disabled = false; ans.classList.remove('typing');
    }
  }
})();

/* Footer commit grid: one cell per day, columns are weeks (Sun–Sat), newest on the right. */
(function () {
  var fig = document.getElementById('gh'); if (!fig) return;
  var grid = document.getElementById('ghGrid'), tip = document.getElementById('ghTip'), base = tip.textContent;
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function lvl(n) { return n === 0 ? '' : n < 4 ? 'l1' : n < 16 ? 'l2' : n < 51 ? 'l3' : 'l4'; }
  function fmt(d) { return MON[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear(); }
  fetch('/data/commits.json').then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (D) {
    var start = new Date(D.start + 'T00:00:00Z'), today = new Date(D.today + 'T00:00:00Z');
    var weeks = 0, data = D;
    function draw() {
      var w = innerWidth < 768 ? 22 : 53; if (w === weeks) return; weeks = w;
      var skip = (53 - w) * 7, cells = data.counts.slice(skip), shown = 0;
      grid.style.gridTemplateColumns = 'repeat(' + w + ',1fr)';
      grid.textContent = '';
      cells.forEach(function (n, i) {
        var c = document.createElement('i'), day = new Date(start.getTime() + (skip + i) * 864e5);
        if (day > today) c.className = 'f';
        else { c.className = lvl(n); c.dataset.n = n; c.dataset.d = fmt(day); shown += n; }
        c.style.setProperty('--d', (Math.floor(i / 7) * 14 + (i % 7) * 10) + 'ms');
        grid.appendChild(c);
      });
      document.getElementById('ghTotal').textContent = (w === 53 ? data.total : shown).toLocaleString('en-US');
      fig.querySelector('figcaption span').lastChild.textContent = w === 53 ? ' commits in the last year' : ' commits in the last 5 months';
      grid.setAttribute('aria-label', (w === 53 ? data.total : shown) + ' commits; busiest days are darker.');
    }
    document.getElementById('ghSub').textContent = 'across ' + data.repos + ' repos · as of ' + fmt(today);
    draw(); fig.hidden = false;
    addEventListener('resize', draw);
    grid.addEventListener('pointerover', function (e) {
      var c = e.target; if (c.dataset && c.dataset.d) tip.textContent = c.dataset.d + ' · ' + c.dataset.n + (c.dataset.n === '1' ? ' commit' : ' commits');
    });
    grid.addEventListener('pointerleave', function () { tip.textContent = base; });
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { fig.classList.add('on'); o.disconnect(); } }, { threshold: .3 }).observe(fig);
  }).catch(function () {});
})();
