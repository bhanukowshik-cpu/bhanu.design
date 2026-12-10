/* Light-rise intro (WebGL), v2. The page opens on a deep dusk sky: blue-ink at
   the top with faint stars, violet in the middle, rose and amber haze near a
   horizon that glows with light rays. The horizon rises as a wide arc of warm
   light, and behind its edge the canvas turns transparent, so the light itself
   reveals the real page. Each hero element settles in as the light crosses
   it, while the page eases back from a slight push-in.
   Plays once per tab session; ?intro=1 forces it. Any click, key or scroll
   skips. Load synchronously in <head>.
   window.__lr.seek(t) shows the exact frame at t seconds (for checking/recording). */
(function () {
  var force = /[?&]intro=1/.test(location.search);
  try { if (!force && sessionStorage.getItem('lr-seen')) return; sessionStorage.setItem('lr-seen', '1'); } catch (e) {}

  var root = document.documentElement;
  root.classList.add('lr');

  var HOLD = 0.3, RISE = 0.95, H0 = -0.1, H1 = 1.7;
  var END = HOLD + RISE;
  function hAt(t) {
    var x = Math.min(Math.max((t - HOLD) / RISE, 0), 1);
    var k = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    return H0 + (H1 - H0) * k;
  }

  var style = document.createElement('style');
  style.textContent = [
    'html.lr:not(.lr-ready){background:#090a10}',
    'html.lr:not(.lr-ready) body{visibility:hidden}',
    '.lr-cv{position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483000;display:block;pointer-events:none}'
  ].join('\n');
  (document.head || root).appendChild(style);

  var FRAG = [
    'precision highp float;',
    'uniform vec2 r; uniform float t; uniform float h;',
    'float h21(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}',
    'float nz(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);',
    '  return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*nz(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}',
    'void main(){',
    '  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y;',
    '  vec2 p=vec2((uv.x-.5)*asp,uv.y);',
    '  float R=1.5*asp+.6;',
    '  vec2 c=vec2(0.,h-R);',
    '  float w=fbm(p*vec2(1.2,2.)+vec2(t*.08,-t*.03));',
    '  float d=length(p-c)-R+(w-.5)*.03;',
    '  if(p.y<c.y) d=-R;',
    '  float above=max(d,0.);',
    '  float nearH=exp(-above*1.9);',
    '  float on=smoothstep(0.,.35,t);',
    '  vec3 top=vec3(.035,.04,.065), mid=vec3(.105,.085,.125), rose=vec3(.52,.31,.31), amber=vec3(.98,.70,.46);',
    '  vec3 base=mix(mid,top,smoothstep(.05,1.,uv.y));',
    '  vec3 sky=base;',
    '  sky=mix(sky,rose,pow(nearH,2.)*.62);',
    '  sky=mix(sky,amber,pow(nearH,6.)*.8);',
    '  float b1=fbm(vec2(p.x*1.4+t*.05,p.y*7.-t*.04));',
    '  float b2=fbm(vec2(p.x*.8-t*.03,p.y*3.5+1.7));',
    '  sky+=amber*smoothstep(.45,.85,b1)*pow(nearH,1.6)*.22;',
    '  sky+=rose*smoothstep(.4,.9,b2)*nearH*.12;',
    '  vec2 v=p-vec2(0.,h-.35); float ang=atan(v.x,v.y);',
    '  float ry=fbm(vec2(ang*4.,t*.2))*fbm(vec2(ang*7.+3.,-t*.15));',
    '  sky+=vec3(1.,.86,.7)*smoothstep(.2,.5,ry)*exp(-above*5.)*step(0.,d)*.16;',
    '  sky=base+(sky-base)*on;',
    '  vec2 sg=floor(gl_FragCoord.xy/2.);',
    '  float st=step(.9965,h21(sg))*(.55+.45*sin(t*3.+h21(sg+7.)*40.));',
    '  sky+=st*.5*smoothstep(.45,.95,uv.y)*(1.-nearH);',
    '  float inD=max(-d,0.);',
    '  vec3 lit=mix(vec3(1.,.93,.84),vec3(.996,.992,.988),smoothstep(0.,.18,inD));',
    '  float inside=smoothstep(.012,-.012,d);',
    '  vec3 col=mix(sky,lit,inside);',
    '  col+=vec3(1.,.9,.78)*exp(-above*22.)*.55*(1.-inside)*on;',
    '  float a=mix(1.,1.-smoothstep(.06,.42,inD),inside);',
    '  float g=h21(gl_FragCoord.xy+floor(t*24.)*37.)-.5;',
    '  col+=g*mix(.07,.02,inside);',
    '  gl_FragColor=vec4(col*a,a);',
    '}'
  ].join('\n');

  function mount() {
    var cv = document.createElement('canvas');
    cv.className = 'lr-cv';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
    var skipEvents = ['click', 'keydown', 'wheel', 'touchstart'];
    function cleanup() {
      skipEvents.forEach(function (ty) { removeEventListener(ty, skip, true); });
      root.classList.add('lr-ready');
      root.classList.remove('lr');
    }
    function skip() { finish(); }
    if (!gl) { cv.remove(); cleanup(); return; }

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); cleanup(); return; }
    gl.useProgram(pr);
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uH = gl.getUniformLocation(pr, 'h');

    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = Math.max(1, Math.round((innerWidth || screen.width) * dpr));
      var hh = Math.max(1, Math.round((innerHeight || screen.height) * dpr));
      if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
      gl.viewport(0, 0, cv.width, cv.height);
    }
    function render(t) {
      size();
      gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, t); gl.uniform1f(uH, hAt(t));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    root.classList.add('lr-ready');

    /* each hero element settles in the moment the light's edge crosses it */
    var vh = innerHeight || screen.height;
    var anims = [];
    function trigAt(uvY) {
      for (var t = 0; t < 6; t += 1 / 240) if (hAt(t) >= uvY + 0.06) return t;
      return END;
    }
    ['.nav', '.top .h1', '.top .cp', '.top .headbtn', '.work'].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (!el) return;
      var rc = el.getBoundingClientRect();
      var y = Math.min(Math.max(rc.top + Math.min(rc.height, 160) / 2, 0), vh);
      var t = trigAt(1 - y / vh);
      anims.push(el.animate([
        { opacity: 0, translate: '0 22px', filter: 'blur(8px)' },
        { opacity: 1, translate: '0 0', filter: 'blur(0px)' }
      ], { duration: 650, delay: t * 1000, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' }));
    });
    var main = document.querySelector('main');
    if (main) anims.push(main.animate([
      { transform: 'scale(1.035)', transformOrigin: '50% 0' },
      { transform: 'none', transformOrigin: '50% 0' }
    ], { duration: 1300, delay: (HOLD + .1) * 1000, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }));
    var ANIM_END = Math.max.apply(null, anims.map(function (a) { var tm = a.effect.getTiming(); return (tm.delay + tm.duration) / 1000; }).concat([END]));

    var t0 = performance.now(), done = false, canvasGone = false;
    function loop(now) {
      if (done) return;
      var t = (now - t0) / 1000;
      if (t < END) render(t);
      else if (!canvasGone) { canvasGone = true; cv.remove(); }
      if (t >= ANIM_END + .1) { finish(); return; }
      requestAnimationFrame(loop);
    }
    function finish() {
      if (done) return; done = true;
      anims.forEach(function (a) { a.cancel(); });
      cv.remove();
      cleanup();
    }
    skipEvents.forEach(function (ty) { addEventListener(ty, skip, { capture: true, passive: true }); });

    window.__lr = {
      seek: function (t) {
        done = true;
        if (t < END) { if (!cv.isConnected) document.body.appendChild(cv); render(t); }
        else cv.remove();
        anims.forEach(function (a) { a.pause(); a.currentTime = t * 1000; });
      },
      canvas: cv, end: ANIM_END
    };
    render(0);
    requestAnimationFrame(loop);
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
