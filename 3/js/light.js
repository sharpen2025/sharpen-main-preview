/* 빛이 흐르는 배경: 순수 WebGL 프래그먼트 셰이더 (라이브러리 없음) */
(function () {
  'use strict';
  var root = document.documentElement;
  var wrap = document.querySelector('.light');
  var cv = document.getElementById('light');
  if (!cv || root.classList.contains('no-gl')) return;

  var gl = null;
  try { gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) {}
  if (!gl) { root.classList.add('no-gl'); return; }

  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  var small = Math.min(window.innerWidth, window.innerHeight) < 700;
  var lowCpu = (navigator.hardwareConcurrency || 8) <= 4;
  var tier = (coarse || small) ? 1 : 2;           // 2 = PC, 1 = 모바일, 0 = 저사양
  if (lowCpu && tier === 1) tier = 0;
  var SCALE = [0.34, 0.45, 0.6];
  var OCT = [3, 3, 4];
  var FILK = tier === 2 ? 1 : 0.35;                // 휴대폰은 캔버스 해상도가 낮아 결이 굵은 고리로 보이므로 줄인다

  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  function FS(oct) {
    return [
      'precision highp float;',
      '#define OCT ' + oct,
      'uniform vec2 uRes;uniform float uT;uniform vec2 uM;uniform float uMF;',
      'uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;uniform vec2 uCen;',
      'uniform float uSize;uniform float uBeam;uniform float uFill;uniform float uGain;uniform float uShift;uniform float uFil;uniform float uEdge;uniform float uZ;',
      'const vec3 BG=vec3(.027,.02,.024);',
      'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
      'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*f*(f*(f*6.-15.)+10.);',
      ' return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}',
      'float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<OCT;i++){s+=a*noise(p);p=m*p;a*=.5;}return s;}',
      'void main(){',
      ' vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;',
      ' vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;',
      ' vec2 d=p-uM;float md=dot(d,d);',
      ' float pull=exp(-md*2.4)*uMF;',
      ' vec2 pp=(p-d*pull*.42)*uZ;',                                   // 커서 쪽으로 빛의 결이 모임
      ' float t=uT;',
      ' vec2 q=vec2(fbm(pp*1.15+vec2(0.,t*.07)+uShift),fbm(pp*1.15+vec2(5.2,1.3)-t*.055+uShift));',
      ' vec2 r=vec2(fbm(pp*.9+2.6*q+vec2(1.7,9.2)+t*.04),fbm(pp*.9+2.6*q+vec2(8.3,2.8)-t*.035));',
      ' float f=fbm(pp*.8+2.8*r);',
      ' vec2 w=r-.5;',
      ' vec2 c=vec2(uCen.x*asp*.5,uCen.y);',
      ' float blob=1.-smoothstep(0.,uSize,length((p-c)*vec2(.62,1.)+w*.6));',
      ' blob=pow(blob,1.35);',
      ' float bx=p.x-c.x+w.x*.22+sin(p.y*1.7+t*.25)*.05;',
      ' float bw=.1+.36*(.5-p.y);',                               // 위에서 내려와 아래로 퍼지는 빛줄기
      ' float beam=exp(-bx*bx/(bw*bw))*(.5+.5*smoothstep(-.7,.5,p.y));',
      ' float mask=mix(blob,beam,uBeam);',
      ' vec2 ed=abs(uv-.5)*2.;',
      ' float eg=max(smoothstep(.34,.98,ed.x+w.y*.5),smoothstep(.5,1.02,ed.y+w.x*.4)*.85);',   // 화면 가장자리에서 살아 있는 빛 (서브페이지용, 기본 0)
      ' mask=max(mask,eg*uEdge);',
      ' mask=mix(mask,1.,uFill);',
      ' float glow=exp(-md*5.5)*uMF;',
      ' float body=.1+2.05*f*f;',
      ' float L=mask*body*uGain+glow*(.2+.7*f)*.5;',
      ' float fil=sin((f*1.7+q.y*1.3+r.x*.8)*6.2831853);',            // 비단 같은 빛의 결 (선 수를 줄이고 넓게: 등고선처럼 보이지 않게)
      ' fil=pow(1.-abs(fil),2.6)*(.35+.65*f);',
      ' fil*=uFil;',                                               // 빛의 결 세기 (기본 1)
      ' L+=fil*(mask+glow*.6)*.15*uGain;',
      ' vec3 col=mix(BG,uC1,smoothstep(0.,.3,L));',
      ' col=mix(col,uC2,smoothstep(.2,.76,L));',
      ' col=mix(col,uC3,smoothstep(.7,1.4,L));',
      ' col+=uC3*fil*mask*.05;',
      ' vec2 vg=uv-.5;col*=1.-dot(vg,vg)*mix(.9,.35,uFill);',
      ' col+=(hash(gl_FragCoord.xy+fract(t)*91.7)-.5)*.03;',     // 띠 생김 방지 + 미세 입자
      ' gl_FragColor=vec4(col,1.);}'
    ].join('\n');
  }

  function compile(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s) || 'shader'); }
    return s;
  }
  var prog, U = {};
  function build() {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS(OCT[tier])));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uT', 'uM', 'uMF', 'uC1', 'uC2', 'uC3', 'uCen', 'uSize', 'uBeam', 'uFill', 'uGain', 'uShift', 'uFil', 'uEdge', 'uZ'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  }
  try { build(); } catch (e) { root.classList.add('no-gl'); return; }

  /* 장면값: c1 c2 c3(색 3개) cen(중심) size beam fill gain shift */
  function hex(h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }
  function S(c1, c2, c3, cx, cy, size, beam, fill, gain, shift, fil, edge) { return hex(c1).concat(hex(c2), hex(c3), [cx, cy, size, beam, fill, gain, shift, fil === undefined ? 1 : fil, edge || 0]); }
  var portrait = function () { return window.innerWidth < window.innerHeight; };
  var SC = {
    hero:    S('#3a0907', '#b6261b', '#ff8a5c', 0, -0.04, 1.0, 0, 0, 1.0, 0, 0.5),
    intro:   S('#2a0705', '#b6261b', '#ff7d52', 0, 0, 1.0, 1, 0, 1.55, 0.5, 0.4),
    bridge:  S('#22060a', '#8a1c14', '#e8553a', 0, 0.5, 0.95, 0, 0, 1.1, 0.9, 0.4),
    svc1:    S('#2b2021', '#cbbdb8', '#ffffff', 0.56, 0.02, 0.86, 0, 0, 0.92, 1.4, 0.3),   // 흰빛
    svc2:    S('#4a0b08', '#d12c1e', '#ff6a45', -0.56, -0.06, 0.9, 0, 0, 1.08, 2.0, 0.5),  // 빨강
    svc3:    S('#2a0605', '#8a1a11', '#d8402c', 0.0, -0.46, 1.15, 0, 0, 1.55, 2.6, 0.45),     // 어두운 붉은빛
    work:    S('#1a0504', '#5a110c', '#b6261b', 0, -0.7, 0.9, 0, 0, 1.1, 3.1, 0.3),
    clients: S('#120303', '#3c0a07', '#8a1a11', 0, 0.62, 0.85, 0, 0, 1.0, 3.6, 0.3),
    cta:     S('#7d160f', '#b6261b', '#dd3b2a', 0, 0, 1.0, 0, 1, 1.0, 4.2, 0.35)
  };
  /* 세로 화면에서는 글자가 아래에 놓이므로 빛을 위쪽으로 올린다 */
  var SCP = {
    svc1: [9, 0.5, 10, 0.3, 11, 0.7, 14, 1.3], svc2: [9, -0.5, 10, 0.3, 11, 0.66], svc3: [9, 0.2, 10, 0.26, 11, 0.7],
    hero: [10, 0.02, 11, 1.0, 14, 1.15]
  };
  /* 서브페이지는 자기 장면을 window.LIGHT_SCENES / LIGHT_PORTRAIT 로 넘긴다 (없으면 위 메인 장면 그대로) */
  var FIRST = 'hero';
  if (window.LIGHT_SCENES) {
    SC = {}; SCP = window.LIGHT_PORTRAIT || {};
    Object.keys(window.LIGHT_SCENES).forEach(function (k, i) { if (!i) FIRST = k; SC[k] = S.apply(null, window.LIGHT_SCENES[k]); });
  }
  function sceneVals(name) {
    var v = (SC[name] || SC[FIRST]).slice();
    if (portrait() && SCP[name]) { var o = SCP[name]; for (var i = 0; i < o.length; i += 2) v[o[i]] = o[i + 1]; }
    return v;
  }

  var secs = [], N = 18;
  function measure() {
    var vh = window.innerHeight, sy = window.scrollY || window.pageYOffset;
    secs = [].map.call(document.querySelectorAll('[data-scene]'), function (el) {
      var r = el.getBoundingClientRect(); var top = r.top + sy, bot = r.bottom + sy;
      var m = Math.min(vh * 0.32, (bot - top) * 0.4);
      return { a: top + m, b: bot - m, v: sceneVals(el.getAttribute('data-scene')) };
    });
  }
  var target = sceneVals(FIRST), cur = target.slice();
  function pickTarget() {
    if (!secs.length) return;
    var c = (window.scrollY || window.pageYOffset) + window.innerHeight * 0.5, i;
    for (i = 0; i < secs.length; i++) if (c < secs[i].b) break;
    if (i >= secs.length) { target = secs[secs.length - 1].v; return; }
    if (c >= secs[i].a || i === 0) { target = secs[i].v; return; }
    var p = secs[i - 1], n = secs[i], k = (c - p.b) / Math.max(1, n.a - p.b);
    k = k * k * (3 - 2 * k);
    var out = new Array(N); for (var j = 0; j < N; j++) out[j] = p.v[j] + (n.v[j] - p.v[j]) * k;
    target = out;
  }

  var W = 0, H = 0, scale = SCALE[tier];
  function resize() {
    var w = Math.max(2, Math.round(window.innerWidth * scale)), h = Math.max(2, Math.round(window.innerHeight * scale));
    if (w !== W || h !== H) { W = w; H = h; cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    measure();
  }

  /* 커서·터치 */
  var mx = 0, my = 0, tx = 0, ty = 0, mf = 0.55, lastMove = -1e9, hasPtr = false;
  function setPtr(x, y) {
    var a = window.innerWidth / window.innerHeight;
    tx = (x / window.innerWidth - 0.5) * a; ty = 0.5 - y / window.innerHeight; lastMove = performance.now(); hasPtr = true;
  }
  window.addEventListener('pointermove', function (e) { setPtr(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('pointerdown', function (e) { setPtr(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) setPtr(t.clientX, t.clientY); }, { passive: true });

  var T = 0, last = 0, raf = 0, running = false, lastSY = window.scrollY || 0, vel = 0;
  var frames = 0, acc = 0, checked = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    var sy = window.scrollY || window.pageYOffset;
    vel += (Math.abs(sy - lastSY) - vel) * 0.12; lastSY = sy;
    T += dt * (1 + Math.min(vel * 0.06, 2.4));                    // 스크롤하면 빛이 더 빨리 흐름
    pickTarget();
    var k = 1 - Math.exp(-dt * 2.4);
    for (var j = 0; j < N; j++) cur[j] += (target[j] - cur[j]) * k;

    var idle = now - lastMove > 2600 || !hasPtr;
    if (idle) {                                                    // 손을 떼면 빛이 스스로 떠다님
      var a = window.innerWidth / window.innerHeight;
      tx = Math.sin(T * 0.21) * 0.3 * a + cur[9] * a * 0.25; ty = Math.cos(T * 0.17) * 0.2 + cur[10] * 0.5;
    }
    var mk = 1 - Math.exp(-dt * (idle ? 1.2 : 4.5));
    mx += (tx - mx) * mk; my += (ty - my) * mk;
    mf += ((idle ? 0.5 : 1.0) - mf) * (1 - Math.exp(-dt * 2));

    gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uT, T); gl.uniform2f(U.uM, mx, my); gl.uniform1f(U.uMF, mf * (1 - cur[13] * 0.5));
    gl.uniform3f(U.uC1, cur[0], cur[1], cur[2]); gl.uniform3f(U.uC2, cur[3], cur[4], cur[5]); gl.uniform3f(U.uC3, cur[6], cur[7], cur[8]);
    gl.uniform2f(U.uCen, cur[9], cur[10]); gl.uniform1f(U.uSize, cur[11]); gl.uniform1f(U.uBeam, cur[12]);
    gl.uniform1f(U.uFill, cur[13]); gl.uniform1f(U.uGain, cur[14]); gl.uniform1f(U.uShift, cur[15]); gl.uniform1f(U.uFil, cur[16] * FILK); gl.uniform1f(U.uZ, W < H ? 0.66 : 1);   // 세로 화면은 무늬를 키워 잔선 대신 큰 빛 덩어리로 gl.uniform1f(U.uEdge, cur[17]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!wrap.classList.contains('on')) wrap.classList.add('on');

    /* 기기 성능 확인: 느리면 해상도를 한 단계씩 낮춤 */
    if (checked < 2) {
      frames++; acc += dt;
      if (frames === 80) {
        if (acc / frames > 0.026) { scale = Math.max(0.25, scale * 0.72); W = 0; resize(); checked++; } else { checked = 2; }
        frames = 0; acc = 0;
      }
    }
  }
  function start() { if (running || document.hidden) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });   // 탭이 가려지면 정지
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stop(); root.classList.add('no-gl'); });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 120); });
  window.addEventListener('load', function () { setTimeout(measure, 300); });
  window.__lightMeasure = measure;
  resize(); start();
})();
