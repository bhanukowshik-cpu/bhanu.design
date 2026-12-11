/* Barely-there light fields behind the page, so the paper feels lit rather than flat.
   Hero (.top): soft afternoon light falling from the top right in slow drifting
   shafts, with a faint cool shade away from it. The intro's light stays on the page.
   Work (.work): two soft pools of daylight, one warm and one cool, drifting.
   Both shift the background by only a few percent, render at half resolution
   and run only while on screen.
   window.__wf.render(t) draws every field at t seconds (for checking frames). */
(function () {
  var COMMON = [
    'precision mediump float;',
    'uniform vec2 r; uniform float t;',
    'float h21(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}',
    'float nz(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);',
    '  return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*nz(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}'
  ].join('\n');

  var HERO = COMMON + '\n' + [
    'void main(){',
    '  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y; vec2 p=vec2(uv.x*asp,uv.y);',
    '  vec3 bg=vec3(.996,.992,.988);',
    '  vec2 L=vec2(asp*.92,1.15);',
    '  float glow=exp(-length((p-L)*vec2(.7,1.))*1.05);',
    '  float s=dot(p,vec2(.82,-.57));',
    '  float sh=fbm(vec2(s*2.4+t*.07,t*.06));',
    '  sh=smoothstep(.36,.72,sh);',
    '  float lit=glow*(.45+.55*sh);',
    '  vec3 col=bg;',
    '  col=mix(col,vec3(.952,.952,.958),(1.-lit)*.55);',
    '  col=mix(col,vec3(1.,.948,.885),lit*.75);',
    '  col+=(h21(gl_FragCoord.xy)-.5)*.016;',
    '  gl_FragColor=vec4(col,1.);',
    '}'
  ].join('\n');

  var WORK = COMMON + '\n' + [
    'void main(){',
    '  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y; vec2 p=vec2(uv.x*asp,uv.y);',
    '  vec2 a=vec2(asp*(.28+.10*sin(t*.07)), .62+.18*sin(t*.05+1.3));',
    '  vec2 b=vec2(asp*(.74+.09*cos(t*.06+.4)), .34+.16*cos(t*.045));',
    '  float wa=exp(-dot(p-a,p-a)*2.2), wb=exp(-dot(p-b,p-b)*2.6);',
    '  vec3 col=vec3(.996,.992,.988);',
    '  col=mix(col,vec3(.975,.952,.925),wa*.5);',
    '  col=mix(col,vec3(.950,.958,.968),wb*.35);',
    '  col+=(h21(gl_FragCoord.xy)-.5)*.018;',
    '  gl_FragColor=vec4(col,1.);',
    '}'
  ].join('\n');

  var fields = [];
  var st = document.createElement('style');
  st.textContent = '.wf-host{position:relative;isolation:isolate}' +
    '.wf-cv{position:absolute;left:calc(50% - 50vw);width:100vw;z-index:-1;pointer-events:none}';

  function mountField(sec, frag, topPx, botPx, fadeTop) {
    sec.classList.add('wf-host');
    var cv = document.createElement('canvas');
    cv.className = 'wf-cv';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.top = -topPx + 'px';
    cv.style.height = 'calc(100% + ' + (topPx + botPx) + 'px)';
    var m = 'linear-gradient(to bottom,' + (fadeTop ? 'transparent,#000 160px' : '#000,#000') + ',#000 calc(100% - 200px),transparent)';
    cv.style.webkitMaskImage = m; cv.style.maskImage = m;
    sec.insertBefore(cv, sec.firstChild);
    var gl = cv.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) { cv.remove(); return; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
    gl.useProgram(pr);
    var bf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't');
    function render(t) {
      var w = Math.max(1, Math.round(cv.clientWidth * .5)), h = Math.max(1, Math.round(cv.clientHeight * .5));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uR, w, h); gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    var on = false, raf = 0, t0 = performance.now();
    function loop(now) { render((now - t0) / 1000); raf = on && !window.__wfFrozen ? requestAnimationFrame(loop) : 0; }
    new IntersectionObserver(function (es) {
      on = es[0].isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(loop);
    }).observe(cv);
    render(0);
    fields.push(render);
  }

  function start() {
    document.head.appendChild(st);
    var top = document.querySelector('.top'), work = document.querySelector('.work');
    if (top) mountField(top, HERO, top.getBoundingClientRect().top + (window.scrollY || 0), 120, false);
    /* 11 Dec: Bhanu asked to drop the light field behind Work; the hero field stays. */
    window.__wf = { render: function (t) { window.__wfFrozen = true; fields.forEach(function (f) { f(t); }); } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
