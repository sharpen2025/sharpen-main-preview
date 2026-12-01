// 샤픈 메인 시안 6: 움직이는 3D 오브젝트
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const doc = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 페이지 공통 ---------- */
const hd = document.getElementById('hd');
const menuBtn = document.getElementById('menuBtn');
const mnav = document.getElementById('mnav');
menuBtn.addEventListener('click', () => {
  const open = mnav.hidden;
  mnav.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  document.body.classList.toggle('menu-open', open);
  hd.style.color = open ? '#fff' : '';
});
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.18 });
document.querySelectorAll('.rv').forEach((el) => io.observe(el));

const sections = [...document.querySelectorAll('[data-scene]')];
const DARK = { svc3: 1, contact: 1 };
let sceneName = '';
function detectScene() {
  const y = innerHeight * 0.55;
  let found = null;
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { found = s.dataset.scene; break; } }
  if (!found) found = scrollY < 10 ? 'hero' : (sceneName || 'hero');
  hd.classList.toggle('is-solid', scrollY > 40);
  if (found !== sceneName) {
    sceneName = found;
    document.body.classList.toggle('dark', !!DARK[found]);
    document.body.dataset.scene = found;
    return true;
  }
  return false;
}

/* ---------- WebGL ---------- */
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

if (!webglOK()) {
  detectScene();
  addEventListener('scroll', detectScene, { passive: true });
} else {
  try { start(); } catch (e) { console.warn(e); doc.classList.add('no-gl'); detectScene(); addEventListener('scroll', detectScene, { passive: true }); }
}

function start() {
  const canvas = document.getElementById('gl');
  const mobile = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
  const lowCPU = (navigator.hardwareConcurrency || 8) <= 4;
  const N = mobile ? 36 : (lowCPU ? 50 : 70);
  let pr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const CAMZ = 24, FOV = 30;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);
  camera.position.set(0, 0, CAMZ);
  let W = 1, H = 1, vw = 1, vh = 2 * CAMZ * Math.tan((FOV / 2) * Math.PI / 180), u = 1;

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-4, 7.5, 18);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.radius = mobile ? 7 : 12; key.shadow.blurSamples = 16; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff0ea, 0.9); rim.position.set(9, -4, 6); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  // 바닥(뒷면) 그림자만 받는 판
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.13 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), shadowMat);
  back.position.z = -1.9; back.receiveShadow = true; scene.add(back);

  // 형태 5종 (단순한 둥근 형태)
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);
  const c1 = cap(0.3, 1.15), c2 = cap(0.3, 1.15), c3 = cap(0.3, 1.15);
  c2.rotateZ(Math.PI / 2); c3.rotateX(Math.PI / 2);
  const geos = [
    new THREE.SphereGeometry(0.8, 40, 28),
    cap(0.44, 0.92),
    new THREE.TorusGeometry(0.6, 0.27, 20, 48),
    mergeGeometries([c1, c2, c3]),
    new RoundedBoxGeometry(1.16, 1.16, 1.16, 5, 0.3),
  ];
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.16, envMapIntensity: 1.05 });
  const T = geos.length;
  const meshes = geos.map((g, t) => {
    const m = new THREE.InstancedMesh(g, mat, Math.ceil((N - t) / T));
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(m); return m;
  });

  const COL = [new THREE.Color('#f3f3f0'), new THREE.Color('#b8160b'), new THREE.Color('#0b0b0c')];
  // 장면마다 흰색·빨강·검정 비율
  const PAL = { hero: [0.42, 0.34, 0.24], scatter: [0.42, 0.34, 0.24], grid: [0.42, 0.34, 0.24], svc1: [0.74, 0.22, 0.04], svc2: [0.34, 0.1, 0.56], svc3: [0.26, 0.74, 0], work: [0.42, 0.34, 0.24], clients: [0.3, 0.3, 0.4], contact: [0.42, 0.58, 0] };

  const rnd = (() => { let s = 20111; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
  const vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
  const tx = new Float32Array(N), ty = new Float32Array(N);
  const r0 = new Float32Array(N), sc = new Float32Array(N).fill(1), scT = new Float32Array(N).fill(1);
  const hsh = new Float32Array(N), ang = new Float32Array(N);
  const q = [], wv = [], spin = [], cc = [], ct = [];
  for (let i = 0; i < N; i++) {
    r0[i] = 0.56 + rnd() * 0.5; hsh[i] = (i * 0.61803398875) % 1; ang[i] = rnd() * Math.PI * 2;
    q.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)));
    wv.push(new THREE.Vector3()); spin.push(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize());
    cc.push(COL[0].clone()); ct.push(COL[0]);
    px[i] = (rnd() - 0.5) * 30; py[i] = (rnd() - 0.5) * 16 + 10; pz[i] = (rnd() - 0.5) * 2;
  }
  // 정렬 장면용 순서: 형태별, 그 안에서는 색 순서
  const order = [...Array(N).keys()].sort((a, b) => (a % T) - (b % T) || hsh[a] - hsh[b]);
  const slot = new Int32Array(N); order.forEach((id, j) => { slot[id] = j; });
  const qGrid = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.45, 0.6, 0.1));

  const stageEl = document.getElementById('stage');
  const ctaBtn = document.getElementById('ctaBtn');
  let hoverCard = null;
  document.querySelectorAll('.wk').forEach((el) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hoverCard = el; });
    el.addEventListener('pointerleave', () => { if (hoverCard === el) hoverCard = null; });
  });

  const toWX = (x) => (x / W - 0.5) * vw, toWY = (y) => -(y / H - 0.5) * vh;
  const rectC = (el) => { const r = el.getBoundingClientRect(); return [toWX(r.left + r.width / 2), toWY(r.top + r.height / 2), r.width / W * vw, r.height / H * vh]; };

  // 장면 상태
  const S = { mode: 'cluster', kx: 1.4, ky: 2.6, coll: 1, cx: 0, cy: 0, align: false, ring: false, swirl: 0.35, kt: 7 };
  let curScene = '';
  function setColors(name) {
    const p = PAL[name] || PAL.hero;
    for (let i = 0; i < N; i++) ct[i] = hsh[i] < p[0] ? COL[0] : (hsh[i] < p[0] + p[1] ? COL[1] : COL[2]);
  }
  function perimeter(out) {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + ang[i] * 0.05;
      const ex = vw * 0.5 + out * u, ey = vh * 0.5 + out * u;
      // 사각 테두리에 가깝게 (초타원)
      const c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), -0.25);
      const j = (hsh[i] - 0.5) * 1.3 * u;
      tx[i] = c * k * (ex + j); ty[i] = s * k * (ey + j);
    }
  }
  function applyScene(name) {
    curScene = name; setColors(name);
    S.mode = 'targets'; S.coll = 0.35; S.align = false; S.ring = false; S.kt = 7; S.swirl = 0.35;
    scT.fill(1);
    if (name === 'hero') { S.mode = 'cluster'; S.kx = mobile ? 2.2 : 0.75; S.ky = 3.6; S.coll = 1; }
    else if (name === 'scatter') { perimeter(-0.5); }
    else if (name === 'grid') {
      S.align = true; S.coll = 0; S.kt = 9;
      const m = 1.2 * u;
      let x0, x1, y0, y1;
      if (vw > vh * 0.95) { x0 = vw * 0.02; x1 = vw / 2 - m; y0 = -vh / 2 + m * 1.2; y1 = vh / 2 - m * 1.6; }
      else { x0 = -vw / 2 + m * 0.6; x1 = vw / 2 - m * 0.6; y0 = -vh / 2 + m; y1 = vh * 0.02; }
      const rw = x1 - x0, rh = y1 - y0;
      let cols = Math.max(3, Math.round(Math.sqrt(N * rw / rh)));
      const rows = Math.ceil(N / cols);
      const cell = Math.min(rw / cols, rh / rows);
      const ox = x0 + (rw - cell * cols) / 2 + cell / 2, oy = y1 - (rh - cell * rows) / 2 - cell / 2;
      for (let i = 0; i < N; i++) {
        const j = slot[i];
        tx[i] = ox + (j % cols) * cell; ty[i] = oy - Math.floor(j / cols) * cell;
        scT[i] = (cell * 0.36) / (r0[i] * u);
      }
    }
    else if (name === 'svc1') { S.mode = 'cluster'; S.kx = 2.2; S.ky = 2.2; S.coll = 1; S.swirl = 0.7; }
    else if (name === 'svc2') { S.ring = true; S.coll = 0.15; S.kt = 6; }
    else if (name === 'svc3') { S.mode = 'cluster'; S.kx = 0.16; S.ky = 3.4; S.coll = 1; S.swirl = 0; }
    else if (name === 'work') { perimeter(0.45); }
    else if (name === 'clients') {
      const half = Math.ceil(N / 2);
      for (let i = 0; i < N; i++) {
        const top = i < half, j = top ? i : i - half, n = top ? half : N - half;
        tx[i] = ((j + 0.5) / n - 0.5) * vw * 1.04;
        ty[i] = (top ? 1 : -1) * (vh * 0.5 - 0.5 * u) + Math.sin(j * 1.7) * 0.25 * u;
        scT[i] = mobile ? 0.8 : 0.9;
      }
    }
    else if (name === 'contact') { scT.fill(mobile ? 1 : 0.86); S.mode = 'cluster'; S.kx = 1.3; S.ky = 3.0; S.coll = 1; S.swirl = 0.5; }
  }
  function sceneCenter() {
    const wide = vw > vh * 0.95;
    if (curScene === 'hero') { const c = rectC(stageEl); S.cx = c[0]; S.cy = c[1]; }
    else if (curScene === 'svc1') { S.cx = wide ? vw * 0.22 : 0; S.cy = wide ? 0 : -vh * 0.26; }
    else if (curScene === 'svc2') { S.cx = wide ? -vw * 0.23 : 0; S.cy = wide ? 0 : -vh * 0.25; }
    else if (curScene === 'svc3') { S.cx = 0; S.cy = -vh * 0.5 + 0.9 * u; }
    else if (curScene === 'contact') { const c = rectC(ctaBtn); S.cx = c[0]; S.cy = Math.max(-vh * 0.6, Math.min(vh * 0.6, c[1])); }
    if (curScene === 'work') {
      if (hoverCard) { const c = rectC(hoverCard); S.mode = 'cluster'; S.cx = c[0]; S.cy = c[1]; S.kx = 1.1; S.ky = 1.5; S.coll = 1; S.swirl = 0.9; }
      else if (S.mode === 'cluster') { S.mode = 'targets'; S.coll = 0.35; }
    }
  }

  // 포인터
  const P = { x: 1e4, y: 1e4, vx: 0, vy: 0, on: false, t: 0 };
  function onMove(e) {
    const nx = toWX(e.clientX), ny = toWY(e.clientY);
    if (P.on) { P.vx = (nx - P.x) * 0.6 + P.vx * 0.4; P.vy = (ny - P.y) * 0.6 + P.vy * 0.4; }
    P.x = nx; P.y = ny; P.on = true; P.t = performance.now();
  }
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerdown', (e) => { P.on = false; onMove(e); burst(1.6); }, { passive: true });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { P.on = false; P.x = 1e4; } }, { passive: true });
  addEventListener('pointercancel', () => { P.on = false; P.x = 1e4; }, { passive: true });
  doc.addEventListener('pointerleave', () => { P.on = false; P.x = 1e4; });
  function burst(k) {
    const R = 3.4 * u;
    for (let i = 0; i < N; i++) { const dx = px[i] - P.x, dy = py[i] - P.y, d = Math.hypot(dx, dy) + 1e-4; if (d < R) { const f = (1 - d / R) * 9 * k * u; vx[i] += dx / d * f; vy[i] += dy / d * f; } }
  }

  let time = 0;
  function step(dt) {
    time += dt;
    sceneCenter();
    const cluster = S.mode === 'cluster';
    const damp = Math.pow(cluster ? 0.07 : 0.012, dt);
    const PR = 2.5 * u + 0.4;
    for (let i = 0; i < N; i++) {
      let fx, fy, fz = -pz[i] * 4;
      if (cluster) {
        const dx = S.cx - px[i], dy = S.cy - py[i];
        fx = dx * S.kx * 2 - dy * S.swirl; fy = dy * S.ky * 2 + dx * S.swirl;
      } else {
        let gx = tx[i], gy = ty[i];
        if (S.ring) {
          const inner = i % 2 === 0, n = N / 2, a = (Math.floor(i / 2) / n) * Math.PI * 2 + time * (inner ? 0.22 : -0.16);
          const R = Math.min(vw, vh) * (vw > vh * 0.95 ? (inner ? 0.2 : 0.32) : (inner ? 0.24 : 0.4));
          gx = S.cx + Math.cos(a) * R; gy = S.cy + Math.sin(a) * R * (inner ? 1 : 0.92);
        }
        fx = (gx - px[i]) * S.kt * 2.2; fy = (gy - py[i]) * S.kt * 2.2;
      }
      if (P.on) {
        const dx = px[i] - P.x, dy = py[i] - P.y, d = Math.hypot(dx, dy) + 1e-4;
        if (d < PR) { const f = 1 - d / PR, f2 = f * f; fx += (dx / d) * f2 * 150 * u + P.vx * f * 55; fy += (dy / d) * f2 * 150 * u + P.vy * f * 55; fz += (hsh[i] - 0.5) * f * 30; }
      }
      vx[i] = (vx[i] + fx * dt) * damp; vy[i] = (vy[i] + fy * dt) * damp; vz[i] = (vz[i] + fz * dt) * damp;
    }
    if (S.coll > 0) {
      const k = S.coll;
      for (let i = 0; i < N; i++) {
        const ri = r0[i] * u * sc[i] * 0.84;
        for (let j = i + 1; j < N; j++) {
          const dx = px[j] - px[i], dy = py[j] - py[i], dz = pz[j] - pz[i];
          const rr = ri + r0[j] * u * sc[j] * 0.84, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < rr * rr && d2 > 1e-8) {
            const d = Math.sqrt(d2), o = (rr - d) / d * 0.5 * k;
            const ox = dx * o, oy = dy * o, oz = dz * o * 0.6;
            px[i] -= ox; py[i] -= oy; pz[i] -= oz; px[j] += ox; py[j] += oy; pz[j] += oz;
            const nx = dx / d, ny = dy / d, rv = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny;
            if (rv < 0) { const imp = rv * 0.6 * k; vx[i] += nx * imp; vy[i] += ny * imp; vx[j] -= nx * imp; vy[j] -= ny * imp; }
          }
        }
      }
    }
    const tmpQ = step.q || (step.q = new THREE.Quaternion()), ax = step.a || (step.a = new THREE.Vector3());
    const cl = Math.min(1, dt * 4);
    for (let i = 0; i < N; i++) {
      px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt;
      if (pz[i] > 2.2) pz[i] = 2.2; else if (pz[i] < -1.6) pz[i] = -1.6;
      sc[i] += (scT[i] - sc[i]) * Math.min(1, dt * 5);
      if (S.align) { q[i].slerp(qGrid, Math.min(1, dt * 4.5)); wv[i].multiplyScalar(0.9); }
      else {
        const rr = 1 / (r0[i] * u);
        ax.set(-vy[i] * rr + spin[i].x * 0.35, vx[i] * rr + spin[i].y * 0.35, spin[i].z * 0.35);
        wv[i].lerp(ax, 0.08);
        const l = wv[i].length();
        if (l > 1e-5) { tmpQ.setFromAxisAngle(ax.copy(wv[i]).multiplyScalar(1 / l), l * dt); q[i].premultiply(tmpQ); }
      }
      cc[i].lerp(ct[i], cl);
    }
    P.vx *= 0.8; P.vy *= 0.8;
    if (P.on && performance.now() - P.t > 2500 && mobile) { P.on = false; P.x = 1e4; }
  }

  const M = new THREE.Matrix4(), V = new THREE.Vector3(), Sv = new THREE.Vector3();
  function draw() {
    for (let i = 0; i < N; i++) {
      const s = r0[i] * u * sc[i];
      M.compose(V.set(px[i], py[i], pz[i]), q[i], Sv.set(s, s, s));
      const m = meshes[i % T], k = Math.floor(i / T);
      m.setMatrixAt(k, M); m.setColorAt(k, cc[i]);
    }
    for (const m of meshes) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    renderer.render(scene, camera);
  }

  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    vw = vh * camera.aspect;
    u = Math.max(0.53, Math.min(1, vw / 21));
    const sc2 = key.shadow.camera;
    sc2.left = -vw * 0.8; sc2.right = vw * 0.8; sc2.top = vh * 0.9; sc2.bottom = -vh * 0.9; sc2.near = 1; sc2.far = 70; sc2.updateProjectionMatrix();
    applyScene(curScene || sceneName || 'hero');
  }

  detectScene();
  resize();
  applyScene(sceneName);
  doc.classList.remove('no-gl');
  let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { resize(); if (reduced) settle(); }, 120); });

  function settle() { for (let k = 0; k < 260; k++) step(1 / 60); for (let i = 0; i < N; i++) cc[i].copy(ct[i]); draw(); }

  if (reduced) {
    // 동작 줄이기: 장면이 바뀔 때만 정지 화면을 다시 그린다
    settle();
    let tick = false;
    addEventListener('scroll', () => { if (tick) return; tick = true; requestAnimationFrame(() => { tick = false; if (detectScene()) applyScene(sceneName); settle(); }); }, { passive: true });
    return;
  }

  // 성능 단계
  let frames = 0, acc = 0, tier = 2;
  function lower() {
    if (tier === 2) { tier = 1; pr = Math.min(pr, 1.25); renderer.setPixelRatio(pr); key.shadow.mapSize.set(1024, 1024); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } }
    else if (tier === 1) { tier = 0; renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; back.visible = false; mat.needsUpdate = true; }
    renderer.setSize(W, H, false);
  }

  let last = performance.now(), raf = 0, running = false;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.2) dt = 1 / 60;
    frames++; acc += dt;
    if (frames === 80) { const avg = acc / 80; if (avg > 1 / 38 && tier > 0) lower(); frames = 0; acc = 0; }
    dt = Math.min(dt, 1 / 30);
    if (detectScene()) applyScene(sceneName);
    step(dt * 0.5); step(dt * 0.5);
    draw();
  }
  function play() { if (!running && !document.hidden) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  play();
  window.__s6 = { N, tier: () => tier, scene: () => curScene };
}
