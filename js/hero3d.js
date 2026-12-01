/* 샤픈 메인 시안 A: 첫 화면 3D (three.js)
   A-1 풍선 글자 SHARPEN, A-2 숫자 15 / 1,000+, A-3 깎은 연필
   WebGL이 안 되거나 "동작 줄이기"면 CSS 정지 화면(.no-3d)으로 대체 */
const root = document.documentElement;
const wrap = document.getElementById('stageCanvas');
const canvas = document.getElementById('gl');
const stage = document.getElementById('stage');

function fail(e) { root.classList.add('no-3d'); root.classList.remove('gl-on'); if (e) console.warn('[hero3d] 3D 대신 정지 화면 사용:', e.message || e); }

async function start() {
  if (root.classList.contains('no-3d')) return;
  let THREE, RoomEnvironment, mergeGeometries;
  try {
    THREE = await import('three');
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
    ({ mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js'));
  } catch (e) { return fail(e); }

  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = () => wrap.clientWidth < 820;
  const lowEnd = coarse || (navigator.hardwareConcurrency || 8) <= 4;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lowEnd, powerPreference: 'high-performance' });
  } catch (e) { return fail(e); }
  let maxDpr = lowEnd ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(new Error('context lost')); });

  const scene = new THREE.Scene();
  const FOV = 30, DIST = 30;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 100);
  camera.position.set(0, 0, DIST);
  let W = 20, H = 16, vw = 1, vh = 1;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xff9a8c, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(-7, 9, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(lowEnd ? 1024 : 2048, lowEnd ? 1024 : 2048);
  sun.shadow.radius = 14; sun.shadow.blurSamples = lowEnd ? 8 : 16;
  sun.shadow.bias = -0.0002;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 60; sc.left = -20; sc.right = 20; sc.top = 13; sc.bottom = -13;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffd9d2, 0.7); rim.position.set(10, -4, 10); scene.add(rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.ShadowMaterial({ color: 0x4a0803, opacity: 0.36 }));
  floor.position.z = -1.5; floor.receiveShadow = true; scene.add(floor);

  const world = new THREE.Group(); scene.add(world);

  /* 재질 */
  const balloon = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.28, envMapIntensity: 0.55, sheen: 0.4, sheenColor: 0xffe2dc });
  const pencilMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.2, envMapIntensity: 0.7 });

  /* 글자 만들기: 획의 중심선을 따라 둥근 관을 이어 붙여 풍선처럼 만든다 */
  const RAD = 0.135, GAP = 0.07, capH = 1 + RAD * 2;
  const arc = (cx, cy, rx, ry, a0, a1, n = 14) => { const o = []; for (let i = 0; i <= n; i++) { const t = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; o.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); } return o; };
  // [너비, 획들]  획: {l:[점...]} 꺾이는 직선, {c:[점...]} 부드러운 곡선, {o:[점...]} 닫힌 곡선
  const GLYPH = {
    S: [0.6, [{ c: [[0.57, 0.8], [0.44, 0.96], [0.22, 0.99], [0.06, 0.84], [0.1, 0.62], [0.3, 0.51], [0.5, 0.4], [0.58, 0.2], [0.42, 0.03], [0.2, 0.01], [0.03, 0.2]] }]],
    H: [0.6, [{ l: [[0, 0], [0, 1]] }, { l: [[0.6, 0], [0.6, 1]] }, { l: [[0, 0.5], [0.6, 0.5]] }]],
    A: [0.72, [{ l: [[0, 0], [0.36, 1], [0.72, 0]] }, { l: [[0.15, 0.32], [0.57, 0.32]] }]],
    R: [0.6, [{ l: [[0, 0], [0, 1], [0.3, 1]] }, { c: arc(0.3, 0.74, 0.28, 0.26, 90, -90) }, { l: [[0.3, 0.48], [0, 0.48]] }, { l: [[0.28, 0.48], [0.6, 0]] }]],
    P: [0.58, [{ l: [[0, 0], [0, 1], [0.3, 1]] }, { c: arc(0.3, 0.72, 0.28, 0.28, 90, -90) }, { l: [[0.3, 0.44], [0, 0.44]] }]],
    E: [0.52, [{ l: [[0.52, 1], [0, 1], [0, 0], [0.52, 0]] }, { l: [[0, 0.5], [0.42, 0.5]] }]],
    N: [0.62, [{ l: [[0, 0], [0, 1], [0.62, 0], [0.62, 1]] }]],
    1: [0.32, [{ l: [[0, 0.74], [0.3, 1], [0.3, 0]] }]],
    5: [0.58, [{ l: [[0.52, 1], [0.1, 1], [0.05, 0.55]] }, { c: [[0.05, 0.55], [0.28, 0.66], [0.52, 0.55], [0.6, 0.32], [0.48, 0.08], [0.26, 0.0], [0.03, 0.14]] }]],
    0: [0.56, [{ o: arc(0.28, 0.5, 0.28, 0.5, 0, 340, 17) }]],
    ',': [0.1, [{ l: [[0.09, 0.02], [0.0, -0.2]] }]],
    '+': [0.5, [{ l: [[0, 0.5], [0.5, 0.5]] }, { l: [[0.25, 0.25], [0.25, 0.75]] }]]
  };
  const geoCache = {};
  function charGeo(ch) {
    if (geoCache[ch]) return geoCache[ch];
    const [w, strokes] = GLYPH[ch];
    const RS = lowEnd ? 12 : 20, parts = [];
    const v3 = (p) => new THREE.Vector3(p[0] - w / 2, p[1] - 0.5, 0);
    const ball = (p) => { const g = new THREE.SphereGeometry(RAD, RS, Math.round(RS * 0.7)); g.translate(p[0] - w / 2, p[1] - 0.5, 0); parts.push(g); };
    strokes.forEach((st) => {
      if (st.l) {
        st.l.forEach(ball);
        for (let i = 0; i < st.l.length - 1; i++) parts.push(new THREE.TubeGeometry(new THREE.LineCurve3(v3(st.l[i]), v3(st.l[i + 1])), 1, RAD, RS, false));
      } else {
        const pts = (st.c || st.o).map(v3), closed = !!st.o;
        parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), (lowEnd ? 5 : 8) * pts.length, RAD, RS, closed));
        if (!closed) { ball(st.c[0]); ball(st.c[st.c.length - 1]); }
      }
    });
    const g = mergeGeometries(parts.map((q) => { const n = q.toNonIndexed(); n.deleteAttribute('uv'); return n; }));
    g.scale(1, 1, 1.15);
    return (geoCache[ch] = { g, adv: w + RAD * 2 + GAP });
  }

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function makeItem(obj, adv) {
    const a = rnd() * Math.PI * 2, m = 0.55 + rnd() * 0.6;
    return { obj, adv, home: { x: 0, y: 0, s: 1, r: 0 }, align: { x: 0, y: 0, s: 1, r: 0 },
      sdir: [Math.cos(a) * m, Math.sin(a) * m, (rnd() - 0.3) * 4], srot: [(rnd() - 0.5) * 3, (rnd() - 0.5) * 3, (rnd() - 0.5) * 2.4],
      p: [0, 0, 0], v: [0, 0, 0], ph: rnd() * 6.28 };
  }
  function textItems(str, group) {
    return str.split('').map((ch) => {
      const { g, adv } = charGeo(ch);
      const mesh = new THREE.Mesh(g, balloon); mesh.castShadow = true;
      
      const holder = new THREE.Group(); holder.add(mesh); group.add(holder);
      return makeItem(holder, adv);
    });
  }
  function row(items, s, cx, cy, key, track = 0.0) {
    const tw = items.reduce((a, i) => a + i.adv, 0) + track * (items.length - 1);
    let x = cx - (tw * s) / 2;
    items.forEach((it) => { it[key].x = x + (it.adv * s) / 2; it[key].y = cy; it[key].s = s; it[key].r = 0; x += (it.adv + track) * s; });
    return { left: cx - (tw * s) / 2, right: cx + (tw * s) / 2, bottom: cy - (capH * s) / 2, top: cy + (capH * s) / 2 };
  }
  const sumAdv = (items) => items.reduce((a, i) => a + i.adv, 0);

  /* 연필: 육각 몸통과 원뿔을 한 번에 (반지름 = min(육각, 원뿔)) */
  function pencilGeo() {
    const L = 10, R = 0.5, ra = R * Math.cos(Math.PI / 6), Lc = 2.0, tip = 0.52, TH = lowEnd ? 72 : 120;
    const y0 = -L / 2, y1 = L / 2, capLen = 0.62;
    const ys = [];
    for (let y = y0; y < y0 + Lc + 0.06; y += 0.02) ys.push([y, 1, 0]);
    ys.push([y1 - capLen - 0.001, 1, 0], [y1 - capLen, 1, 1], [y1 - 0.12, 1, 1], [y1 - 0.035, 0.94, 1], [y1, 0.8, 1], [y1, 0, 1]);
    const pos = [], col = [], idx = [];
    const cWood = new THREE.Color(0xe9c08e), cLead = new THREE.Color(0x141414), cBody = new THREE.Color(0xffffff), cCap = new THREE.Color(0x0a0a0a);
    ys.forEach(([y, k, cap]) => {
      const cone = Math.max(0.006, ((y - y0) / Lc) * R * 1.04);
      for (let i = 0; i < TH; i++) {
        const th = (i / TH) * Math.PI * 2;
        const ph = ((th % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6;
        const hex = Math.min(ra / Math.cos(ph), R * 0.955) * k;
        const r = Math.min(hex, cone);
        pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
        const c = cap ? cCap : (y < y0 + tip ? cLead : (cone < hex - 1e-4 ? cWood : cBody));
        col.push(c.r, c.g, c.b);
      }
    });
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < TH; i++) {
      const a = j * TH + i, b = j * TH + ((i + 1) % TH), c = a + TH, d = b + TH;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  /* 변형 3개 */
  const V = {};
  { const g = new THREE.Group(); world.add(g); V.a1 = { group: g, items: textItems('SHARPEN', g) }; }
  { const g = new THREE.Group(); world.add(g); V.a2 = { group: g, items: textItems('15', g).concat(textItems('1,000+', g)) }; }
  {
    const g = new THREE.Group(); world.add(g);
    const mesh = new THREE.Mesh(pencilGeo(), pencilMat); mesh.castShadow = true;
    const holder = new THREE.Group(); holder.add(mesh); g.add(holder);
    const it = makeItem(holder, 1); it.spin = mesh; it.sdir = [0.5, 0.35, 3]; it.srot = [0.5, 0.2, -2.6];
    V.a3 = { group: g, items: [it] };
  }
  const nl1 = document.getElementById('nl1'), nl2 = document.getElementById('nl2');
  let anchors = null;

  function layout() {
    const m = small();
    const px = H / vh; // 1px이 몇 단위인지
    const topPad = (m ? 132 : 128) * px;
    // A-1
    { const it = V.a1.items, tw = sumAdv(it);
      if (!m) row(it, Math.min((W * 0.86) / tw, (H * 0.44) / capH), 0, H * 0.085, 'home');
      else { const r1 = it.slice(0, 4), r2 = it.slice(4); const s = (W * 0.9) / sumAdv(r1);
        const b = row(r1, s, 0, H * 0.5 - 150 * px - (s * capH) / 2, 'home'); row(r2, s, 0, b.bottom - s * capH * 0.68, 'home'); }
      const sA = ((m ? W * 0.78 : W * 0.3)) / tw; row(it, sA, 0, H / 2 - topPad - (sA * capH) / 2, 'align'); }
    // A-2
    { const g1 = V.a2.items.slice(0, 2), g2 = V.a2.items.slice(2), t1 = sumAdv(g1), t2 = sumAdv(g2);
      let b1, b2;
      if (!m) { const s1 = Math.min((H * 0.42) / capH, (W * 0.36) / t1); b1 = row(g1, s1, -W * 0.25, H * 0.1, 'home');
        const s2 = Math.min((W * 0.46) / t2, s1 * 0.56); b2 = row(g2, s2, W * 0.21, b1.bottom + (s2 * capH) / 2, 'home'); b2.bottom -= 0.2 * s2; }
      else { const s1 = (W * 0.56) / t1; b1 = row(g1, s1, -W * 0.16, H * 0.5 - 146 * px - (s1 * capH) / 2, 'home');
        const s2 = (W * 0.88) / t2; b2 = row(g2, s2, 0, b1.bottom - 62 * px - (s2 * capH) / 2, 'home'); b2.bottom -= 0.2 * s2; }
      anchors = [b1, b2];
      const gap = 0.55, sA = ((m ? W * 0.8 : W * 0.34)) / (t1 + t2 + gap), y = H / 2 - topPad - (sA * capH) / 2;
      const total = (t1 + t2 + gap) * sA; row(g1, sA, -total / 2 + (t1 * sA) / 2, y, 'align'); row(g2, sA, total / 2 - (t2 * sA) / 2, y, 'align'); }
    // A-3
    { const it = V.a3.items[0];
      if (!m) { it.home = { x: W * 0.06, y: H * 0.07, s: Math.min((W * 0.62) / 10, (H * 1.0) / 10), r: -1.02 }; }
      else { it.home = { x: W * 0.04, y: H * 0.5 - 150 * px - H * 0.2, s: (H * 0.44) / 10, r: -0.5 }; }
      const sA = ((m ? W * 0.8 : W * 0.32)) / 10; it.align = { x: 0, y: H / 2 - topPad - 0.5 * sA, s: sA, r: Math.PI / 2 }; }
  }

  function resize() {
    vw = wrap.clientWidth; vh = wrap.clientHeight; if (!vw || !vh) return;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    H = 2 * DIST * Math.tan((FOV * Math.PI) / 360); W = H * camera.aspect;
    layout();
  }
  let lastW = 0;
  window.addEventListener('resize', () => { if (wrap.clientWidth !== lastW || !coarse) { lastW = wrap.clientWidth; resize(); } });
  resize(); lastW = wrap.clientWidth;

  /* 포인터 */
  const ptr = { x: 0, y: 0, on: false, sx: 0, sy: 0 };
  function onMove(e) {
    const r = wrap.getBoundingClientRect();
    ptr.x = ((e.clientX - r.left) / r.width - 0.5) * W; ptr.y = (0.5 - (e.clientY - r.top) / r.height) * H; ptr.on = true;
  }
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') ptr.on = false; }, { passive: true });
  window.addEventListener('pointercancel', () => { ptr.on = false; }, { passive: true });
  document.addEventListener('mouseleave', () => { ptr.on = false; });

  /* 변형 전환 */
  let cur = null;
  function setVariant(v) {
    if (!V[v]) v = 'a1'; if (cur === v) return; cur = v;
    for (const k in V) V[k].group.visible = k === v;
    V[v].items.forEach((it) => { it.p = [it.home.x + it.sdir[0] * W * 0.5, it.home.y + it.sdir[1] * H * 0.7, 6]; it.v = [0, 0, 0]; it.pop = 0; });
  }
  window.addEventListener('variantchange', (e) => setVariant(e.detail));
  setVariant(root.getAttribute('data-variant') || 'a1');

  /* 보일 때만 그리기 */
  let inView = true;
  new IntersectionObserver((es) => { inView = es[0].isIntersecting; }, { threshold: 0 }).observe(stage);

  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  let last = performance.now(), frames = 0, acc = 0, tuned = false, shown = false, time = 0;

  function tick(now) {
    requestAnimationFrame(tick);
    const dtRaw = (now - last) / 1000; last = now;
    if (document.hidden || !inView || root.classList.contains('no-3d')) return;
    const dt = Math.min(0.033, dtRaw); time += dt;

    // 느린 기기면 한 단계 낮춤
    if (!tuned && dtRaw < 0.2) { frames++; acc += dtRaw; if (frames === 90) { tuned = true; if (acc / 90 > 0.024) { renderer.setPixelRatio(1); sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } } }

    const scy = Math.max(0, -stage.getBoundingClientRect().top) / vh;
    const a = ss(0.42, 1.12, scy);
    const bell = Math.sin(Math.PI * Math.max(0, Math.min(1, scy / 1.15)));
    ptr.sx += ((ptr.on ? ptr.x : 0) - ptr.sx) * 0.06; ptr.sy += ((ptr.on ? ptr.y : 0) - ptr.sy) * 0.06;
    world.rotation.y = (ptr.sx / W) * 0.22 * (1 - a); world.rotation.x = (-ptr.sy / H) * 0.16 * (1 - a);

    const items = V[cur].items, m = small();
    const Rr = m ? 3.0 : 5.2, F = m ? 150 : 210;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      it.pop = Math.min(1, (it.pop || 0) + dt * 1.6);
      const bob = (1 - a) * (1 - bell * 0.5);
      const tx = lerp(it.home.x, it.align.x, a) + it.sdir[0] * bell * W * 0.34 + Math.cos(time * 0.5 + it.ph) * 0.1 * bob;
      const ty = lerp(it.home.y, it.align.y, a) + it.sdir[1] * bell * H * 0.4 + Math.sin(time * 0.8 + it.ph) * 0.16 * bob;
      const tz = it.sdir[2] * bell - a * (it.spin ? 0.6 : 1.0);
      const s = lerp(it.home.s, it.align.s, a);
      if (ptr.on && !it.spin) {
        const dx = it.p[0] - ptr.x, dy = it.p[1] - ptr.y, d = Math.hypot(dx, dy) || 0.001;
        if (d < Rr) { const f = Math.pow(1 - d / Rr, 2) * F * dt; it.v[0] += (dx / d) * f; it.v[1] += (dy / d) * f; it.v[2] -= f * 0.25; }
      }
      const k = 46, damp = Math.exp(-7.5 * dt);
      it.v[0] = (it.v[0] + (tx - it.p[0]) * k * dt) * damp; it.v[1] = (it.v[1] + (ty - it.p[1]) * k * dt) * damp; it.v[2] = (it.v[2] + (tz - it.p[2]) * k * dt) * damp;
      it.p[0] += it.v[0] * dt; it.p[1] += it.v[1] * dt; it.p[2] += it.v[2] * dt;
      const ox = it.p[0] - tx, oy = it.p[1] - ty;
      const o = it.obj; o.position.set(it.p[0], it.p[1], it.p[2]); o.scale.setScalar(s);
      if (it.spin) {
        // 연필: 포인터 쪽으로 기울고, 제 축으로 천천히 돈다
        const lean = ptr.on ? Math.max(-0.35, Math.min(0.35, (ptr.sx - it.p[0]) / W)) : 0;
        o.rotation.set(it.srot[0] * bell + (-ptr.sy / H) * 0.5 * (1 - a), it.srot[1] * bell + (ptr.sx / W) * 0.6 * (1 - a), lerp(it.home.r, it.align.r, a) + it.srot[2] * bell + lean * 0.5 * (1 - a) + Math.sin(time * 0.6) * 0.03 * bob);
        it.spin.rotation.y = time * 0.5 + scy * 5 + ptr.sx * 0.25;
      } else {
        o.rotation.set(-oy * 0.42 + it.srot[0] * bell + Math.sin(time * 0.7 + it.ph) * 0.07 * bob, ox * 0.42 + it.srot[1] * bell + Math.cos(time * 0.6 + it.ph) * 0.09 * bob, -ox * 0.1 + it.srot[2] * bell + Math.sin(time * 0.5 + it.ph * 2) * 0.03 * bob);
      }
    }

    // A-2 숫자 옆 설명 위치
    if (cur === 'a2' && anchors) {
      const op = Math.max(0, 1 - scy * 4).toFixed(2), g = m ? 12 : 16;
      const put = (el, b) => { el.style.transform = 'translate3d(' + ((b.left / W + 0.5) * vw + 4).toFixed(1) + 'px,' + ((0.5 - b.bottom / H) * vh + g).toFixed(1) + 'px,0)'; el.style.opacity = op; };
      put(nl1, anchors[0]); put(nl2, anchors[1]);
    }
    renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add('gl-on'); }
  }
  requestAnimationFrame(tick);
  window.__hero3d = { ready: true };
}
start().catch(fail);
